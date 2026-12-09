// Builds one PDF kit per model + reference PNGs, from research/coverlets/index.html
const {chromium}=require('playwright');
const fs=require('fs');const path=require('path');
const R='/home/user/portfolio/research';
const COV=R+'/coverlets/';
const OUT=R+'/prompts/sets/';
fs.mkdirSync(OUT,{recursive:true});

const STYLE=`For every image in this chat: photorealistic editorial interior photography for a quiet-luxury Egyptian home-textile brand. Calm, airy bedroom, warm off-white plaster walls, pale natural oak or travertine, linen curtains, soft natural morning light from a side window, gentle realistic shadows. Fabrics look real: matte cotton, visible weave texture, natural soft creases, no plastic sheen. Minimal styling: at most one ceramic vase with a few dry stems, or one linen-bound book. Shot on a full-frame camera, true-to-life colours, no filters. No people's faces, no text, no logos, no watermarks.
Embroidery rule: industrial multi-head machine embroidery, fine glossy 40wt thread, flat uniform stitches, small identical repeated units (never hand embroidery).
Weaving rule: the bedspread is a woven cotton jacquard with an all-over repeating pattern (never printed, never a central medallion).
The images I attach are flat design references (drawings and fabric swatches): copy their pattern, colours and placement exactly, but render everything as real fabric in a real room.`;

// parse prompts from the master txt so there is one source of truth
const txt=fs.readFileSync(R+'/prompts/2026-12-08-sets-shoot.txt','utf8');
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
 A:{slug:'A-mashrabiya',title:'شبكة المشربية',formula:'ط1: كوفرتة نسيج + ملاية مطرزة + خداديات مطرزة 75×55',
    sheetFill:'#FFFFFF',pillowFill:'#FFFFFF',
    refs:[['cov','الكوفرتة: قصاصة 40×40 سم من النسيج'],['p0','الملاية وكيس المخدة: شريط التطريز'],['p1','الخدادية 75×55']]},
 B:{slug:'B-sanabel',title:'سنابل',formula:'ط5: كوفرتة نسيج + ملاية وكفر كاروه كافيه + خدادية 75×55 ببرواز وسنابل في الركن',
    sheetFill:'url(#gK)',pillowFill:'url(#gK)',
    refs:[['cov','الكوفرتة: قصاصة 40×40 سم من النسيج'],['p0','الملاية والكفر: كاروه كافيه'],['p1','الخدادية: أوف وايت سادة'],['p2','الخدادية: كاروه']]},
 C:{slug:'C-nile-wave',title:'تموّج النيل',formula:'ط3 + ط4: كوفرتة نسيج + ملاية مطبوعة منت وضهر كاروه + خدادية مطرزة وخدادية أبليك 75×55',
    sheetFill:'url(#dsMint)',pillowFill:'url(#dsMint)',
    refs:[['cov','الكوفرتة: قصاصة 40×40 سم من النسيج'],['p0','الملاية والكفر: قماش «جنينة صغيرة» منت'],['gingham','ضهر الكفر: كاروه'],['p1','الخدادية المطرزة'],['p2','خدادية الأبليك']]}
};
// which refs to attach per shot
const ATTACH={
 A:{1:['board','cov','p0','p1'],2:['board','cov'],3:['cov'],4:['cov'],5:['p0'],6:['p1'],7:['board']},
 B:{1:['board','cov','p0','p1','p2'],2:['board'],3:['cov','p0'],4:['cov'],5:['p1'],6:['cov','p0'],7:['p1','p2'],8:['board']},
 C:{1:['board','cov','p0','gingham','p1','p2'],2:['board'],3:['cov','gingham'],4:['cov'],5:['p2'],6:['p1'],7:['p1','p2'],8:['board']}
};

(async()=>{
 const b=await chromium.launch();
 const page=await b.newPage({viewport:{width:1200,height:900}});
 await page.goto('file://'+COV+'index.html');await page.waitForTimeout(800);
 const defs=await page.evaluate(()=>document.querySelector('svg[aria-hidden="true"]').outerHTML);
 const data=await page.evaluate(()=>{const o={};for(const id of ['a','b','c']){const s=document.getElementById('model-'+id);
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
 for(const id of ['A','B','C']){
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
  if(id==='C'){files.gingham=dir+`ref-${k++}-gingham-back.png`;fs.copyFileSync(COV+'gingham.jpg',files.gingham.replace('.png','.jpg'));files.gingham=files.gingham.replace('.png','.jpg');}
  // set board: flat lay top view
  let cush=D.pieces.filter(p=>/viewBox="0 0 75 55"/.test(p.svg)).map(p=>p.svg);if(cush.length===1)cush=[cush[0],cush[0]];
  const band=id==='A'?D.pieces[0].svg:null;
  const nest=(svg,x,y,w,h)=>svg.replace(/^<svg /,`<svg x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" `);
  const covFill=D.bed.match(/fill="url\(#(p[A-Z0-9]+)\)"/)[1];
  let board=`<svg viewBox="0 0 260 300" width="1040" height="1200" xmlns="http://www.w3.org/2000/svg"><rect width="260" height="300" fill="#EFEAE2"/>
   <rect x="10" y="10" width="240" height="280" rx="3" fill="${M.sheetFill}" stroke="#0002" stroke-width=".5"/>
   <rect x="22" y="16" width="100" height="48" rx="8" fill="${M.pillowFill}" stroke="#0002" stroke-width=".5"/><rect x="138" y="16" width="100" height="48" rx="8" fill="${M.pillowFill}" stroke="#0002" stroke-width=".5"/>
   ${band?nest(band,22,44,100,14)+nest(band,138,44,100,14):''}
   <rect x="10" y="78" width="240" height="212" fill="url(#${covFill})" stroke="#0002" stroke-width=".5"/>
   <rect x="10" y="74" width="240" height="${band?20:14}" fill="${M.sheetFill}" stroke="#0002" stroke-width=".4"/>
   ${band?nest(band,10,76,240,16):''}
   ${id==='C'?'<path d="M250 78 L250 120 L212 78Z" fill="url(#gingC)" stroke="#0002" stroke-width=".4"/>':''}
   ${cush.map((c,i)=>{const n=cush.length;const w=75,h=55,gap=6,tot=n*w+(n-1)*gap,x0=130-tot/2+i*(w+gap);return `<rect x="${x0+1.5}" y="${118+1.5}" width="${w}" height="${h}" fill="#0000001c"/>`+nest(c,x0,118,w,h)}).join('')}
  </svg>`;
  if(id==='C') board=board.replace('<rect width="260"','<defs><pattern id="gingC" width="30" height="13" patternUnits="userSpaceOnUse"><image href="gingham.jpg" width="30" height="13" preserveAspectRatio="none"/></pattern></defs><rect width="260"');
  files.board=dir+'ref-0-set-board.png';
  await png(board,1040,1200,files.board);
  M.files=files;M.D=D;
 }
 // ---------- PDFs ----------
 const pdfPage=await b.newPage();
 const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 const img=f=>'file://'+f;
 for(const id of ['A','B','C']){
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
</style></head><body>
<section class="pg">
 <h1>${esc(M.title)}</h1><p class="sub">${esc(M.formula)}</p>
 <img class="hero" src="${img(F.board)}">
 <div class="cap">الطقم مع بعض من فوق: الكوفرتة، والملاية والكفر، والمخدات، والخداديات. رسم توضيحي للتصميم، مش صورة حقيقية.</div>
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
 <h2>الصور المرجعية (ارفعها في ChatGPT)</h2>
 <p>الصور دي موجودة كملفات لوحدها جنب الملف ده. قبل كل برومبت، ارفع الصور اللي أرقامها مكتوبة فوقه.</p>
 <div class="refs">${refList.map(([k,t])=>`<div class="ref"><img src="${img(F[k])}"><b><span class="num">${refNo[k]}</span>${esc(t)}</b><div class="cap" dir="ltr" style="text-align:right">${esc(path.basename(F[k]))}</div></div>`).join('')}</div>
</section>
<section>
 <h2>البرومبتات بالترتيب</h2>
 <div class="box"><h3>طريقة الشغل</h3><ol>
  <li>افتح شات جديد في ChatGPT للطقم ده بس.</li>
  <li>الصق «الستايل الثابت» تحت، وارفع معاه الصورة رقم 1 (الطقم مع بعض).</li>
  <li>ابدأ بالصورة الرئيسية (رقم 1). لما تعجبك، كمّل في نفس الشات بالباقي بالترتيب.</li>
  <li>لو لون طلع غلط: <span dir="ltr">keep everything, only fix the colour of ... to ...</span></li>
  <li>دي صور تخيّل قبل الإنتاج. لما العينة تطلع، صوّرها هي.</li>
 </ol></div>
 <div class="box"><h3>الستايل الثابت (أول رسالة في الشات)</h3><div class="att">ارفع معاه: <span class="num">1</span></div><pre>${esc(STYLE)}</pre></div>
 ${shots.map(s=>`<div class="box"><h3>صورة ${s.n}: ${esc(s.t)}</h3><div class="att">ارفع معاه: ${(att[s.n]||[]).map(k=>`<span class="num">${refNo[k]}</span>`).join('')}</div><pre>${esc(s.p)}\n\nAvoid: ${esc(neg)}</pre></div>`).join('')}
</section>
</body></html>`;
  const hf=OUT+M.slug+'/kit.html';fs.writeFileSync(hf,html);
  await pdfPage.goto('file://'+hf);await pdfPage.waitForTimeout(1500);
  await pdfPage.pdf({path:OUT+M.slug+'.pdf',format:'A4',printBackground:true,margin:{top:'14mm',bottom:'14mm',left:'14mm',right:'14mm'}});
  // plain text prompts too
  fs.writeFileSync(OUT+M.slug+'/prompts.txt',[M.title+' – '+M.formula,'','== الستايل الثابت (ارفع معاه صورة 1) ==',STYLE,'',...shots.map(s=>`== صورة ${s.n}: ${s.t} ==\nارفع: ${(att[s.n]||[]).map(k=>refNo[k]+' ('+path.basename(F[k])+')').join('، ')}\n${s.p}\n\nAvoid: ${neg}\n`)].join('\n'));
  console.log(id,shots.length,'shots',Object.keys(F));
 }
 await b.close();
})();
