/* تبديل صور الفريق دفعة واحدة بالبطاقات الجديدة (أدمن بصلاحية الفريق).
   تُختار ملفات المجلد Bewoduh-Team-Cards كلها؛ رقم أول اسم الملف يحدد صاحب البطاقة.
   الصور القديمة تبقى بالتخزين، وروابطها محفوظة بجدول specialists_photo_backup_20261205. */
(function () {
  const MAP = {"001":"688381ca-1294-4968-9951-4b81abf7cbdf","002":"d0a1ed28-6d1f-48c6-912c-4ecb8c882075","003":"7221bd8f-f14c-4e8c-b186-5a3b453e52d8","004":"2f7369f1-7937-4280-a9fc-1ee13d124190","005":"34d29b14-89ba-4ea4-be4b-0d33227bf478","006":"b8382698-9943-4e54-972c-25845fbb3eb8","007":"b34b83e3-914a-44a9-8ca1-a5cdedba14f8","008":"c6e3843a-53ee-4e70-aaf8-4eb69b4595fe","009":"a01de8d5-03d2-46b9-8949-6df4927fd2b1","010":"c9e17eb3-ffd0-4bdb-8fca-c8322c5de08d","011":"87871238-b618-44ef-9036-278b087bb548","012":"f6c63f9a-c684-4fa6-b84b-9880e289cdf8","013":"8733b879-d36d-434d-84c8-f1d0e242bd4f","014":"a870eca4-cbde-4e96-9941-34bc114713e8","015":"a1be87a4-2bc0-49a5-ad9d-56b42ed0236b","016":"f35101f0-9144-4307-8fb8-f2c597345cb7","017":"dd824d67-9343-4ccf-afa8-33d7634f6b2e","018":"2746612c-9273-4381-a0a2-63eeadf4be7c","019":"6aac8d9a-3f61-42ab-b49f-e0b937f7a7e3","020":"df944ac0-da4c-4a4e-8c59-c3fec70afc99","021":"205307b5-1fc7-4cbe-b378-333351886e10","022":"1a3ec7ae-2923-409d-854e-06fce799942b","023":"b270afdf-31b6-4b0c-866d-d51624d8a5af","024":"ace1605a-1cd4-4d78-a47f-937ed1434309","025":"9fac5da1-8a32-4f89-966f-5e7e998ada8c","026":"435726f3-3c82-4f10-9655-1e696d54fe19","027":"25d9cb84-bff8-4428-9692-cd1289b5cfc2","028":"18456a34-fcdb-4748-9951-a24c447f5024","029":"38df125b-a311-4c48-be87-beafe21a27a8","030":"657fb27a-c668-4529-9830-b0304cbebfc7","031":"71711e99-1d75-492a-b5cc-0d11e06a963b","032":"22676e65-3806-4b9e-9d60-6d0f1dea3ea1","033":"4cf52480-100d-4199-a632-97a25e068bdf","034":"fbe4363a-98a4-43da-870d-6005a5364eee","035":"1a07ea33-d215-4643-bd1c-21abc3601a27","036":"96ed3a66-4d2a-457b-b7f4-b5486233abf7","037":"d71e7825-cb50-4bee-be13-3c07a89c39c4","038":"b11b7698-8a3a-4248-847a-5e235122b943","039":"ef29e2b5-2ce2-47a2-b368-cbd0f9dbcaed","040":"d99cf596-24a7-4f59-8b6a-b89c870e0735","041":"f119d693-8dfb-4c80-b37f-8c80de39fec0","042":"29209766-5678-43f4-9503-5afcbe3689de","043":"0fc3a38f-93bf-410a-bfb3-ef67433a99a0","044":"0d4585bc-d08e-4b3a-9ca8-001547201cd2","045":"5ff4a8a3-a3e0-4deb-ba14-f8b42f015cd4","046":"c9ff7cb8-36af-4dba-a42d-2f9afdd087c5","047":"79543d88-7d52-4598-b6b5-71eb710a235c","048":"1e0f5bc2-c896-4491-9679-10910344d249","049":"398ff872-9afb-4cb7-ba49-b9a7700dc1cf","050":"904b4b74-2dd0-4f44-9616-c0bb14c0a2f0","051":"48fae958-1b4f-44ed-95a5-40da3c3a5c03","052":"84868df5-2f07-43cd-95ad-12f48d1ec9f8","053":"66c52cd2-a3b3-47e5-a151-8b9ee975a1ea","054":"72c085aa-08e3-4bc0-8c7e-d8d24c87847a","055":"f1e294c0-ac98-4c38-8c40-df61de009369","056":"ba282043-10c5-4c64-a32d-5a3ebd53577e","057":"9548d570-5d11-45f9-acbd-79f515fe3ef7","058":"d80526d0-fd37-4fc8-8c6d-59944d320b39","059":"953bf794-d9ce-4e77-8588-46c1e574c3ee","060":"5b337b64-5d3a-4c6a-9440-9f5875b4327c","061":"bb5b31c2-7f05-44f5-924f-236fcb9d3c4d","062":"5efe0775-8cff-48bb-870e-e2f5dc19e3ff","063":"7825ef0f-ed79-4f4d-88c3-2eacc3908401","064":"0348956d-5ff2-4c49-aa00-93d355c3676d","065":"c7323b3c-287e-4332-8c69-cb00b33939b7","066":"4c879714-45b9-4c3c-9c2d-4b7f2ea2e167","067":"899ac549-4f4a-48b9-bb61-37a09101bafd","068":"cf2b7fa4-6ecf-4ab8-91b1-c83c2eb5b3d8","069":"5d9f32e2-6257-40ee-b314-05d0def8381a","070":"417beff5-ed4c-4787-a585-8b655334cadb","071":"406f49bc-00f5-4087-b1a0-38ad16eb23c3","072":"544307dd-2b96-4793-88f4-1554af743921","073":"53415937-aee1-446a-8e72-7782c26b0ed3","074":"6940f3f6-f3d8-43b8-b8f5-477c74713b4d","075":"2541cb39-caac-4d3f-b26b-5332fead24df","076":"1ef3343f-7213-4a77-980e-5e0e34f10c1c","077":"41f08591-0901-49e3-8377-40f79f5c39f4","078":"a9d8228e-485c-4901-8b94-c046109bc077","079":"ef1af7ad-aecb-43ea-bbed-f7d92972c745","080":"a2b9f1cf-6b5d-4455-bf3a-d9f82a21e374","081":"3ce44d6b-a0f5-4ea7-9b73-57a9b6066024","082":"b599fd52-89a3-4159-aa82-ea22deaad8da","083":"78719b1e-ec36-4148-a768-42424a9b6dd0","084":"da427fdd-41e2-4cb4-90a3-d89e22d0220e","085":"9d251b36-6891-46d6-bfc9-a13a66ad7724","086":"01abb9e9-fef7-45be-b748-5774cd65aebb","087":"e7262536-334f-4182-ab14-43aa3476cfc7","088":"75453816-1644-4dcd-9f41-4ee5597add45","089":"40c5495a-ddc2-4f4d-86ab-1a6261c0c661","090":"73ced850-acbe-415f-9611-0a5d0c50f7d1","091":"19569ea2-a252-4a89-9621-1bc97635c9ab","092":"056a35eb-08d7-4210-895d-c48458a9aa3c","093":"4a3641bb-b36a-4b82-9fdd-e7fc6ac9fb37","094":"939e4cda-c1d6-4d55-8f8e-e3bf0fab52c2","095":"41f613a9-6b9c-4c58-b63c-2cabb03a4621","096":"12f865fd-068c-41ce-8a55-29bc2bd2efed","097":"85ff3b10-556c-46f2-bb9c-43adf00e355f","098":"b7539f79-c047-4baf-a1e2-15da8e361341","099":"9dc00e9e-4b85-46f4-944f-dbb7afbb0290"};
  const BUCKET = 'specialist-photos';
  function mount() {
    const panel = document.getElementById('tab-team');
    if (!panel || document.getElementById('bwCards') || typeof canAccess !== 'function' || !canAccess('team')) return;
    const box = document.createElement('div');
    box.id = 'bwCards';
    box.style.cssText = 'border:1px solid var(--fog-dim);background:#fff;border-radius:14px;padding:14px 16px;margin-bottom:16px;';
    box.innerHTML = '<b style="display:block;margin-bottom:4px;">تبديل صور الفريق بالبطاقات الجديدة</b>' +
      '<p style="font-size:12.5px;color:var(--text-muted-light);margin:0 0 10px;">اختر كل ملفات مجلد Bewoduh-Team-Cards من سطح المكتب (⌘A). كل بطاقة تذهب لصاحبها حسب الرقم بأول اسم الملف.</p>' +
      '<input type="file" id="bwCardsFiles" accept="image/jpeg" multiple> <button type="button" class="btn-secondary" id="bwCardsGo" style="padding:8px 16px;">رفع وتبديل</button>' +
      '<p id="bwCardsMsg" style="font-size:13px;margin:8px 0 0;white-space:pre-line;"></p>';
    const title = panel.querySelector('.section-sub');
    if (title) title.insertAdjacentElement('afterend', box); else panel.prepend(box);
    box.querySelector('#bwCardsGo').addEventListener('click', run);
  }
  async function run() {
    const msg = document.getElementById('bwCardsMsg'), btn = document.getElementById('bwCardsGo');
    const say = (t, c) => { msg.style.color = c || ''; msg.textContent = t; };
    const files = [...document.getElementById('bwCardsFiles').files]
      .map(f => ({ f, n: (f.name.match(/^(\d{3}) - .*\.jpe?g$/i) || [])[1] })).filter(x => x.n && MAP[x.n]);
    if (!files.length) return say('ما لقيت بطاقات. اختر ملفات الصور من مجلد Bewoduh-Team-Cards.', '#9C3F47');
    if (new Set(files.map(x => x.n)).size !== files.length) return say('في رقم مكرر بالملفات المختارة. اختر ملفات المجلد فقط.', '#9C3F47');
    if (!confirm('سيتم تبديل صور ' + files.length + ' من الفريق على الموقع. متأكد؟')) return;
    btn.disabled = true;
    const stamp = Date.now(), failed = [];
    let done = 0;
    const one = async ({ f, n }) => {
      try {
        const id = MAP[n], path = 'cards/' + id + '-' + stamp + '.jpg';
        const up = await supabaseClient.storage.from(BUCKET).upload(path, f, { contentType: 'image/jpeg' });
        if (up.error) throw up.error;
        const url = supabaseClient.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
        const res = await supabaseClient.from('specialists').update({ photo_url: url }).eq('id', id).select('id');
        if (res.error) throw res.error;
        if (!res.data || !res.data.length) throw new Error('لم يتحدّث السجل');
      } catch (e) { console.error(n, e); failed.push(f.name + ' — ' + (e.message || 'خطأ')); }
      say('جارٍ الرفع... ' + (++done) + ' من ' + files.length);
    };
    const queue = files.slice();
    await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await one(queue.shift()); }));
    btn.disabled = false;
    say('تم تبديل ' + (files.length - failed.length) + ' صورة.' + (failed.length ? '\nتعذّر ' + failed.length + ':\n' + failed.slice(0, 15).join('\n') : ''), failed.length ? '#9C3F47' : '#2E6B45');
    if (typeof loadTeam === 'function') loadTeam();
  }
  document.addEventListener('click', (e) => { if (e.target.closest('.admin-tab[data-tab="team"]')) setTimeout(mount, 50); });
  const timer = setInterval(() => { const p = document.getElementById('tab-team'); if (p && p.style.display !== 'none') mount(); if (document.getElementById('bwCards')) clearInterval(timer); }, 1000);
})();
