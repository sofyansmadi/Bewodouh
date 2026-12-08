/* بوضوح — استبيان المطابقة (عربي/إنجليزي). الإجابات تبقى في المتصفح فقط: لا تُحفظ ولا تُرسل. */
(function () {
  const root = document.getElementById('mq');
  const esc = BW.esc;
  const EN = document.documentElement.lang === 'en';
  const t = (ar, en) => (EN ? en : ar);
  const yearsTxt = (n) => EN ? n + (n === 1 ? ' year' : ' years') + ' of experience'
    : 'خبرة ' + (n === 1 ? 'سنة' : n === 2 ? 'سنتين' : n <= 10 ? n + ' سنوات' : n + ' سنة');
  const norm = (s) => String(s || '').toLowerCase().replace(/[ً-ٰٟ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const TOPICS = {
    anxiety: [t('قلق وهلع', 'Anxiety'), /قلق|هلع|anxiety|panic/],
    mood: [t('حزن واكتئاب', 'Low mood'), /اكتئاب|مزاج|depress|mood/],
    stress: [t('ضغوط وإرهاق', 'Stress'), /ضغوط|ضغط نفس|توتر|احتراق|stress|burnout/],
    relations: [t('علاقات وزواج', 'Relationships'), /علاق|زواج|زوجي|اسري|اسره|الاسر|marital|relationship|family|couple/],
    trauma: [t('صدمة أو فقد', 'Trauma or loss'), /صدم|trauma|ptsd/],
    esteem: [t('ثقة بالنفس', 'Self-esteem'), /تقدير الذات|ثقه بالنفس|الثقه|self.?esteem|confidence/],
    emotion: [t('غضب ومشاعر', 'Anger and emotions'), /تنظيم المشاعر|تنظيم الانفعال|الغضب|emotion|anger/],
    ocd: [t('وسواس', 'OCD'), /وسواس|obsess|\bocd\b/],
    addiction: [t('الإدمان', 'Addiction'), /ادمان|addict|substance/],
    growth: [t('تطوير ذات', 'Personal growth'), /تطوير|اهداف|كوتش|مدرب|مهارات الحياه|coach|growth|life skills/]
  };
  const DIALECTS = [
    ['jo', t('أردنية أو فلسطينية', 'Jordanian or Palestinian'), ['jo', 'ps']],
    ['sham', t('شامية (سورية، لبنانية)', 'Levantine (Syrian, Lebanese)'), ['sy', 'lb']],
    ['eg', t('مصرية', 'Egyptian'), ['eg']],
    ['gulf', t('خليجية', 'Gulf'), ['sa', 'ae', 'kw', 'bh', 'om', 'qa']],
    ['magh', t('مغاربية', 'North African'), ['tn', 'dz', 'ma', 'ly']],
    ['any', t('لا يهمّني', 'No preference'), []]];

  const A = { gender: null, topics: [], dialect: null };
  const STEPS = [
    { key: 'gender', q: t('مين بترتاح تحكي معه؟', 'Who would you like to talk to?'), opts: [['f', t('امرأة', 'A woman')], ['m', t('رجل', 'A man')], ['any', t('لا فرق', 'No preference')]] },
    { key: 'topics', q: t('على ماذا تودّ العمل؟', 'What would you like help with?'), sub: t('اختر حتى ثلاثة', 'Choose up to three'), multi: 3, grid: true, opts: Object.entries(TOPICS).map(([k, v]) => [k, v[0]]) },
    { key: 'dialect', q: t('أي لهجة تفضّل؟', 'Which dialect do you prefer?'), grid: true, opts: DIALECTS.map(d => [d[0], d[1]]) }
  ];
  // سطر ثابت بدل شاشتي العمر والسلامة
  const NOTE = `<p class="mq-note">${t('خدمتنا للبالغين 18+. في خطر الآن؟ اتصل بالطوارئ فوراً (الأردن 911).', 'For adults 18+. In danger right now? Call emergency services (Jordan: 911).')}</p>`;
  const anyHref = () => { const promo = new URLSearchParams(location.search).get('promo'); return t('/sales-page/?', '/en/sales-page/?') + new URLSearchParams(Object.assign({ quick: '1', package: 'استشارة سريعة' }, promo ? { promo } : {})); };
  const popup = () => root.querySelectorAll('.mq-book').forEach(a => a.onclick = (e) => { e.preventDefault(); BW.openBooking(a.getAttribute('href')); });

  // النوع (أخصائي/مدرّب) والجنس يُقرآن من قاعدة البيانات مع الفريق والمواعيد
  const loadExtra = async () => {
    const { data, error } = await supabaseClient.from('specialists').select('id,kind,gender').eq('is_published', true);
    if (error) throw error;
    return new Map(data.map(r => [r.id, r]));
  };
  const loadAll = () => Promise.all([BW.loadTeam(), BW.loadAvailability(), loadExtra()]);
  let data = loadAll(); data.catch(() => {});
  let i = 0;
  const focusTop = () => { const h = root.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); const y = h.getBoundingClientRect().top; if (y < 0 || y > innerHeight * .6) h.scrollIntoView({ block: 'center' }); } };

  function render(focus) {
    const s = STEPS[i];
    root.innerHTML = `<div class="mq-top">${i ? `<button type="button" class="mq-back">${t('رجوع', 'Back')}</button>` : '<span></span>'}<span>${t(`${i + 1} من ${STEPS.length}`, `${i + 1} of ${STEPS.length}`)}</span></div>
      <div class="mq-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${STEPS.length}" aria-valuenow="${i}"><i style="width:${(i + 1) / STEPS.length * 100}%"></i></div>
      <h2>${s.q}</h2>${s.sub ? `<p class="sub">${s.sub}</p>` : ''}
      <div class="${s.grid ? 'mq-grid' : ''}">${s.opts.map(([v, label]) => `<button type="button" class="mq-opt" data-v="${v}" aria-pressed="${s.multi ? A[s.key].includes(v) : A[s.key] === v}">${label}</button>`).join('')}</div>
      ${s.multi ? `<button type="button" class="mq-next" ${A[s.key].length ? '' : 'disabled'}>${t('التالي', 'Next')}</button>` : ''}
      <p class="mq-self"><a class="mq-book" href="${esc(anyHref())}">${t('أو اختر الموعد مباشرة', 'Or just pick a time')}</a></p>${NOTE}`;
    const back = root.querySelector('.mq-back'); if (back) back.onclick = () => { i--; render(true); };
    root.querySelectorAll('.mq-opt').forEach(b => b.onclick = () => {
      const v = b.dataset.v;
      if (s.multi) {
        const l = A[s.key], at = l.indexOf(v);
        if (at >= 0) l.splice(at, 1); else if (l.length < s.multi) l.push(v);
        b.setAttribute('aria-pressed', l.includes(v)); root.querySelector('.mq-next').disabled = !l.length; return;
      }
      A[s.key] = v; next();
    });
    const n = root.querySelector('.mq-next'); if (n) n.onclick = next;
    popup();
    if (focus) focusTop();
  }
  function next() { i++; if (i < STEPS.length) render(true); else results(); }

  function match(team, avail, extra) {
    const topics = A.topics;
    const growthOnly = topics.length === 1 && topics[0] === 'growth';
    const wanted = (DIALECTS.find(d => d[0] === A.dialect) || [])[2] || [];
    return team.map(sp => {
      const x = extra.get(sp.id) || {};
      const coach = x.kind === 'coach';
      // المشكلات النفسية تُوجَّه للأخصائيين فقط؛ تطوير الذات يشمل المدرّبين
      if (growthOnly ? !x.kind : x.kind !== 'specialist') return null;
      if (A.gender !== 'any' && x.gender !== A.gender) return null;
      const text = norm([sp.specialty, sp.short_bio, sp.bio, sp.specialty_en, sp.short_bio_en, sp.bio_en].join(' '));
      const hits = topics.filter(k => TOPICS[k][1].test(text) || (k === 'growth' && coach));
      const slots = avail[sp.id];
      if (!hits.length || !slots) return null;
      const near = wanted.includes(sp.country_code);
      const soon = (new Date(slots[0]) - Date.now()) < 72 * 3600e3;
      // عشوائية صغيرة حتى لا يظهر الأشخاص أنفسهم دائماً
      return { sp, coach, hits, slots, near, score: hits.length * 10 + (near ? 8 : 0) + (soon ? 3 : 0) + Math.min(sp.years_experience || 0, 10) * .3 + Math.random() * 3 };
    }).filter(Boolean).sort((a, b) => b.score - a.score);
  }

  async function results() {
    root.innerHTML = `<p class="sub">${t('جارٍ البحث عن المناسبين لك...', 'Finding your matches...')}</p>`;
    const teamHref = t('/team/', '/en/team/');
    let team, avail, extra;
    try { [team, avail, extra] = await data; } catch (e) {
      console.error(e); data = loadAll(); data.catch(() => {});
      root.innerHTML = `<p>${t('تعذّر تحميل الفريق.', 'We could not load the team.')} <button type="button" class="mq-back">${t('إعادة المحاولة', 'Try again')}</button> · <a href="${teamHref}"><u>${t('تصفّح الفريق', 'Browse the team')}</u></a></p>`;
      root.querySelector('.mq-back').onclick = results; return;
    }
    const top = match(team, avail, extra).slice(0, 5);
    const promo = new URLSearchParams(location.search).get('promo');
    const book = (sp, name) => t('/sales-page/?', '/en/sales-page/?') + new URLSearchParams(Object.assign({ specialist: sp.full_name, package: 'استشارة سريعة' }, EN ? { label: name } : {}, promo ? { promo } : {}));
    root.innerHTML = `<div class="mq-top"><button type="button" class="mq-back">${t('تعديل', 'Change')}</button><span></span></div>
      <h2>${top.length ? t('اختر المختص', 'Choose your specialist') : t('لم نجد تطابقاً', 'No match found')}</h2>
      ${top.length ? '' : `<p class="sub">${t('غيّر اختياراتك، أو اختر الموعد مباشرة.', 'Change your answers, or just pick a time.')}</p>`}
      ${top.map(m => { const l = BW.loc(m.sp); return `<article class="mq-card"><img class="ph avatar" src="${esc(m.sp.photo_url || BW.PLACEHOLDER)}" alt="">
        <div><h3>${esc(l.name)} ${BW.countryTag(m.sp)}</h3>
        <div class="mq-meta">${m.coach ? t('مدرّب · ', 'Coach · ') : ''}${m.sp.years_experience ? yearsTxt(m.sp.years_experience) + ' · ' : ''}${esc(l.specialty || '')}</div>
        ${BW.availTag(m.slots)}
        <div class="mq-act"><a class="mq-book" href="${esc(book(m.sp, l.name))}">${t('احجز', 'Book')}</a><a class="more" href="${t('/specialist/', '/en/specialist/')}?slug=${encodeURIComponent(m.sp.slug)}">${t('الملف', 'Profile')}</a></div></div></article>`; }).join('')}
      <p class="mq-self"><a class="mq-book" href="${esc(anyHref())}">${t('أو اختر الموعد مباشرة', 'Or just pick a time')}</a> · <a href="${teamHref}">${t('كل الفريق', 'Whole team')}</a></p>${NOTE}`;
    root.querySelector('.mq-back').onclick = () => { i = 0; render(true); };
    focusTop();
    // نافذة الحجز نفسها المستخدمة في الموقع: تعرض نموذج الحجز فقط، والرابط يبقى بديلاً
    popup();
  }
  render();
})();
