// طقم 5 قطع على نظام LAVA (كود 20 و21) للكاروه والزهر البري (طلب أحمد 2026-12-16):
// كوفرتة 240×260 + ملاية مطبوعة 240×275 + 2 كيس مخدة 50×70 مطرز + كيس مخدة طويلة 45×175 مطرز.
// التشغيل: node research/karoh-zahr/make-set5.js
// بيطلع في <id>/set5/: flatlay-<لون>.png، bed-<لون>.png، تفاصيل القطع، production/*.svg (بالمم)، set5-<id>.pdf
const fs=require('fs'),path=require('path'),vm=require('vm'),{createRequire}=require('module');
const DIR=__dirname+'/';
// نستخدم نفس دوال الرسم اللي في build.js من غير ما نشغّل البيلد
const src=fs.readFileSync(DIR+'build.js','utf8');const cut=src.indexOf('(async()=>{const b=await chromium.launch()');
const ctx={require:createRequire(DIR+'build.js'),console,__dirname:DIR};vm.createContext(ctx);
vm.runInContext(src.slice(0,cut)+';this.X={CW,K,OFF,mix,svgDoc,esc,DEFS,karCheck,kBand,BW,zDraw,zCluster,hCham,zr,MODELS};',ctx);
const {CW,K,OFF,mix,svgDoc,esc,DEFS,karCheck,kBand,BW,zDraw,zCluster,hCham,zr,MODELS}=ctx.X;
const {chromium}=require('playwright');
const TMP='/tmp/claude-0/s/692673877142/scratchpad/set5-tmp.html';

// ---------- المقاسات (مم) ----------
const S={cov:[2400,2600],sheet:[2400,2750],pc:[700,500],bol:[1750,450]},FL=40; // أكسفورد 4 سم في كيس المخدة

// ---------- الملاية المطبوعة: تكرار 640 مم (سلندر روتاري 640، يتأكد مع المطبعة) ----------
const REP=640;
const karPrint=(c,W,H,prod)=>{const col=prod?'#000':c.B;let s=`<rect width="${W}" height="${H}" fill="${prod?'#fff':OFF}"/>`;
 // شبكة 320 مم (مربعين في التكرار) من خطين رفيعين 1.2 مم بينهم 4 مم، زي الخطين الرفيعين في الكوفرتة
 for(let p=160;p<Math.max(W,H);p+=320)for(const d of [0,5.2]){if(p+d<W)s+=`<rect x="${p+d}" y="0" width="1.2" height="${H}" fill="${col}"/>`;if(p+d<H)s+=`<rect x="0" y="${p+d}" width="${W}" height="1.2" fill="${col}"/>`}
 return s};
// زهيرات منثورة من غير شبكة: التوزيع محسوب على تكرار 640 × 640 بيتقفل على نفسه، فالتكرار مش باين
const FLOR=(()=>{const R=zr(29),pts=[],d=(a,b)=>{let dx=Math.abs(a[0]-b[0]),dy=Math.abs(a[1]-b[1]);dx=Math.min(dx,REP-dx);dy=Math.min(dy,REP-dy);return Math.hypot(dx,dy)};
 for(let t=0;t<4000&&pts.length<30;t++){const p=[R()*REP,R()*REP];if(pts.every(q=>d(p,q)>112))pts.push(p)}
 return pts.map(([x,y],i)=>({x,y,r:7+R()*2.2,rot:R()*36,bud:i%6===5}))})();
const zahrPrint=(c,W,H,prod)=>{const col=prod?'#000':c.mid,bg=prod?'#fff':OFF;let s=`<rect width="${W}" height="${H}" fill="${bg}"/>`;
 for(let ox=-REP;ox<W+REP;ox+=REP)for(let oy=-REP;oy<H+REP;oy+=REP)for(const f of FLOR){const x=f.x+ox,y=f.y+oy;if(x<-20||y<-20||x>W+20||y>H+20)continue;
  s+=f.bud?`<path d="M${x} ${y+6}C${x-5} ${y+1} ${x-3} ${y-6} ${x} ${y-9}C${x+3} ${y-6} ${x+5} ${y+1} ${x} ${y+6}Z" fill="${col}"/><path d="M${x} ${y+6}L${x+1} ${y+14}" stroke="${col}" stroke-width="1"/>`:hCham(x,y,f.r,col,bg,f.rot,10)}
 return s};

// ---------- كيس المخدة 50 × 70 ----------
// برواز الكاروه المتشابك (نفس فكرة الخدادية) على مقاس الجسم جوه الأكسفورد
const karFrame=(c,W,H,I,E,prod)=>{const g=4,xs=[I,W-I-BW],ys=[I,H-I-BW],over={'0,0':true,'1,0':false,'0,1':false,'1,1':true};let s='';
 for(const [j,y] of ys.entries()){const cuts=[];for(const [i,x] of xs.entries())if(!over[i+','+j])cuts.push([x-I+E-g,x-I+E+BW+g]);s+=kBand(c,'h',I-E,y,W-2*(I-E),prod,cuts)}
 for(const [i,x] of xs.entries()){const cuts=[];for(const [j,y] of ys.entries())if(over[i+','+j])cuts.push([y-I+E-g,y-I+E+BW+g]);s+=kBand(c,'v',x,I-E,H-2*(I-E),prod,cuts)}return s};
const pcBase=(c,m,prod)=>{const [W,H]=S.pc,pipe=prod?'#000':c.D;
 return `<rect width="${W}" height="${H}" fill="${prod?'#fff':OFF}"${prod?' stroke="#000" stroke-width="2"':''}/><rect x="${FL}" y="${FL}" width="${W-2*FL}" height="${H-2*FL}" fill="none" stroke="${prod?'#999':(m.id==='karoh'?pipe:'#0002')}" stroke-width="${m.id==='karoh'&&!prod?3:1.5}"${prod?' stroke-dasharray="8 6"':''}/>`};
const pcDesign=(c,m,prod)=>{const [W,H]=S.pc;
 if(m.id==='karoh')return `<g transform="translate(${FL} ${FL})">${karFrame(c,W-2*FL,H-2*FL,45,30,prod)}</g>`;
 return zCluster(W-FL-150,H-FL,280,prod?'#000':c.mid,1.5,prod?'#fff':OFF)}; // مجموعة طالعة من خط الأكسفورد ناحية اليمين
const pillow=(c,m,prod)=>pcBase(c,m,prod)+pcDesign(c,m,prod);

// ---------- كيس المخدة الطويلة 45 × 175 ----------
const bolster=(c,m,prod)=>{const [W,H]=S.bol;let s=`<rect width="${W}" height="${H}" fill="${prod?'#fff':OFF}"${prod?' stroke="#000" stroke-width="2"':''}/>`;
 if(m.id==='karoh'){for(const x of [150,W-150-BW])s+=kBand(c,'v',x,0,H,prod);} // شريط رأسي عند كل طرف، بالارتفاع كله زي الحزام
 else{const col=prod?'#000':c.mid,neg=prod?'#fff':OFF;s+=zCluster(210,H-30,230,col,1.5,neg)+`<g transform="translate(${W} 0) scale(-1 1)">${zCluster(210,H-30,230,col,1.5,neg)}</g>`}
 return s};

// ---------- الرسومات المجمعة ----------
const covSvg=(c,m)=>m.id==='karoh'?karCheck(c,2400,2600,{tex:false})+`<rect x="25" y="25" width="2350" height="2550" fill="none" stroke="${c.M}" stroke-width="50"/><rect x="5" y="5" width="2390" height="2590" fill="none" stroke="${c.D}" stroke-width="10"/>`:zDraw(c);
const sheetSvg=(c,m,W,H)=>m.id==='karoh'?karPrint(c,W,H):zahrPrint(c,W,H);
const T=(x,y,t,s=14,a='middle',f='#4a4239')=>`<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a}" fill="${f}" font-family="Readex Pro,sans-serif">${esc(t)}</text>`;
// القطع الخمسة جنب بعض (1 بكسل = 4 مم)
function flatlay(m,c){const k=.25,W=1590,H=950;let s=`<rect width="${W}" height="${H}" fill="#efe9df"/>`;
 const piece=(x,y,w,h,body,lbl)=>`<g transform="translate(${x} ${y})"><rect x="3" y="4" width="${w*k}" height="${h*k}" fill="#0001"/><svg width="${w*k}" height="${h*k}" viewBox="0 0 ${w} ${h}">${body}</svg>${T(w*k/2,h*k+24,lbl)}</g>`;
 s+=piece(40,40,2400,2600,covSvg(c,m),'الكوفرتة 240 × 260 (نسيج)');
 s+=piece(700,40,2400,2750,sheetSvg(c,m,2400,2750),'الملاية 240 × 275 (مطبوعة)');
 s+=piece(1340,40,700,500,pillow(c,m),'كيس مخدة 50 × 70');s+=piece(1340,215,700,500,pillow(c,m),'كيس مخدة 50 × 70');
 s+=piece(1035,770,1750,450,bolster(c,m),'مخدة طويلة 45 × 175');
 s+=T(1360,420,`${m.name}`,26,'start','#2b2722')+T(1360,452,`طقم 5 قطع – ${c.n}`,16,'start')+T(1360,490,'(الرسم بالمقاس النسبي)',12,'start','#8a8075');
 return svgDoc(W,H,DEFS+s)}
// السرير من فوق: الملاية مطوية على الكوفرتة عند الراس، والمخدات (1 بكسل = 5 مم)
function bed(m,c){const k=.2,W=480,Hc=520;let s=`<rect width="${W+40}" height="${Hc+190}" fill="#efe9df"/><g transform="translate(20 150)"><rect x="-6" y="-140" width="${W+12}" height="70" rx="6" fill="#c9bba6"/>`;
 s+=`<svg width="${W}" height="${Hc}" viewBox="0 0 2400 2600">${covSvg(c,m)}</svg>`;
 s+=`<svg y="-60" width="${W}" height="160" viewBox="0 0 2400 800">${sheetSvg(c,m,2400,800)}</svg><rect y="98" width="${W}" height="4" fill="#0002"/>`;
 const sh=(x,y,w,h)=>`<rect x="${x+2}" y="${y+3}" width="${w}" height="${h}" rx="3" fill="#0002"/>`,pc=(x,y)=>sh(x,y,700*k,500*k)+`<svg x="${x}" y="${y}" width="${700*k}" height="${500*k}" viewBox="0 0 700 500">${pillow(c,m)}<rect width="700" height="500" fill="none" stroke="#0002" stroke-width="4"/></svg>`;
 s+=pc(75,-135)+pc(265,-135)+sh(65,-22,1750*k,450*k)+`<svg x="65" y="-22" width="${1750*k}" height="${450*k}" viewBox="0 0 1750 450">${bolster(c,m)}<rect width="1750" height="450" fill="none" stroke="#0002" stroke-width="8"/></svg>`;
 return svgDoc(W+40,Hc+190,DEFS+s+'</g>')}

// ---------- ملفات الإنتاج (أسود/رمادي بالمم) ----------
function production(m){const P={},lbl=(x,y,t,s=12)=>`<text x="${x}" y="${y}" font-size="${s}" font-family="sans-serif" fill="#c00">${esc(t)}</text>`,dummy={};
 P['sheet-print-repeat-640x640.svg']=svgDoc(REP,REP+40,(m.id==='karoh'?karPrint(dummy,REP,REP,true):zahrPrint(dummy,REP,REP,true))+`<rect width="${REP}" height="${REP}" fill="none" stroke="#c00" stroke-dasharray="10 6"/>`+lbl(4,REP+28,m.id==='karoh'?'تكرار 640 × 640 – شبكة 320 مم من خطين 1.2 مم بينهم 4 مم – لون واحد':'تكرار 640 × 640 بيتقفل على نفسه – 30 زهيرة 14–18 مم – لون واحد',14),true);
 P['pillowcase-50x70-placement.svg']=svgDoc(700,540,pillow(null,m,true)+lbl(6,530,m.id==='karoh'?'كيس مخدة 700 × 500 – أكسفورد 40 مم – برواز شرايط على 45 مم من خط الأكسفورد، متشابك فوق/تحت في الأركان':'كيس مخدة 700 × 500 – أكسفورد 40 مم – مجموعة 3 سيقان طالعة من خط الأكسفورد ناحية اليمين، ارتفاع 250 مم',12),true);
 P['bolster-45x175-placement.svg']=svgDoc(1750,490,bolster(null,m,true)+lbl(6,480,m.id==='karoh'?'مخدة طويلة 1750 × 450 – شريط رأسي بالارتفاع كله على بعد 150 مم من كل طرف':'مخدة طويلة 1750 × 450 – مجموعتين مرآة على الطرفين (ارتفاع 230 مم)، والنص فاضي',16),true);
 return P}

// ---------- المواصفات ----------
const SPEC={
 karoh:{pieces:[['الكوفرتة','240 × 260 سم','نسيج كاروه المحلة زي ما هو: تكرار 20 سم، حزام تويل درجة واحدة أغمق، إطار سادة 5 سم، وبيبينج D'],
   ['الملاية','240 × 275 سم','بوبلين أو بركال قطن 100% (يتأكد)، أرضية أوف وايت، مطبوعة شبكة رفيعة من خطين'],
   ['كيس مخدة × 2','50 × 70 سم','أوف وايت سادة، أكسفورد 4 سم وبيبينج D على خط الأكسفورد، وبرواز مطرز من شريط الكاروه'],
   ['مخدة طويلة × 1','45 × 175 سم','أوف وايت سادة، وشريط كاروه مطرز رأسي عند كل طرف']],
  print:['طباعة خارجية: روتاري بيجمنت لون واحد (يتأكد مع المطبعة)','الرسمة: شبكة مربعات كبيرة 32 سم من خطين رفيعين 1.2 مم بينهم 4 مم، بلون حزام الكوفرتة B. نفس «الخطين الرفيعين» اللي في الكاروه، فالملاية والكوفرتة لغة واحدة','التكرار: 640 × 640 مم (مربعين). لو سلندر المطبعة مقاس تاني، المربع يتظبط على قسمته','الشبكة رفيعة جدًا وهادية: مش كاروه تاني، دي خلفية للكاروه'],
  emb:['كيس المخدة: برواز من نفس شريط الكاروه (حزام فيل 10 مم M + خطين ساتان 2 مم D) على بعد 45 مم من خط الأكسفورد. الشرايط بتطلع 30 مم بعد كل تقاطع، وفي كل ركن شريط فوق والتاني تحت بالتبادل. على الفييا 60 (التصميم حوالي 59 × 39 سم). حوالي 20,000 غرزة (تقريبي)','المخدة الطويلة: شريط رأسي بالارتفاع كله (45 سم) على بعد 15 سم من كل طرف، زي الحزام. حوالي 9,500 غرزة للاتنين (تقريبي). على الفييا 40','الخيوط: لونين M وD'],
  cols:c=>`الكوفرتة: M ${c.M} · B ${c.B} · L ${c.L} · بيبينج D ${c.D} — الملاية: أرضية ${OFF} + طباعة B ${c.B} — التطريز: M ${c.M} + D ${c.D}`,
  pack:'علبة بشباك (زي ما قرر الفريق يوم 16): الكوفرتة متطبقة والكاروه باين من الشباك، وحزام من قماش الكاروه حوالين العلبة'},
 zahr:{pieces:[['الكوفرتة','240 × 260 سم','نسيج الزهر البري زي ما هو: كنار مرج من غير تكرار، وحقل زهيرات بيخف لفوق، وحاشية سادة'],
   ['الملاية','240 × 275 سم','بوبلين أو بركال قطن 100% (يتأكد)، أرضية أوف وايت، مطبوعة زهيرات بابونج صغيرة منثورة'],
   ['كيس مخدة × 2','50 × 70 سم','أوف وايت سادة، أكسفورد 4 سم، ومجموعة زهور برية مطرزة طالعة من الحرف ناحية اليمين'],
   ['مخدة طويلة × 1','45 × 175 سم','أوف وايت سادة، ومجموعتين زهور مرآة على الطرفين، والنص فاضي']],
  print:['طباعة خارجية: روتاري بيجمنت لون واحد (يتأكد مع المطبعة)','الرسمة: زهيرات بابونج 14 لـ 18 مم (نفس الزهيرات اللي في حقل الكوفرتة) وبراعم صغيرة، منثورة من غير شبكة، أقل مسافة 11 سم. اللون الوسطاني بتاع خيط التطريز، والمركز مفرغ بلون الأرضية','التكرار: 640 × 640 مم، والتوزيع محسوب يتقفل على نفسه، فالتكرار مش باين','نثرة خفيفة جدًا: الملاية «امتداد» لحقل الكوفرتة، مش رسمة تانية'],
  emb:['كيس المخدة: مجموعة واحدة (بابونج + شمر بري + ترنجان على 3 سيقان، كل ساق بورقها، وحشايش رفيعة) طالعة من خط الأكسفورد التحتاني ناحية اليمين، ارتفاعها 28 سم، بلون واحد. السيقان Stem Stitch، والرؤوس ساتان مليانة. حوالي 6,000 غرزة (تقريبي). تتعمل على الفييا 40 (التصميم حوالي 18 × 28 سم)','المخدة الطويلة: مجموعتين ارتفاع 23 سم على الطرفين (واحدة مرآة التانية)، والنص سادة. حوالي 11,000 غرزة للاتنين (تقريبي)','الخيوط: لون واحد (الوسطاني)'],
  cols:c=>`الكوفرتة: M ${c.M} · L ${c.L} — الملاية: أرضية ${OFF} + طباعة ${c.mid} — التطريز: ${c.mid}`,
  pack:'علبة بشباك: الكوفرتة متطبقة والكنار باين من الشباك، والزهور مطبوعة طالعة من تحت العلبة، وشريطة قطن'}};
const OPEN=['المقاسات: الكوفرتة 240 × 260، والملاية 240 × 275 زي LAVA 20 و21. ولو هنمشي على 275 × 260 زي LAVA 13 و14، الكوفرتة تتعمل تاني على العرض الجديد','خامة الملاية: بوبلين زي باقي الكتالوج، ولا بركال؟ (البركال يفرّق الطقم ده عن الكتالوج كله)','سلندر المطبعة: 640 مم ولا مقاس تاني','الطقم ده بأكياس مخدات 50 × 70 بدل الخداديات 75 × 55 اللي في الطقم القديم. لو عايز الخداديات كمان، نزودهم كطقم 7 قطع'];
const PROMPT=(m,c)=>`Photorealistic catalogue photo for a quiet-luxury Egyptian home-textile brand: a calm, airy bedroom, warm off-white walls, pale oak, linen curtains, soft side daylight, minimal styling, no people, no text, no logo.
A king bed dressed with a 5-piece set "${m.en}": (1) a thin, flat, dense woven cotton bedspread 240x260 cm (NOT a blanket, no padding): ${m.en_cov}; edges: ${m.en_edge}. (2) an off-white cotton flat sheet 240x275 folded back over the bedspread at the head, ${m.id==='karoh'?'printed with a very fine windowpane grid of double hairlines (32 cm squares)':'printed with a sparse, irregular scatter of tiny chamomile florets'} in ${m.id==='karoh'?c.B:c.mid}. (3) two off-white 50x70 cm pillowcases with a 4 cm Oxford flange, ${m.id==='karoh'?'each with an embroidered frame of interlaced stripe bands (a 10 mm stripe and two 2 mm pinstripes) inside the flange':'each with one small embroidered wildflower cluster (three slender stems with full flowers and fine grasses) rising from the bottom flange on the right'}. (4) one off-white 45x175 cm long bolster in front of them, ${m.id==='karoh'?'with one vertical embroidered stripe band near each end':'with a small embroidered wildflower cluster at each end, mirrored, the centre plain'}. All embroidery machine-made, crisp. Colours: ${SPEC[m.id].cols(c).replace(/[^\x00-\x7F]+/g,' ').replace(/\s+/g,' ')}.
Three-quarter view from the foot corner, the woven bedspread fills most of the frame. Portrait 2:3.
Avoid: thick blanket, quilted comforter, duvet, ruffles, frills, lace, fringe, shiny polyester, extra pillows or throws, text, logo, watermark.`;

(async()=>{const b=await chromium.launch(),pg=await b.newPage({deviceScaleFactor:2});
 const shot=async(svg,file,w)=>{fs.writeFileSync(TMP,`<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0}svg{display:block;width:${w}px;height:auto}</style></head><body>${svg}</body></html>`);await pg.setViewportSize({width:w,height:400});await pg.goto('file://'+TMP);await (await pg.$('svg')).screenshot({path:file})};
 for(const m of MODELS){const d=DIR+m.id+'/set5/';fs.mkdirSync(d+'production',{recursive:true});
  for(const [f,v] of Object.entries(production(m)))fs.writeFileSync(d+'production/'+f,v);
  for(const k of K){const c=CW[k];await shot(flatlay(m,c),d+`flatlay-${k}.png`,1500);await shot(bed(m,c),d+`bed-${k}.png`,520)}
  const c=CW.CF;
  await shot(svgDoc(700,500,pillow(c,m)),d+'pillowcase-CF.png',700);
  await shot(svgDoc(1750,450,bolster(c,m)),d+'bolster-CF.png',1400);
  await shot(svgDoc(1280,800,(m.id==='karoh'?karPrint(c,1280,800):zahrPrint(c,1280,800))),d+'sheet-print-CF.png',1280);
  // PDF
  const u=p=>'file://'+p,sp=SPEC[m.id];
  const css=`@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:'Readex Pro',sans-serif;color:#2b2722;font-size:10.5pt;line-height:1.7;margin:0;direction:rtl}h1{font-size:20pt;margin:0}h2{font-size:13pt;margin:5mm 0 2mm;border-bottom:1px solid #d9d0c2}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #eee5d8;padding:4px 6px;vertical-align:top;text-align:right}th{width:22%;color:#6b6257;font-weight:500}img{max-width:100%;display:block}.g5{display:grid;grid-template-columns:repeat(5,1fr);gap:3mm;font-size:8.5pt;text-align:center}.g2{display:grid;grid-template-columns:1fr 1fr;gap:4mm}section{break-after:page}pre{white-space:pre-wrap;direction:ltr;text-align:left;font-size:8.5pt;background:#f6f2ec;padding:3mm}`;
  const html=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>${css}</style></head><body>
  <section><h1>${esc(m.name)} – طقم 5 قطع</h1><p>على نظام أطقم LAVA 20 و21: كوفرتة نسيج + ملاية مطبوعة + 2 كيس مخدة + مخدة طويلة. الكوفرتة هي البطل، والملاية والمخدات بنفس لغتها وأهدى منها. من غير كشكشة ولا دانتيل.</p><img src="${u(d+'flatlay-CF.png')}"><h2>القطع</h2><table><tr><th>القطعة</th><th>المقاس</th><td><b>الوصف</b></td></tr>${sp.pieces.map(([a,b,c2])=>`<tr><th>${a}</th><th>${b}</th><td>${esc(c2)}</td></tr>`).join('')}</table></section>
  <section><h2>الطقم على السرير بالخمس ألوان</h2><div class="g5">${K.map(k=>`<div><img src="${u(d+'bed-'+k+'.png')}">${CW[k].n}</div>`).join('')}</div><h2>الملاية المطبوعة</h2><img src="${u(d+'sheet-print-CF.png')}"><ul>${sp.print.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>
  <section><h2>كيس المخدة والمخدة الطويلة</h2><div class="g2"><img src="${u(d+'pillowcase-CF.png')}"><img src="${u(d+'bolster-CF.png')}"></div><ul>${sp.emb.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><h2>الألوان</h2><table>${K.map(k=>`<tr><th>${CW[k].n}</th><td dir="ltr" style="text-align:right;font-size:9pt">${esc(sp.cols(CW[k]))}</td></tr>`).join('')}</table><p style="font-size:9pt;color:#6b6257">الأكواد تقريبية، وتتطابق على كروت الصباغة والخيوط والمطبعة.</p><h2>التغليف</h2><p>${esc(sp.pack)}</p></section>
  <section><h2>الطقم بالخمس ألوان (القطع جنب بعض)</h2>${K.filter(k=>k!=='CF').map(k=>`<img src="${u(d+'flatlay-'+k+'.png')}" style="margin-bottom:3mm">`).join('')}</section>
  <section><h2>ملفات الإنتاج (بالمقاس الحقيقي بالمم)</h2><ul>${Object.keys(production(m)).map(f=>`<li dir="ltr" style="text-align:right">${m.id}/set5/production/${f}</li>`).join('')}<li>الكوفرتة: نفس ملفات ${m.id}/production</li></ul><h2>لازم يتأكد</h2><ul>${OPEN.map(o=>`<li>${esc(o)}</li>`).join('')}</ul><h2>برومبت صورة الطقم (كافيه)</h2><p style="font-size:9pt">ارفع معاه صورة القطع جنب بعض (flatlay-CF.png) وصورة رجل الكوفرتة من kit/01.</p><pre>${esc(PROMPT(m,CW.CF))}</pre></section></body></html>`;
  fs.writeFileSync(TMP,html);await pg.goto('file://'+TMP);await pg.waitForTimeout(400);await pg.pdf({path:d+`set5-${m.id}.pdf`,format:'A4',printBackground:true});
  fs.writeFileSync(d+'prompt-CF.txt',PROMPT(m,CW.CF));
  console.log(m.id,'ok')}
 await b.close()})();
