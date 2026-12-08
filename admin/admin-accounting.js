/* بوضوح — لوحة التحكم: المحاسبة (للمشرف العام فقط).
   كل البيانات في قاعدة البيانات خلف RLS (is_super_admin)؛ لا يوجد أي رقم مالي داخل هذا الملف.
   تُحمَّل بعد السكربت الرئيسي وadmin-extra.js. */
(function () {
  const sb = () => supabaseClient;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = (m, t) => (window.kxToast ? window.kxToast(m, t) : alert(m));
  const fmt = (n) => (Math.abs(n) < 0.005 ? 0 : Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = (n) => `<bdi dir="ltr">${fmt(n)}</bdi>`;
  const CUR = { JOD: 'دينار', GBP: 'باوند' };
  const today = () => new Date().toLocaleDateString('sv-SE');
  const monthLabel = (k) => new Date(k + '-01T00:00:00Z').toLocaleDateString('ar-JO-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  const KINDS = {
    income: 'إيراد', expense: 'مصروف', transfer: 'تحويل داخلي', investment: 'استثمار', owner_in: 'تمويل من المالك',
    owner_out: 'سحب للمالك', expense_refund: 'استرجاع مصروف', client_refund: 'رد لعميل', trust_in: 'أمانة داخلة', trust_out: 'أمانة طالعة',
  };
  const PLUS = ['income', 'owner_in', 'investment', 'expense_refund', 'trust_in'];
  const GROUP = { income: ['income', 'client_refund'], expense: ['expense', 'expense_refund'], other: ['transfer', 'investment', 'owner_in', 'owner_out', 'trust_in', 'trust_out'] };
  const VIEWS = [['summary', 'الخلاصة'], ['income', 'الإيرادات'], ['expense', 'المصاريف'], ['other', 'تحويلات وأمانات'], ['all', 'كل الحركات'], ['accounts', 'الأرصدة والمستثمرين'], ['dues', 'المستحقات'], ['notes', 'أسئلة معلّقة']];

  let D = null;
  const S = { view: 'summary', month: '', account: '', category: '', q: '', deleted: false };

  /* ---------- أنماط ---------- */
  const css = document.createElement('style');
  css.textContent = `
  #tab-accounting .acc-bar{ display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin:0 0 14px; }
  .acc-chip{ border:1.5px solid var(--fog-dim); background:#fff; border-radius:100px; padding:7px 14px; font-family:inherit; font-size:13px; font-weight:700; cursor:pointer; color:var(--ink); }
  .acc-chip.on{ background:var(--ink); color:var(--fog); border-color:var(--ink); }
  .acc-bar select, .acc-bar input[type=search]{ border:1.5px solid var(--fog-dim); border-radius:12px; padding:8px 12px; font-family:inherit; font-size:13.5px; background:#fff; max-width:100%; }
  .acc-btn{ font-family:inherit; font-size:13px; font-weight:700; padding:8px 15px; border-radius:100px; border:1.5px solid var(--fog-dim); background:#fff; color:var(--ink); cursor:pointer; white-space:nowrap; }
  .acc-btn.pri{ background:var(--ink); border-color:var(--ink); color:var(--fog); }
  .acc-btn.in{ background:#DCEFE3; border-color:#b8dcc5; color:#245A39; }
  .acc-btn.out{ background:#FFEDE5; border-color:#FFD9C9; color:#8A3B1E; }
  .acc-btn.sm{ font-size:12px; padding:4px 10px; }
  .acc-kpis{ display:grid; grid-template-columns:repeat(auto-fill,minmax(190px,1fr)); gap:12px; margin-bottom:18px; }
  .acc-kpi{ background:#fff; border:1px solid var(--fog-dim); border-radius:14px; padding:14px 16px; }
  .acc-kpi span{ display:block; font-size:12.5px; color:var(--text-muted-light); }
  .acc-kpi b{ display:block; font-size:23px; font-family:'Noto Kufi Arabic',sans-serif; color:var(--ink); line-height:1.5; }
  .acc-kpi small{ display:block; font-size:12px; color:var(--text-muted-light); }
  .acc-kpi.main{ background:var(--ink); border-color:var(--ink); }
  .acc-kpi.main span, .acc-kpi.main small, .acc-kpi.main b{ color:var(--fog); }
  .acc-card{ background:#fff; border:1px solid var(--fog-dim); border-radius:14px; padding:14px 16px; margin-bottom:16px; }
  .acc-card h3{ font-size:14.5px; margin:0 0 10px; }
  .acc-wrap{ overflow-x:auto; border:1px solid var(--fog-dim); border-radius:14px; background:#fff; margin-bottom:16px; }
  .acc-wrap table{ margin:0; box-shadow:none; border-radius:0; min-width:620px; }
  .acc-wrap th, .acc-wrap td{ padding:9px 11px; font-size:13px; vertical-align:top; }
  .acc-wrap td small{ display:block; color:var(--text-muted-light); font-size:11.5px; line-height:1.6; max-width:340px; }
  .acc-wrap tr.del td{ opacity:.55; text-decoration:line-through; }
  .acc-wrap tr.del td:last-child{ opacity:1; text-decoration:none; }
  .acc-plus{ color:#245A39; font-weight:700; } .acc-minus{ color:#8A3B1E; font-weight:700; }
  .acc-total{ background:var(--fog-dim); border-radius:12px; padding:9px 14px; font-size:13.5px; font-weight:700; margin-bottom:12px; }
  .acc-note{ font-size:12.5px; color:var(--text-muted-light); line-height:1.8; margin:0 0 12px; }
  .acc-hbar{ display:flex; align-items:center; gap:10px; font-size:12.5px; margin:6px 0; }
  .acc-hbar .nm{ flex:0 0 38%; max-width:200px; }
  .acc-hbar .tr{ flex:1; background:var(--fog); border-radius:100px; height:10px; overflow:hidden; }
  .acc-hbar .tr i{ display:block; height:100%; background:var(--clarity); }
  .acc-hbar .v{ min-width:80px; text-align:end; font-weight:700; }
  .acc-modal{ position:fixed; inset:0; background:rgba(11,74,78,.6); z-index:1160; display:flex; align-items:flex-start; justify-content:center; padding:24px 14px; overflow-y:auto; }
  .acc-box{ background:#fff; border-radius:18px; width:100%; max-width:600px; margin:auto; padding:20px 22px; }
  .acc-box h3{ font-size:17px; margin:0 0 12px; }
  .acc-f{ margin-top:10px; } .acc-f label{ display:block; font-size:13px; font-weight:700; margin-bottom:4px; }
  .acc-f input, .acc-f select, .acc-f textarea{ width:100%; font-family:inherit; font-size:15px; padding:9px 11px; border:1.5px solid var(--fog-dim); border-radius:10px; background:#fff; }
  .acc-f textarea{ min-height:64px; resize:vertical; }
  .acc-two{ display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  @media (max-width:560px){ .acc-two{ grid-template-columns:1fr; } .acc-modal{ padding:0; } .acc-box{ border-radius:0; min-height:100%; } }
  .acc-acts{ display:flex; gap:8px; flex-wrap:wrap; margin-top:16px; }
  .acc-err{ color:var(--alert); font-size:13px; margin-top:8px; min-height:1em; }
  `;
  document.head.appendChild(css);

  /* ---------- تسجيل التبويب ---------- */
  const host = $('tab-packages').parentNode;
  TAB_PERMISSION.accounting = 'super';
  const btn = document.createElement('button'); btn.className = 'admin-tab'; btn.dataset.tab = 'accounting'; btn.textContent = 'المحاسبة';
  const side = document.querySelector('.kx-side') || document.querySelector('.admin-tabs');
  const head = document.createElement('div'); head.className = 'kx-gh'; head.textContent = 'المالية';
  const anchor = side.querySelector('[data-tab="analytics"]');
  if (anchor) { anchor.insertAdjacentElement('afterend', head); head.insertAdjacentElement('afterend', btn); } else { side.appendChild(head); side.appendChild(btn); }
  btn.style.display = 'none'; head.style.display = 'none';
  const syncVisible = () => {
    const want = canAccess('accounting') ? '' : 'none';
    if (btn.style.display !== want) btn.style.display = want;
    head.style.display = want;
  };
  new MutationObserver(syncVisible).observe($('dashboard'), { attributes: true, attributeFilter: ['style'] });
  new MutationObserver(() => { head.style.display = btn.style.display === 'none' ? 'none' : ''; }).observe(btn, { attributes: true, attributeFilter: ['style'] });
  if ($('dashboard').style.display === 'block') syncVisible();
  const panel = document.createElement('div'); panel.id = 'tab-accounting'; panel.className = 'admin-tab-panel'; panel.style.display = 'none'; host.appendChild(panel);
  btn.addEventListener('click', (ev) => {
    document.querySelectorAll('.admin-tab').forEach((x) => x.classList.remove('active')); btn.classList.add('active');
    document.querySelectorAll('.admin-tab-panel').forEach((p) => (p.style.display = 'none')); panel.style.display = 'block';
    const ti = $('kxTitle'); if (ti) ti.textContent = 'المحاسبة';
    const sh = document.querySelector('.kx-shell'); if (sh) sh.classList.remove('open'); const ov = document.querySelector('.kx-ovl'); if (ov) ov.classList.remove('on');
    try { if (ev.isTrusted) { localStorage.setItem('kx_tab', 'accounting'); history.replaceState(null, '', '#accounting'); } } catch (_) {}
    load();
  });

  /* ---------- البيانات ---------- */
  async function allRows(table, order) {
    const out = [];
    for (let from = 0; ; from += 1000) {
      let q = sb().from(table).select('*');
      order.forEach(([c, asc]) => { q = q.order(c, { ascending: asc }); });
      const { data, error } = await q.range(from, from + 999);
      if (error) throw error;
      out.push(...data);
      if (data.length < 1000) return out;
    }
  }

  async function load() {
    if (!D) panel.innerHTML = '<p class="acc-note">جارٍ التحميل...</p>';
    try {
      const [entries, accounts, settings, categories, investors, dues, notes] = await Promise.all([
        allRows('acc_entries', [['entry_date', false], ['created_at', false], ['id', true]]),
        allRows('acc_accounts', [['sort', true]]),
        allRows('acc_settings', [['id', true]]),
        allRows('acc_categories', [['sort', true]]),
        allRows('acc_investors', [['sort', true], ['contract', true]]),
        allRows('acc_dues', [['due_on', true], ['created_at', true], ['id', true]]),
        allRows('acc_notes', [['done', true], ['sort', true], ['created_at', true]]),
      ]);
      entries.forEach((e) => { e.amount = Number(e.amount); e.received = e.received == null ? null : Number(e.received); e.gbp_rate = Number(e.gbp_rate); });
      const st = settings[0] || {};
      D = { entries, accounts, categories, investors, dues, notes, rates: { jod_gbp: Number(st.jod_gbp), usd_gbp: Number(st.usd_gbp), usd_jod: Number(st.usd_jod), eur_jod: Number(st.eur_jod) } };
      D.acc = Object.fromEntries(accounts.map((a) => [a.name, a]));
      render();
    } catch (e) {
      console.error(e);
      panel.innerHTML = '<p class="acc-err">تعذّر تحميل المحاسبة. حدّث الصفحة وحاول مرة ثانية.</p>';
    }
  }

  /* ---------- الحسابات ---------- */
  const live = () => D.entries.filter((e) => !e.deleted_at);
  const gbp = (e) => e.amount * e.gbp_rate;
  const toJod = (g) => g / D.rates.jod_gbp;
  const signed = (e) => (PLUS.includes(e.kind) ? e.amount : -e.amount);
  const ownerAcc = () => D.accounts.find((a) => a.holder === 'owner');
  function movement(name, after) {
    return live().reduce((t, e) => {
      if (after && e.entry_date <= after) return t;
      if (e.account === name) t += signed(e);
      if (e.to_account === name) t += e.received == null ? e.amount : e.received;
      return t;
    }, 0);
  }
  const bookBalance = (a) => Number(a.opening) + movement(a.name);
  // آخر رصيد فعلي مُدخل + الحركات المؤرخة بعده
  const currentBalance = (a) => (a.actual == null ? bookBalance(a) : Number(a.actual) + movement(a.name, a.actual_on));
  const paidDue = (d) => !!d.paid_on && (!d.entry_id || D.entries.some((e) => e.id === d.entry_id && !e.deleted_at));
  const dueJod = (d) => Math.round(Number(d.amount_usd) * D.rates.usd_jod * 100) / 100;

  function totals(list) {
    const sum = (kinds) => list.filter((e) => kinds.includes(e.kind)).reduce((t, e) => t + gbp(e), 0);
    return {
      revenue: sum(['income']) - sum(['client_refund']),
      expenses: sum(['expense']) - sum(['expense_refund']),
      trust: sum(['trust_in']) - sum(['trust_out']),
      investment: sum(['investment']),
    };
  }

  function position() {
    const r = D.rates.jod_gbp, L = live(), T = totals(L), own = ownerAcc();
    const investorsJod = D.investors.reduce((t, i) => t + Number(i.amount_jod), 0);
    const moved = (kind) => L.filter((e) => e.kind === kind && e.account !== own.name).reduce((t, e) => t + gbp(e), 0);
    const cashMe = bookBalance(own) + investorsJod + toJod(moved('owner_out') - moved('owner_in'));
    const company = D.accounts.filter((a) => a.holder === 'company').reduce((t, a) => t + currentBalance(a) * (a.currency === 'JOD' ? r : 1), 0);
    const invested = investorsJod * r + T.investment;
    const expected = invested + T.revenue - T.expenses + T.trust;
    const gap = cashMe * r + company - expected;
    const dues = D.dues.filter((d) => !paidDue(d)).reduce((t, d) => t + dueJod(d), 0);
    return { cashMe, company, invested, revenue: T.revenue, expenses: T.expenses, net: T.revenue - T.expenses, gap, dues };
  }

  /* ---------- الرسم ---------- */
  function render() {
    const open = D.notes.filter((n) => !n.done).length;
    panel.innerHTML = `
      <h2 class="section-title">المحاسبة</h2>
      <p class="section-sub">تظهر لك وحدك (المشرف العام). المبالغ بالعملات الأجنبية محوّلة بأسعار تقديرية.</p>
      <div class="acc-bar">
        <button type="button" class="acc-btn in" data-add="income">+ إيراد</button>
        <button type="button" class="acc-btn out" data-add="expense">+ مصروف</button>
        <button type="button" class="acc-btn" data-add="transfer">+ تحويل أو حركة أخرى</button>
      </div>
      <div class="acc-bar">${VIEWS.map(([id, l]) => `<button type="button" class="acc-chip${S.view === id ? ' on' : ''}" data-view="${id}">${l}${id === 'notes' && open ? ' (' + open + ')' : ''}</button>`).join('')}</div>
      <div id="accOut"></div>`;
    panel.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { S.view = b.dataset.view; S.category = ''; render(); }));
    panel.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => editEntry(null, b.dataset.add)));
    const out = $('accOut');
    if (S.view === 'summary') drawSummary(out);
    else if (S.view === 'accounts') drawAccounts(out);
    else if (S.view === 'dues') drawDues(out);
    else if (S.view === 'notes') drawNotes(out);
    else drawList(out);
  }

  const kpi = (label, jod, sub, main) => `<div class="acc-kpi${main ? ' main' : ''}"><span>${label}</span><b>${num(jod)}</b><small>${sub}</small></div>`;

  function drawSummary(out) {
    const p = position(), inJod = (g) => toJod(g), gb = (g) => 'دينار · ' + num(g) + ' باوند';
    const months = [...new Set(live().map((e) => e.entry_date.slice(0, 7)))].sort().reverse();
    const bars = (kind, minus, fallback) => {
      const by = {};
      live().forEach((e) => { if (e.kind === kind || e.kind === minus) { const k = e.category || fallback; by[k] = (by[k] || 0) + (e.kind === kind ? 1 : -1) * toJod(gbp(e)); } });
      const rows = Object.entries(by).sort((a, b) => b[1] - a[1]), max = Math.max(...rows.map((x) => x[1]), 0.01);
      return rows.length ? rows.map(([n, v]) => `<div class="acc-hbar"><span class="nm">${esc(n)}</span><span class="tr"><i style="width:${Math.max(0, v / max * 100)}%"></i></span><span class="v">${num(v)}</span></div>`).join('') : '<p class="acc-note">لا يوجد بعد.</p>';
    };
    out.innerHTML = `
      <div class="acc-kpis">
        ${kpi('كاش لازم يكون معك', p.cashMe, 'دينار · من مصاري الشركة', true)}
        ${kpi('بعد دفع المستحقات', p.cashMe - p.dues, 'دينار')}
        ${kpi('بحسابات الشركة (تقديري)', inJod(p.company), gb(p.company))}
        ${kpi('أموال المستثمرين', inJod(p.invested), gb(p.invested))}
        ${kpi('الإيرادات', inJod(p.revenue), gb(p.revenue))}
        ${kpi('المصاريف', inJod(p.expenses), gb(p.expenses))}
        ${kpi(p.net >= 0 ? 'صافي الربح' : 'صافي الخسارة', Math.abs(inJod(p.net)), gb(Math.abs(p.net)))}
        ${kpi('مستحقات غير مدفوعة', p.dues, 'دينار')}
        ${kpi('فرق غير مفسّر', inJod(p.gap), 'دينار · الموجود ناقص الدفاتر')}
      </div>
      <p class="acc-note">«بحسابات الشركة» = آخر رصيد فعلي أدخلته من تبويب الأرصدة، زائد الحركات المسجلة بتاريخ بعده. الفرق غير المفسّر صفر يعني الدفاتر مطابقة.</p>
      <div class="acc-wrap"><table><thead><tr><th>الشهر</th><th>الإيرادات (دينار)</th><th>المصاريف (دينار)</th><th>الصافي (دينار)</th></tr></thead><tbody>
        ${months.map((m) => { const t = totals(live().filter((e) => e.entry_date.startsWith(m))), n = t.revenue - t.expenses; return `<tr><td><b>${monthLabel(m)}</b></td><td>${num(toJod(t.revenue))}</td><td>${num(toJod(t.expenses))}</td><td class="${n >= 0 ? 'acc-plus' : 'acc-minus'}">${num(toJod(n))}</td></tr>`; }).join('') || '<tr><td colspan="4">لا توجد حركات.</td></tr>'}
      </tbody></table></div>
      <div class="acc-card"><h3>وين راحت المصاريف (دينار)</h3>${bars('expense', 'expense_refund', 'بدون تصنيف')}</div>
      <div class="acc-card"><h3>من وين الإيرادات (دينار)</h3>${bars('income', 'client_refund', 'بدون تصنيف')}</div>`;
  }

  function filtered() {
    const q = S.q.trim().toLowerCase();
    return D.entries.filter((e) => (S.deleted ? !!e.deleted_at : !e.deleted_at)
      && (S.view === 'all' || GROUP[S.view].includes(e.kind))
      && (!S.month || e.entry_date.startsWith(S.month))
      && (!S.account || e.account === S.account || e.to_account === S.account)
      && (!S.category || e.category === S.category)
      && (!q || [e.description, e.notes, e.category, e.account].join(' ').toLowerCase().includes(q)));
  }

  function drawList(out) {
    const months = [...new Set(D.entries.map((e) => e.entry_date.slice(0, 7)))].sort().reverse();
    const cats = D.categories.filter((c) => S.view === 'all' || c.flow === S.view);
    const opt = (v, l, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`;
    out.innerHTML = `
      <div class="acc-bar">
        <select id="accM">${opt('', 'كل الأشهر', S.month)}${months.map((m) => opt(m, monthLabel(m), S.month)).join('')}</select>
        <select id="accA">${opt('', 'كل الحسابات', S.account)}${D.accounts.map((a) => opt(a.name, a.name, S.account)).join('')}</select>
        ${S.view === 'other' ? '' : `<select id="accC">${opt('', 'كل التصنيفات', S.category)}${cats.map((c) => opt(c.name, c.name, S.category)).join('')}</select>`}
        <input type="search" id="accQ" placeholder="بحث..." value="${esc(S.q)}">
        <label style="font-size:13px;"><input type="checkbox" id="accDel"${S.deleted ? ' checked' : ''}> المحذوفة</label>
        <button type="button" class="acc-btn" id="accCsv">تنزيل Excel (CSV)</button>
      </div>
      <div id="accRows"></div>`;
    const bind = (id, key, ev) => { const el = $(id); if (el) el.addEventListener(ev || 'change', () => { S[key] = el.type === 'checkbox' ? el.checked : el.value; drawRows(); }); };
    bind('accM', 'month'); bind('accA', 'account'); bind('accC', 'category'); bind('accQ', 'q', 'input'); bind('accDel', 'deleted');
    $('accCsv').addEventListener('click', csv);
    drawRows();
  }

  function drawRows() {
    const list = filtered(), box = $('accRows');
    const t = totals(list);
    const line = S.view === 'income' ? 'مجموع الإيرادات: ' + num(toJod(t.revenue)) + ' دينار (' + num(t.revenue) + ' باوند)'
      : S.view === 'expense' ? 'مجموع المصاريف: ' + num(toJod(t.expenses)) + ' دينار (' + num(t.expenses) + ' باوند)'
      : S.view === 'all' ? 'الإيرادات ' + num(toJod(t.revenue)) + ' · المصاريف ' + num(toJod(t.expenses)) + ' دينار'
      : 'التحويلات والأمانات لا تُحسب ضمن الإيرادات أو المصاريف';
    box.innerHTML = `<div class="acc-total">${list.length} حركة${S.deleted ? ' محذوفة' : ' · ' + line}</div>
      <div class="acc-wrap"><table><thead><tr><th>التاريخ</th><th>البيان</th><th>النوع</th><th>الحساب</th><th>المبلغ</th><th>بالدينار</th><th></th></tr></thead><tbody>
      ${list.map((e) => {
        const cur = D.acc[e.account].currency, move = e.kind === 'transfer';
        return `<tr class="${e.deleted_at ? 'del' : ''}"><td><bdi dir="ltr">${e.entry_date}</bdi></td>
          <td><b>${esc(e.description)}</b>${e.notes ? `<small>${esc(e.notes)}</small>` : ''}</td>
          <td>${KINDS[e.kind]}${e.category ? `<small>${esc(e.category)}</small>` : ''}</td>
          <td>${esc(e.account)}${move ? ' ← ' + esc(e.to_account) : ''}</td>
          <td class="${move ? '' : PLUS.includes(e.kind) ? 'acc-plus' : 'acc-minus'}">${num(e.amount)} ${CUR[cur]}${e.received != null ? `<small>وصل ${num(e.received)} ${CUR[D.acc[e.to_account].currency]}</small>` : ''}</td>
          <td>${num(cur === 'JOD' ? e.amount : toJod(gbp(e)))}</td>
          <td style="white-space:nowrap;">${e.deleted_at ? `<button type="button" class="acc-btn sm" data-restore="${e.id}">استرجاع</button>` : `<button type="button" class="acc-btn sm" data-edit="${e.id}">تعديل</button> <button type="button" class="acc-btn sm" data-del="${e.id}">حذف</button>`}</td></tr>`;
      }).join('') || '<tr><td colspan="7">لا توجد حركات بهذه الفلاتر.</td></tr>'}
      </tbody></table></div>`;
    const find = (id) => D.entries.find((x) => x.id === id);
    box.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => editEntry(find(b.dataset.edit))));
    box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      const e = find(b.dataset.del);
      if (!confirm('حذف «' + e.description + '»؟ تقدر ترجعها من خيار «المحذوفة».')) return;
      await save(sb().from('acc_entries').update({ deleted_at: new Date().toISOString() }).eq('id', e.id), 'انحذفت');
    }));
    box.querySelectorAll('[data-restore]').forEach((b) => b.addEventListener('click', () => save(sb().from('acc_entries').update({ deleted_at: null }).eq('id', b.dataset.restore), 'رجعت')));
  }

  function csv() {
    const cell = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const rows = [['التاريخ', 'النوع', 'البيان', 'التصنيف', 'الحساب', 'إلى حساب', 'المبلغ', 'العملة', 'المبلغ الواصل', 'بالدينار', 'بالباوند', 'ملاحظات']];
    filtered().forEach((e) => rows.push([e.entry_date, KINDS[e.kind], e.description, e.category, e.account, e.to_account, e.amount, D.acc[e.account].currency, e.received, toJod(gbp(e)).toFixed(2), gbp(e).toFixed(2), e.notes]));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = 'accounting-' + S.view + '-' + today() + '.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- الأرصدة والمستثمرون ---------- */
  function drawAccounts(out) {
    const r = D.rates;
    out.innerHTML = `
      <div class="acc-wrap"><table><thead><tr><th>الحساب</th><th>رصيد الدفاتر</th><th>آخر رصيد فعلي</th><th>الرصيد التقديري الآن</th><th></th></tr></thead><tbody>
      ${D.accounts.map((a) => a.holder === 'owner'
        ? `<tr><td><b>${esc(a.name)}</b><small>${CUR[a.currency]}</small></td><td colspan="3">لازم يكون معك: <b>${num(position().cashMe)}</b> دينار</td><td></td></tr>`
        : `<tr><td><b>${esc(a.name)}</b><small>${CUR[a.currency]}</small></td><td>${num(bookBalance(a))}</td><td>${a.actual == null ? '—' : num(a.actual) + `<small>بتاريخ <bdi dir="ltr">${a.actual_on}</bdi></small>`}</td><td><b>${num(currentBalance(a))}</b></td><td><button type="button" class="acc-btn sm" data-actual="${esc(a.name)}">إدخال الرصيد</button></td></tr>`).join('')}
      </tbody></table></div>
      <div class="acc-bar"><b style="font-size:14.5px;">المستثمرون</b><button type="button" class="acc-btn sm" id="accInvAdd">+ مستثمر</button></div>
      <div class="acc-wrap"><table><thead><tr><th>العقد</th><th>المستثمر</th><th>المبلغ (دينار)</th><th>تاريخ الوصول</th><th></th></tr></thead><tbody>
      ${D.investors.map((i) => `<tr><td><bdi dir="ltr">${esc(i.contract)}</bdi></td><td>${esc(i.name)}${i.notes ? `<small>${esc(i.notes)}</small>` : ''}</td><td>${num(i.amount_jod)}</td><td>${i.received_on ? `<bdi dir="ltr">${i.received_on}</bdi>` : '<span class="acc-minus">عبّي التاريخ</span>'}</td><td><button type="button" class="acc-btn sm" data-inv="${i.id}">تعديل</button></td></tr>`).join('')}
      </tbody></table></div>
      <p class="acc-note">دفعات المستثمرين محسوبة من هذا الجدول (وصلت على حسابك). لا تسجلها مرة ثانية كحركة.</p>
      <div class="acc-card"><h3>أسعار الصرف التقديرية</h3>
        <p class="acc-note">1 دينار = <bdi dir="ltr">${r.jod_gbp}</bdi> باوند · 1 دولار = <bdi dir="ltr">${r.usd_gbp}</bdi> باوند · 1 دولار = <bdi dir="ltr">${r.usd_jod}</bdi> دينار · 1 يورو = <bdi dir="ltr">${r.eur_jod}</bdi> دينار.<br>تغيير السعر لا يغيّر الحركات المسجلة سابقاً، إلا مجموع الدينار المعروض.</p>
        <button type="button" class="acc-btn sm" id="accRates">تعديل الأسعار</button></div>`;
    out.querySelectorAll('[data-actual]').forEach((b) => b.addEventListener('click', () => {
      const a = D.acc[b.dataset.actual];
      form('الرصيد الفعلي: ' + a.name, [
        { id: 'actual', label: 'الرصيد (' + CUR[a.currency] + ') — فاضي لإلغائه', type: 'number', value: '' },
        { id: 'actual_on', label: 'بتاريخ (الرصيد بعد حركات هذا اليوم)', type: 'date', value: today() },
      ], async (v) => {
        const clear = v.actual === '';
        if (!clear && !v.actual_on) return 'اختر التاريخ.';
        return sb().from('acc_accounts').update(clear ? { actual: null, actual_on: null } : { actual: Number(v.actual), actual_on: v.actual_on }).eq('name', a.name);
      });
    }));
    const inv = (i) => form(i ? 'تعديل مستثمر' : 'مستثمر جديد', [
      { id: 'contract', label: 'رقم العقد', value: i ? i.contract : '', required: true },
      { id: 'name', label: 'الاسم', value: i ? i.name : '', required: true },
      { id: 'amount_jod', label: 'المبلغ (دينار)', type: 'number', value: i ? i.amount_jod : '', required: true },
      { id: 'received_on', label: 'تاريخ الوصول', type: 'date', value: i ? i.received_on : '' },
      { id: 'notes', label: 'ملاحظات', value: i ? i.notes : '' },
    ], (v) => {
      const row = { contract: v.contract, name: v.name, amount_jod: Number(v.amount_jod), received_on: v.received_on || null, notes: v.notes || null };
      return i ? sb().from('acc_investors').update(row).eq('id', i.id) : sb().from('acc_investors').insert(row);
    });
    $('accInvAdd').addEventListener('click', () => inv(null));
    out.querySelectorAll('[data-inv]').forEach((b) => b.addEventListener('click', () => inv(D.investors.find((x) => x.id === b.dataset.inv))));
    $('accRates').addEventListener('click', () => form('أسعار الصرف', [
      { id: 'jod_gbp', label: '1 دينار = كم باوند', type: 'number', value: r.jod_gbp, required: true },
      { id: 'usd_gbp', label: '1 دولار = كم باوند', type: 'number', value: r.usd_gbp, required: true },
      { id: 'usd_jod', label: '1 دولار = كم دينار', type: 'number', value: r.usd_jod, required: true },
      { id: 'eur_jod', label: '1 يورو = كم دينار', type: 'number', value: r.eur_jod, required: true },
    ], (v) => sb().from('acc_settings').update({ jod_gbp: Number(v.jod_gbp), usd_gbp: Number(v.usd_gbp), usd_jod: Number(v.usd_jod), eur_jod: Number(v.eur_jod) }).eq('id', 1)));
  }

  /* ---------- المستحقات ---------- */
  function drawDues(out) {
    const unpaid = D.dues.filter((d) => !paidDue(d)), paid = D.dues.filter(paidDue);
    const total = unpaid.reduce((t, d) => t + dueJod(d), 0);
    const row = (d) => {
      const done = paidDue(d), late = !done && d.due_on && d.due_on < today();
      return `<tr><td><b>${esc(d.specialist)}</b><small>${esc(d.about)}</small></td><td>${num(d.amount_usd)} $</td><td>${num(dueJod(d))}</td>
        <td>${d.due_on ? `<bdi dir="ltr">${d.due_on}</bdi>` : '—'}${late ? '<small class="acc-minus">متأخرة</small>' : ''}</td>
        <td>${done ? `<span class="acc-plus">اندفع</span><small><bdi dir="ltr">${d.paid_on}</bdi></small>` : 'لا'}</td>
        <td style="white-space:nowrap;">${done ? `<button type="button" class="acc-btn sm" data-undo="${d.id}">تراجع</button>` : `<button type="button" class="acc-btn sm in" data-pay="${d.id}">دفعت</button> <button type="button" class="acc-btn sm" data-due="${d.id}">تعديل</button> <button type="button" class="acc-btn sm" data-rm="${d.id}">حذف</button>`}</td></tr>`;
    };
    out.innerHTML = `<div class="acc-bar"><button type="button" class="acc-btn sm" id="accDueAdd">+ مستحق جديد</button></div>
      <div class="acc-total">غير مدفوع: ${num(total)} دينار (${unpaid.length})</div>
      <p class="acc-note">هذه القائمة تُدار يدوياً. تبويب «مستحقات الأخصائيين» (المحسوب من الجلسات) منفصل عنها.</p>
      <div class="acc-wrap"><table><thead><tr><th>الأخصائي</th><th>بالدولار</th><th>بالدينار</th><th>موعد الدفع</th><th>الحالة</th><th></th></tr></thead><tbody>
      ${[...unpaid, ...paid].map(row).join('') || '<tr><td colspan="6">لا يوجد.</td></tr>'}</tbody></table></div>`;
    const find = (id) => D.dues.find((x) => x.id === id);
    const due = (d) => form(d ? 'تعديل مستحق' : 'مستحق جديد', [
      { id: 'specialist', label: 'الأخصائي', value: d ? d.specialist : '', required: true },
      { id: 'about', label: 'عن ماذا', value: d ? d.about : '' },
      { id: 'amount_usd', label: 'المبلغ (دولار)', type: 'number', value: d ? d.amount_usd : '', required: true },
      { id: 'due_on', label: 'موعد الدفع', type: 'date', value: d ? d.due_on : '' },
    ], (v) => {
      const r = { specialist: v.specialist, about: v.about || null, amount_usd: Number(v.amount_usd), due_on: v.due_on || null };
      return d ? sb().from('acc_dues').update(r).eq('id', d.id) : sb().from('acc_dues').insert(r);
    });
    $('accDueAdd').addEventListener('click', () => due(null));
    out.querySelectorAll('[data-due]').forEach((b) => b.addEventListener('click', () => due(find(b.dataset.due))));
    out.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', async () => { if (confirm('حذف هذا المستحق؟')) await save(sb().from('acc_dues').delete().eq('id', b.dataset.rm), 'انحذف'); }));
    out.querySelectorAll('[data-pay]').forEach((b) => b.addEventListener('click', () => {
      const d = find(b.dataset.pay), own = ownerAcc().name;
      form('دفع: ' + d.specialist, [
        { id: 'date', label: 'تاريخ الدفع', type: 'date', value: today(), required: true },
        { id: 'account', label: 'من أي حساب', type: 'select', value: own, options: D.accounts.map((a) => [a.name, a.name + ' (' + CUR[a.currency] + ')']) },
        { id: 'amount', label: 'المبلغ المدفوع بعملة الحساب (المقترح بالدينار)', type: 'number', value: dueJod(d), required: true },
      ], (v) => sb().rpc('acc_pay_due', { p_due: d.id, p_date: v.date, p_account: v.account, p_amount: Number(v.amount) }));
    }));
    out.querySelectorAll('[data-undo]').forEach((b) => b.addEventListener('click', async () => {
      const d = find(b.dataset.undo);
      if (!confirm('تراجع عن الدفع؟ سيُحذف المصروف المرتبط به.')) return;
      if (d.entry_id) { const r = await sb().from('acc_entries').update({ deleted_at: new Date().toISOString() }).eq('id', d.entry_id); if (r.error) { toast('تعذّر التراجع', 'err'); return; } }
      await save(sb().from('acc_dues').update({ paid_on: null, entry_id: null }).eq('id', d.id), 'تم التراجع');
    }));
  }

  /* ---------- الأسئلة المعلّقة ---------- */
  function drawNotes(out) {
    out.innerHTML = `<div class="acc-bar"><button type="button" class="acc-btn sm" id="accNoteAdd">+ ملاحظة</button></div>
      <div class="acc-wrap"><table><thead><tr><th>الموضوع</th><th>السؤال</th><th>الجواب</th><th>الحالة</th><th></th></tr></thead><tbody>
      ${D.notes.map((n) => `<tr><td><b>${esc(n.item)}</b><small>${n.noted_on ? `<bdi dir="ltr">${n.noted_on}</bdi>` : ''}${n.amount != null ? ' · ' + num(n.amount) : ''}</small></td><td>${esc(n.question)}</td><td>${esc(n.answer) || '—'}</td><td>${n.done ? '<span class="acc-plus">انحل</span>' : 'معلّق'}</td>
        <td style="white-space:nowrap;"><button type="button" class="acc-btn sm" data-note="${n.id}">تعديل</button> <button type="button" class="acc-btn sm" data-rmn="${n.id}">حذف</button></td></tr>`).join('') || '<tr><td colspan="5">لا يوجد.</td></tr>'}
      </tbody></table></div>`;
    const note = (n) => form(n ? 'تعديل ملاحظة' : 'ملاحظة جديدة', [
      { id: 'item', label: 'الموضوع', value: n ? n.item : '', required: true },
      { id: 'question', label: 'السؤال', value: n ? n.question : '' },
      { id: 'answer', label: 'الجواب', value: n ? n.answer : '' },
      { id: 'done', label: 'الحالة', type: 'select', value: n && n.done ? '1' : '0', options: [['0', 'معلّق'], ['1', 'انحل']] },
    ], (v) => {
      const r = { item: v.item, question: v.question || null, answer: v.answer || null, done: v.done === '1' };
      return n ? sb().from('acc_notes').update(r).eq('id', n.id) : sb().from('acc_notes').insert({ ...r, noted_on: today(), sort: D.notes.length + 1 });
    });
    $('accNoteAdd').addEventListener('click', () => note(null));
    out.querySelectorAll('[data-note]').forEach((b) => b.addEventListener('click', () => note(D.notes.find((x) => x.id === b.dataset.note))));
    out.querySelectorAll('[data-rmn]').forEach((b) => b.addEventListener('click', async () => { if (confirm('حذف هذه الملاحظة؟')) await save(sb().from('acc_notes').delete().eq('id', b.dataset.rmn), 'انحذفت'); }));
  }

  /* ---------- النوافذ والحفظ ---------- */
  const errText = (e) => (/received_required/.test(e.message) ? 'اكتب المبلغ الواصل لأن عملة الحسابين مختلفة.'
    : /already_paid/.test(e.message) ? 'هذا المستحق مدفوع من قبل.'
    : /duplicate key/.test(e.message) ? 'هذا الرقم مستخدم من قبل.' : 'تعذّر الحفظ: ' + e.message);

  async function save(request, okMsg) {
    const { error } = await request;
    if (error) { console.error(error); toast(errText(error), 'err'); return false; }
    toast(okMsg || 'تم الحفظ', 'ok'); await load(); return true;
  }

  function modal(html) {
    const m = document.createElement('div'); m.className = 'acc-modal';
    m.innerHTML = `<div class="acc-box" role="dialog" aria-modal="true">${html}</div>`;
    const key = (e) => { if (e.key === 'Escape') close(); };
    const close = () => { m.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', key); };
    document.addEventListener('keydown', key);
    document.body.appendChild(m); document.body.style.overflow = 'hidden';
    return { el: m, close, q: (s) => m.querySelector(s) };
  }

  const fieldHtml = (f) => `<div class="acc-f" data-wrap="${f.id}"><label for="af_${f.id}">${esc(f.label)}</label>${f.type === 'select'
    ? `<select id="af_${f.id}">${f.options.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(f.value) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`
    : f.type === 'textarea' ? `<textarea id="af_${f.id}">${esc(f.value)}</textarea>`
    : `<input id="af_${f.id}" type="${f.type || 'text'}"${f.type === 'number' ? ' step="any" inputmode="decimal"' : ''} value="${esc(f.value)}">`}</div>`;

  // نموذج عام: submit يرجّع طلب Supabase أو نص خطأ
  function form(title, fields, submit) {
    const m = modal(`<h3>${esc(title)}</h3>${fields.map(fieldHtml).join('')}<div class="acc-err" role="alert"></div>
      <div class="acc-acts"><button type="button" class="acc-btn pri" data-ok>حفظ</button><button type="button" class="acc-btn" data-no>إلغاء</button></div>`);
    m.q('[data-no]').addEventListener('click', m.close);
    m.q('[data-ok]').addEventListener('click', async () => {
      const v = Object.fromEntries(fields.map((f) => [f.id, m.q('#af_' + f.id).value.trim()]));
      const missing = fields.find((f) => f.required && !v[f.id]);
      if (missing) { m.q('.acc-err').textContent = 'عبّي: ' + missing.label; return; }
      const ok = m.q('[data-ok]'); ok.disabled = true;
      const res = await submit(v);
      if (typeof res === 'string') { m.q('.acc-err').textContent = res; ok.disabled = false; return; }
      if (res.error) { console.error(res.error); m.q('.acc-err').textContent = errText(res.error); ok.disabled = false; return; }
      m.close(); toast('تم الحفظ', 'ok'); await load();
    });
  }

  function editEntry(entry, preset) {
    if (!D) return;
    const own = ownerAcc().name;
    const v = entry || { entry_date: today(), kind: preset || 'expense', account: preset === 'income' || preset === 'transfer' ? 'Stripe' : own, amount: '', to_account: 'Wise', received: null, category: preset === 'income' ? 'إيراد جلسات' : '', description: '', notes: '' };
    const accOpts = D.accounts.map((a) => [a.name, a.name + ' (' + CUR[a.currency] + ')']);
    const fields = [
      { id: 'kind', label: 'النوع', type: 'select', value: v.kind, options: Object.entries(KINDS) },
      { id: 'entry_date', label: 'التاريخ', type: 'date', value: v.entry_date },
      { id: 'account', label: 'الحساب', type: 'select', value: v.account, options: accOpts },
      { id: 'amount', label: 'المبلغ', type: 'number', value: v.amount },
      { id: 'to_account', label: 'إلى حساب', type: 'select', value: v.to_account || 'Wise', options: accOpts },
      { id: 'received', label: 'المبلغ الواصل', type: 'number', value: v.received },
      { id: 'category', label: 'التصنيف', type: 'select', value: v.category || '', options: [['', '—']] },
      { id: 'description', label: 'البيان', value: v.description },
      { id: 'notes', label: 'ملاحظات (اختياري)', type: 'textarea', value: v.notes },
    ];
    const m = modal(`<h3>${entry ? 'تعديل حركة' : 'حركة جديدة'}</h3>
      <div class="acc-two">${fields.slice(0, 4).map(fieldHtml).join('')}</div>
      <div class="acc-two" data-fx><div class="acc-f"><label for="afxA">دفعت بعملة ثانية؟ اكتب المبلغ</label><input id="afxA" type="number" step="any" inputmode="decimal"></div>
        <div class="acc-f"><label for="afxC">العملة</label><select id="afxC"></select></div></div>
      <div class="acc-two">${fields.slice(4, 6).map(fieldHtml).join('')}</div>
      ${fields.slice(6).map(fieldHtml).join('')}
      <div class="acc-err" role="alert"></div>
      <div class="acc-acts"><button type="button" class="acc-btn pri" data-ok>حفظ</button>${entry ? '' : '<button type="button" class="acc-btn" data-more>حفظ وإضافة ثانية</button>'}<button type="button" class="acc-btn" data-no>إلغاء</button></div>`);
    const el = (id) => m.q('#af_' + id);
    const fxRates = () => (D.acc[el('account').value].currency === 'JOD' ? { USD: ['دولار', D.rates.usd_jod], EUR: ['يورو', D.rates.eur_jod] } : { USD: ['دولار', D.rates.usd_gbp] });
    function sync() {
      const kind = el('kind').value, cur = D.acc[el('account').value].currency, move = kind === 'transfer';
      m.q('label[for="af_amount"]').textContent = 'المبلغ (' + CUR[cur] + ')';
      m.q('[data-wrap="to_account"]').style.display = move ? '' : 'none';
      const toCur = D.acc[el('to_account').value].currency;
      m.q('[data-wrap="received"]').style.display = move && toCur !== cur ? '' : 'none';
      m.q('label[for="af_received"]').textContent = 'المبلغ الواصل (' + CUR[toCur] + ')';
      const flow = ['expense', 'expense_refund'].includes(kind) ? 'expense' : ['income', 'client_refund'].includes(kind) ? 'income' : null;
      m.q('[data-wrap="category"]').style.display = flow ? '' : 'none';
      const keep = el('category').value || v.category || '';
      el('category').innerHTML = '<option value="">— اختر —</option>' + D.categories.filter((c) => c.flow === flow).map((c) => `<option${c.name === keep ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
      const fx = fxRates(), had = m.q('#afxC').value;
      m.q('#afxC').innerHTML = Object.entries(fx).map(([k, x]) => `<option value="${k}"${k === had ? ' selected' : ''}>${x[0]}</option>`).join('');
    }
    function convert() {
      const a = Number(m.q('#afxA').value), x = fxRates()[m.q('#afxC').value];
      if (a > 0 && x) el('amount').value = (Math.round(a * x[1] * 100) / 100).toFixed(2);
    }
    ['kind', 'account', 'to_account'].forEach((id) => el(id).addEventListener('change', () => { sync(); if (id === 'account') convert(); }));
    m.q('#afxA').addEventListener('input', convert); m.q('#afxC').addEventListener('change', convert);
    m.q('[data-no]').addEventListener('click', m.close);
    sync();

    async function submit(more) {
      const err = m.q('.acc-err'), kind = el('kind').value, account = el('account').value, move = kind === 'transfer';
      const row = {
        kind, account, entry_date: el('entry_date').value, amount: Number(el('amount').value),
        to_account: move ? el('to_account').value : null,
        received: move && D.acc[el('to_account').value].currency !== D.acc[account].currency ? Number(el('received').value) || null : null,
        category: m.q('[data-wrap="category"]').style.display === 'none' ? null : el('category').value || null,
        description: el('description').value.trim(), notes: el('notes').value.trim() || null,
      };
      if (!row.entry_date) { err.textContent = 'اختر التاريخ.'; return; }
      if (!(row.amount > 0)) { err.textContent = 'المبلغ لازم يكون رقم موجب.'; return; }
      if (move && row.to_account === account) { err.textContent = 'اختر حسابين مختلفين.'; return; }
      if (['expense', 'expense_refund', 'income', 'client_refund'].includes(kind) && !row.category) { err.textContent = 'اختر التصنيف.'; return; }
      if (!row.description) { err.textContent = 'اكتب البيان.'; return; }
      const fx = m.q('#afxA').value;
      if (fx && !entry) row.notes = [row.notes, fx + ' ' + fxRates()[m.q('#afxC').value][0] + ' (محوّلة تقديرياً)'].filter(Boolean).join(' | ');
      const same = live().find((e) => (!entry || e.id !== entry.id) && e.entry_date === row.entry_date && e.account === account && e.kind === kind && Math.abs(e.amount - row.amount) < 0.005);
      if (same && !entry && !confirm('في حركة بنفس التاريخ والحساب والمبلغ: «' + same.description + '». متأكد إنها مش مكررة؟')) return;
      // سعر الصرف المحفوظ يبقى كما هو، ويُعاد تحديده فقط إذا تغيّرت العملة
      row.gbp_rate = entry && D.acc[entry.account].currency === D.acc[account].currency ? entry.gbp_rate : null;
      m.el.querySelectorAll('[data-ok],[data-more]').forEach((b) => { b.disabled = true; });
      const { error } = entry ? await sb().from('acc_entries').update(row).eq('id', entry.id) : await sb().from('acc_entries').insert(row);
      m.el.querySelectorAll('[data-ok],[data-more]').forEach((b) => { b.disabled = false; });
      if (error) { console.error(error); err.textContent = errText(error); return; }
      toast('تم الحفظ', 'ok');
      await load();
      if (more) { ['amount', 'received', 'description', 'notes'].forEach((id) => { el(id).value = ''; }); m.q('#afxA').value = ''; err.textContent = ''; el('amount').focus(); } else m.close();
    }
    m.q('[data-ok]').addEventListener('click', () => submit(false));
    const mo = m.q('[data-more]'); if (mo) mo.addEventListener('click', () => submit(true));
  }
})();
