// Builds one PDF kit per model + reference PNGs, from research/coverlets/index.html
const {chromium}=require('playwright');
const fs=require('fs');const path=require('path');
const R='/home/user/portfolio/research';
const COV=R+'/coverlets3/';
const OUT=R+'/prompts/sets-geo/';
const {CW,line}=require(R+'/prompts/sets-geo/make-prompts.js');
fs.mkdirSync(OUT,{recursive:true});

const STYLE=`For every image in this chat: photorealistic editorial interior photography for a quiet-luxury Egyptian home-textile brand. Calm, airy bedroom, warm off-white plaster walls, pale natural oak or travertine, linen curtains, soft natural morning light from a side window, gentle realistic shadows. Fabrics look real: matte cotton, visible weave texture, natural soft creases, no plastic sheen. Minimal styling: at most one ceramic vase with a few dry stems, or one linen-bound book. Shot on a full-frame camera, true-to-life colours, no filters. No people's faces, no text, no logos, no watermarks.
Embroidery rule: industrial multi-head machine embroidery, fine glossy 40wt thread, flat uniform stitches, small identical repeated units (never hand embroidery).
Weaving rule: the bedspread is a woven cotton jacquard with an all-over repeating geometric pattern (never printed, never a central medallion, never flowers or leaves); its weave construction is part of the design.
The images I attach are flat design references (drawings and fabric swatches): copy their pattern, colours and placement exactly, but render everything as real fabric in a real room.`;

// parse prompts from the master txt so there is one source of truth
const txt=fs.readFileSync(R+'/prompts/2026-12-10-collection-geo.txt','utf8');
function section(id){
  const start=txt.indexOf('الطقم '+id+' –');
  const after=txt.indexOf('################################################################\n',txt.indexOf('\n',txt.indexOf('################################################################\n',start)+1)+1);
  const body=txt.slice(txt.indexOf('\n',txt.indexOf('################################################################\n',start))+1, after<0?undefined:after);
  const shots=[];let neg='';
  const re=/^(\d+)\) (.+)\n([\s\S]*?)(?=\n\n|\n*$)/gm;let m;
  while((m=re.exec(body))){shots.push({n:m[1],t:m[2],p:m[3].trim()})}
  const nm=body.match(/^Negative[^\n]*: (.+)$/m); if(nm) neg=nm[1];
  return {shots,neg};
}

const MODELS={
 H:{slug:'H-dawayer',title:'دواير',formula:'ط1 + ط4: كوفرتة ماتلاسيه + ملاية مطرزة + 2 خدادية أبليك 75×55',sheetFill:'#F4F0E8',
    refs:[['cov','الكوفرتة: قصاصة 40×40 سم من النسيج'],['p0','الملاية: شريط التطريز على القلبة'],['p1','خدادية الأبليك 75×55 (اتنين زي بعض)']]},
 I:{slug:'I-noqat',title:'نقط',formula:'ط1: كوفرتة دبل فيس بتتقلب + ملاية مطرزة + 2 خدادية بوشّين 75×55',sheetFill:'#EDE8DE',
    refs:[['cov','الكوفرتة: قصاصة 40×40 سم من النسيج'],['p0','الملاية: شريط التطريز على القلبة'],['p1','الخدادية 75×55 (اتنين زي بعض)']]},
 J:{slug:'J-moka3abat',title:'مكعبات',formula:'ط1: كوفرتة 3 لحمات + ملاية مطرزة + 2 خدادية ببرواز 75×55',sheetFill:'#F7F4EE',
    refs:[['cov','الكوفرتة: قصاصة 40×40 سم من النسيج'],['p0','الملاية: شريط التطريز على القلبة'],['p1','الخدادية 75×55 ببرواز (اتنين زي بعض)']]},
 K:{slug:'K-medmak',title:'مدماك',formula:'ط1: كوفرتة تركيبات نسج + ملاية مطرزة + 2 خدادية بشريط طوب 75×55',sheetFill:'#F4F0E8',
    refs:[['cov','الكوفرتة: قصاصة 40×40 سم من النسيج'],['p0','الملاية: شريط التطريز على القلبة'],['p1','الخدادية 75×55 (اتنين زي بعض)']]}
};
const ATTACH={
 H:{1:['board','cov','p0','p1'],2:['board'],3:['cov'],4:['cov'],5:['p1'],6:['p0'],7:['board']},
 I:{1:['board','cov','p0','p1'],2:['board'],3:['cov'],4:['cov'],5:['p0'],6:['p1'],7:['board']},
 J:{1:['board','cov','p0','p1'],2:['board'],3:['cov'],4:['cov'],5:['p1'],6:['p0'],7:['board']},
 K:{1:['board','cov','p0','p1'],2:['board'],3:['cov'],4:['cov'],5:['p1'],6:['p1'],7:['board']}
};
const IDS=Object.keys(MODELS);

(async()=>{
 const b=await chromium.launch();
 const page=await b.newPage({viewport:{width:1200,height:900}});
 await page.goto('file://'+COV+'index.html');await page.waitForTimeout(800);
 const defs=await page.evaluate(()=>document.querySelector('svg[aria-hidden="true"]').outerHTML);
 const data=await page.evaluate(()=>{const o={};for(const id of ['h','i','j','k']){const s=document.getElementById('model-'+id);
   o[id.toUpperCase()]={bed:s.querySelectorAll('.view svg')[0].outerHTML,close:s.querySelectorAll('.view svg')[1].outerHTML,
   pieces:[...s.querySelectorAll('.piece')].map(p=>({svg:p.querySelector('svg').outerHTML,t:p.querySelector('b').textContent,d:p.querySelector('span').textContent})),
   name:s.querySelector('h2').textContent,info:s.querySelector('.info table').outerHTML}};return o});
 const shot=await b.newPage({viewport:{width:1000,height:1000},deviceScaleFactor:2});
 const sized=(svg,w,h)=>svg.replace(/^<svg /,`<svg width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" `);
 const absDefs=defs.replace(/href="([a-z\-]+\.jpg)"/g,(m,f)=>`href="file://${COV}${f}"`);
 async function png(html,w,h,file){
   await shot.setViewportSize({width:w,height:h});
   const tmp='/tmp/claude-0/s/692673877142/scratchpad/kits/tmp.html';
   fs.writeFileSync(tmp,`<!DOCTYPE html><html><head><style>html,body{margin:0;background:#fff}</style></head><body>${absDefs}${html.replace(/href="gingham\.jpg"/g,`href="file://${COV}gingham.jpg"`)}</body></html>`);
   await shot.goto('file://'+tmp);
   await shot.waitForTimeout(500);await shot.screenshot({path:file,clip:{x:0,y:0,width:w,height:h}});
 }
 for(const id of IDS){
  const M=MODELS[id],D=data[id],dir=OUT+M.slug+'/';fs.mkdirSync(dir,{recursive:true});
  const files={};
  // coverlet close swatch
  files.cov=dir+'ref-1-coverlet-weave.png';
  await png(sized(D.close,800,800),800,800,files.cov);
  // coverlet on bed
  files.bed=dir+'coverlet-on-bed.png';
  await png(sized(D.bed,650,800).replace('preserveAspectRatio="xMidYMid slice"','preserveAspectRatio="xMidYMid meet"'),650,800,files.bed);
  // pieces
  let k=2;
  for(let i=0;i<D.pieces.length;i++){
    const isWide=/viewBox="0 0 75 55"/.test(D.pieces[i].svg);
    const w=isWide?900:900,h=isWide?660:(id==='A'&&i===0?240:540);
    files['p'+i]=dir+`ref-${k++}-piece-${i+1}.png`;
    await png(sized(D.pieces[i].svg,w,h).replace('preserveAspectRatio="xMidYMid slice"','preserveAspectRatio="xMidYMid meet"'),w,h,files['p'+i]);
  }
  // set board: flat lay top view
  let cush=D.pieces.filter(p=>/viewBox="0 0 75 55"/.test(p.svg)).map(p=>p.svg);if(cush.length===1)cush=[cush[0],cush[0]];
  const band=/viewBox="0 0 60 16"/.test(D.pieces[0].svg)?D.pieces[0].svg:null;
  const nest=(svg,x,y,w,h)=>svg.replace(/^<svg /,`<svg x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" `);
  const covFill=D.bed.match(/fill="url\(#(p[A-Z]_[A-Z]+)\)"/)[1];
  let board=`<svg viewBox="0 0 260 300" width="1040" height="1200" xmlns="http://www.w3.org/2000/svg"><rect width="260" height="300" fill="#EFEAE2"/>
   <rect x="10" y="10" width="240" height="280" rx="3" fill="${M.sheetFill}" stroke="#0002" stroke-width=".5"/>
   ${band?nest(band,10,74,240,16):''}
   <rect x="10" y="92" width="240" height="198" fill="url(#${covFill})" stroke="#0002" stroke-width=".5"/>
   ${cush.map((c,i)=>{const w=82,h=60,x0=i?136:42;return `<rect x="${x0+1.5}" y="13.5" width="${w}" height="${h}" fill="#00000022"/>`+nest(c,x0,12,w,h)}).join('')}
  </svg>`;
  files.board=dir+'ref-0-set-board.png';
  await png(board,1040,1200,files.board);
  const pid=covFill.split('_')[0];files.cw={};
  for(const k in CW){files.cw[k]=dir+`cw-${k}.png`;await png(`<svg viewBox="0 0 40 40" width="600" height="600"><rect width="40" height="40" fill="url(#${pid}_${k})"/></svg>`,600,600,files.cw[k]);}
  M.files=files;M.D=D;
 }
 // ---------- PDFs ----------
 const pdfPage=await b.newPage();
 const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 const img=f=>'file://'+f;
 for(const id of IDS){
  const M=MODELS[id],F=M.files,{shots,neg}=section(id);
  const refList=[['board','صورة الطقم مع بعض (فلات لاي من فوق)'],...M.refs];
  const refNo={};refList.forEach(([k],i)=>refNo[k]=i+1);
  const NM={"board": "set-together", "cov": "coverlet-weave", "p0": "piece-1", "p1": "piece-2", "p2": "piece-3", "gingham": "gingham-back"};
  refList.forEach(([k],i)=>{const ext=path.extname(F[k]);const nf=path.dirname(F[k])+'/'+String(i+1).padStart(2,'0')+'-'+NM[k]+ext;if(F[k]!==nf){fs.renameSync(F[k],nf);F[k]=nf}});
  const att=ATTACH[id];
  const html=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;700&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:14mm}
body{font-family:'Readex Pro',sans-serif;color:#2b2722;font-size:11.5pt;line-height:1.75;margin:0}
h1{font-size:24pt;margin:0 0 2mm}h2{font-size:15pt;margin:0 0 4mm;padding-bottom:2mm;border-bottom:1px solid #d9d0c2}
.sub{color:#6f665b;margin:0 0 6mm}
.pg{page-break-after:always}.pg:last-child{page-break-after:auto}
.hero{width:100%;border:1px solid #e4ddd2;border-radius:6px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:6mm;align-items:start}
.two img{width:100%;border:1px solid #e4ddd2;border-radius:6px}
.cap{font-size:9.5pt;color:#6f665b;margin-top:1mm}
.refs{display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.ref{border:1px solid #e4ddd2;border-radius:6px;padding:3mm;break-inside:avoid}
.ref img{width:100%;height:40mm;object-fit:contain;background:#faf8f4;border-radius:4px}
.ref b{display:block;margin-top:2mm}
.num{display:inline-block;min-width:7mm;text-align:center;background:#2b2722;color:#fff;border-radius:4mm;font-size:9pt;margin-inline-end:2mm}
.box{border:1px solid #d9d0c2;border-radius:6px;padding:3mm 4mm;margin:0 0 5mm;break-inside:avoid}
.box h3{margin:0 0 1.5mm;font-size:12pt}
.att{font-size:10pt;color:#6f665b;margin-bottom:2mm}
pre{direction:ltr;text-align:left;white-space:pre-wrap;font-family:'DejaVu Sans Mono',monospace;font-size:8.6pt;line-height:1.5;background:#f6f3ee;border-radius:4px;padding:3mm;margin:0}
ol{margin:0;padding-inline-start:6mm}
table{border-collapse:collapse;width:100%;font-size:10pt}td{border-bottom:1px solid #eee5d8;padding:1.5mm 2mm;vertical-align:top}td:first-child{color:#6f665b;width:28mm}
.sw i{display:inline-block;font-style:normal;margin-inline-end:3mm}
.cws{display:grid;gap:3mm}.cwb{display:grid;grid-template-columns:30mm 1fr;gap:4mm;align-items:start;border:1px solid #e4ddd2;border-radius:6px;padding:2.5mm;break-inside:avoid}
.cwb img{width:30mm;height:30mm;border-radius:4px}.cwb b{font-size:12pt}.hx{display:block;direction:ltr;text-align:right;font-size:9pt;color:#6f665b}.cwb pre{font-size:7.8pt;margin-top:1.5mm}
</style></head><body>
<section class="pg">
 <h1>${esc(M.title)}</h1><p class="sub">${esc(M.formula)}</p>
 <img class="hero" src="${img(F.board)}">
 <div class="cap">الطقم من فوق: الكوفرتة، والملاية (قلبتها ظاهرة فوق)، و2 خدادية عند الراس. رسم توضيحي للتصميم، مش صورة حقيقية.</div>
</section>
<section class="pg">
 <h2>الكوفرتة</h2>
 <div class="two"><div><img src="${img(F.bed)}"><div class="cap">الكوفرتة على سرير 240 × 260 سم بنفس المقياس</div></div>
 <div><img src="${img(F.cov)}"><div class="cap">قصاصة 40 × 40 سم: شكل الوحدة من قريب</div></div></div>
 <div style="margin-top:6mm">${M.D.info.replace(/<div class="sw">/,'<div class="sw">')}</div>
</section>
<section class="pg">
 <h2>قطع الطقم</h2>
 ${M.D.pieces.map((p,i)=>`<div class="box"><div class="two" style="grid-template-columns:1.1fr 1fr"><img src="${img(F['p'+i])}" style="border:0"><div><h3>${esc(p.t)}</h3><div>${esc(p.d)}</div></div></div></div>`).join('')}
</section>
<section class="pg">
 <h2>الـ 5 ألوان</h2>
 <p>الموديل بيتعمل بالـ 5 ألوان دول. اختار لون، وانسخ السطر بتاعه بعد الستايل الثابت. الـ HEX تقريبي ويتطابق على كارتة الصباغة.</p>
 <div class="cws">${Object.keys(CW).map(k=>`<div class="cwb"><img src="${img(F.cw[k])}"><div><b>${esc(CW[k].n)}</b><span class="hx">${CW[k].L} · ${CW[k].M} · ${CW[k].D}</span><pre>${esc(line[id](CW[k]))}</pre></div></div>`).join('')}</div>
</section>
<section class="pg">
 <h2>الصور المرجعية (ارفعها في ChatGPT)</h2>
 <p>الصور دي موجودة كملفات لوحدها جنب الملف ده. قبل كل برومبت، ارفع الصور اللي أرقامها مكتوبة فوقه.</p>
 <div class="refs">${refList.map(([k,t])=>`<div class="ref"><img src="${img(F[k])}"><b><span class="num">${refNo[k]}</span>${esc(t)}</b><div class="cap" dir="ltr" style="text-align:right">${esc(path.basename(F[k]))}</div></div>`).join('')}</div>
</section>
<section>
 <h2>البرومبتات بالترتيب</h2>
 <div class="box"><h3>طريقة الشغل</h3><ol>
  <li>افتح شات جديد في ChatGPT للطقم ده بس.</li>
  <li>الصق «الستايل الثابت» تحت، وارفع معاه الصورة رقم 1 (الطقم مع بعض).</li>
  <li>بعده على طول الصق سطر الـ Colourway بتاع اللون اللي عايزه (صفحة «الـ 5 ألوان»). الصور المرجعية بالأوف وايت، فلو اخترت لون تاني، السطر ده هو اللي بيحدد الألوان.</li>
  <li>ابدأ بالصورة الرئيسية (رقم 1). لما تعجبك، كمّل في نفس الشات بالباقي بالترتيب.</li>
  <li>لو لون طلع غلط: <span dir="ltr">keep everything, only fix the colour of ... to ...</span></li>
  <li>دي صور تخيّل قبل الإنتاج. لما العينة تطلع، صوّرها هي.</li>
 </ol></div>
 <div class="box"><h3>الستايل الثابت (أول رسالة في الشات)</h3><div class="att">ارفع معاه: <span class="num">1</span></div><pre>${esc(STYLE)}</pre></div>
 ${shots.map(s=>`<div class="box"><h3>صورة ${s.n}: ${esc(s.t)}</h3><div class="att">ارفع معاه: ${(att[s.n]||[]).map(k=>`<span class="num">${refNo[k]}</span>`).join('')}</div><pre>${esc(s.p)}\n\nAvoid: ${esc(neg)}</pre></div>`).join('')}
 ${id==='B'?`<div class="box"><h3>الاختيار 2: الخداديتين كاروه</h3><div>في أي برومبت، غيّر <span dir="ltr">both in plain off-white cotton (#F5EDDD, the same tone as the gingham ground)</span> لـ <span dir="ltr">both in the same café gingham</span>، والحبوب لـ <span dir="ltr">milk white (#F7F3EA)</span>. وارفع الصورة <span class="num">${refNo.p2}</span> بدل <span class="num">${refNo.p1}</span>.</div></div>`:''}
</section>
</body></html>`;
  const hf=OUT+M.slug+'/kit.html';fs.writeFileSync(hf,html);
  await pdfPage.goto('file://'+hf);await pdfPage.waitForTimeout(1500);
  await pdfPage.pdf({path:OUT+M.slug+'.pdf',format:'A4',printBackground:true,margin:{top:'14mm',bottom:'14mm',left:'14mm',right:'14mm'}});
  // plain text prompts too
  fs.writeFileSync(OUT+M.slug+'/prompts.txt',[M.title+' – '+M.formula,'','== الستايل الثابت (ارفع معاه صورة 1) ==',STYLE,'','== سطر اللون (الصق واحد بس بعد الستايل) ==',...Object.keys(CW).map(k=>CW[k].n+': '+line[id](CW[k])),'',...shots.map(s=>`== صورة ${s.n}: ${s.t} ==\nارفع: ${(att[s.n]||[]).map(k=>refNo[k]+' ('+path.basename(F[k])+')').join('، ')}\n${s.p}\n\nAvoid: ${neg}\n`)].join('\n'));
  console.log(id,shots.length,'shots',Object.keys(F));
 }
 await b.close();
})();
