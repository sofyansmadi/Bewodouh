/* ملفات مقدّم الخدمة داخل بوابة الأخصائيين + الرقم الوظيفي.
   يستخدم المتغيّرات العامة من الصفحة (sb, ME, t, esc, openTab) و CONTRACT من contract.js. */
let DOCS = null, EMP_NO = null;
const DOC_BUCKET = 'specialist-docs', DOC_MAX_BYTES = 50 * 1024 * 1024;
const DOC_IMG = '.jpg,.jpeg,.png,.webp,.heic,.heif,image/jpeg,image/png,image/webp';
const DOC_TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif', pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
const DOC_KINDS = [
  { k: 'photo', max: 1, ext: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'], accept: DOC_IMG,
    name: ['صورتك الشخصية', 'Your personal photo'], hint: ['صورة واضحة للوجه.', 'A clear photo of your face.'] },
  { k: 'identity', max: 2, ext: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'pdf'], accept: DOC_IMG + ',.pdf,application/pdf',
    name: ['إثبات الهوية أو جواز السفر', 'ID card or passport'], hint: ['صورة الهوية (الوجهين) أو صفحة جواز السفر.', 'Both sides of your ID, or the passport photo page.'] },
  { k: 'experience', max: 10, ext: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'pdf'], accept: DOC_IMG + ',.pdf,application/pdf',
    name: ['شهادات الخبرة', 'Experience certificates'], hint: ['بحد أقصى ١٠ شهادات.', 'Up to 10 certificates.'] },
  { k: 'profile_word', max: 1, ext: ['doc', 'docx'], accept: '.doc,.docx',
    name: ['ملف التعريف (Word)', 'Profile file (Word)'], hint: ['فيه روابط حساباتك على السوشيال ميديا، وعنوان سكنك بالتفصيل، ونبذة مختصرة عنك (Bio).', 'Your social media links, detailed home address and a short bio.'] },
  { k: 'academic', max: 30, ext: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'pdf'], accept: DOC_IMG + ',.pdf,application/pdf',
    name: ['🎓 الشهادات الأكاديمية', '🎓 Academic certificates'], hint: ['جميع شهاداتك الجامعية كاملة، المصدّقة والمعتمدة.', 'All your university certificates, complete, certified and accredited.'] },
];
const empText = () => (EMP_NO === null ? '' : String(EMP_NO).padStart(3, '0'));
const docsOf = (k) => (DOCS || []).filter(d => d.kind === k);
const docsMissing = () => (DOCS === null ? [] : DOC_KINDS.filter(x => !docsOf(x.k).length));

async function loadDocs() {
  const [n, d] = await Promise.all([
    sb.from('specialist_numbers').select('employee_no').eq('specialist_id', ME.id).maybeSingle(),
    sb.from('specialist_documents').select('*').eq('specialist_id', ME.id).order('created_at', { ascending: true }),
  ]);
  EMP_NO = n.data ? n.data.employee_no : null;
  DOCS = d.error ? null : d.data;
  docsChrome();
}
function docsChrome() {
  const missing = docsMissing().length;
  const badge = document.querySelector('#tabs [data-tab="docs"] .count');
  if (badge) { badge.textContent = missing; badge.classList.toggle('hidden', !missing); }
  let box = document.getElementById('docBanner');
  if (!box) { box = document.createElement('div'); box.id = 'docBanner'; document.getElementById('tzBanner').insertAdjacentElement('afterend', box); }
  // بانر واحد بكل مرة: إذا العقد لسا ما توقّع، بانره هو الأهم
  const contractPending = typeof CONTRACT !== 'undefined' && CONTRACT && CONTRACT.open && !CONTRACT.signed;
  box.innerHTML = missing && !contractPending ? `<div class="card" style="margin-top:12px; border-color:#FFB89A;"><b>${t('📁 كمّل ملفك', '📁 Complete your file')}</b>
    <p class="muted" style="margin:6px 0 10px; line-height:1.8;">${t('ناقصنا: ', 'Still needed: ')}${docsMissing().map(x => t(...x.name)).join(t('، ', ', '))}</p>
    <button class="btn" type="button" id="docGo">${t('ارفع ملفاتك', 'Upload your documents')}</button></div>` : '';
  const go = document.getElementById('docGo'); if (go) go.addEventListener('click', () => openTab('docs'));
}

/* تصغير الصور الكبيرة قبل الرفع (بتضل مقروءة وبتاخد مساحة أقل). الـPDF والوورد بينرفعوا زي ما هم. */
async function docShrink(file, ext) {
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext) || file.size < 1.5 * 1024 * 1024) return null;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 2600 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(bmp, 0, 0, cv.width, cv.height);
    const blob = await new Promise(res => cv.toBlob(res, 'image/jpeg', 0.86));
    return blob && blob.size < file.size ? blob : null;
  } catch (_) { return null; }
}

async function docUpload(kind, files, say) {
  const spec = DOC_KINDS.find(x => x.k === kind), room = spec.max - docsOf(kind).length;
  if (files.length > room) return say(t(`بتقدر تضيف ${room} ملف كمان بس بهاي الخانة.`, `You can add only ${room} more file(s) here.`), true);
  for (const [i, file] of files.entries()) {
    let ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!spec.ext.includes(ext)) return say(t('نوع الملف غير مقبول: ', 'This file type is not accepted: ') + file.name, true);
    say(t('جارٍ الرفع... ', 'Uploading... ') + (files.length > 1 ? `${i + 1}/${files.length}` : ''));
    const small = await docShrink(file, ext);
    if (small) ext = 'jpg';
    const body = small || new Blob([file], { type: DOC_TYPES[ext] });
    if (body.size > DOC_MAX_BYTES) return say(t('الملف أكبر من ٥٠ ميغا. صغّره أو قسّمه: ', 'This file is over 50 MB. Compress or split it: ') + file.name, true);
    const path = `${ME.id}/${kind}/${crypto.randomUUID()}.${ext}`;
    const up = await sb.storage.from(DOC_BUCKET).upload(path, body, { contentType: DOC_TYPES[ext], upsert: false });
    if (up.error) { console.error(up.error); return say(t('تعذّر رفع الملف. جرّب مرة ثانية، وإذا تكرر افتح تذكرة دعم.', 'Upload failed. Try again, and if it keeps happening open a support ticket.'), true); }
    const ins = await sb.from('specialist_documents').insert({ specialist_id: ME.id, kind, file_path: path, file_name: file.name.slice(-200), size_bytes: body.size }).select().single();
    if (ins.error) { console.error(ins.error); await sb.storage.from(DOC_BUCKET).remove([path]); return say(t('تعذّر حفظ الملف.', 'Could not save the file.'), true); }
    DOCS.push(ins.data);
  }
  docsChrome(); renderDocs(); return true;
}

async function docView(path) {
  const w = window.open('', '_blank');
  const r = await sb.storage.from(DOC_BUCKET).createSignedUrl(path, 300);
  if (r.error || !w) { if (w) w.close(); alert(t('تعذّر فتح الملف.', 'Could not open the file.')); return; }
  w.location = r.data.signedUrl;
}

function renderDocs() {
  const box = document.getElementById('tab-docs');
  const head = `<h2 class="title">${t('ملفاتي', 'My documents')}</h2>`;
  if (DOCS === null) { box.innerHTML = head + `<p class="muted">${t('تعذّر التحميل. حدّث الصفحة.', 'Could not load. Refresh the page.')}</p>`; return; }
  const size = (b) => (b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1) + ' MB');
  box.innerHTML = head + (EMP_NO !== null
    ? `<div class="card" style="margin-bottom:14px;"><span class="muted">${t('رقمك الوظيفي', 'Your employee number')}</span><div class="kufi" style="font-size:28px; font-weight:900; color:var(--ink); letter-spacing:2px;"><bdi dir="ltr">${empText()}</bdi></div></div>`
    : `<p class="muted" style="margin-bottom:14px;">${t('رقمك الوظيفي بيتولّد تلقائياً بعد ما توقّع العقد.', 'Your employee number is created automatically once you sign the agreement.')}</p>`)
    + `<div class="privacy">${t('ملفاتك خاصة: ما بشوفها غيرك وإدارة بوضوح، وما بتظهر على الموقع.', 'Your files are private: only you and the Bewoduh team can see them, and they are not shown on the website.')}</div>`
    + DOC_KINDS.map(spec => {
      const list = docsOf(spec.k), full = list.length >= spec.max;
      return `<div class="card" style="margin-bottom:12px;" data-kind="${spec.k}">
        <div style="display:flex; justify-content:space-between; gap:10px; flex-wrap:wrap; align-items:center;"><h3 style="font-size:15px;">${t(...spec.name)}</h3>
          <span class="badge${list.length ? ' ok' : ''}">${list.length ? t('مرفوع', 'Uploaded') + (spec.max > 1 ? ` · ${list.length}` : '') : t('مطلوب', 'Required')}</span></div>
        <p class="muted" style="margin:4px 0 8px; line-height:1.8;">${t(...spec.hint)}</p>
        ${spec.k === 'profile_word' ? `<p style="margin-bottom:8px;"><a class="lnk" href="/specialist-portal/bewoduh-profile-template.docx" download>${t('⬇ نزّل النموذج وعبّيه', '⬇ Download the template and fill it in')}</a></p>` : ''}
        ${list.map(d => `<div class="srow"><span style="flex:1; min-width:160px; word-break:break-word;"><bdi>${esc(d.file_name)}</bdi> <bdi class="muted" dir="ltr">${size(d.size_bytes)}</bdi></span>
          <button type="button" class="btn2" data-view="${esc(d.file_path)}">${t('عرض', 'View')}</button>
          <button type="button" class="btn2 danger" data-del="${esc(d.id)}">${t('حذف', 'Delete')}</button></div>`).join('')}
        ${full ? '' : `<label class="btn2" style="display:inline-block; margin-top:8px; cursor:pointer;">${spec.max > 1 ? t('＋ إضافة ملفات', '＋ Add files') : t('＋ اختر الملف', '＋ Choose file')}
          <input type="file" data-up="${spec.k}" accept="${spec.accept}"${spec.max > 1 ? ' multiple' : ''} style="position:absolute; width:1px; height:1px; opacity:0;"></label>`}
        <div class="msg"></div></div>`;
    }).join('');
  box.querySelectorAll('input[data-up]').forEach(inp => inp.addEventListener('change', async () => {
    const card = inp.closest('[data-kind]'), msg = card.querySelector('.msg'), files = [...inp.files];
    if (!files.length) return;
    inp.disabled = true;
    const kind = inp.dataset.up;
    let failed = '';
    const say = (m, bad) => { msg.className = bad ? 'msg err' : 'msg'; msg.textContent = m; if (bad) failed = m; };
    try { await docUpload(kind, files, say); } catch (e) { console.error(e); say(t('تعذّر رفع الملف.', 'Upload failed.'), true); }
    if (failed) { docsChrome(); renderDocs(); const m = box.querySelector(`[data-kind="${kind}"] .msg`); m.className = 'msg err'; m.textContent = failed; }
  }));
  box.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => docView(b.dataset.view)));
  box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
    const d = DOCS.find(x => x.id === b.dataset.del);
    if (!d || !confirm(t('حذف هذا الملف؟', 'Delete this file?'))) return;
    b.disabled = true;
    const r = await sb.from('specialist_documents').delete().eq('id', d.id);
    if (r.error) { console.error(r.error); b.disabled = false; alert(t('تعذّر الحذف.', 'Could not delete.')); return; }
    await sb.storage.from(DOC_BUCKET).remove([d.file_path]);
    DOCS = DOCS.filter(x => x.id !== d.id); docsChrome(); renderDocs();
  }));
}
