/* Account screens for Tabaqa: create (wallet-style), recover, account, public profile. */
(function () {
  const A = () => window.ACCT;
  let draft = null;      // {words, addr, step, positions}
  let err = '';

  const L = (ctx) => ctx.getLang();
  const T = (ctx, ar, en) => (L(ctx) === 'ar' ? ar : en);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const short = (a) => a.slice(0, 6) + '…' + a.slice(-4);
  const bySlug = (slug) => (window.TABAQA.stories || []).find((s) => s.s === slug);

  function shell(ctx, title, lede, body) {
    return '<div class="hero"><div class="wrap"><div class="kicker"><span class="dot"></span>' +
      T(ctx, 'حساب بلا إيميل', 'An account without email') + '</div>' +
      '<h1>' + title + '</h1><p class="lede">' + lede + '</p></div></div>' +
      '<div class="wrap"><div class="acct">' + body + '</div></div>';
  }
  function warn(ctx, extra) {
    return '<div class="warn"><strong>' + T(ctx, 'اقرأ ده قبل ما تكمل', 'Read this before you continue') + '</strong><p>' +
      T(ctx,
        'الكلمات الـ١٢ هي الحساب. لو ضاعت، مفيش استرجاع، ومفيش «نسيت كلمة السر»، ومفيش حد يقدر يساعدك. مفيش سيرفر بيحفظ نسخة.',
        'The 12 words are the account. If they are lost there is no reset, no “forgot password”, and nobody who can help. No server keeps a copy.') +
      (extra ? ' ' + extra : '') + '</p></div>';
  }

  /* ---------------- create ---------------- */
  function create(app, ctx) {
    if (A().isLoggedIn()) {
      app.innerHTML = shell(ctx, T(ctx, 'انت داخل بالفعل', 'You are already signed in'),
        T(ctx, 'الحساب مفتوح في هذا التاب.', 'The account is open in this tab.'),
        '<div class="acct-box"><div class="kv"><span>' + T(ctx, 'العنوان', 'Address') + '</span><code class="addr">' + esc(A().address()) + '</code></div>' +
        '<div class="btnrow"><a class="cta" href="#/account">' + T(ctx, 'افتح حسابي', 'Open my account') + '</a></div></div>');
      return;
    }
    if (draft && draft.step === 2) return renderWords(app, ctx);
    if (draft && draft.step === 3) return renderConfirm(app, ctx);

    app.innerHTML = shell(ctx, T(ctx, 'حساب زي محفظة: مفيش إيميل، مفيش باسورد.', 'An account like a wallet: no email, no password.'),
      T(ctx, 'بنولّد المفاتيح في متصفحك، ونديك ١٢ كلمة. العنوان هو حسابك، ومحدش غيرك يقدر يدخل.',
        'Keys are generated in your browser and you get 12 words. The address is your account, and nobody but you can open it.'),
      warn(ctx) +
      '<ul class="plain">' +
        '<li>' + T(ctx, 'التوليد بيحصل في المتصفح — مفيش أي حاجة بتتبعت لأي سيرفر.', 'Generation happens in the browser; nothing is sent to any server.') + '</li>' +
        '<li>' + T(ctx, 'الحساب بيحفظ حاجتين بس: الأخبار اللي بتحفظها، وتفضيل النشرة الأسبوعية. التخزين مشفّر بكلماتك.', 'The account keeps two things: the stories you save, and your weekly-briefing preference. Storage is encrypted with your words.') + '</li>' +
        '<li>' + T(ctx, 'القراءة تفضل مفتوحة للجميع من غير حساب. الحساب اختياري.', 'Reading stays open to everyone without an account. The account is optional.') + '</li>' +
      '</ul>' +
      '<div class="btnrow"><button class="cta" id="genBtn" type="button">' + T(ctx, 'أنشئ حساب', 'Create account') + '</button>' +
      '<a class="ghost" href="#/recover">' + T(ctx, 'عندي كلمات بالفعل', 'I already have words') + '</a></div>');

    document.getElementById('genBtn').addEventListener('click', async (e) => {
      e.target.disabled = true;
      e.target.textContent = T(ctx, 'بنجهّز المفاتيح…', 'Generating keys…');
      const res = await A().create();
      draft = { words: res.words, addr: res.addr, step: 2 };
      create(app, ctx);
    });
  }

  function renderWords(app, ctx) {
    const words = draft.words;
    app.innerHTML = shell(ctx, T(ctx, '١٢ كلمة — اكتبهم على ورق دلوقتي.', '12 words — write them down now.'),
      T(ctx, 'دي الكلمات اللي بترجّعك للحساب. مش باسورد تقدر تغيّره، ومفيش نسخة عند حد تاني.',
        'These words are how you get back into the account. They are not a password you can change, and nobody else has a copy.'),
      warn(ctx) +
      '<div class="wordgrid">' + words.map((w, i) => '<div class="w"><span>' + (i + 1) + '</span>' + esc(w) + '</div>').join('') + '</div>' +
      '<div class="btnrow"><button class="ghost" id="copyBtn" type="button">' + T(ctx, 'انسخ الكلمات', 'Copy words') + '</button>' +
      '<button class="ghost" id="dlBtn" type="button">' + T(ctx, 'نزّل نسخة احتياطية', 'Download backup') + '</button></div>' +
      '<label class="check"><input type="checkbox" id="wrote"> ' + T(ctx, 'كتبت الكلمات في مكان آمن ومش هضيّعها.', 'I wrote the words somewhere safe and will not lose them.') + '</label>' +
      '<div class="btnrow"><button class="cta" id="nextBtn" type="button" disabled>' + T(ctx, 'كمّل للتأكيد', 'Continue to confirm') + '</button></div>');

    document.getElementById('copyBtn').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(words.join(' ')); ctx.toast(T(ctx, 'تم نسخ الكلمات', 'Words copied')); } catch (e) {}
    });
    document.getElementById('dlBtn').addEventListener('click', async () => {
      const text = await A().backupText(words);
      const blob = new Blob([text], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'tabaqa-account-backup.txt';
      a.click();
      URL.revokeObjectURL(a.href);
    });
    const cb = document.getElementById('wrote');
    const next = document.getElementById('nextBtn');
    cb.addEventListener('change', () => { next.disabled = !cb.checked; });
    next.addEventListener('click', () => {
      draft.step = 3;
      draft.positions = [2, 7, 11];
      create(app, ctx);
    });
  }

  function renderConfirm(app, ctx) {
    const pos = draft.positions;
    app.innerHTML = shell(ctx, T(ctx, 'تأكيد: اكتب الكلمات المطلوبة.', 'Confirm: type the words asked for.'),
      T(ctx, 'بنطلب ٣ كلمات بس عشان نتأكد إنك كتبتهم فعلاً.', 'We ask for three of them to make sure you actually wrote them down.'),
      '<div class="btnrow" style="align-items:stretch;gap:14px">' + pos.map((p) =>
        '<label class="field"><span>' + T(ctx, 'الكلمة رقم ', 'Word #') + (p + 1) + '</span><input type="text" data-pos="' + p + '" autocomplete="off" spellcheck="false"></label>').join('') + '</div>' +
      '<div class="err" id="cerr">' + (err ? esc(err) : '') + '</div>' +
      '<div class="btnrow"><button class="cta" id="okBtn" type="button">' + T(ctx, 'تأكيد وفتح الحساب', 'Confirm and open account') + '</button>' +
      '<button class="ghost" id="backBtn" type="button">' + T(ctx, 'رجّع الكلمات', 'Show the words again') + '</button></div>');

    document.getElementById('backBtn').addEventListener('click', () => { draft.step = 2; create(app, ctx); });
    document.getElementById('okBtn').addEventListener('click', () => {
      const inputs = Array.prototype.slice.call(document.querySelectorAll('input[data-pos]'));
      const ok = inputs.every((i) => draft.words[+i.getAttribute('data-pos')] === i.value.trim().toLowerCase());
      if (!ok) { err = T(ctx, 'كلمة أو أكتر مش مطابقة. جرّب تاني أو رجّع الكلمات.', 'One or more words do not match. Try again or show the words.'); renderConfirm(app, ctx); return; }
      err = '';
      const addr = draft.addr;
      draft = null;
      app.innerHTML = shell(ctx, T(ctx, 'الحساب اتفتح.', 'The account is open.'),
        T(ctx, 'مفيش إيميل، مفيش باسورد. العنوان ده هو حسابك.', 'No email, no password. This address is your account.'),
        '<div class="acct-box"><div class="kv"><span>' + T(ctx, 'العنوان', 'Address') + '</span><code class="addr">' + esc(addr) + '</code></div>' +
        '<div class="kv"><span>' + T(ctx, 'التاريخ', 'Created') + '</span><span>' + new Date().toISOString().slice(0, 10) + '</span></div>' +
        '<p class="muted">' + T(ctx, 'احفظ الكلمات. لو ضاعت، الحساب راح ومفيش استرجاع.', 'Keep the words. If they are lost the account is gone, with no recovery.') + '</p>' +
        '<div class="btnrow"><a class="cta" href="#/account">' + T(ctx, 'افتح حسابي', 'Open my account') + '</a><a class="ghost" href="#/">' + T(ctx, 'رجوع للأخبار', 'Back to news') + '</a></div></div>');
    });
  }

  /* ---------------- recover ---------------- */
  function recover(app, ctx) {
    const vault = A().vaultAddr();
    app.innerHTML = shell(ctx, T(ctx, 'افتح حسابك بالكلمات.', 'Open your account with the words.'),
      T(ctx, 'اكتب الـ١٢ كلمة بالترتيب. بنفكّ التشفير محليًا، ومفيش حاجة بتتبعت لأي مكان.',
        'Type the 12 words in order. Decryption happens locally and nothing is sent anywhere.'),
      (vault ? '<div class="acct-box" style="margin-bottom:16px"><div class="kv"><span>' + T(ctx, 'حساب محفوظ في المتصفح', 'Account stored in this browser') + '</span><code class="addr">' + esc(vault) + '</code></div></div>' : '') +
      '<label class="field"><span>' + T(ctx, 'الكلمات الـ١٢', 'The 12 words') + '</span>' +
      '<textarea id="words" rows="3" autocomplete="off" spellcheck="false" placeholder="' + T(ctx, 'افصل بين الكلمات بمسافة', 'Separate the words with spaces') + '"></textarea></label>' +
      '<div class="err" id="rerr">' + (err ? esc(err) : '') + '</div>' +
      '<div class="btnrow"><button class="cta" id="openBtn" type="button">' + T(ctx, 'افتح الحساب', 'Open account') + '</button>' +
      '<a class="ghost" href="#/create">' + T(ctx, 'مفيش عندي حساب', 'I do not have one') + '</a></div>');

    document.getElementById('openBtn').addEventListener('click', async () => {
      const words = document.getElementById('words').value.trim().toLowerCase().split(/\s+/);
      const res = await A().unlock(words);
      if (res.ok) { err = ''; location.hash = '#/account'; ctx.route(); return; }
      err = res.error === 'checksum'
        ? T(ctx, 'الكلمات مش صحيحة: فيه كلمة غلط أو الترتيب مختلف. راجعهم وحاول تاني.', 'These words are not valid: one is wrong or out of order. Check and try again.')
        : res.error === 'empty'
          ? T(ctx, 'مفيش حساب محفوظ في المتصفح ده. لو عندك كلمات من متصفح تاني، الحساب مش هيتفتح هنا.', 'No account is stored in this browser. Words from another browser will not open an account here.')
          : T(ctx, 'الكلمات صح لكنها مش بتفتح الحساب المحفوظ في المتصفح ده.', 'The words are valid but do not open the account stored in this browser.');
      recover(app, ctx);
    });
  }

  /* ---------------- account ---------------- */
  function account(app, ctx) {
    if (!A().isLoggedIn()) {
      const vault = A().vaultAddr();
      app.innerHTML = shell(ctx, T(ctx, 'مفيش حساب مفتوح.', 'No account is open.'),
        T(ctx, 'الحساب اختياري، والقراءة مفتوحة من غيره.', 'The account is optional, and reading works without it.'),
        (vault ? '<div class="acct-box" style="margin-bottom:16px"><div class="kv"><span>' + T(ctx, 'حساب محفوظ هنا', 'Stored here') + '</span><code class="addr">' + esc(vault) + '</code></div><p class="muted">' + T(ctx, 'اكتب كلماتك لفتحه.', 'Type your words to open it.') + '</p></div>' : '') +
        '<div class="btnrow"><a class="cta" href="#/recover">' + T(ctx, 'افتح بالكلمات', 'Open with words') + '</a><a class="ghost" href="#/create">' + T(ctx, 'أنشئ حساب', 'Create account') + '</a></div>');
      return;
    }
    const saved = A().saved();
    const rows = saved.length
      ? saved.map((slug) => {
          const s = bySlug(slug);
          if (!s) return '';
          return '<a class="savedrow" href="#/story/' + s.s + '"><span class="tag" data-t="' + s.t + '">' + s.t + '</span>' +
            '<strong>' + esc(s[L(ctx)][0]) + '</strong><span class="tiny">' + esc(s.src) + '</span></a>';
        }).join('')
      : '<p class="muted">' + T(ctx, 'مفيش أخبار محفوظة. اضغط أيقونة الحفظ في أي كارت.', 'No saved stories yet. Use the save icon on any card.') + '</p>';

    app.innerHTML = shell(ctx, T(ctx, 'حسابي', 'My account'), T(ctx, 'العنوان هو الهوية. مفيش اسم ولا إيميل.', 'The address is the identity. No name, no email.'),
      '<div class="acct-box">' +
        '<div class="kv"><span>' + T(ctx, 'العنوان', 'Address') + '</span><code class="addr">' + esc(A().address()) + '</code>' +
          '<button class="ghost sm" id="copyAddr" type="button">' + T(ctx, 'نسخ', 'Copy') + '</button></div>' +
        '<div class="kv"><span>' + T(ctx, 'اتفتح في', 'Created') + '</span><span>' + new Date().toISOString().slice(0, 10) + '</span></div>' +
        '<div class="kv"><span>' + T(ctx, 'مفتاح عام', 'Public key') + '</span><code class="addr">' + esc(short(A().address())) + '</code></div>' +
      '</div>' +
      '<h3 class="h3s">' + T(ctx, 'المحفوظات', 'Saved stories') + '</h3>' + rows +
      '<h3 class="h3s">' + T(ctx, 'النشرة الأسبوعية', 'Weekly briefing') + '</h3>' +
      '<label class="check"><input type="checkbox" id="digest"' + (A().saved().length >= 0 && A().isLoggedIn() ? '' : '') + '> ' +
        T(ctx, 'سجّل تفضيل الاستلام الأسبوعي (محلي فقط — مفيش إرسال دلوقتي)', 'Record my weekly preference (local only — nothing is sent yet)') + '</label>' +
      '<div class="btnrow" style="margin-top:18px">' +
        '<button class="cta" id="shareBtn" type="button">' + T(ctx, 'انسخ لينك ملفك العام', 'Copy public profile link') + '</button>' +
        '<button class="ghost" id="outBtn" type="button">' + T(ctx, 'اقفل الحساب', 'Sign out') + '</button>' +
      '</div>' +
      '<p class="muted" style="margin-top:16px">' + T(ctx,
        'الملف العام بيحتوي العنوان والمحفوظات وتوقيع رقمي بمفتاحك. مفيش أي بيانات شخصية، ومفيش سيرفر بيحفظه.',
        'The public profile carries the address, the saved list and a digital signature from your key. No personal data, and no server stores it.') + '</p>');

    document.getElementById('copyAddr').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(A().address()); ctx.toast(T(ctx, 'تم نسخ العنوان', 'Address copied')); } catch (e) {}
    });
    document.getElementById('digest').addEventListener('change', async (e) => { await A().setDigest(e.target.checked); });
    document.getElementById('outBtn').addEventListener('click', () => { A().logout(); location.hash = '#/'; ctx.route(); });
    document.getElementById('shareBtn').addEventListener('click', async () => {
      const link = await A().shareLink();
      try { await navigator.clipboard.writeText(link); ctx.toast(T(ctx, 'تم نسخ لينك الملف', 'Profile link copied')); }
      catch (e) { ctx.toast(link); }
    });
  }

  /* ---------------- public profile ---------------- */
  async function profile(app, ctx, addr, query) {
    const params = new URLSearchParams(query || '');
    const p = params.get('p'), s = params.get('s');
    let view = '<div class="acct-box"><div class="kv"><span>' + T(ctx, 'العنوان', 'Address') + '</span><code class="addr">' + esc(addr) + '</code></div>' +
      '<p class="muted">' + T(ctx, 'الملف مش متشارك. صاحب الحساب يقدر ينسخ لينك ملفه من صفحة حسابه، واللينك بيحتوي التوقيع.',
        'This profile is not shared. The account owner can copy a profile link from their account page, and the link carries the signature.') + '</p></div>';
    if (p && s) {
      try {
        const payload = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(p.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
        const ok = await A().verifyPayload(payload, s, payload.k);
        if (ok && payload.a === addr) {
          const rows = (payload.s || []).map((slug) => {
            const st = bySlug(slug);
            return st ? '<a class="savedrow" href="#/story/' + st.s + '"><span class="tag" data-t="' + st.t + '">' + st.t + '</span><strong>' + esc(st[L(ctx)][0]) + '</strong><span class="tiny">' + esc(st.src) + '</span></a>' : '';
          }).join('');
          view = '<div class="acct-box"><div class="kv"><span>' + T(ctx, 'العنوان', 'Address') + '</span><code class="addr">' + esc(addr) + '</code></div>' +
            '<div class="kv"><span>' + T(ctx, 'اتفتح في', 'Created') + '</span><span>' + esc((payload.c || '').slice(0, 10)) + '</span></div>' +
            '<div class="kv"><span>' + T(ctx, 'التحقق', 'Signature') + '</span><span class="ok">' + T(ctx, 'توقيع صحيح ✓', 'Verified ✓') + '</span></div>' +
            '<h3 class="h3s">' + T(ctx, 'المحفوظات المعلنة', 'Declared saved stories') + '</h3>' +
            (rows || '<p class="muted">' + T(ctx, 'مفيش محفوظات معلنة.', 'No declared saves.') + '</p>') +
            '<p class="muted">' + T(ctx, 'التوقيع بمفتاح الحساب على المحتوى ده بالظبط. أي تعديل في اللينك يخلي التوقيع غلط.',
              'The signature covers exactly this content. Any edit to the link breaks it.') + '</p></div>';
        } else {
          view = '<div class="acct-box"><div class="kv"><span>' + T(ctx, 'العنوان', 'Address') + '</span><code class="addr">' + esc(addr) + '</code></div>' +
            '<p class="err">' + T(ctx, 'التوقيع مش صحيح. الملف ده مش صادر من الحساب أو اتعدّل.', 'The signature is not valid. This profile was not issued by the account, or was edited.') + '</p></div>';
        }
      } catch (e) {
        view = '<div class="acct-box"><p class="err">' + T(ctx, 'لينك الملف تالف.', 'This profile link is malformed.') + '</p></div>';
      }
    }
    app.innerHTML = shell(ctx, T(ctx, 'ملف عام', 'Public profile'), T(ctx, 'بالعنوان بس. مفيش اسم، مفيش إيميل، مفيش تتبّع.', 'Address only. No name, no email, no tracking.'), view);
  }

  window.AV = { create, recover, account, profile, reset: () => { draft = null; err = ''; } };
})();
