/* بيانات استبيان المطابقة: جنس كل عضو ونوعه (أخصائي/مدرّب). أدمن بصلاحية الفريق.
   الجنس عُبّئ مبدئياً من الاسم وصيغة النبذة؛ أي تعديل أو تأكيد هنا يعلَّم «مؤكَّد». */
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let rows = [];
  function mount() {
    const panel = document.getElementById('tab-team');
    if (!panel || document.getElementById('bwMatch') || typeof canAccess !== 'function' || !canAccess('team')) return;
    const box = document.createElement('details');
    box.id = 'bwMatch';
    box.style.cssText = 'border:1px solid var(--fog-dim);background:#fff;border-radius:14px;padding:12px 16px;margin-bottom:16px;';
    box.innerHTML = '<summary style="cursor:pointer;font-weight:700;">بيانات استبيان المطابقة (الجنس والنوع) <span id="bwMatchCount" style="font-weight:400;font-size:12.5px;"></span></summary>' +
      '<p style="font-size:12.5px;color:var(--text-muted-light);margin:8px 0;">الجنس معبّأ مبدئياً من الاسم والنبذة. راجِع كل صف ثم اضغط «تأكيد»، أو غيّر القيمة فتُحفظ مباشرة. من جنسه «غير محدد» لا يظهر لمن يختار رجلاً أو امرأة، ومن نوعه «غير محدد» لا يظهر في الاستبيان.</p>' +
      '<p id="bwMatchMsg" role="status" style="font-size:13px;margin:0 0 8px;"></p><div id="bwMatchList" style="max-height:420px;overflow:auto;"></div>';
    const title = panel.querySelector('.section-sub');
    if (title) title.insertAdjacentElement('afterend', box); else panel.prepend(box);
    load();
  }
  const say = (t, bad) => { const m = document.getElementById('bwMatchMsg'); m.style.color = bad ? '#9C3F47' : '#2E6B45'; m.textContent = t; };
  async function load() {
    const { data, error } = await supabaseClient.from('specialists').select('id,full_name,kind,gender,gender_confirmed').eq('is_published', true).order('full_name');
    if (error) return say('تعذّر التحميل: ' + error.message, true);
    // غير المحدد أولاً، ثم غير المؤكد
    rows = data.sort((a, b) => ((a.gender && a.kind ? 1 : 0) - (b.gender && b.kind ? 1 : 0)) || (a.gender_confirmed - b.gender_confirmed));
    paint();
  }
  const select = (r, field, opts) => '<select data-id="' + r.id + '" data-f="' + field + '" aria-label="' + (field === 'gender' ? 'الجنس: ' : 'النوع: ') + esc(r.full_name) + '" style="padding:4px 8px;">' +
    opts.map(([v, l]) => '<option value="' + v + '"' + ((r[field] || '') === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>';
  function count() {
    const left = rows.filter(r => !r.gender_confirmed).length;
    document.getElementById('bwMatchCount').textContent = '— ' + left + ' بانتظار التأكيد من ' + rows.length;
  }
  function paint() {
    const list = document.getElementById('bwMatchList');
    list.innerHTML = rows.map(r => '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 0;border-bottom:1px solid var(--fog-dim);">' +
      '<span style="flex:1;min-width:160px;font-size:13.5px;">' + esc(r.full_name) + '</span>' +
      select(r, 'gender', [['', 'غير محدد'], ['f', 'أنثى'], ['m', 'ذكر']]) +
      select(r, 'kind', [['', 'غير محدد'], ['specialist', 'أخصائي'], ['coach', 'مدرّب']]) +
      '<button type="button" class="btn-secondary" data-ok="' + r.id + '" style="padding:4px 12px;min-width:74px;"' + (r.gender_confirmed || !r.gender ? ' disabled' : '') + '>' + (r.gender_confirmed ? 'مؤكَّد ✓' : 'تأكيد') + '</button></div>').join('');
    list.querySelectorAll('select').forEach(s => s.addEventListener('change', () => {
      const patch = { [s.dataset.f]: s.value || null };
      if (s.dataset.f === 'gender') patch.gender_confirmed = !!s.value;
      save(s.dataset.id, patch);
    }));
    list.querySelectorAll('[data-ok]').forEach(b => b.addEventListener('click', () => save(b.dataset.ok, { gender_confirmed: true })));
    count();
  }
  async function save(id, patch) {
    const list = document.getElementById('bwMatchList'), top = list.scrollTop;
    const { data, error } = await supabaseClient.from('specialists').update(patch).eq('id', id).select('id,full_name');
    if (error || !data || !data.length) say('لم يُحفظ التعديل' + (error ? ': ' + error.message : ''), true);
    else { Object.assign(rows.find(r => r.id === id), patch); say('تم الحفظ: ' + data[0].full_name); }
    paint(); list.scrollTop = top;
  }
  document.addEventListener('click', (e) => { if (e.target.closest('.admin-tab[data-tab="team"]')) setTimeout(mount, 50); });
  const timer = setInterval(() => { const p = document.getElementById('tab-team'); if (p && p.style.display !== 'none') mount(); if (document.getElementById('bwMatch')) clearInterval(timer); }, 1000);
})();
