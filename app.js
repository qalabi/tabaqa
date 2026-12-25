(function () {
  const D = window.TABAQA;
  const STORIES = D.stories.slice();
  const TOPICS = [
    { id: 'ethereum', ar: 'إيثيريوم', en: 'Ethereum' },
    { id: 'bitcoin', ar: 'بيتكوين', en: 'Bitcoin' },
    { id: 'solana', ar: 'سولانا', en: 'Solana' },
    { id: 'regulation', ar: 'تنظيم', en: 'Regulation' },
    { id: 'payments', ar: 'مدفوعات', en: 'Payments' },
    { id: 'security', ar: 'أمن', en: 'Security' },
    { id: 'zk', ar: 'تشفير وإثباتات', en: 'Cryptography' },
    { id: 'defi', ar: 'تمويل لامركزي', en: 'DeFi' }
  ];
  const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  let lang = 'ar', theme = 'light', topic = 'all', q = '';
  try { const s = localStorage.getItem('tabaqa-lang'); if (s === 'en' || s === 'ar') lang = s; } catch (e) {}
  if (lang === 'ar') { try { const d = document.documentElement.getAttribute('lang'); if (d === 'en') lang = 'en'; } catch (e) {} }
  try { const t = localStorage.getItem('tabaqa-theme'); if (t === 'dark' || t === 'light') theme = t; } catch (e) {}
  if (!localStorage.getItem('tabaqa-theme') && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) theme = 'dark';

  const app = document.getElementById('app');
  const $ = (s) => document.querySelector(s);
  const ar = () => lang === 'ar';
  const pad = (n) => (n < 10 ? '0' + n : '' + n);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const toArNum = (s) => String(s).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

  function topicLabel(id) {
    const t = TOPICS.find((x) => x.id === id);
    return t ? t[lang] : id;
  }
  function fmtDate(iso, long) {
    const [y, m, d] = iso.split('-').map(Number);
    if (ar()) return (long ? toArNum(d) + ' ' + MONTHS_AR[m - 1] + ' ' + toArNum(y) : toArNum(d) + ' ' + MONTHS_AR[m - 1]);
    return long ? d + ' ' + MONTHS_EN[m - 1] + ' ' + y : d + ' ' + MONTHS_EN[m - 1];
  }
  function readTime(body) {
    const words = body.trim().split(/\s+/).length;
    const mins = Math.max(1, Math.round(words / 180));
    if (ar()) return mins === 1 ? 'قراءة دقيقة' : 'قراءة ' + toArNum(mins) + ' دقائق';
    return mins + ' min read';
  }
  function mono(src) {
    const clean = src.replace(/\.(com|co|news|org|fi|it)$/i, '');
    const parts = clean.split(/[\s.]+/).filter(Boolean);
    const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : clean.slice(0, 2);
    return letters.toUpperCase();
  }
  function hue(src) {
    let h = 0;
    for (let i = 0; i < src.length; i++) h = (h * 31 + src.charCodeAt(i)) % 360;
    return h;
  }
  function srcBadge(s, small) {
    return '<a class="srcbadge" href="' + esc(s.u) + '" target="_blank" rel="noopener noreferrer">' +
      '<span class="mono" style="background:hsl(' + hue(s.src) + ',58%,42%)">' + esc(mono(s.src)) + '</span>' +
      '<span class="nm">' + esc(s.src) + '</span></a>';
  }
  function tagOf(id) { return '<span class="tag" data-t="' + id + '">' + topicLabel(id) + '</span>'; }

  function card(s) {
    const title = s[lang][0], body = s[lang][1];
    return '<article class="card">' +
      '<div class="card-top">' + tagOf(s.t) + '<span class="date">' + fmtDate(s.d) + '</span></div>' +
      '<h3><a href="#/story/' + s.s + '">' + esc(title) + '</a></h3>' +
      '<p>' + esc(body) + '</p>' +
      '<div class="card-foot">' + srcBadge(s) +
        '<span class="rt">' + readTime(body) + '</span>' +
        '<button class="save" type="button" data-save="' + s.s + '" aria-pressed="' + (window.ACCT && window.ACCT.isSaved(s.s)) + '" aria-label="' + (ar() ? 'حفظ الخبر' : 'Save story') + '">' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/></svg></button>' +
        '<button class="share" type="button" data-share="' + s.s + '" aria-label="' + (ar() ? 'نسخ لينك الخبر' : 'Copy link') + '">' +
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M12 3v12"/><path d="m7 8 5-5 5 5"/></svg>' +
        '</button></div></article>';
  }

  function match(s) {
    if (topic !== 'all' && s.t !== topic) return false;
    if (!q) return true;
    const hay = (s.ar[0] + ' ' + s.ar[1] + ' ' + s.en[0] + ' ' + s.en[1] + ' ' + s.src + ' ' + s.t).toLowerCase();
    return hay.indexOf(q.toLowerCase()) > -1;
  }

  function heroBlock() {
    const lead = STORIES.find((s) => s.lead) || STORIES[0];
    const aside = STORIES.filter((s) => s !== lead).slice(0, 3);
    window.__aside = aside.map((s) => s.s);
    const total = STORIES.length;
    const html =
      '<div class="hero"><div class="wrap">' +
        '<div class="kicker"><span class="dot"></span>' + (ar() ? 'أخبار الويب ٣ — بمصادرها' : 'Web3 news — with sources') + '</div>' +
        '<h1>' + (ar() ? 'الخبر قصير، والمصدر مفتوح، والتاريخ ظاهر.' : 'Short news, open sources, visible dates.') + '</h1>' +
        '<p class="lede">' + (ar()
          ? 'أخبار الويب ٣ خلال شهر كامل، مقسّمة بموضوعها: عنوان، وملخص في ثلاثة إلى خمسة أسطر، ولينك يفتح الخبر في مصدره الأصلي. لا تسجيل، ولا إعلانات، ولا توصيات، ولا أسعار متوقعة.'
          : 'A full month of Web3 news, organised by topic: a headline, a three-to-five-line summary, and a link that opens the story at its original source. No sign-up, no ads, no recommendations, no price forecasts.') + '</p>' +
        '<div class="meta">' +
          '<span><b>' + (ar() ? toArNum(total) : total) + '</b> ' + (ar() ? 'خبرًا' : 'stories') + '</span>' +
          '<span>' + (ar() ? 'آخر تحديث' : 'Updated') + ': <b>' + fmtDate(D.updated, true) + '</b></span>' +
          '<span>' + (ar() ? 'نافذة التغطية' : 'Coverage') + ': ' + fmtDate(D.window.from, true) + ' — ' + fmtDate(D.window.to, true) + '</span>' +
        '</div>' +
      '</div></div>' +
      '<div class="wrap lead-wrap"><div class="lead">' +
        '<div class="lead-main">' +
          '<div class="card-top">' + tagOf(lead.t) + '<span class="date">' + fmtDate(lead.d, true) + '</span></div>' +
          '<h2><a href="#/story/' + lead.s + '" style="text-decoration:none">' + esc(lead[lang][0]) + '</a></h2>' +
          '<p>' + esc(lead[lang][1]) + '</p>' +
          '<div class="card-foot">' + srcBadge(lead) + '<span class="rt">' + readTime(lead[lang][1]) + '</span>' +
          '<button class="share" type="button" data-share="' + lead.s + '" aria-label="copy"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M12 3v12"/><path d="m7 8 5-5 5 5"/></svg></button>' +
          '</div></div>' +
        '<div class="lead-aside">' +
          '<div class="tiny" style="font-size:12px;color:var(--muted);font-weight:600">' + (ar() ? 'أيضًا هذا الأسبوع' : 'Also this week') + '</div>' +
          aside.map((s) => '<a class="aside-item" href="#/story/' + s.s + '">' + tagOf(s.t) +
            '<h3>' + esc(s[lang][0]) + '</h3><span class="tiny">' + esc(s.src) + ' · ' + fmtDate(s.d) + '</span></a>').join('') +
        '</div></div></div>';
    return html;
  }

  function filtersBar() {
    const chips = [{ id: 'all', ar: 'الكل', en: 'All' }].concat(TOPICS).map((t) =>
      '<button class="chip" type="button" data-topic="' + t.id + '" aria-pressed="' + (topic === t.id) + '">' + t[lang] + '</button>').join('');
    return '<div class="wrap"><div class="bar"><div class="chips">' + chips + '</div>' +
      '<span class="count" id="count"></span></div></div>';
  }

  function gridBlock() {
    const lead = STORIES.find((s) => s.lead) || STORIES[0];
    const skip = (window.__aside || []).concat([lead.s]);
    const list = STORIES.filter((s) => skip.indexOf(s.s) === -1).filter(match);
    return '<div class="wrap"><div class="grid" id="grid">' +
      (list.length ? list.map(card).join('') : '<p class="empty">' + (ar() ? 'مفيش نتائج مطابقة. جرّب كلمة تانية أو «الكل».' : 'No matches. Try another word or “All”.') + '</p>') +
      '</div></div>';
  }

  function weeklyBlock() {
    const w = D.weekly[lang];
    return '<section class="block" id="weekly"><div class="wrap">' +
      '<h2>' + (ar() ? 'نشرة الأسبوع' : 'The week, edited') + '</h2>' +
      '<p class="sub">' + (ar() ? 'قراءة تحريرية واحدة لما حدث، مكتوبة بكلماتنا ومربوطة بالأخبار اللي فوق.' : 'One edited read of what happened, written in our words and tied to the stories above.') + '</p>' +
      '<div class="weekly"><div class="tagline">' + (ar() ? 'تحرير طبقة · ' : 'Tabaqa editorial · ') + fmtDate(D.window.to, true) + '</div>' +
      '<h3>' + esc(w.title) + '</h3>' + w.paras.map((p) => '<p>' + esc(p) + '</p>').join('') +
      '<div class="sign">' + (ar() ? 'النشرة المكتوبة تُنشر كل أسبوع بنفس القواعد: مصدر أصلي، تاريخ ظاهر، ولا توصية.' : 'This written briefing is published weekly under the same rules: original source, visible date, no recommendations.') + '</div>' +
      '</div></div></section>';
  }

  function newsletterBlock() {
    return '<section class="block" style="padding-top:0"><div class="wrap"><div class="news-panel">' +
      '<div><h2>' + (ar() ? 'نشرة طبقة' : 'The Tabaqa newsletter') + '</h2><p>' + (ar()
        ? 'أسبوعيًا: الأخبار اللي فوق في رسالة واحدة، بنفس القواعد. الاشتراك لسه مش مفتوح.'
        : 'Weekly: the stories above in one message, under the same rules. Subscriptions are not open yet.') + '</p></div>' +
      '<div><form class="news-form" id="newsForm" novalidate>' +
        '<input type="email" id="newsEmail" autocomplete="off" placeholder="' + (ar() ? 'بريدك الإلكتروني' : 'Your email') + '" aria-label="Email">' +
        '<button type="submit">' + (ar() ? 'اشترك' : 'Subscribe') + '</button></form>' +
        '<div class="news-note" id="newsNote" role="status"></div></div>' +
      '</div></div></section>';
  }

  function rulesBlock() {
    const rules = ar() ? [
      ['مفيش توصية', 'لا شراء ولا بيع ولا «فرصة». الصفحة تنقل ما حدث، والقرار قرار القارئ.'],
      ['مفيش أسعار متوقعة', 'لا توقعات أسعار، ولا ترويج لعملة أو منصة، ولا روابط إحالة.'],
      ['كل خبر بمصدره', 'لينك للأصل وتاريخ نشر ظاهر. لو المصدر ما افتحش أو التاريخ ما اتأكدش، الخبر ما ينشرش.']
    ] : [
      ['No recommendations', 'No buy, no sell, no “opportunity”. The page reports what happened; the decision stays with the reader.'],
      ['No price forecasts', 'No price predictions, no promotion of a coin or platform, no referral links.'],
      ['Every story sourced', 'A link to the original and a visible publication date. If the source does not open or the date cannot be confirmed, the story does not go up.']
    ];
    return rules.map((r, i) => '<div class="rule"><div class="n">' + pad(i + 1) + '</div><strong>' + r[0] + '</strong><span>' + r[1] + '</span></div>').join('');
  }

  function viewHome() {
    app.innerHTML = heroBlock() + filtersBar() + gridBlock() + weeklyBlock() + newsletterBlock();
    wire();
    updateCount();
  }

  function viewTopics() {
    const rows = TOPICS.map((t) => {
      const items = STORIES.filter((s) => s.t === t.id);
      const latest = items[0];
      return '<a class="aside-item" href="#/topic/' + t.id + '" style="display:block;padding:18px 0">' +
        '<div style="display:flex;gap:10px;align-items:center;margin-bottom:6px">' + tagOf(t.id) +
        '<span class="tiny" style="font-size:12px;color:var(--muted)">' + (ar() ? toArNum(items.length) + ' خبرًا' : items.length + ' stories') + '</span></div>' +
        '<h3 style="margin:0 0 4px">' + esc(latest ? latest[lang][0] : '') + '</h3>' +
        '<span class="tiny">' + (latest ? esc(latest.src) + ' · ' + fmtDate(latest.d) : '') + '</span></a>';
    }).join('');
    app.innerHTML = '<div class="hero"><div class="wrap"><div class="kicker"><span class="dot"></span>' +
      (ar() ? 'المواضيع' : 'Topics') + '</div><h1>' + (ar() ? 'ثمانية مواضيع، شهر واحد.' : 'Eight topics, one month.') + '</h1>' +
      '<p class="lede">' + (ar() ? 'كل موضوع وله صفحته، وأحدث خبر فيه ظاهر تحته.' : 'Every topic has its own page, with its latest story underneath.') + '</p></div></div>' +
      '<div class="wrap" style="max-width:820px">' + rows + '</div>';
    wire();
  }

  function viewTopic(id) {
    const items = STORIES.filter((s) => s.t === id);
    app.innerHTML = '<div class="hero"><div class="wrap"><div class="kicker"><span class="dot"></span>' + topicLabel(id) + '</div>' +
      '<h1>' + topicLabel(id) + '</h1><p class="lede">' + (ar() ? toArNum(items.length) + ' خبرًا في هذا الموضوع خلال شهر.' : items.length + ' stories in this topic over the past month.') + '</p>' +
      '<a class="back" href="#/">' + (ar() ? '→ كل الأخبار' : '→ All news') + '</a></div></div>' +
      '<div class="wrap"><div class="grid">' + items.map(card).join('') + '</div></div>';
    wire();
  }

  function viewStory(slug) {
    const s = STORIES.find((x) => x.s === slug);
    if (!s) { location.hash = '#/'; return; }
    const rel = STORIES.filter((x) => x.t === s.t && x !== s).slice(0, 3);
    app.innerHTML = '<div class="wrap"><div class="story">' +
      '<a class="back" href="#/">' + (ar() ? '→ كل الأخبار' : '→ All news') + '</a>' +
      '<div class="card-top">' + tagOf(s.t) + '<span class="date">' + fmtDate(s.d, true) + '</span>' +
      '<span class="rt" style="margin-inline-start:auto">' + readTime(s[lang][1]) + '</span></div>' +
      '<h1>' + esc(s[lang][0]) + '</h1>' +
      '<div class="card-foot" style="border-top:0;padding-top:0">' + srcBadge(s) +
      '<button class="share" type="button" data-share="' + s.s + '" aria-label="copy"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M12 3v12"/><path d="m7 8 5-5 5 5"/></svg></button></div>' +
      '<div class="body">' + esc(s[lang][1]) + '</div>' +
      '<a class="cta" href="' + esc(s.u) + '" target="_blank" rel="noopener noreferrer">' +
      (ar() ? 'افتح الخبر في المصدر الأصلي ↗' : 'Open the original at source ↗') + '</a>' +
      '<p style="font-size:13px;color:var(--muted);margin-top:14px">' + (ar()
        ? 'الملخص بكلماتنا. التفاصيل والاقتباسات الكاملة في المصدر: ' + esc(s.src) + ' — ' + fmtDate(s.d, true) + '.'
        : 'Summary in our own words. Full detail and quotes at the source: ' + esc(s.src) + ' — ' + fmtDate(s.d, true) + '.') + '</p>' +
      '</div>' +
      (rel.length ? '<h2 style="font-size:24px;margin:10px 0 4px">' + (ar() ? 'من نفس الموضوع' : 'More on this topic') + '</h2><div class="related">' + rel.map(card).join('') + '</div>' : '') +
      '</div>';
    wire();
  }

  function viewAbout() {
    app.innerHTML = '<div class="hero"><div class="wrap"><div class="kicker"><span class="dot"></span>' + (ar() ? 'قواعد النشر' : 'Editorial rules') + '</div>' +
      '<h1>' + (ar() ? 'القواعد مش شعار، هي شرط النشر.' : 'These rules are not a slogan. They are the condition for publishing.') + '</h1>' +
      '<p class="lede">' + (ar() ? 'أي خبر ما ينطبقش عليه الشرط ما ينشرش، ولو كان مهم.' : 'A story that breaks them does not go up, however big it is.') + '</p></div></div>' +
      '<section class="block"><div class="wrap"><div class="rules">' + rulesBlock() + '</div>' +
      '<div class="weekly" style="margin-top:24px"><h3 style="font-size:22px">' + (ar() ? 'إزاي بنختار الأخبار' : 'How we pick stories') + '</h3>' +
      '<p>' + (ar()
        ? 'بنقرأ المصادر الأصلية كل أسبوع، ونختار الأخبار اللي فيها تغيير فعلي: ترقية شبكة، قاعدة جديدة، حادثة أمنية، إطلاق أداة أو معيار. بنستبعد أخبار الأسعار والتوقعات والتعليقات، وأي محتوى مدفوع أو «بيان صحفي».'
        : 'We read the original sources each week and pick stories that carry an actual change: a network upgrade, a new rule, a security incident, a shipped tool or standard. We leave out price stories, forecasts and commentary, and any paid or press-release content.') + '</p>' +
      '<p>' + (ar()
        ? 'قبل النشر، كل لينك بيتفتح ويتأكد إنه شغال وإن تاريخه مطابق. الملخص بنكتبه بكلماتنا، ومفيش نقل حرفي طويل من المصدر.'
        : 'Before publishing, every link is opened and checked for a working page and a matching date. Summaries are written in our words, with no long verbatim copying from the source.') + '</p>' +
      '<div class="sign">' + (ar()
        ? 'الصفحة ما بتجمعش بيانات: مفيش حسابات، ولا تحليلات، ولا كوكيز تتبّع، ولا إعلانات. النشرة المكتوبة جزء من الصفحة، والاشتراك البريدي لسه مش مفتوح.'
        : 'The page collects no data: no accounts, no analytics, no tracking cookies, no ads. The written briefing is part of the page; email subscriptions are not open yet.') + '</div>' +
      '</div></div></section>';
    wire();
  }

  function viewWeekly() {
    app.innerHTML = '<div class="hero"><div class="wrap"><div class="kicker"><span class="dot"></span>' + (ar() ? 'نشرة الأسبوع' : 'Weekly briefing') + '</div>' +
      '<h1>' + (ar() ? 'قراءة واحدة لما حدث.' : 'One read of what happened.') + '</h1></div></div>' +
      weeklyBlock() + newsletterBlock();
    wire();
  }

  function updateCount() {
    const el = $('#count');
    if (!el) return;
    const lead = STORIES.find((s) => s.lead) || STORIES[0];
    const skip = (window.__aside || []).concat([lead.s]);
    const n = STORIES.filter((s) => skip.indexOf(s.s) === -1).filter(match).length;
    el.textContent = ar() ? toArNum(n) + ' خبرًا' : n + ' stories';
  }

  const ctx = () => ({ route, toast, getLang: () => lang });
  function route() {
    const raw = location.hash.replace(/^#\/?/, '');
    const qs = raw.indexOf('?') > -1 ? raw.slice(raw.indexOf('?') + 1) : '';
    const h = raw.indexOf('?') > -1 ? raw.slice(0, raw.indexOf('?')) : raw;
    const parts = h.split('/').filter(Boolean);
    document.querySelectorAll('nav.main a').forEach((a) => a.removeAttribute('aria-current'));
    if (!parts.length) { setNav('home'); viewHome(); }
    else if (parts[0] === 'topics') { setNav('topics'); viewTopics(); }
    else if (parts[0] === 'topic' && parts[1]) { setNav('topics'); viewTopic(parts[1]); }
    else if (parts[0] === 'story' && parts[1]) { setNav('home'); viewStory(parts[1]); }
    else if (parts[0] === 'weekly') { setNav('weekly'); viewWeekly(); }
    else if (parts[0] === 'about') { setNav('about'); viewAbout(); }
    else if (parts[0] === 'create') { setNav(''); window.AV.create(app, ctx()); }
    else if (parts[0] === 'recover') { setNav(''); window.AV.recover(app, ctx()); }
    else if (parts[0] === 'account') { setNav(''); window.AV.account(app, ctx()); }
    else if (parts[0] === 'u' && parts[1]) { setNav(''); window.AV.profile(app, ctx(), parts[1], qs); }
    else { setNav('home'); viewHome(); }
    window.scrollTo(0, 0);
  }
  function setNav(k) { const a = document.querySelector('nav.main a[data-nav="' + k + '"]'); if (a) a.setAttribute('aria-current', 'page'); }

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('on'), 2200);
  }

  function wire() {
    app.querySelectorAll('[data-topic]').forEach((b) => {
      b.addEventListener('click', () => { topic = b.getAttribute('data-topic'); route(); });
    });
    app.querySelectorAll('[data-save]').forEach((b) => {
      b.addEventListener('click', async () => {
        if (!window.ACCT || !window.ACCT.isLoggedIn()) { location.hash = '#/create'; return; }
        const on = await window.ACCT.toggleSave(b.getAttribute('data-save'));
        b.setAttribute('aria-pressed', String(on));
        toast(ar() ? (on ? 'اتحفظ في حسابك' : 'اتشال من المحفوظات') : (on ? 'Saved to your account' : 'Removed from saves'));
      });
    });
    app.querySelectorAll('[data-share]').forEach((b) => {
      b.addEventListener('click', async () => {
        const url = location.origin + location.pathname + '#/story/' + b.getAttribute('data-share');
        try {
          if (navigator.share) { await navigator.share({ url }); return; }
          await navigator.clipboard.writeText(url);
          toast(ar() ? 'تم نسخ لينك الخبر' : 'Story link copied');
        } catch (e) {
          toast(url);
        }
      });
    });
    const form = $('#newsForm');
    if (form) form.addEventListener('submit', (e) => {
      e.preventDefault();
      const note = $('#newsNote');
      note.textContent = ar()
        ? 'النشرة لسه مش مفتوحة. مفيش إيميلات بتتجمع ومفيش رسايل بتتبعت دلوقتي.'
        : 'The newsletter is not open yet. No emails are collected and nothing is sent for now.';
      note.classList.add('on');
    });
  }

  function applyStatic() {
    document.documentElement.lang = lang;
    document.documentElement.dir = ar() ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-ar]').forEach((el) => { el.textContent = el.getAttribute('data-' + lang); });
    $('#langBtn').textContent = ar() ? 'English' : 'العربية';
    $('#q').placeholder = ar() ? 'ابحث في الأخبار' : 'Search stories';
    $('#q').setAttribute('aria-label', ar() ? 'ابحث في الأخبار' : 'Search stories');
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
    $('#themeBtn').setAttribute('aria-pressed', theme === 'dark');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0B0F1A' : '#FBFAF7');
  }

  function injectList() {
    const ld = {
      '@context': 'https://schema.org', '@type': 'ItemList',
      itemListElement: STORIES.map((s, i) => ({
        '@type': 'ListItem', position: i + 1,
        item: {
          '@type': 'NewsArticle',
          headline: s.en[0],
          alternativeHeadline: s.ar[0],
          datePublished: s.d,
          inLanguage: ['ar', 'en'],
          url: 'https://qalabi.github.io/tabaqa/#/story/' + s.s,
          isBasedOn: s.u,
          publisher: { '@type': 'Organization', name: s.src }
        }
      }))
    };
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.textContent = JSON.stringify(ld);
    document.head.appendChild(el);
  }

  $('#langBtn').addEventListener('click', () => {
    lang = ar() ? 'en' : 'ar';
    try { localStorage.setItem('tabaqa-lang', lang); } catch (e) {}
    applyStatic(); route();
  });
  $('#themeBtn').addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('tabaqa-theme', theme); } catch (e) {}
    applyTheme();
  });
  $('#searchToggle').addEventListener('click', () => {
    const box = $('#searchBox');
    box.classList.toggle('open');
    $('#searchToggle').setAttribute('aria-pressed', box.classList.contains('open'));
    if (box.classList.contains('open')) $('#q').focus();
  });
  $('#q').addEventListener('input', (e) => {
    q = e.target.value.trim();
    if (!/^#\/?$/.test(location.hash || '#/')) { location.hash = '#/'; return; }
    viewHome();
  });
  window.addEventListener('hashchange', route);

  const acctBtn = $('#acctBtn');
  if (acctBtn) acctBtn.addEventListener('click', () => {
    location.hash = (window.ACCT && window.ACCT.isLoggedIn()) ? '#/account' : '#/create';
  });
  applyStatic(); applyTheme(); injectList(); route();
})();
