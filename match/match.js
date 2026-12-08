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
    anxiety: [t('القلق ونوبات الهلع', 'Anxiety and panic'), /قلق|هلع|anxiety|panic/],
    mood: [t('الحزن المستمر أو الاكتئاب', 'Low mood or depression'), /اكتئاب|مزاج|depress|mood/],
    stress: [t('الضغوط والإرهاق', 'Stress and burnout'), /ضغوط|ضغط نفس|توتر|احتراق|stress|burnout/],
    relations: [t('العلاقات والأسرة', 'Relationships and family'), /علاق|زواج|زوجي|اسري|اسره|الاسر|marital|relationship|family|couple/],
    trauma: [t('صدمة أو تجربة مؤلمة', 'Trauma or a painful experience'), /صدم|trauma|ptsd/],
    esteem: [t('الثقة بالنفس وتقدير الذات', 'Confidence and self-esteem'), /تقدير الذات|ثقه بالنفس|الثقه|self.?esteem|confidence/],
    emotion: [t('التحكّم بالمشاعر والغضب', 'Managing emotions and anger'), /تنظيم المشاعر|تنظيم الانفعال|الغضب|emotion|anger/],
    ocd: [t('الأفكار أو الأفعال المتكررة (الوسواس)', 'Obsessive thoughts or compulsions'), /وسواس|obsess|\bocd\b/],
    addiction: [t('الإدمان', 'Addiction'), /ادمان|addict|substance/],
    growth: [t('تطوير الذات والأهداف', 'Personal growth and goals'), /تطوير|اهداف|كوتش|مدرب|مهارات الحياه|coach|growth|life skills/]
  };
  const DIALECTS = [
    ['jo', t('أردنية أو فلسطينية', 'Jordanian or Palestinian'), ['jo', 'ps']],
    ['sham', t('شامية (سورية، لبنانية)', 'Levantine (Syrian, Lebanese)'), ['sy', 'lb']],
    ['eg', t('مصرية', 'Egyptian'), ['eg']],
    ['gulf', t('خليجية', 'Gulf'), ['sa', 'ae', 'kw', 'bh', 'om', 'qa']],
    ['magh', t('مغاربية', 'North African'), ['tn', 'dz', 'ma', 'ly']],
    ['any', t('لا يهمّني', 'No preference'), []]];

  const A = { track: null, adult: null, safe: null, topics: [], gender: null, dialect: null };
  const YES = t('نعم', 'Yes'), NO = t('لا', 'No');
  const STEPS = [
    { key: 'track', q: t('لمن تبحث عن الدعم؟', 'Who is the support for?'), opts: [['me', t('لي أنا', 'For me')], ['couple', t('لعلاقتي أو زواجي', 'For my relationship or marriage')]] },
    { key: 'adult', q: t('هل عمرك 18 سنة أو أكثر؟', 'Are you 18 or older?'), opts: [['yes', YES], ['no', NO]] },
    { key: 'safe', q: t('هل أنت في خطر الآن، أو تراودك أفكار بإيذاء نفسك؟', 'Are you in danger now, or having thoughts of harming yourself?'),
      sub: t('نسأل لأن بعض الحالات تحتاج مساعدة فورية لا ينتظر فيها موعد.', 'We ask because some situations need immediate help that should not wait for an appointment.'), opts: [['no', NO], ['yes', YES]] },
    { key: 'topics', q: t('ما الذي تودّ العمل عليه؟', 'What would you like to work on?'), sub: t('اختر حتى ثلاثة.', 'Choose up to three.'), multi: 3,
      skip: () => A.track === 'couple', opts: Object.entries(TOPICS).map(([k, v]) => [k, v[0]]) },
    { key: 'gender', q: t('هل تفضّل أن يكون المختص رجلاً أم امرأة؟', 'Would you prefer a man or a woman?'), opts: [['any', t('لا يهمّني', 'No preference')], ['f', t('امرأة', 'A woman')], ['m', t('رجل', 'A man')]] },
    { key: 'dialect', q: t('أي لهجة ترتاح لها أكثر؟', 'Which Arabic dialect are you most comfortable with?'), opts: DIALECTS.map(d => [d[0], d[1]]) }
  ];

  // النوع (أخصائي/مدرّب) والجنس يُقرآن من قاعدة البيانات مع الفريق والمواعيد
  const loadExtra = async () => {
    const { data, error } = await supabaseClient.from('specialists').select('id,kind,gender').eq('is_published', true);
    if (error) throw error;
    return new Map(data.map(r => [r.id, r]));
  };
  const loadAll = () => Promise.all([BW.loadTeam(), BW.loadAvailability(), loadExtra()]);
  let data = loadAll(); data.catch(() => {});
  let i = 0;
  const shown = () => STEPS.filter(s => !(s.skip && s.skip()));
  const focusTop = () => { const h = root.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); const y = h.getBoundingClientRect().top; if (y < 0 || y > innerHeight * .6) h.scrollIntoView({ block: 'center' }); } };

  function stop(title, text) {
    root.innerHTML = `<button type="button" class="mq-back">${t('رجوع', 'Back')}</button><div class="mq-alert"><h2>${title}</h2><p>${text}</p></div>`;
    root.querySelector('.mq-back').onclick = () => render(true); focusTop();
  }

  function render(focus) {
    const steps = shown(), s = steps[i];
    root.innerHTML = `<div class="mq-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${steps.length}" aria-valuenow="${i}"><i style="width:${(i + 1) / (steps.length + 1) * 100}%"></i></div>
      ${i ? `<button type="button" class="mq-back">${t('رجوع', 'Back')}</button>` : ''}<h2>${s.q}</h2>${s.sub ? `<p class="sub">${s.sub}</p>` : ''}
      <div>${s.opts.map(([v, label]) => `<button type="button" class="mq-opt" data-v="${v}" aria-pressed="${s.multi ? A[s.key].includes(v) : A[s.key] === v}">${label}</button>`).join('')}</div>
      ${s.multi ? `<button type="button" class="mq-next" ${A[s.key].length ? '' : 'disabled'}>${t('التالي', 'Next')}</button>` : ''}`;
    const back = root.querySelector('.mq-back'); if (back) back.onclick = () => { i--; render(true); };
    root.querySelectorAll('.mq-opt').forEach(b => b.onclick = () => {
      const v = b.dataset.v;
      if (s.multi) {
        const l = A[s.key], at = l.indexOf(v);
        if (at >= 0) l.splice(at, 1); else if (l.length < s.multi) l.push(v);
        b.setAttribute('aria-pressed', l.includes(v)); root.querySelector('.mq-next').disabled = !l.length; return;
      }
      A[s.key] = v;
      if (s.key === 'adult' && v === 'no') return stop(t('خدماتنا الحالية للبالغين', 'Our services are currently for adults'),
        t('تحدّث مع أحد والديك أو شخص بالغ تثق به ليساعدك في الوصول إلى مختص بالأطفال والمراهقين.', 'Talk to a parent or an adult you trust, who can help you reach a child and adolescent specialist.'));
      if (s.key === 'safe' && v === 'yes') return stop(t('سلامتك أولاً', 'Your safety comes first'),
        t('اتصل الآن بالطوارئ في بلدك (في الأردن: 911)، أو توجّه إلى أقرب مستشفى، وأخبر شخصاً قريباً منك. بوضوح ليست خدمة طوارئ.', 'Call your local emergency number now (in Jordan: 911), or go to the nearest hospital, and tell someone close to you. Bewoduh is not an emergency service.'));
      next();
    });
    const n = root.querySelector('.mq-next'); if (n) n.onclick = next;
    if (focus) focusTop();
  }
  function next() { i++; if (i < shown().length) render(true); else results(); }

  function match(team, avail, extra) {
    const topics = A.track === 'couple' ? ['relations'] : A.topics;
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
    root.innerHTML = `<button type="button" class="mq-back">${t('تعديل الإجابات', 'Change my answers')}</button>
      <h2>${top.length ? t('اقترحنا لك هؤلاء', 'Here are our suggestions') : t('لم نجد تطابقاً واضحاً', 'We could not find a clear match')}</h2>
      <p class="sub">${top.length ? t('حسب المجالات المذكورة في ملفاتهم، وأقرب المواعيد، وتفضيلاتك. القرار لك.', 'Based on the areas listed in their profiles, their next available times and your preferences. The choice is yours.')
        : t('جرّب تغيير تفضيلاتك، أو تصفّح الفريق كاملاً.', 'Try changing your preferences, or browse the whole team.')}</p>
      ${top.map(m => { const l = BW.loc(m.sp); return `<article class="mq-card"><img class="ph avatar" src="${esc(m.sp.photo_url || BW.PLACEHOLDER)}" alt="">
        <div><h3>${esc(l.name)} ${BW.countryTag(m.sp)}</h3>
        <div class="mq-meta">${m.coach ? t('مدرّب · ', 'Coach · ') : ''}${esc((l.specialty || '').slice(0, 80))}${m.sp.years_experience ? ' · ' + yearsTxt(m.sp.years_experience) : ''}</div>
        ${m.hits.map(k => `<span class="mq-chip">${TOPICS[k][0]}</span>`).join('')}
        ${BW.availTag(m.slots)}
        <div class="mq-act"><a class="mq-book" href="${esc(book(m.sp, l.name))}">${t('احجز موعداً', 'Book a session')}</a><a class="more" href="${t('/specialist/', '/en/specialist/')}?slug=${encodeURIComponent(m.sp.slug)}">${t('الملف الكامل', 'Full profile')}</a></div></div></article>`; }).join('')}
      <p class="sub"><a href="${teamHref}"><u>${t('عرض كل الفريق', 'See the whole team')}</u></a></p>`;
    root.querySelector('.mq-back').onclick = () => { i = 0; render(true); };
    focusTop();
    // نافذة الحجز نفسها المستخدمة في الموقع: تعرض نموذج الحجز فقط، والرابط يبقى بديلاً
    root.querySelectorAll('.mq-book').forEach(a => a.onclick = (e) => { e.preventDefault(); BW.openBooking(a.getAttribute('href')); });
  }
  render();
})();
