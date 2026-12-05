/* بوضوح — اختيار موعد الجلسة بصفحة الحجز (عربي وإنجليزي):
   ١) اليوم من تقويم  ٢) الوقت (حسب الساعة)  ٣) الأخصائي من المتاحين بهذا الوقت.
   لو الزائر جاي من صفحة أخصائي محدد: اليوم ثم الوقت فقط.
   إذا ما في مواعيد منشورة يرجع حقل التاريخ والوقت الحر. الحجز نفسه يتم ذرياً عبر book_with_slot.
   يعتمد على supabaseClient و BWTZ، ومن الصفحة: chosenSpecialist و bwTrack و PACKAGE_PRICES_USD و __bwSlotTracked. */
(async function setupSlotPicker(){
  if (typeof supabaseClient === 'undefined' || !supabaseClient || typeof BWTZ === 'undefined') return;
  const EN = document.documentElement.lang === 'en';
  const tt = (ar, en) => EN ? en : ar;
  const LOCALE = EN ? 'en-GB' : 'ar-JO-u-nu-latn';
  const TEAM = tt('فريق بوضوح', 'Bewoduh team');
  const FIRST_SHOWN = 6;
  const dtField = document.getElementById('dtField');
  const slotField = document.getElementById('slotField');
  const picker = document.getElementById('slotPicker');
  const hint = document.getElementById('dateTimeHint');
  const dtInput = document.getElementById('bkDateTime');
  if (!picker || !dtField || !slotField) return;
  const originalHint = hint.textContent;
  const chosen = (typeof chosenSpecialist !== 'undefined' && chosenSpecialist) ? chosenSpecialist : null;
  const detected = BWTZ.detect();
  let tz = detected;
  try { const s = localStorage.getItem('bw_tz'); if (s && BWTZ.isValid(s)) tz = s; } catch (_) {}
  window.__clientTz = tz;

  const css = document.createElement('style');
  css.textContent = `
  .sp-step{ margin-top:18px; }
  .sp-step h4{ font-family:'Noto Kufi Arabic',sans-serif; font-weight:700; font-size:14px; color:var(--ink); margin:0 0 10px; display:flex; align-items:center; gap:8px; }
  .sp-step h4 i{ font-style:normal; width:24px; height:24px; border-radius:50%; background:var(--ink); color:var(--clarity-soft); display:inline-flex; align-items:center; justify-content:center; font-size:12.5px; flex:0 0 auto; }
  .sp-wait{ font-size:13px; color:var(--text-muted-light); padding:6px 0; }
  .cal{ background:#fff; border:1.5px solid var(--fog-dim); border-radius:16px; padding:12px; }
  .cal-head{ display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; }
  .cal-head b{ font-size:14.5px; color:var(--ink); }
  .cal-nav{ width:40px; height:40px; border-radius:50%; border:1.5px solid var(--fog-dim); background:#fff; color:var(--ink); font-size:22px; line-height:1; cursor:pointer; font-family:inherit; }
  .cal-nav:disabled{ opacity:.3; cursor:default; }
  .cal-grid{ display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:4px; text-align:center; }
  .cal-grid .dow{ font-size:11px; font-weight:700; color:var(--text-muted-light); padding:4px 0; white-space:nowrap; overflow:hidden; }
  .cal-day{ min-height:42px; border-radius:10px; border:1.5px solid transparent; background:transparent; font-family:inherit; font-size:14.5px; color:#B0C4C1; padding:0; }
  .cal-day:not(:disabled){ background:var(--fog); border-color:var(--fog-dim); color:var(--ink); font-weight:700; cursor:pointer; }
  .cal-day:not(:disabled):hover{ border-color:var(--clarity); background:#fff; }
  .cal-day[aria-pressed="true"]{ background:var(--ink) !important; border-color:var(--ink) !important; color:var(--fog) !important; }
  .hour-grid{ display:grid; grid-template-columns:repeat(auto-fill,minmax(118px,1fr)); gap:8px; }
  .hour-grid .slot-btn{ border-radius:12px; padding:9px 6px; }
  .sp-list{ display:grid; gap:10px; }
  .sp-card{ display:flex; gap:12px; align-items:flex-start; background:#fff; border:1.5px solid var(--fog-dim); border-radius:16px; padding:12px; }
  .sp-card.on{ border-color:var(--clarity); background:#FFF3EC; box-shadow:0 0 0 3px rgba(255,184,154,.25); }
  .sp-card img, .sp-card .noimg{ width:58px; height:58px; border-radius:50%; object-fit:cover; flex:0 0 auto; background:var(--fog-dim); }
  /* بطاقة الفريق داخل دائرة صغيرة: نقرّب على الوجه */
  .sp-card img[src*="/specialist-photos/cards/"]{ object-position:50% 50%; transform-origin:39.4% 19.8%; transform:translate(10.6%,30.2%) scale(2.4); clip-path:circle(20.8% at 39.4% 19.8%); }
  .sp-card .inf{ flex:1; min-width:0; }
  .sp-card .nm{ font-family:'Noto Kufi Arabic',sans-serif; font-weight:700; font-size:14px; color:var(--ink); line-height:1.6; }
  .sp-card .sp{ font-size:12.5px; color:var(--text-muted-light); line-height:1.7; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
  .sp-card .meta{ font-size:12px; color:var(--text-muted-light); margin-top:2px; }
  .sp-card .meta a{ color:#0F7C75; font-weight:700; text-decoration:underline; }
  .sp-card .tms{ display:flex; flex-wrap:wrap; gap:8px; margin-top:8px; }
  .sp-card .tms .slot-btn{ padding:5px 13px; font-size:13.5px; }
  .sp-more{ width:100%; margin-top:10px; border:1.5px dashed var(--fog-dim); background:transparent; border-radius:12px; padding:11px; font-family:inherit; font-weight:700; font-size:13.5px; color:var(--ink); cursor:pointer; }
  .cal-day:focus-visible, .cal-nav:focus-visible, .sp-more:focus-visible{ outline:3px solid rgba(255,184,154,.6); outline-offset:2px; }
  `;
  document.head.appendChild(css);

  let slots = [], specs = new Map(), byDay = new Map();
  let month = null, selDay = null, selHour = null, selId = null, showAll = false;

  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const btnEl = (cls, txt) => { const b = mk('button', cls, txt); b.type = 'button'; return b; };
  const zoneTxt = (z, iso) => BWTZ.name(z, EN) + ' (' + BWTZ.offsetLabel(z, iso ? new Date(iso) : new Date()) + ')';
  const spOf = (sl) => specs.get(sl.specialist_id) || { full_name: TEAM, sort_order: 1e9 };
  const spName = (s) => EN ? (s.full_name_en || s.full_name) : s.full_name;
  const hourFmt = new Map();
  const hourOf = (iso) => {
    if (!hourFmt.has(tz)) hourFmt.set(tz, new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }));
    return Number(hourFmt.get(tz).format(new Date(iso))) % 24;
  };
  const hourLabel = (h) => {
    const n = (h + 1) % 24, a = h % 12 || 12, b = n % 12 || 12;
    const sf = (x) => x < 12 ? tt('ص', 'am') : tt('م', 'pm');
    const from = sf(h) === sf(n) ? String(a) : a + ' ' + sf(h);
    return EN ? from + ' – ' + b + ' ' + sf(n) : 'من ' + from + ' إلى ' + b + ' ' + sf(n);
  };
  const countTxt = (n) => EN ? n + (n === 1 ? ' specialist' : ' specialists') : n === 1 ? 'أخصائي واحد' : n === 2 ? 'أخصائيان' : n <= 10 ? n + ' أخصائيين' : n + ' أخصائي';
  const yearsTxt = (n) => EN ? n + (n === 1 ? ' year' : ' years') + ' of experience' : 'خبرة ' + (n === 1 ? 'سنة' : n === 2 ? 'سنتين' : n <= 10 ? n + ' سنوات' : n + ' سنة');

  const setHint = () => {
    window.__slotHintText = tt('الأوقات معروضة بتوقيت ' + zoneTxt(tz) + '. إعادة الجدولة مجاناً حتى ٢٤ ساعة قبل الجلسة.',
      'Times are shown in ' + zoneTxt(tz) + '. Free rescheduling up to 24 hours before the session.');
    hint.style.color = 'var(--text-muted-light)'; hint.textContent = window.__slotHintText;
  };

  async function fetchSpecialists(){
    const { data, error } = await supabaseClient.from('specialists')
      .select('id, slug, full_name, full_name_en, specialty, specialty_en, photo_url, years_experience, timezone, sort_order').eq('is_published', true);
    if (error || !data) throw error || new Error('specialists');
    return new Map(data.map(s => [s.id, s]));
  }

  // كل المواعيد القادمة (حتى ١٥٠ يوماً) على دفعات متوازية، بأعمدة خفيفة
  async function fetchSlots(onlyId){
    const from = new Date(Date.now() + 24 * 3600e3).toISOString();
    const to = new Date(Date.now() + 150 * 24 * 3600e3).toISOString();
    const PAGE = 1000;
    const page = async (off, withCount) => {
      let q = supabaseClient.from('availability_slots')
        .select('id, starts_at, duration_min, specialist_id', withCount ? { count: 'exact' } : undefined)
        .is('booking_id', null).gte('starts_at', from).lte('starts_at', to)
        .order('starts_at', { ascending: true }).order('id', { ascending: true }).range(off, off + PAGE - 1);
      if (onlyId) q = q.eq('specialist_id', onlyId);
      const r = await q;
      if (r.error) throw r.error;
      return r;
    };
    const first = await page(0, true);
    const rest = [];
    for (let off = PAGE; off < Math.min(first.count || 0, 20000); off += PAGE) rest.push(page(off));
    return first.data.concat(...(await Promise.all(rest)).map(r => r.data));
  }

  const group = () => { byDay = new Map(); slots.forEach(sl => { const k = BWTZ.dayKey(sl.starts_at, tz); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(sl); }); };

  function select(sl){
    selId = sl.id;
    const s = spOf(sl);
    window.__selectedSlot = Object.assign({}, sl, { specialists: s });
    if (!__bwSlotTracked) { __bwSlotTracked = true; const n = (document.getElementById('bkPackage') || {}).value || ''; bwTrack('AddToCart', { content_name: n, value: (PACKAGE_PRICES_USD || {})[n] }); }
    setHint();
  }
  function clearPick(){ selId = null; window.__selectedSlot = null; }

  // إعادة رسم مع إبقاء التركيز على نفس الزر (لمستخدمي لوحة المفاتيح)، ثم إظهار الخطوة التالية
  function rerender(reveal){
    const key = document.activeElement && picker.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    render();
    if (key) { const e = picker.querySelector('[data-key="' + key + '"]'); if (e) e.focus({ preventScroll: true }); }
    if (reveal) { const e = picker.querySelector(reveal); if (e) { const r = e.getBoundingClientRect(); if (r.top > window.innerHeight - 160) window.scrollBy({ top: r.top - window.innerHeight * 0.35, behavior: 'smooth' }); } }
  }

  function summaryEl(sl){
    const s = spOf(sl), box = mk('div', 'pick-summary'); box.setAttribute('aria-live', 'polite');
    const line = (label, value) => { const d = mk('div'); d.append(label + ': ', mk('b', '', value)); return d; };
    box.append(line(tt('موعدك', 'Your appointment'), BWTZ.fmtDateTime(sl.starts_at, tz, LOCALE)),
               mk('div', 'tzline', zoneTxt(tz, sl.starts_at)),
               line(tt('الأخصائي', 'Specialist'), spName(s)),
               line(tt('مدة الجلسة', 'Session length'), sl.duration_min + ' ' + tt('دقيقة', 'minutes')));
    if (s.timezone && BWTZ.isValid(s.timezone)) {
      const at = new Date(sl.starts_at).getTime();
      if (BWTZ.offsetMs(at, s.timezone) !== BWTZ.offsetMs(at, tz))
        box.append(line(tt('عند الأخصائي', "On the specialist's clock"), BWTZ.fmtDateTime(sl.starts_at, s.timezone, LOCALE)), mk('div', 'tzline', zoneTxt(s.timezone, sl.starts_at)));
    }
    return box;
  }

  function stepEl(num, title, cls){
    const d = mk('div', 'sp-step ' + cls), h = mk('h4');
    h.append(mk('i', '', String(num)), mk('span', '', title));
    d.appendChild(h);
    return d;
  }

  function calendarEl(){
    const keys = [...byDay.keys()].sort();
    const months = [...new Set(keys.map(k => k.slice(0, 7)))];
    if (!month || !months.includes(month)) month = months[0];
    const [y, m] = month.split('-').map(Number), idx = months.indexOf(month);
    const utc = (yy, mm, dd) => new Date(Date.UTC(yy, mm - 1, dd, 12)).toISOString();
    const cal = mk('div', 'cal'), head = mk('div', 'cal-head');
    const rtl = document.documentElement.dir === 'rtl';
    const nav = (step, ch, label) => { const b = btnEl('cal-nav', ch); b.setAttribute('aria-label', label); b.dataset.key = 'nav' + step; b.disabled = !months[idx + step]; b.addEventListener('click', () => { month = months[idx + step]; rerender(); }); return b; };
    head.append(nav(-1, rtl ? '›' : '‹', tt('الشهر السابق', 'Previous month')),
                mk('b', '', BWTZ.fmtDay(utc(y, m, 1), 'UTC', LOCALE, { weekday: undefined, day: undefined, month: 'long', year: 'numeric' })),
                nav(1, rtl ? '‹' : '›', tt('الشهر التالي', 'Next month')));
    const grid = mk('div', 'cal-grid');
    const dows = EN ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['أحد', 'اثنين', 'ثلاثا', 'أربعا', 'خميس', 'جمعة', 'سبت'];
    dows.forEach(d => grid.appendChild(mk('span', 'dow', d)));
    const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), len = new Date(Date.UTC(y, m, 0)).getUTCDate();
    for (let i = 0; i < lead; i++) grid.appendChild(mk('span'));
    for (let d = 1; d <= len; d++) {
      const k = month + '-' + String(d).padStart(2, '0'), b = btnEl('cal-day', String(d));
      b.dataset.key = k; b.disabled = !byDay.has(k);
      b.setAttribute('aria-label', BWTZ.fmtDay(utc(y, m, d), 'UTC', LOCALE) + (b.disabled ? tt(' - لا مواعيد', ' - no times') : ''));
      b.setAttribute('aria-pressed', k === selDay ? 'true' : 'false');
      b.addEventListener('click', () => { selDay = k; selHour = null; showAll = false; clearPick(); rerender('.sp-times'); });
      grid.appendChild(b);
    }
    cal.append(head, grid);
    return cal;
  }

  // أزرار الأوقات الدقيقة (داخل بطاقة الأخصائي، أو مباشرة عند اختيار أخصائي مسبقاً)
  function timeBtn(sl){
    const b = btnEl('slot-btn', BWTZ.fmtTime(sl.starts_at, tz, LOCALE));
    b.dataset.key = sl.id; b.setAttribute('aria-pressed', sl.id === selId ? 'true' : 'false');
    b.appendChild(mk('small', '', sl.duration_min + ' ' + tt('دقيقة', 'min')));
    b.addEventListener('click', () => { select(sl); rerender('.pick-summary'); });
    return b;
  }

  function specialistList(list){
    const bySp = new Map();
    list.forEach(sl => { const k = sl.specialist_id || ''; if (!bySp.has(k)) bySp.set(k, []); bySp.get(k).push(sl); });
    const groups = [...bySp.values()].sort((a, b) => (spOf(a[0]).sort_order ?? 1e8) - (spOf(b[0]).sort_order ?? 1e8));
    const pickedAt = groups.findIndex(g => g.some(sl => sl.id === selId));
    const visible = showAll || pickedAt >= FIRST_SHOWN ? groups : groups.slice(0, FIRST_SHOWN);
    const wrap = mk('div'), box = mk('div', 'sp-list');
    visible.forEach(g => {
      const s = spOf(g[0]), card = mk('div', 'sp-card' + (g.some(sl => sl.id === selId) ? ' on' : ''));
      if (s.photo_url) { const img = document.createElement('img'); img.src = s.photo_url; img.alt = ''; img.loading = 'lazy'; img.width = 58; img.height = 58; card.appendChild(img); }
      else card.appendChild(mk('span', 'noimg'));
      const inf = mk('div', 'inf');
      inf.appendChild(mk('div', 'nm', spName(s)));
      const spec = EN ? (s.specialty_en || s.specialty) : s.specialty;
      if (spec) inf.appendChild(mk('div', 'sp', spec));
      const meta = mk('div', 'meta');
      if (Number(s.years_experience) > 0) meta.append(yearsTxt(Number(s.years_experience)));
      if (s.slug) { const a = mk('a', '', tt('الملف الشخصي', 'Profile')); a.href = (EN ? '/en/specialist/?slug=' : '/specialist/?slug=') + encodeURIComponent(s.slug); a.target = '_blank'; a.rel = 'noopener'; if (meta.textContent) meta.append(' · '); meta.appendChild(a); }
      inf.appendChild(meta);
      const times = mk('div', 'tms'); times.setAttribute('role', 'group'); times.setAttribute('aria-label', tt('احجز مع ', 'Book with ') + spName(s));
      g.forEach(sl => times.appendChild(timeBtn(sl)));
      inf.appendChild(times);
      card.appendChild(inf);
      box.appendChild(card);
    });
    wrap.appendChild(box);
    if (visible.length < groups.length) {
      const more = btnEl('sp-more', tt('عرض الكل (', 'Show all (') + countTxt(groups.length) + ')');
      more.addEventListener('click', () => { showAll = true; rerender(); });
      wrap.appendChild(more);
    }
    return wrap;
  }

  function render(){
    picker.replaceChildren();
    // شريط المنطقة الزمنية
    const bar = mk('div', 'tz-bar');
    bar.appendChild(mk('span', 'tz-lbl', '🌍 ' + tt('الأوقات بتوقيت:', 'Times shown in:')));
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', tt('اختر منطقتك الزمنية', 'Choose your time zone'));
    sel.innerHTML = BWTZ.optionsHtml(tz, EN, detected);
    sel.addEventListener('change', () => {
      tz = sel.value; window.__clientTz = tz; try { localStorage.setItem('bw_tz', tz); } catch (_) {}
      setHint(); group();
      const cur = slots.find(s => s.id === selId);
      if (cur) { selDay = BWTZ.dayKey(cur.starts_at, tz); selHour = hourOf(cur.starts_at); } else { selDay = null; selHour = null; }
      month = selDay ? selDay.slice(0, 7) : month;
      render();
    });
    bar.appendChild(sel);
    if (tz !== detected) { const b = btnEl('tz-reset', tt('استخدم توقيت جهازي', 'Use my device time')); b.addEventListener('click', () => { sel.value = detected; sel.dispatchEvent(new Event('change')); }); bar.appendChild(b); }
    picker.appendChild(bar);
    if (!byDay.size) return;

    // ١) اليوم
    const s1 = stepEl(1, tt('اختر اليوم', 'Pick a day'), 'sp-days');
    s1.appendChild(calendarEl());
    picker.appendChild(s1);
    if (!selDay || !byDay.has(selDay)) return;

    // ٢) الوقت
    const day = byDay.get(selDay);
    const dayTitle = BWTZ.fmtDay(day[0].starts_at, tz, LOCALE);
    const s2 = stepEl(2, tt('اختر الوقت', 'Pick a time') + ' · ' + dayTitle, 'sp-times');
    const grid = mk('div', 'hour-grid');
    picker.appendChild(s2);
    if (chosen) {
      day.forEach(sl => grid.appendChild(timeBtn(sl)));
      s2.appendChild(grid);
    } else {
      const byHour = new Map();
      day.forEach(sl => { const h = hourOf(sl.starts_at); if (!byHour.has(h)) byHour.set(h, []); byHour.get(h).push(sl); });
      [...byHour.keys()].sort((a, b) => a - b).forEach(h => {
        const b = btnEl('slot-btn', hourLabel(h));
        b.dataset.key = 'h' + h; b.setAttribute('aria-pressed', h === selHour ? 'true' : 'false');
        b.appendChild(mk('small', '', countTxt(new Set(byHour.get(h).map(sl => sl.specialist_id)).size)));
        b.addEventListener('click', () => { selHour = h; showAll = false; clearPick(); rerender('.sp-people'); });
        grid.appendChild(b);
      });
      s2.appendChild(grid);
      // ٣) الأخصائي
      if (selHour != null && byHour.has(selHour)) {
        const s3 = stepEl(3, tt('اختر الأخصائي واضغط على الوقت', 'Choose a specialist and tap a time'), 'sp-people');
        s3.appendChild(specialistList(byHour.get(selHour)));
        picker.appendChild(s3);
      }
    }
    const cur = slots.find(s => s.id === selId);
    if (cur) picker.appendChild(summaryEl(cur));
  }

  function fallback(){
    window.__slotMode = false;
    dtField.style.display = ''; slotField.style.display = 'none'; dtInput.required = true;
    hint.style.color = 'var(--text-muted-light)'; hint.textContent = originalHint;
  }

  async function loadSlots(){
    // نخفي حقل التاريخ الحر أثناء التحميل حتى لا يظهر للزائر ثم يختفي
    window.__slotMode = true; clearPick();
    dtField.style.display = 'none'; slotField.style.display = ''; dtInput.required = false;
    picker.replaceChildren(mk('div', 'sp-wait', tt('جارٍ تحميل المواعيد...', 'Loading available times...')));
    hint.textContent = '';
    try {
      specs = await fetchSpecialists();
      let onlyId = null;
      if (chosen) {
        const s = [...specs.values()].find(x => x.full_name === chosen);
        if (!s) { picker.replaceChildren(); fallback(); return; }
        onlyId = s.id;
      }
      slots = (await fetchSlots(onlyId)).filter(sl => !sl.specialist_id || specs.has(sl.specialist_id));
    } catch (e) { console.error('slots:', e); slots = []; }
    if (!slots.length) { picker.replaceChildren(); fallback(); return; }
    setHint(); group(); selDay = null; selHour = null; month = null; showAll = false;
    render();
  }
  // تُستدعى من الصفحة بعد «الموعد حُجز للتو»: نحدّث المواعيد ونُبقي رسالة التنبيه ظاهرة
  window.reloadSlots = async () => { const msg = hint.textContent; await loadSlots(); hint.style.color = 'var(--alert)'; hint.textContent = msg; };
  loadSlots();
})();
