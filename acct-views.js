/* Account screens for Tabaqa: create (wallet-style), recover, account, public profile. */
(function () {
  const A = () => window.ACCT;
  let draft = null;

  const L = (ctx) => ctx.getLang();
  const T = (ctx, ar, en) => (L(ctx) === 'ar' ? ar : en);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const label = (id) => /^0x[0-9a-f]{40}$/.test(id) ? 'tabaqa-acct-' + BigInt('0x' + id.slice(-8)).toString(36).padStart(7, '0') : 'Tabaqa';
  const bySlug = (slug) => (window.TABAQA.stories || []).find((s) => s.s === slug);

  function shell(ctx, title, lede, body) {
    return '<div class="hero"><div class="wrap"><div class="kicker"><span class="dot"></span>' +
      T(ctx, 'حساب بلا إيميل', 'An account without email') + '</div>' +
      '<h1>' + title + '</h1><p class="lede">' + lede + '</p></div></div>' +
      '<div class="wrap"><div class="acct">' + body + '</div></div>';
  }
  function warn(ctx) {
    return '<div class="warn"><strong>' + T(ctx, 'ده حساب قراءة، مش محفظة', 'This is a reading profile, not a wallet') + '</strong><p>' + T(ctx,
      'متدخلش عبارة استرجاع لأي محفظة هنا. استخدم كود طبقة بس، ومتشاركوش أو تستخدمه مع أي محفظة. الكود يفتح الحساب المحفوظ في المتصفح ده فقط. مفيش مزامنة أو إعادة تعيين.',
      'Never enter a wallet recovery phrase here. Use only your Tabaqa code. Do not share it or reuse it for a wallet. It unlocks the profile stored in this browser only. There is no sync or reset.') + '</p></div>';
  }
  function legacyNotice(ctx) {
    return A().hasLegacyProfile() && !A().vaultExists() ? '<p class="warn">' + T(ctx,
      'فيه حساب قديم في المتصفح ده. طريقة الدخول القديمة اتوقفت؛ أنشئ حساب قراءة جديد. المحفوظات القديمة مش بتتنقل.',
      'An older profile is stored in this browser. Its sign-in method is retired; create a new reading profile. Old bookmarks do not transfer.') + '</p>' : '';
  }
  function create(app, ctx) {
    if (draft) {
      app.innerHTML = shell(ctx, T(ctx, 'احفظ كود الدخول', 'Save your sign-in code'),
        T(ctx, 'ده كود طبقة الخاص بالحساب في المتصفح ده.', 'This Tabaqa code is for the profile in this browser.'),
        warn(ctx) + '<div class="acct-box"><code dir="ltr" style="display:block;text-align:left;overflow-wrap:anywhere">' + esc(draft.code) + '</code></div>' +
        '<div class="btnrow"><button class="ghost" id="copyCode" type="button">' + T(ctx, 'انسخ الكود', 'Copy code') + '</button>' +
        '<button class="cta" id="doneCode" type="button">' + T(ctx, 'حفظت الكود', 'I saved the code') + '</button></div>');
      document.getElementById('copyCode').onclick = async () => {
        try { await navigator.clipboard.writeText(draft.code); ctx.toast(T(ctx, 'تم نسخ الكود', 'Code copied')); }
        catch (_) { ctx.toast(T(ctx, 'انسخ الكود يدويًا من الشاشة.', 'Copy the code manually from the screen.')); }
      };
      document.getElementById('doneCode').onclick = () => { draft = null; location.hash = '#/account'; ctx.route(); };
      return;
    }
    if (A().vaultExists()) { location.hash = A().isLoggedIn() ? '#/account' : '#/recover'; return; }
    app.innerHTML = shell(ctx, T(ctx, 'أنشئ حساب قراءة', 'Create a reading profile'),
      T(ctx, 'من غير إيميل. بنولّد كود دخول طويل في متصفحك.', 'No email. Your browser generates a long sign-in code.'),
      warn(ctx) + legacyNotice(ctx) + '<div class="btnrow"><button class="cta" id="genBtn" type="button">' + T(ctx, 'أنشئ حساب', 'Create profile') + '</button></div>' +
      '<p class="err" role="alert" id="createErr"></p>');
    document.getElementById('genBtn').onclick = async (event) => {
      event.target.disabled = true;
      try { draft = await A().create(); create(app, ctx); }
      catch (_) {
        document.getElementById('createErr').textContent = T(ctx, 'تعذّر إنشاء الحساب في المتصفح ده.', 'Could not create the profile in this browser.');
        event.target.disabled = false;
      }
    };
  }
  function recover(app, ctx) {
    app.innerHTML = shell(ctx, T(ctx, 'افتح حساب القراءة', 'Open your reading profile'),
      T(ctx, 'اكتب كود دخول طبقة. التحقق بيحصل في المتصفح.', 'Enter your Tabaqa sign-in code. It is checked in your browser.'),
      warn(ctx) + legacyNotice(ctx) + '<form id="openProfile" autocomplete="off"><label class="field"><span>' + T(ctx, 'كود دخول طبقة', 'Tabaqa sign-in code') + '</span>' +
      '<input id="loginCode" type="password" dir="ltr" autocomplete="off" spellcheck="false" autocapitalize="off"></label>' +
      '<div class="err" id="rerr" role="alert"></div><div class="btnrow"><button class="cta" type="submit">' + T(ctx, 'افتح الحساب', 'Open profile') + '</button>' +
      (A().vaultExists() ? '' : '<a class="ghost" href="#/create">' + T(ctx, 'أنشئ حساب جديد', 'Create a new profile') + '</a>') + '</div></form>');
    document.getElementById('openProfile').onsubmit = async (event) => {
      event.preventDefault();
      const input = document.getElementById('loginCode');
      const value = input.value;
      input.value = '';
      const res = await A().unlock(value);
      if (res.ok) { location.hash = '#/account'; ctx.route(); return; }
      document.getElementById('rerr').textContent = res.error === 'wallet'
        ? T(ctx, 'ده شكل عبارة محفظة. متحطهاش هنا. لو دي عبارة محفظة حقيقية، افتح تطبيق المحفظة الرسمي وراجع فورًا خطوات تأمينها.', 'This looks like a wallet recovery phrase. Do not enter it here. If it belongs to a real wallet, open the official wallet app and follow its security guidance immediately.')
        : res.error === 'empty' ? T(ctx, 'مفيش حساب محفوظ في المتصفح ده.', 'No profile is stored in this browser.')
        : T(ctx, 'الكود مش بيفتح الحساب. استخدم كود طبقة الخاص بالمتصفح ده.', 'The code did not open the profile. Use your Tabaqa code for this browser.');
    };
  }

  /* ---------------- account ---------------- */
  function account(app, ctx) {
    if (!A().isLoggedIn()) {
      const vault = A().vaultAddr();
      app.innerHTML = shell(ctx, T(ctx, 'مفيش حساب مفتوح.', 'No account is open.'),
        T(ctx, 'الحساب اختياري، والقراءة مفتوحة من غيره.', 'The account is optional, and reading works without it.'),
        (vault ? '<div class="acct-box" style="margin-bottom:16px"><div class="kv"><span>' + T(ctx, 'حساب محفوظ هنا', 'Stored here') + '</span><code class="addr">' + esc(label(vault)) + '</code></div><p class="muted">' + T(ctx, 'اكتب كود الدخول لفتحه.', 'Enter your sign-in code to open it.') + '</p></div>' : '') +
        '<div class="btnrow"><a class="cta" href="#/recover">' + T(ctx, 'افتح بكود طبقة', 'Open with Tabaqa code') + '</a><a class="ghost" href="#/create">' + T(ctx, 'أنشئ حساب', 'Create account') + '</a></div>');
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

    app.innerHTML = shell(ctx, T(ctx, 'حسابي', 'My account'), T(ctx, 'ده حساب القراءة في المتصفح ده، من غير اسم ولا إيميل.', 'This reading profile stays in this browser. No name or email.'),
      '<div class="acct-box">' +
        '<div class="kv"><span>' + T(ctx, 'معرّف القراءة', 'Reading profile ID') + '</span><code class="addr">' + esc(label(A().address())) + '</code>' +
          '<button class="ghost sm" id="copyAddr" type="button">' + T(ctx, 'نسخ', 'Copy') + '</button></div>' +
        '<div class="kv"><span>' + T(ctx, 'اتفتح في', 'Created') + '</span><span>' + esc(A().createdAt().slice(0, 10)) + '</span></div>' +
      '</div>' +
      '<h3 class="h3s">' + T(ctx, 'المحفوظات', 'Saved stories') + '</h3>' + rows +
      '<h3 class="h3s">' + T(ctx, 'النشرة الأسبوعية', 'Weekly briefing') + '</h3>' +
      '<label class="check"><input type="checkbox" id="digest"' + (A().digestEnabled() ? ' checked' : '') + '> ' +
        T(ctx, 'سجّل تفضيل الاستلام الأسبوعي (محلي فقط — مفيش إرسال دلوقتي)', 'Record my weekly preference (local only — nothing is sent yet)') + '</label>' +
      '<div class="btnrow" style="margin-top:18px">' +
        '<button class="cta" id="shareBtn" type="button">' + T(ctx, 'عاين الملف العام قبل المشاركة', 'Preview public profile before sharing') + '</button>' +
        '<button class="ghost" id="outBtn" type="button">' + T(ctx, 'اقفل الحساب', 'Sign out') + '</button>' +
      '</div>' +
      '<div id="sharePreview" hidden class="acct-box" style="margin-top:16px"></div>');

    document.getElementById('copyAddr').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(label(A().address())); ctx.toast(T(ctx, 'تم نسخ معرّف القراءة', 'Reading profile ID copied')); } catch (e) {}
    });
    document.getElementById('digest').addEventListener('change', async (e) => { await A().setDigest(e.target.checked); });
    document.getElementById('outBtn').addEventListener('click', () => { A().logout(); location.hash = '#/'; ctx.route(); });
    document.getElementById('shareBtn').onclick = () => {
      const target = document.getElementById('sharePreview');
      const choices = saved.filter(bySlug).map((slug, i) => ({ slug, i, title: bySlug(slug)[L(ctx)][0] }));
      target.hidden = false;
      target.innerHTML = '<h3>' + T(ctx, 'معاينة المشاركة', 'Sharing preview') + '</h3><p>' + T(ctx,
        'أي حد معاه اللينك يقدر يشوف معرّف الحساب وتاريخ إنشائه وأي أخبار تختارها هنا. مفيش أخبار مختارة افتراضيًا. اللينك فيه كمان معرّف تقني وتوقيع للتحقق، مش عنوان محفظة.',
        'Anyone with the link can see your profile ID, creation date and any stories you select here. No stories are selected by default. The link also contains a technical identifier and signature for verification, not a wallet address.') + '</p><code dir="ltr" style="overflow-wrap:anywhere">' + esc(label(A().address())) + '</code><p>' + T(ctx, 'تاريخ الإنشاء: ', 'Created: ') + esc(A().createdAt().slice(0, 10)) + '</p>' +
        choices.map(c => '<label class="check"><input type="checkbox" value="' + c.i + '"> ' + esc(c.title) + '</label>').join('') +
        '<button class="cta" id="copyShare" type="button">' + T(ctx, 'انسخ لينك المشاركة', 'Copy sharing link') + '</button><output id="shareOut" style="overflow-wrap:anywhere"></output>';
      document.getElementById('copyShare').onclick = async () => {
        const selected = Array.from(target.querySelectorAll('input:checked'), input => choices[Number(input.value)].slug);
        const link = await A().shareLink(selected);
        try { await navigator.clipboard.writeText(link); ctx.toast(T(ctx, 'تم نسخ لينك الملف', 'Profile link copied')); }
        catch (_) { document.getElementById('shareOut').textContent = link; }
      };
    };
  }

  /* ---------------- public profile ---------------- */
  async function profile(app, ctx, addr, query) {
    const params = new URLSearchParams(query || '');
    const p = params.get('p'), s = params.get('s');
    let view = '<div class="acct-box"><div class="kv"><span>' + T(ctx, 'معرّف القراءة', 'Reading profile ID') + '</span><code class="addr">' + esc(label(addr)) + '</code></div>' +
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
          view = '<div class="acct-box"><div class="kv"><span>' + T(ctx, 'معرّف القراءة', 'Reading profile ID') + '</span><code class="addr">' + esc(label(addr)) + '</code></div>' +
            '<div class="kv"><span>' + T(ctx, 'اتفتح في', 'Created') + '</span><span>' + esc((payload.c || '').slice(0, 10)) + '</span></div>' +
            '<div class="kv"><span>' + T(ctx, 'التحقق', 'Signature') + '</span><span class="ok">' + T(ctx, 'توقيع صحيح ✓', 'Verified ✓') + '</span></div>' +
            '<h3 class="h3s">' + T(ctx, 'المحفوظات المعلنة', 'Declared saved stories') + '</h3>' +
            (rows || '<p class="muted">' + T(ctx, 'مفيش محفوظات معلنة.', 'No declared saves.') + '</p>') +
            '<p class="muted">' + T(ctx, 'التوقيع بمفتاح الحساب على المحتوى ده بالظبط. أي تعديل في اللينك يخلي التوقيع غلط.',
              'The signature covers exactly this content. Any edit to the link breaks it.') + '</p></div>';
        } else {
          view = '<div class="acct-box"><div class="kv"><span>' + T(ctx, 'معرّف القراءة', 'Reading profile ID') + '</span><code class="addr">' + esc(label(addr)) + '</code></div>' +
            '<p class="err">' + T(ctx, 'التوقيع مش صحيح. الملف ده مش صادر من الحساب أو اتعدّل.', 'The signature is not valid. This profile was not issued by the account, or was edited.') + '</p></div>';
        }
      } catch (e) {
        view = '<div class="acct-box"><p class="err">' + T(ctx, 'لينك الملف تالف.', 'This profile link is malformed.') + '</p></div>';
      }
    }
    app.innerHTML = shell(ctx, T(ctx, 'ملف عام', 'Public profile'), T(ctx, 'بمعرّف قراءة، من غير اسم ولا إيميل.', 'A reading profile ID, without a name or email.'), view);
  }

  window.AV = { create, recover, account, profile, reset: () => { draft = null; } };
})();
