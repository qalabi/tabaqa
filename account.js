/* Browser-local Tabaqa reading profile. Never accepts wallet phrases. */
(function () {
  const walletWords = new Set(window.BIP39 || []);
  const enc = new TextEncoder();
  const VKEY = 'tabaqa.vault.v2';
  const b64 = (buf) => btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : ''; return Uint8Array.from(atob(s + pad), (c) => c.charCodeAt(0)); };
  const hex = (buf) => Array.prototype.map.call(new Uint8Array(buf), (b) => ('0' + b.toString(16)).slice(-2)).join('');
  const sha256 = (bytes) => crypto.subtle.digest('SHA-256', bytes);

  let S = null;           // session (in memory only)
  let listeners = [];
  const onChange = (fn) => listeners.push(fn);
  const fire = () => listeners.forEach((f) => f());

  function looksLikeWallet(value) {
    const words = value.normalize('NFKD').trim().toLowerCase().match(/[a-z]+/g) || [];
    return (words.length === 12 || words.length === 24) &&
      words.filter(word => walletWords.has(word)).length >= words.length - 1;
  }

  /* ---------- keys ---------- */
  async function deriveAes(mnemonic, salt) {
    const base = await crypto.subtle.importKey('raw', enc.encode(mnemonic.normalize('NFKD')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function newKeypair() {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
    const pub = await crypto.subtle.exportKey('jwk', kp.publicKey);
    const addr = '0x' + hex(await sha256(enc.encode(pub.x + '.' + pub.y))).slice(0, 40);
    return { priv, pub, addr };
  }
  const importPriv = (jwk) => crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const importPub = (jwk) => crypto.subtle.importKey('jwk', { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);

  /* ---------- vault ---------- */
  function readVault() { try { return JSON.parse(localStorage.getItem(VKEY) || 'null'); } catch (e) { return null; } }
  function writeVault(v) { localStorage.setItem(VKEY, JSON.stringify(v)); }
  async function seal(salt, key, data) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(data)));
    return { iv: b64(iv), ct: b64(ct) };
  }
  async function open(salt, key, box) {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct));
    return JSON.parse(new TextDecoder().decode(pt));
  }
  async function persist() {
    const v = readVault();
    if (!v || !S) return;
    const box = await seal(null, S.aes, { priv: S.priv, saved: S.saved, digest: S.digest, created: S.created });
    v.iv = box.iv; v.ct = box.ct;
    writeVault(v);
  }

  /* ---------- public API ---------- */
  async function create() {
    if (readVault()) throw new Error('Profile already exists');
    const code = 'tabaqa-' + hex(crypto.getRandomValues(new Uint8Array(24)));
    const { priv, pub, addr } = await newKeypair();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const aes = await deriveAes(code, salt);
    const created = new Date().toISOString();
    const box = await seal(salt, aes, { priv, saved: [], digest: false, created });
    writeVault({ v: 2, addr, salt: b64(salt), iv: box.iv, ct: box.ct, pub: { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y } });
    S = { addr, pub, priv, aes, saved: [], digest: false, created };
    fire();
    return { code, addr };
  }
  async function unlock(value) {
    const clean = String(value).trim();
    if (looksLikeWallet(clean)) return { ok: false, error: 'wallet' };
    if (!/^tabaqa-[0-9a-f]{48}$/.test(clean)) return { ok: false, error: 'format' };
    const v = readVault();
    if (!v) return { ok: false, error: 'empty' };
    try {
      const aes = await deriveAes(clean, unb64(v.salt));
      const data = await open(unb64(v.salt), aes, v);
      S = { addr: v.addr, pub: v.pub, priv: data.priv, aes, saved: data.saved || [], digest: !!data.digest, created: data.created };
      fire();
      return { ok: true, addr: v.addr };
    } catch (e) {
      return { ok: false, error: 'nomatch' };
    }
  }
  function logout() { S = null; fire(); }
  const isLoggedIn = () => !!S;
  const address = () => (S ? S.addr : '');
  const createdAt = () => (S ? S.created : '');
  const digestEnabled = () => !!(S && S.digest);
  const saved = () => (S ? S.saved.slice() : []);
  const isSaved = (slug) => !!S && S.saved.indexOf(slug) > -1;
  async function toggleSave(slug) {
    if (!S) return false;
    const i = S.saved.indexOf(slug);
    if (i > -1) S.saved.splice(i, 1); else S.saved.push(slug);
    await persist(); fire();
    return i === -1;
  }
  async function setDigest(on) { if (!S) return; S.digest = !!on; await persist(); fire(); }

  async function signPayload(obj) {
    const key = await importPriv(S.priv);
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(JSON.stringify(obj)));
    return b64(sig);
  }
  async function verifyPayload(obj, sig, pub) {
    try {
      const key = await importPub(pub);
      return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64(sig), enc.encode(JSON.stringify(obj)));
    } catch (e) { return false; }
  }
  async function shareLink(selected = []) {
    const payload = { a: S.addr, k: S.pub, c: S.created, s: S.saved.filter(slug => selected.includes(slug)), t: new Date().toISOString().slice(0, 10) };
    const sig = await signPayload(payload);
    return location.origin + location.pathname + '#/u/' + S.addr + '?p=' + b64(enc.encode(JSON.stringify(payload))) + '&s=' + sig;
  }
  window.ACCT = {
    create, unlock, logout, isLoggedIn, address, createdAt, digestEnabled, saved, isSaved, toggleSave, setDigest,
    shareLink, verifyPayload, onChange,
    vaultExists: () => !!readVault(),
    vaultAddr: () => { const v = readVault(); return v ? v.addr : ''; },
    hasLegacyProfile: () => !!localStorage.getItem('tabaqa.vault.v1')
  };
})();
