/* Tabaqa account layer — client-side only. No server, no email, no password.
   Keys are generated in the browser; the 12-word BIP39 phrase is the only way back in. */
(function () {
  const B = window.BIP39;
  const enc = new TextEncoder();
  const VKEY = 'tabaqa.vault.v1';
  const b64 = (buf) => btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = (s) => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : ''; return Uint8Array.from(atob(s + pad), (c) => c.charCodeAt(0)); };
  const hex = (buf) => Array.prototype.map.call(new Uint8Array(buf), (b) => ('0' + b.toString(16)).slice(-2)).join('');
  const sha256 = (bytes) => crypto.subtle.digest('SHA-256', bytes);
  const ab2b = (buf) => btoa(String.fromCharCode.apply(null, new Uint8Array(buf)));

  let S = null;           // session (in memory only)
  let listeners = [];
  const onChange = (fn) => listeners.push(fn);
  const fire = () => listeners.forEach((f) => f());

  /* ---------- mnemonic (BIP39, 12 words) ---------- */
  async function entropyToWords(ent) {
    const h = new Uint8Array(await sha256(ent));
    let bits = Array.prototype.map.call(ent, (b) => ('00000000' + b.toString(2)).slice(-8)).join('');
    bits += Array.prototype.map.call(h, (b) => ('00000000' + b.toString(2)).slice(-8)).join('').slice(0, ent.length / 4);
    const out = [];
    for (let i = 0; i < bits.length; i += 11) out.push(B[parseInt(bits.slice(i, i + 11), 2)]);
    return out;
  }
  async function checkWords(words) {
    if (!words || words.length !== 12) return false;
    const idx = words.map((w) => B.indexOf(w));
    if (idx.some((i) => i < 0)) return false;
    let bits = idx.map((i) => ('00000000000' + i.toString(2)).slice(-11)).join('');
    const ent = new Uint8Array(16);
    for (let i = 0; i < 16; i++) ent[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
    const h = new Uint8Array(await sha256(ent));
    const expect = Array.prototype.map.call(h, (b) => ('00000000' + b.toString(2)).slice(-8)).join('').slice(0, 4);
    return expect === bits.slice(128);
  }
  const phrase = (words) => words.join(' ');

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
    const words = await entropyToWords(crypto.getRandomValues(new Uint8Array(16)));
    const { priv, pub, addr } = await newKeypair();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const aes = await deriveAes(phrase(words), salt);
    const created = new Date().toISOString();
    const box = await seal(salt, aes, { priv, saved: [], digest: false, created });
    writeVault({ v: 1, addr, salt: b64(salt), iv: box.iv, ct: box.ct, pub: { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y } });
    S = { addr, pub, priv, aes, saved: [], digest: false, created };
    fire();
    return { words, addr };
  }
  async function unlock(words) {
    const clean = words.map((w) => String(w).trim().toLowerCase()).filter(Boolean);
    if (!(await checkWords(clean))) return { ok: false, error: 'checksum' };
    const v = readVault();
    if (!v) return { ok: false, error: 'empty' };
    try {
      const aes = await deriveAes(phrase(clean), unb64(v.salt));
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
  async function shareLink() {
    const payload = { a: S.addr, k: S.pub, c: S.created, s: S.saved.slice(), d: !!S.digest, t: new Date().toISOString().slice(0, 10) };
    const sig = await signPayload(payload);
    return location.origin + location.pathname + '#/u/' + S.addr + '?p=' + b64(enc.encode(JSON.stringify(payload))) + '&s=' + sig;
  }
  async function backupText(words) {
    return 'Tabaqa account backup\naddress: ' + S.addr + '\ncreated: ' + S.created +
      '\n\n12 words (the only way back in):\n' + words.join(' ') +
      '\n\nIf these words are lost there is no reset, no recovery, no support.\nThis page keeps no copy.';
  }

  window.ACCT = {
    create, unlock, logout, isLoggedIn, address, saved, isSaved, toggleSave, setDigest,
    shareLink, verifyPayload, backupText, onChange,
    vaultExists: () => !!readVault(),
    vaultAddr: () => { const v = readVault(); return v ? v.addr : ''; },
    hasWords: (w) => checkWords(w)
  };
})();
