/* عقد مقدّم الخدمة داخل بوابة الأخصائيين: قراءة، تعبئة الملحق ١، توقيع إلكتروني، أو رفع نسخة ورقية.
   يستخدم المتغيّرات العامة من الصفحة (sb, ME, PROFILE, AUTH_EMAIL, t, esc, openTab). */
let CONTRACT = null;
const CT_CATS = { psychiatrist: ['طبيب نفسي', 'Psychiatrist'], psychologist: ['أخصائي نفسي', 'Psychologist'], life_coach: ['مدرب حياة', 'Life coach'], psychosocial: ['مقدّم دعم نفسي اجتماعي', 'Psychosocial support provider'] };
const CT_DOCS = { academic: ['شهادات علمية', 'Academic certificates'], licence: ['مزاولة مهنة', 'Practice licence'], accreditation: ['شهادات اعتماد', 'Accreditation'], experience: ['شهادات خبرة', 'Experience'] };

async function ctCall(body) {
  const { data, error } = await sb.functions.invoke('sign-contract', { body });
  if (!error) return data;
  let out = { error: 'network' };
  try { out = await error.context.json(); } catch (_) {}
  return out;
}

async function loadContract() {
  try { const r = await sb.rpc('my_contract_status'); CONTRACT = r.error ? null : r.data; } catch (_) { CONTRACT = null; }
  const pending = !!(CONTRACT && CONTRACT.open && !CONTRACT.signed);
  const tab = document.querySelector('#tabs [data-tab="contract"]');
  if (tab) { tab.classList.toggle('hidden', !(CONTRACT && (CONTRACT.open || CONTRACT.signed))); const c = tab.querySelector('.count'); if (c) c.classList.toggle('hidden', !pending); }
  let box = document.getElementById('ctBanner');
  if (!box) { box = document.createElement('div'); box.id = 'ctBanner'; document.getElementById('tzBanner').insertAdjacentElement('afterend', box); }
  box.innerHTML = pending ? `<div class="card" style="margin-top:12px; border-color:#FFB89A;"><b>${t('✍️ عندك عقد بانتظار التوقيع', '✍️ Your agreement is waiting for your signature')}</b>
    <p class="muted" style="margin:6px 0 10px; line-height:1.8;">${t('اقرأه، عبّئ بياناتك، ووقّع من هنا بدون طباعة.', 'Read it, fill in your details and sign here — no printing needed.')}</p>
    <button class="btn" type="button" id="ctGo">${t('افتح العقد', 'Open the agreement')}</button></div>` : '';
  const go = document.getElementById('ctGo'); if (go) go.addEventListener('click', () => openTab('contract'));
}

/* نص → صورة PNG شفافة (المتصفح يشكّل العربي صح)، بدقة ٤ أضعاف حجم ٩ نقاط */
async function ctTextPng(text, size = 36, weight = 500, color = '#0A393D') {
  const font = `${weight} ${size}px "IBM Plex Sans Arabic", "Inter", sans-serif`;
  try { await document.fonts.load(font, text); } catch (_) {}
  const cv = document.createElement('canvas'), x = cv.getContext('2d');
  x.font = font;
  const max = 690, lines = [];
  let line = '';
  String(text).split(/\s+/).filter(Boolean).forEach(word => {
    const next = line ? line + ' ' + word : word;
    if (line && x.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
  });
  if (line) lines.push(line);
  const lh = Math.round(size * 1.45);
  cv.width = Math.ceil(Math.max(...lines.map(l => x.measureText(l).width))) + 12;
  cv.height = lh * lines.length + 6;
  x.font = font; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.direction = /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr';
  lines.forEach((l, i) => x.fillText(l, cv.width / 2, lh * i + lh / 2 + 3));
  return cv.toDataURL('image/png').split(',')[1];
}

function ctPad(cv) {
  const ratio = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth || 320, h = 170;
  cv.width = w * ratio; cv.height = h * ratio;
  const x = cv.getContext('2d');
  x.scale(ratio, ratio); x.lineWidth = 2.4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#12329A';
  let down = false, last = null, box = null, length = 0;
  const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (w / r.width), (e.clientY - r.top) * (h / r.height)]; };
  const grow = ([px, py]) => { box = box ? [Math.min(box[0], px), Math.min(box[1], py), Math.max(box[2], px), Math.max(box[3], py)] : [px, py, px, py]; };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.setPointerCapture(e.pointerId); down = true; last = at(e); grow(last); });
  cv.addEventListener('pointermove', (e) => { if (!down) return; const p = at(e); x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke(); length += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p; grow(p); });
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { down = false; }));
  return {
    clear() { x.clearRect(0, 0, w, h); box = null; length = 0; },
    empty: () => length < 40,
    png() {
      const [a, b, c, d] = box, pad = 4;
      const sx = Math.max(0, (a - pad) * ratio), sy = Math.max(0, (b - pad) * ratio);
      const sw = Math.min(cv.width - sx, (c - a + pad * 2) * ratio), sh = Math.min(cv.height - sy, (d - b + pad * 2) * ratio);
      const out = document.createElement('canvas'), k = Math.min(1, 500 / sw);
      out.width = Math.max(1, Math.round(sw * k)); out.height = Math.max(1, Math.round(sh * k));
      out.getContext('2d').drawImage(cv, sx, sy, sw, sh, 0, 0, out.width, out.height);
      return out.toDataURL('image/png').split(',')[1];
    },
  };
}

const ctFile = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(f); });
const CT_ERR = {
  missing: ['في خانة ناقصة أو طويلة جداً.', 'A field is missing or too long.'], not_agreed: ['لازم تأشّر على الموافقة.', 'Please tick the agreement box.'],
  already_signed: ['العقد موقّع من قبل.', 'The agreement is already signed.'], closed: ['التوقيع غير متاح حالياً.', 'Signing is not open right now.'],
  bad_file: ['الملف غير مقبول. ارفع PDF أو صورة أقل من ١٠ ميغا.', 'File not accepted. Upload a PDF or image under 10 MB.'],
};
const ctErr = (code) => (CT_ERR[code] ? t(...CT_ERR[code]) : t('تعذّر الحفظ. جرّب مرة ثانية، وإذا تكرر افتح تذكرة دعم.', 'Could not save. Try again, and if it keeps happening open a support ticket.'));

async function renderContract() {
  const box = document.getElementById('tab-contract');
  const head = `<h2 class="title">${t('العقد', 'Agreement')}</h2>`;
  if (!CONTRACT || (!CONTRACT.open && !CONTRACT.signed)) { box.innerHTML = head + `<p class="muted">${t('ما في عقد بانتظارك.', 'There is no agreement waiting for you.')}</p>`; return; }
  if (CONTRACT.signed) {
    box.innerHTML = head + `<div class="card"><span class="badge ok">${t('موقّع', 'Signed')}</span>
      <p style="margin:10px 0 14px;">${t('وقّعت العقد بتاريخ ', 'You signed the agreement on ')}${esc(fmtD(CONTRACT.signed.signed_at))}${CONTRACT.signed.method === 'upload' ? t(' (نسخة مرفوعة)', ' (uploaded copy)') : ''}.</p>
      ${typeof empText === 'function' && empText() ? `<p style="margin:0 0 14px;">${t('رقمك الوظيفي: ', 'Your employee number: ')}<b dir="ltr">${empText()}</b></p>` : ''}
      <a class="btn" id="ctCopy" target="_blank" rel="noopener" style="display:inline-block; text-decoration:none;">${t('تنزيل نسختي', 'Download my copy')}</a></div>`;
    const r = await ctCall({ action: 'my_copy' }); if (r.url) document.getElementById('ctCopy').href = r.url;
    return;
  }
  const field = (id, label, value = '', extra = '') => `<div class="field"><label for="ct_${id}">${label}</label><input id="ct_${id}" maxlength="${id === 'qualifications' || id === 'specialisation' ? 200 : 100}" required value="${esc(value)}" ${extra}></div>`;
  box.innerHTML = head + `<p class="sub">${t('ثلاث خطوات: اقرأ، عبّئ بياناتك، ووقّع.', 'Three steps: read, fill in your details, sign.')}</p>
    <div class="card"><h3 style="font-size:15px; margin-bottom:8px;">${t('١. اقرأ العقد', '1. Read the agreement')}</h3>
      <a class="btn" id="ctRead" target="_blank" rel="noopener" style="display:inline-block; text-decoration:none;">${t('فتح العقد (PDF)', 'Open the agreement (PDF)')}</a></div>
    <form id="ctForm" novalidate>
    <div class="card" style="margin-top:14px;"><h3 style="font-size:15px; margin-bottom:12px;">${t('٢. بياناتك (الملحق ١)', '2. Your details (Schedule 1)')}</h3>
      ${field('full_name', t('الاسم الكامل كما في الهوية / جواز السفر', 'Full name as on your ID / passport'), ME.full_name)}
      ${field('nationality_id', t('الجنسية ورقم الهوية / جواز السفر', 'Nationality and ID / passport number'))}
      ${field('residence', t('بلد الإقامة والمدينة', 'Country and city of residence'))}
      <div class="field"><label for="ct_category">${t('الفئة', 'Category')}</label><select id="ct_category" required><option value="">${t('اختر', 'Choose')}</option>${Object.entries(CT_CATS).map(([k, v]) => `<option value="${k}">${t(...v)}</option>`).join('')}</select></div>
      ${field('specialisation', t('التخصص ومجالات العمل', 'Specialisation and areas of work'), (PROFILE && PROFILE.specialty) || '')}
      ${field('qualifications', t('المؤهلات العلمية (الدرجة، الجهة، السنة)', 'Qualifications (degree, institution, year)'))}
      <div class="field"><span class="lbl">${t('المستندات اللي قدّمتها', 'Documents you have submitted')}</span>${Object.entries(CT_DOCS).map(([k, v]) => `<label style="display:inline-flex; gap:6px; align-items:center; margin-inline-end:14px; font-size:14px;"><input type="checkbox" name="ct_doc" value="${k}" style="width:auto;"> ${t(...v)}</label>`).join('')}</div>
      ${field('years', t('سنوات الخبرة', 'Years of experience'), (PROFILE && PROFILE.years_experience) || '')}
      ${field('languages', t('لغات الجلسات', 'Session languages'), t('العربية', 'Arabic'))}
      ${field('phone', t('رقم الهاتف / واتساب', 'Phone / WhatsApp number'), '', 'type="tel" dir="ltr"')}
      <p class="muted" style="font-size:12.5px;">${t('البريد: ', 'Email: ')}<b dir="ltr">${esc(AUTH_EMAIL)}</b> · ${t('تاريخ السريان هو تاريخ توقيعك.', 'The effective date is the day you sign.')}</p></div>
    <div class="card" style="margin-top:14px;"><h3 style="font-size:15px; margin-bottom:12px;">${t('٣. التوقيع', '3. Sign')}</h3>
      <div class="field"><span class="lbl">${t('وقّع بإصبعك أو بالماوس داخل المربع', 'Sign inside the box with your finger or mouse')}</span>
        <canvas id="ctPadCv" style="width:100%; height:170px; border:1.5px dashed #0F7C75; border-radius:12px; background:#fff; touch-action:none; display:block;"></canvas>
        <button type="button" class="lnk" id="ctClear" style="background:none; border:none; cursor:pointer; padding:6px 0; font-family:inherit;">${t('مسح التوقيع', 'Clear signature')}</button></div>
      <div class="field" style="max-width:220px;"><label for="ct_initials">${t('أحرفك الأولى (بتنحط على كل صفحة)', 'Your initials (added to every page)')}</label><input id="ct_initials" maxlength="6" required placeholder="S.S"></div>
      <label style="display:flex; gap:8px; align-items:flex-start; margin:6px 0 14px; line-height:1.8; font-size:14px;"><input type="checkbox" id="ctAgree" style="width:auto; margin-top:6px;">
        <span>${t('قرأت العقد كاملاً بالعربي والإنجليزي وأوافق عليه، وأقرّ بأن بياناتي صحيحة، وأن توقيعي الإلكتروني ملزم لي.', 'I have read the whole agreement in Arabic and English and agree to it, my details are true, and my electronic signature binds me.')}</span></label>
      <button class="btn full" type="submit">${t('أوافق وأوقّع', 'Agree and sign')}</button><div class="msg" id="ctMsg"></div></div>
    </form>
    <details style="margin-top:14px;"><summary style="cursor:pointer;">${t('بتفضّل توقّع على الورق؟', 'Prefer to sign on paper?')}</summary>
      <div class="card" style="margin-top:8px;"><p class="muted" style="margin-bottom:10px; line-height:1.8;">${t('اطبع العقد، عبّئه ووقّع كل الصفحات، واجمعها بملف PDF واحد وارفعه.', 'Print it, fill it in, sign every page, scan all pages into one PDF and upload it.')}</p>
      <input type="file" id="ctUp" accept="application/pdf,image/jpeg,image/png"><button type="button" class="btn" id="ctUpBtn" style="margin-top:10px;">${t('ارفع النسخة الموقّعة', 'Upload signed copy')}</button><div class="msg" id="ctUpMsg"></div></div></details>`;

  const pad = ctPad(document.getElementById('ctPadCv'));
  document.getElementById('ctClear').addEventListener('click', () => pad.clear());
  ctCall({ action: 'read' }).then(r => { const a = document.getElementById('ctRead'); if (a && r.url) a.href = r.url; });
  const val = (id) => document.getElementById('ct_' + id).value.trim();
  document.getElementById('ctForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('ctMsg'), btn = e.target.querySelector('button[type=submit]');
    const fail = (m) => { msg.className = 'msg err'; msg.textContent = m; btn.disabled = false; };
    const keys = ['full_name', 'nationality_id', 'residence', 'specialisation', 'qualifications', 'years', 'languages', 'phone', 'initials'];
    const details = Object.fromEntries(keys.map(k => [k, val(k)]));
    details.category = val('category');
    details.documents = [...document.querySelectorAll('input[name=ct_doc]:checked')].map(x => x.value);
    if (keys.some(k => !details[k]) || !details.category) return fail(t('عبّئ كل الخانات.', 'Fill in all the fields.'));
    if (!details.documents.length) return fail(t('اختر المستندات اللي قدّمتها.', 'Select the documents you have submitted.'));
    if (pad.empty()) return fail(t('ارسم توقيعك داخل المربع.', 'Draw your signature in the box.'));
    if (!document.getElementById('ctAgree').checked) return fail(ctErr('not_agreed'));
    btn.disabled = true; msg.className = 'msg'; msg.textContent = t('جارٍ تجهيز نسختك...', 'Preparing your copy...');
    const images = {
      signature: pad.png(), initials: await ctTextPng(details.initials, 40, 700, '#12329A'), sign_name: await ctTextPng(details.full_name),
      category: await ctTextPng(CT_CATS[details.category][0] + ' · ' + CT_CATS[details.category][1]),
      documents: await ctTextPng(details.documents.map(k => CT_DOCS[k][0]).join('، ')),
    };
    for (const k of ['full_name', 'nationality_id', 'residence', 'specialisation', 'qualifications', 'years', 'languages', 'phone']) images[k] = await ctTextPng(details[k]);
    const r = await ctCall({ action: 'sign', details, images, agreed: true });
    if (!r.ok) return fail(ctErr(r.error));
    await loadContract(); await loadDocs(); setHello(); renderContract();
  });
  document.getElementById('ctUpBtn').addEventListener('click', async (e) => {
    const f = document.getElementById('ctUp').files[0], msg = document.getElementById('ctUpMsg');
    if (!f || f.size > 10 * 1024 * 1024) { msg.className = 'msg err'; msg.textContent = ctErr('bad_file'); return; }
    e.target.disabled = true; msg.className = 'msg'; msg.textContent = t('جارٍ الرفع...', 'Uploading...');
    const r = await ctCall({ action: 'upload', file: await ctFile(f) });
    if (!r.ok) { e.target.disabled = false; msg.className = 'msg err'; msg.textContent = ctErr(r.error); return; }
    await loadContract(); await loadDocs(); setHello(); renderContract();
  });
}
