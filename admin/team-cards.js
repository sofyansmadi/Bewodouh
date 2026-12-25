/* تبديل صور الفريق دفعة واحدة بالبطاقات الجديدة (أدمن بصلاحية الفريق).
   تُختار ملفات المجلد Bewoduh-Team-Cards كلها؛ رقم أول اسم الملف يحدد صاحب البطاقة.
   الصور القديمة تبقى بالتخزين، وروابطها محفوظة بجدول specialists_photo_backup_20261205. */
(function () {
  const MAP = {"100":["da427fdd-41e2-4cb4-90a3-d89e22d0220e"],"101":["5e5cf874-7cab-4fb2-83f0-01d1dc0e5f18"],"102":["8fe3a4e5-aa32-4c08-b2a7-9ed9481466dc"],"103":["9839abc4-78e4-4d2e-8e04-379ee60f9301"],"104":["5ce12756-4377-4d17-9913-54d0e6470e31"],"105":["db037e84-71b5-4668-a263-9da216d4d705","76339038-bc3f-4669-a548-31666b1b534d"],"106":["0332262c-3e1c-4f6c-a695-6c0b07f78c95"],"107":["8725b420-3655-4015-96f9-d3a044f94b12"],"108":["a9ebbbed-2dc0-4cb3-a135-38187ae2298e"],"109":["74717065-3b1c-43b9-9963-ce01bbfd8dea"],"110":["ef55135f-3bc5-46ce-b2b5-2db097102f03"],"111":["0678b8fd-394a-45f7-82ff-cbe1caadcade"],"112":["bfc99e18-497a-4a49-a8e8-cbdd59a69a4c"],"113":["1223931e-eb7b-4611-af48-13997be65ae6"],"114":["d322cf1e-2d6c-43fc-9d7f-216b199d0016"],"115":["f45a1b70-36ed-40e4-afed-24b626129f13"],"116":["318a1698-dac9-4726-bae1-06f1f73b9f91"],"117":["2a753900-43ff-4f13-a589-bea4c6988c02"],"118":["5ef82885-7e1f-4695-8054-b938a12f4634"],"119":["e465bd12-129e-44ac-9f74-8e1dd1d322a2"],"120":["1c9370da-7668-4ca7-8bfe-dcd6af590661"],"121":["e90f59d5-4b7d-475c-b62b-f56b372c9551"],"122":["d24fcfa8-0b1f-4127-8bc0-716418c0fb92"],"123":["6bd5f23b-0ff6-4aa5-8550-7616f6aaba0e"],"124":["2eeea6c6-c4ac-4af4-9e57-dd1a8d16a59e"],"125":["0b51331f-c847-4e13-b51b-895587af5728"],"126":["e8b60fc1-3c6f-485d-b645-62ce9c635dd3"],"127":["3d47ebed-7087-4726-85ad-4063bbf6065f"],"128":["db5c79ac-6192-4ec5-9f9d-5387209d8a11"]};
  const picked = new Map();   // الملفات المختارة تتجمع حتى لو اختيرت على دفعات
  const BUCKET = 'specialist-photos';
  function mount() {
    const panel = document.getElementById('tab-team');
    if (!panel || document.getElementById('bwCards') || typeof canAccess !== 'function' || !canAccess('team')) return;
    const box = document.createElement('div');
    box.id = 'bwCards';
    box.style.cssText = 'border:1px solid var(--fog-dim);background:#fff;border-radius:14px;padding:14px 16px;margin-bottom:16px;';
    box.innerHTML = '<b style="display:block;margin-bottom:4px;">تبديل صور الفريق بالبطاقات الجديدة</b>' +
      '<p style="font-size:12.5px;color:var(--text-muted-light);margin:0 0 10px;">اختر ملفات مجلد sawsan work من سطح المكتب (⌘A). كل بطاقة تذهب لصاحبها حسب الرقم بأول اسم الملف.</p>' +
      '<input type="file" id="bwCardsFiles" accept="image/jpeg" multiple> <button type="button" class="btn-secondary" id="bwCardsGo" style="padding:8px 16px;">رفع وتبديل</button>' +
      '<p id="bwCardsMsg" style="font-size:13px;margin:8px 0 0;white-space:pre-line;"></p>';
    const title = panel.querySelector('.section-sub');
    if (title) title.insertAdjacentElement('afterend', box); else panel.prepend(box);
    box.querySelector('#bwCardsGo').addEventListener('click', run);
    box.querySelector('#bwCardsFiles').addEventListener('change', (e) => {
      for (const f of e.target.files) { const n = (f.name.match(/^(\d{3}) - .*\.jpe?g$/i) || [])[1]; if (n && MAP[n]) picked.set(n, { f, n }); }
      document.getElementById('bwCardsMsg').textContent = 'جاهزة للرفع: ' + picked.size + ' بطاقة.';
    });
  }
  async function run() {
    const msg = document.getElementById('bwCardsMsg'), btn = document.getElementById('bwCardsGo');
    const say = (t, c) => { msg.style.color = c || ''; msg.textContent = t; };
    const files = [...picked.values()];
    if (!files.length) return say('ما لقيت بطاقات. اختر ملفات الصور من مجلد sawsan work.', '#9C3F47');
    btn.disabled = true;
    const stamp = Date.now(), failed = [];
    let done = 0;
    const one = async ({ f, n }) => {
      try {
        for (const id of MAP[n]) {
        const path = 'cards/' + id + '-' + stamp + '.jpg';
        const up = await supabaseClient.storage.from(BUCKET).upload(path, f, { contentType: 'image/jpeg' });
        if (up.error) throw up.error;
        const url = supabaseClient.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
        const res = await supabaseClient.from('specialists').update({ photo_url: url }).eq('id', id).select('id');
        if (res.error) throw res.error;
        if (!res.data || !res.data.length) throw new Error('لم يتحدّث السجل');
        }
      } catch (e) { console.error(n, e); failed.push(f.name + ' — ' + (e.message || 'خطأ')); }
      say('جارٍ الرفع... ' + (++done) + ' من ' + files.length);
    };
    const queue = files.slice();
    await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await one(queue.shift()); }));
    btn.disabled = false;
    picked.clear();
    say('تم تبديل ' + (files.length - failed.length) + ' صورة.' + (failed.length ? '\nتعذّر ' + failed.length + ':\n' + failed.slice(0, 15).join('\n') : ''), failed.length ? '#9C3F47' : '#2E6B45');
    if (typeof loadTeam === 'function') loadTeam();
  }
  document.addEventListener('click', (e) => { if (e.target.closest('.admin-tab[data-tab="team"]')) setTimeout(mount, 50); });
  const timer = setInterval(() => { const p = document.getElementById('tab-team'); if (p && p.style.display !== 'none') mount(); if (document.getElementById('bwCards')) clearInterval(timer); }, 1000);
})();
