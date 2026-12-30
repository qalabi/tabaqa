# Tabaqa — weekly refresh procedure

Every week, one batch. Nothing publishes unless every link checks out.

1. **Collect** 8–12 new stories from the last 7 days, from original sources only
   (CoinDesk, The Block, Cointelegraph, Decrypt, Bankless, Bitcoin Optech, Reuters,
   project foundations, central banks). Skip price stories, forecasts, commentary,
   press releases and sponsored content.
2. **Verify each link** with `web_fetch`: the page must load, the headline must match
   the claim, and the publication date must be visible. If any of the three fails,
   the story does not go in.
3. **Write** the summary in our own words: 2–4 sentences, facts only, no advice,
   no price talk, no promotion, no referral links, no personal data.
4. **Update** `data.js`: new stories first, refresh `updated`,
   `window`, and the weekly editorial (`weekly.ar`, `weekly.en`).
5. **Regenerate** `feed.xml` from `data.js` (34+ items, same order).
6. **Publish** `data.js` + `feed.xml` through the GitHub contents API, bump the
   `?v=` query on the script tags in `index.html`, then confirm the live page
   returns 200 and shows the new date.
7. **Screenshot** the live page (desktop + mobile) and keep it with the batch.

**الأرشيف ما بيتمسحش — النافذة بتتوسّع، والعدد بيكبر.** (قرار ٣٠/١٢/٢٠٢٦: «٤٥ كحد أقصى»
كان تقديرًا إداريًا مش قاعدة، وقاعدة «ما تحذف أي حاجة» أقوى منه.)

Rules that never change: original source open, date visible, no buy/sell advice,
no price forecasts, no coin or platform promotion, no referral links, no user data,
no images taken from other sites (all artwork is our own CSS/SVG).

## ده شغل متكرر، مش مرة واحدة

النشرة بتتحدّث **كل أسبوع**، ولو الصفحة عدّت أسبوعين من غير نشرة يبقى فيه خلل لازم يتقال
لصاحب الموقع في نفس اليوم. آخر تحديث مكتوب في `data.js` (`updated`) هو الحكم، مش ذاكرة حد.
المراجعة الأسبوعية: قارن `updated` بتاريخ النهاردة؛ لو الفرق أكبر من ٧ أيام، اشتغل على
الأسبوع الناقص فورًا. (آخر مرة وقفت: ١٨/١٢/٢٠٢٦، والنشرة رجعت بعد ١٢ يوم.)
