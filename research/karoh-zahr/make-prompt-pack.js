// باكدج البرومبتات اليدوي لكل موديل: PDF فيه كل صورة ببرومبتها كامل والصور المرجعية جنبها (لون كافيه)، و zip فيه المراجع بالخمس ألوان + البرومبتات نص.
// التشغيل بعد build.js: node research/karoh-zahr/make-prompt-pack.js
const {chromium}=require('playwright');const fs=require('fs');const {execSync}=require('child_process');
const ROOT='/home/user/portfolio/',OUT=ROOT+'research/karoh-zahr/';
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const b64=p=>'data:image/png;base64,'+fs.readFileSync(ROOT+p).toString('base64');
(async()=>{const br=await chromium.launch();const pg=await br.newPage();
 for(const m of ['karoh','zahr']){const jobs=JSON.parse(fs.readFileSync(`${OUT}${m}/session/jobs.json`));const name=jobs[0].name;
  const order=[3,1,2,4,5,6,7];const cf=order.map(n=>jobs.find(j=>j.colour==='CF'&&j.shot===n));
  const refName=r=>r.split('/').pop().replace('-CF.png','').replace(/-(OW|CF|GR|MV|KS)\.png$/,'');
  const html=`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><style>@page{size:A4;margin:11mm}body{font-family:'Readex Pro',sans-serif;color:#2b2722;font-size:10pt;line-height:1.6;margin:0}
  h1{font-size:19pt;margin:0 0 2mm}h2{font-size:13pt;margin:0 0 2mm}.pg{page-break-after:always}.refs{display:flex;gap:3mm;margin:2mm 0 3mm}.refs figure{margin:0;flex:1;text-align:center;font-size:8.5pt}.refs img{width:100%;max-height:62mm;object-fit:contain;border:1px solid #ddd5c8;border-radius:3px;background:#f6f2ec}
  pre{direction:ltr;text-align:left;white-space:pre-wrap;font-family:'DejaVu Sans Mono',monospace;font-size:7.6pt;line-height:1.45;background:#f7f4ef;border:1px solid #e6dfd3;border-radius:4px;padding:3mm;margin:0}ol li{margin-bottom:1mm}.tag{background:#efe6d8;border-radius:3px;padding:0 4px}</style></head><body>
  <div class="pg"><h1>${esc(name)} – البرومبتات بالصور المرجعية</h1>
  <p>لون الكافيه (CF). البرومبتات بالإنجليزي جاهزة للنسخ في ChatGPT أو أي مولّد بيقبل صور مرجعية. البرومبتات والمراجع بالخمس ألوان في ملف الـzip.</p>
  <h2>الطريقة</h2><ol>
  <li>ابدأ بصورة <b>الماكرو</b> (صورة 3): ارفع مرجعها والصق البرومبت.</li>
  <li>في باقي الصور ارفع صورة الماكرو اللي طلعت <b>أول صورة</b> (اسمها مثلًا fabric-closeup)، وبعدها المراجع المكتوبة، وضيف في أول البرومبت: <span class="tag" dir="ltr">The first image is a close-up of the real woven fabric of this bedspread: match its yarns, weave texture and sheen exactly.</span> ده اللي بيخلي الكوفرتة تبان نسيج مش بطانية.</li>
  <li>اطلب الجودة العالية، وبنفس المقاس المكتوب (طولي 1024×1536 أو عرضي 1536×1024 أو مربع).</li>
  <li>للألوان التانية: نفس البرومبت، بس بدّل سطر <span dir="ltr">Colours (...)</span> والمراجع بتاعة اللون ده (في الـzip).</li></ol></div>
  ${cf.map(j=>`<div class="pg"><h2>صورة ${j.shot}: ${esc(j.title)} <small style="font-weight:400;color:#7a7066">(${j.size})</small></h2>
  <div class="refs">${j.shot!==3?`<figure><div style="height:40mm;display:flex;align-items:center;justify-content:center;border:1px dashed #c9bba6;border-radius:3px;font-size:9pt">صورة الماكرو اللي طلعت<br>(ارفعها الأول)</div></figure>`:''}${j.refs.map(r=>`<figure><img src="${b64(r)}"><figcaption>${refName(r)}</figcaption></figure>`).join('')}</div>
  <pre>${esc(j.prompt)}</pre></div>`).join('')}</body></html>`;
  const tmp='/tmp/claude-0/s/692673877142/scratchpad/pp.html';fs.writeFileSync(tmp,html);await pg.goto('file://'+tmp);await pg.pdf({path:`${OUT}${m}/prompts-with-refs-CF.pdf`,format:'A4',printBackground:true});
  // zip: المراجع بالخمس ألوان + برومبت كل صورة نص
  const Z=`/tmp/claude-0/s/692673877142/scratchpad/pack-${m}/`;execSync(`rm -rf ${Z} && mkdir -p ${Z}`);
  for(const k of ['OW','CF','GR','MV','KS']){fs.mkdirSync(Z+k);const js=order.map(n=>jobs.find(j=>j.colour===k&&j.shot===n));const refs=new Set();js.forEach(j=>j.refs.forEach(r=>refs.add(r)));
   for(const r of refs)fs.copyFileSync(ROOT+r,Z+k+'/'+r.split('/').pop());
   fs.writeFileSync(Z+k+'/prompts.txt',js.map(j=>`==================== صورة ${j.shot}: ${j.title} (${j.size}) ====================\nارفع: ${j.shot!==3?'صورة الماكرو اللي طلعت + ':''}${j.refs.map(r=>r.split('/').pop()).join(' + ')}\n\n${j.prompt}\n`).join('\n'))}
  execSync(`cd ${Z} && rm -f ${OUT}${m}/prompt-pack-${m}.zip && zip -qr ${OUT}${m}/prompt-pack-${m}.zip .`)}
 await br.close();console.log('ok')})();
