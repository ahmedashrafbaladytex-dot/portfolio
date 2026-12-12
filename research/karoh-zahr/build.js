// موديلين كاملين (طلب أحمد 2026-12-12): كاروه المحلة + زهر بري.
// الاتنين كوفرتة نسيج + طقم ملاية أوف وايت وخداديتين أوف وايت، مطرزين بروح الكوفرتة وألوانها. من غير كرانيش.
// التشغيل: node research/karoh-zahr/build.js
// بيطلع لكل موديل: production/*.svg (بالمقاس الحقيقي بالمم)، kit/01..04-<لون>.png، colour-card.png، tech.pdf، prompts.pdf،
// وsession/jobs.json لسكريبت التوليد (node research/coverlets5/generate.js --dir research/karoh-zahr/<id>)، و index.html للموديلين.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const {lf}=require('../coverlets6/build.js');
const ROOT='/home/user/portfolio/',OUT=ROOT+'research/karoh-zahr/',TMP='/tmp/claude-0/s/692673877142/scratchpad/kz-tmp.html';
const CW={OW:{n:'أوف وايت',en:'off-white',L:'#F8F5EF',M:'#E4DCCD',D:'#B5A996'},CF:{n:'كافيه',en:'café (cappuccino)',L:'#EFE7DC',M:'#A78C74',D:'#6B5646'},GR:{n:'رمادي دافي',en:'warm greige',L:'#EDEBE7',M:'#A39E96',D:'#5E5A55'},MV:{n:'موف ترابي',en:'dusty heather mauve',L:'#EFE9EA',M:'#A8969A',D:'#6E5C62'},KS:{n:'كشمير',en:'cashmere (warm rosy beige)',L:'#F6EFE8',M:'#D6C2B2',D:'#9A8273'}};
const K=Object.keys(CW),OFF='#F8F5EF';
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),toH=a=>'#'+a.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase();
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return toH(x.map((v,i)=>v+(y[i]-v)*t))};
for(const k of K){const c=CW[k];c.mid=mix(c.M,c.D,.45);c.B=mix(c.M,c.D,.32)} // الوسطاني = خيط التطريز، وB = حزام الكاروه (درجة واحدة أغمق من الأرضية)
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const svgDoc=(w,h,body,mm)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${mm?` width="${w}mm" height="${h}mm"`:''}>${body}</svg>`;
const weaveTex=(id,dark)=>`<pattern id="${id}" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="${dark}" opacity=".10"/><rect x="1" y="1" width="1" height="1" fill="${dark}" opacity=".10"/></pattern>`;

// =================== كاروه المحلة ===================
// تعديل 2026-12-12 (تقييم خبير اللاكشري): تكرار 200 مم بدل 80، والحزام B درجة واحدة بس أغمق من الأرضية وتويل على هوبساك،
// فالكاروه طالع من فرق النسجة، والخطين L الرفيعين هما التفصيلة. نفس الترتيب في السدا واللحمة.
const KAR_SEQ=[['M',70],['B',56],['M',24],['L',5],['M',6],['L',5],['M',34]];
const karCheck=(c,W,H,o={})=>{let s=`<rect width="${W}" height="${H}" fill="${c.M}"/>`;
 for(let base=0;base<Math.max(W,H);base+=200){let p=base;for(const [k,w] of KAR_SEQ){if(k!=='M'){const op=k==='B'?.85:.92,tw=k==='B'&&o.tex!==false;
  if(p<W)s+=`<rect x="${p}" y="0" width="${w}" height="${H}" fill="${c[k]}" opacity="${op}"/>`+(tw?`<rect x="${p}" y="0" width="${w}" height="${H}" fill="url(#tw)"/>`:'');if(p<H)s+=`<rect x="0" y="${p}" width="${W}" height="${w}" fill="${c[k]}" opacity="${op}"/>`+(tw?`<rect x="0" y="${p}" width="${W}" height="${w}" fill="url(#tw)"/>`:'')}p+=w}}
 if(o.tex!==false)s+=`<rect width="${W}" height="${H}" fill="url(#tx)"/>`;return s};
// شريط التطريز على قلبة الملاية: نفس ترتيب خطوط الكاروه (حزام غامق + خطين رفيعين)
// تعديل الخبير: الشريط أخف: حزام 10 مم بلون الأرضية M + خطين ساتان D رفيعين
const KAR_BAND=[{t:'fill',w:10,col:'M'},{t:'gap',w:4},{t:'satin',w:2,col:'D'},{t:'gap',w:2.5},{t:'satin',w:2,col:'D'}]; // 20.5 مم
const karBandPlain=(c,len,y0,prod)=>{let s='',y=y0;for(const b of KAR_BAND){if(b.t!=='gap')s+=prod?`<rect x="0" y="${y}" width="${len}" height="${b.w}" fill="${b.t==='fill'?'#000':'#666'}"/>`:`<rect x="0" y="${y}" width="${len}" height="${b.w}" fill="${c[b.col]}"/>`;y+=b.w}return s};
// شريط الكاروه أفقي أو رأسي، ولو under=true بيتقطع مكان ما الشريط التاني معدّي فوقه (فوق/تحت زي النسيج)
const BW=20.5;
const kBand=(c,o,x,y,len,prod,cuts=[])=>{let s='',p=0;const col=b=>prod?(b.t==='fill'?'#000':'#666'):c[b.col];
 for(const b of KAR_BAND){if(b.t!=='gap'){let segs=[[0,len]];for(const [a0,a1] of cuts)segs=segs.flatMap(([s0,s1])=>a1<=s0||a0>=s1?[[s0,s1]]:[[s0,Math.max(s0,a0)],[Math.min(s1,a1),s1]].filter(([u,v])=>v-u>.5));
  for(const [s0,s1] of segs)s+=o==='h'?`<rect x="${x+s0}" y="${y+p}" width="${s1-s0}" height="${b.w}" fill="${col(b)}"/>`:`<rect x="${x+p}" y="${y+s0}" width="${b.w}" height="${s1-s0}" fill="${col(b)}"/>`}p+=b.w}return s};
// الخدادية: إطار من شريط الكاروه على بعد 70 مم من الحرف، الشرايط بتطلع 40 مم بعد التقاطع، وفي كل ركن واحد فوق والتاني تحت بالتبادل (زي خيوط النسيج)
const karCorner=(c,prod)=>{const I=70,E=40,W=750,H=550,g=4;const xs=[I,W-I-BW],ys=[I,H-I-BW];let s='';
 // over: [أفقي فوق في الركن ده؟] بالتبادل
 const over={'0,0':true,'1,0':false,'0,1':false,'1,1':true};
 for(const [j,y] of ys.entries()){const cuts=[];for(const [i,x] of xs.entries())if(!over[i+','+j])cuts.push([x-I+E-g,x-I+E+BW+g]);s+=kBand(c,'h',I-E,y,W-2*(I-E),prod,cuts)}
 for(const [i,x] of xs.entries()){const cuts=[];for(const [j,y] of ys.entries())if(over[i+','+j])cuts.push([y-I+E-g,y-I+E+BW+g]);s+=kBand(c,'v',x,I-E,H-2*(I-E),prod,cuts)}
 // تعديل الخبير: من غير التيكت
 return s};
const karBand=(c,len,y0,prod)=>kBand(c,'h',0,y0,len,prod); // تعديل الخبير: شريط واحد نضيف من غير شرايط رأسية
// =================== زهر بري ===================
// تعديل 2026-12-12 (تقييم خبير اللاكشري): رسم نباتي رفيع بدل الرؤوس المدورة، والرؤوس ساتان لون في لون (خيط M)،
// والكنار بانل واحد بالعرض كله من غير تكرار، وبين السيقان حشايش، والحقل فوقه منثور من غير شبكة وبيخف لفوق. الكوفرتة بلونين بس.
const zr=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
// تعديل 2026-12-12 «الوردة بقت قرعة أوي»: رؤوس مليانة أكتر: بتلات طبقتين، ومركز بتفاصيل، وحجم لحد 7 سم.
// الرأس نفسه بخيط L (باين)، والتفاصيل جواه (المركز والخطوط) ساتان لون في لون بخيط M.
const pet=(x,y,a,cy,rx,ry,col)=>`<path transform="rotate(${a} ${x} ${y})" d="M${x} ${y-cy+ry}C${x-rx*1.25} ${y-cy+ry*.35} ${x-rx*1.1} ${y-cy-ry*.75} ${x} ${y-cy-ry}C${x+rx*1.1} ${y-cy-ry*.75} ${x+rx*1.25} ${y-cy+ry*.35} ${x} ${y-cy+ry}Z" fill="${col}"/>`;
const hCham=(x,y,r,col,det,rot=0,n=16)=>{let g='';for(let i=0;i<n;i++)g+=pet(x,y,rot+i*360/n,r*.6,r*.11,r*.4,col);
 if(det)for(let i=0;i<n;i++)g+=`<path transform="rotate(${rot+i*360/n} ${x} ${y})" d="M${x} ${y-r*.3}L${x} ${y-r*.82}" stroke="${det}" stroke-width="${r*.025}"/>`;
 for(let i=0;i<n;i++)g+=pet(x,y,rot+(i+.5)*360/n,r*.42,r*.09,r*.24,col);
 g+=`<circle cx="${x}" cy="${y}" r="${r*.27}" fill="${det||col}"/>`;if(det)for(let i=0;i<10;i++){const a=i*36*Math.PI/180;g+=`<circle cx="${x+Math.sin(a)*r*.17}" cy="${y-Math.cos(a)*r*.17}" r="${r*.035}" fill="${col}"/>`}
 return g+`<circle cx="${x}" cy="${y}" r="${r*.07}" fill="${col}"/>`}; // بابونج مليان
const hUmbel=(x,y,r,col,det,sw)=>{let g='';const n=7;for(let i=0;i<n;i++){const a=(-58+i*116/(n-1))*Math.PI/180,ex=x+Math.sin(a)*r*.75,ey=y-Math.cos(a)*r*.8;
  g+=`<path d="M${x} ${y}L${ex} ${ey}" stroke="${col}" stroke-width="${Math.max(.6,sw*.55)}" stroke-linecap="round"/>`;
  for(let k=0;k<6;k++){const b=(-70+k*28)*Math.PI/180+a*.4,fx=ex+Math.sin(b)*r*.3,fy=ey-Math.cos(b)*r*.3;g+=`<path d="M${ex} ${ey}L${fx} ${fy}" stroke="${col}" stroke-width="${Math.max(.4,sw*.32)}"/><circle cx="${fx}" cy="${fy}" r="${r*.06}" fill="${col}"/>`}
  g+=`<circle cx="${ex}" cy="${ey}" r="${r*.05}" fill="${det||col}"/>`}return g}; // شمر بري مركب (دانتيل)
const hCorn=(x,y,r,col,det)=>{let g='';const fl=(a,len,w)=>`<path transform="rotate(${a} ${x} ${y})" d="M${x-w*.35} ${y-len*.2}L${x-w} ${y-len}L${x-w*.4} ${y-len*.86}L${x-w*.15} ${y-len*1.02}L${x+w*.15} ${y-len*.86}L${x+w*.4} ${y-len*1.02}L${x+w} ${y-len}L${x+w*.35} ${y-len*.2}Z" fill="${col}"/>`;
 for(let i=0;i<10;i++)g+=fl(i*36,r,r*.22);for(let i=0;i<7;i++)g+=fl(i*51+18,r*.62,r*.15);
 if(det)for(let i=0;i<10;i++)g+=`<path transform="rotate(${i*36} ${x} ${y})" d="M${x} ${y-r*.3}L${x} ${y-r*.8}" stroke="${det}" stroke-width="${r*.03}"/>`;
 return g+`<circle cx="${x}" cy="${y}" r="${r*.2}" fill="${det||col}"/><circle cx="${x}" cy="${y}" r="${r*.09}" fill="${col}"/>`}; // ترنجان طبقتين
const hBud=(x,y,r,col,det)=>{const R=r*1.25;let g=`<path d="M${x} ${y+R*.3}C${x-R*.62} ${y-R*.15} ${x-R*.4} ${y-R*1.15} ${x} ${y-R*1.6}C${x+R*.4} ${y-R*1.15} ${x+R*.62} ${y-R*.15} ${x} ${y+R*.3}Z" fill="${col}"/>`;
 if(det)g+=`<path d="M${x} ${y+R*.1}C${x-R*.15} ${y-R*.5} ${x-R*.1} ${y-R*1.1} ${x} ${y-R*1.4}M${x} ${y+R*.1}C${x+R*.25} ${y-R*.4} ${x+R*.2} ${y-R*.9} ${x+R*.05} ${y-R*1.3}" fill="none" stroke="${det}" stroke-width="${R*.05}"/>`;
 return g+`<path d="M${x} ${y+R*.35}C${x-R*.55} ${y+R*.1} ${x-R*.65} ${y-R*.5} ${x-R*.5} ${y-R*.8}C${x-R*.35} ${y-R*.3} ${x-R*.2} ${y} ${x} ${y+R*.35}ZM${x} ${y+R*.35}C${x+R*.55} ${y+R*.1} ${x+R*.65} ${y-R*.5} ${x+R*.5} ${y-R*.8}C${x+R*.35} ${y-R*.3} ${x+R*.2} ${y} ${x} ${y+R*.35}Z" fill="${col}"/>`}; // برعم بكاسته
const zHead=(t,x,y,r,col,sw,det)=>t==='c'?hCham(x,y,r,col,det):t==='u'?hUmbel(x,y,r,col,det,sw):t==='f'?hCorn(x,y,r,col,det):hBud(x,y,r,col,det);
const leaf=(x,y,l,rot,f)=>`<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 0C${l*.25} ${-l*.24} ${l*.68} ${-l*.2} ${l} ${-l*.04}C${l*.7} ${l*.13} ${l*.3} ${l*.17} 0 0Z" fill="${f}"/>`;
const zStem=(x,base,h,bend,t,r,sc,hc,sw,side=1,det)=>{const tx=x+bend,ty=base-h;let s=`<path d="M${x} ${base}C${x+bend*.05} ${base-h*.45} ${tx-bend*.35} ${ty+h*.25} ${tx} ${ty}" fill="none" stroke="${sc}" stroke-width="${sw}" stroke-linecap="round"/>`;
 const px=f=>x+bend*(f*f*.9),L=Math.min(80,h*.18);s+=leaf(px(.18),base-h*.18,L,side>0?-50:-130,sc)+leaf(px(.36),base-h*.36,L*.9,side>0?-132:-48,sc)+leaf(px(.56),base-h*.56,L*.7,side>0?-55:-125,sc);
 return s+zHead(t,tx,ty,r,hc,sw,det)};
// الكوفرتة كلها (2400 × 2600 مم) بتترسم مرة واحدة: كنار من غير تكرار + حشايش + حقل زهيرات بيخف لفوق
const ZD=(()=>{const R=zr(11),W=2400,base=2555,st=[],gr=[];let x=26,i=0;const types=['c','u','f','c','b','u','c','f'];
 while(x<W-15){let h=Math.max(170,Math.min(690,[.92,.42,.7,.33,.82,.5,.62,.3][i%8]*690*(.82+R()*.3)));const t=types[Math.floor(R()*types.length)],r=t==='b'?15+R()*4:t==='u'?32+R()*7:t==='f'?26+R()*7:30+R()*9,bend=(R()-.5)*110;
  for(let k=0;k<6;k++){const hx=x+bend,hy=base-h;if(st.slice(-4).every(q=>Math.hypot(q.hx-hx,q.hy-hy)>q.r+r+40))break;h=h>380?h-110:h+120}
  st.push({x,h,bend,t,r,hx:x+bend,hy:base-h,side:i%2?-1:1});
  const gx=x+30+R()*25,n=1+Math.floor(R()*2);for(let g=0;g<n;g++)gr.push({x:gx+(R()-.5)*30,h:50+R()*120,b:(R()-.5)*60});
  x+=66+R()*48;i++}
 const top=px=>{let m=base-200;for(const q of st)if(Math.abs(q.hx-px)<140)m=Math.min(m,q.hy-q.r*1.6-55);return m};
 const fl=[],cand=[];for(let y=40;y<base;y+=26)for(let cx=15;cx<W;cx+=26)cand.push([cx+(R()-.5)*22,y+(R()-.5)*22,R()]);cand.sort((a,b)=>a[2]-b[2]);
 for(const [px,py] of cand){const p=Math.pow(Math.max(0,Math.min(1,(py-380)/1450)),1.5)*.95;if(R()>p||py>top(px)||fl.some(f=>Math.hypot(f.x-px,f.y-py)<95))continue;fl.push({x:px,y:py,r:6+R()*3,rot:R()*40})}
 return {st,gr,fl,base}})();
const zDraw=(c,prod)=>{const G=prod?'#bbb':c.M,L=prod?'#fff':c.L,Hh=prod?'#999':mix(c.M,c.L,.22);let s=`<rect width="2400" height="2600" fill="${G}"/>`;
 for(const f of ZD.fl)s+=hCham(f.x,f.y,f.r,L,null,f.rot,10);
 for(const g of ZD.gr)s+=`<path d="M${g.x} ${ZD.base}Q${g.x+g.b*.2} ${ZD.base-g.h*.6} ${g.x+g.b} ${ZD.base-g.h}" fill="none" stroke="${L}" stroke-width="2" stroke-linecap="round"/>`;
 for(const t of ZD.st)s+=zStem(t.x,ZD.base,t.h,t.bend,t.t,t.r,L,L,2.6,t.side,Hh);return s};
// التطريز: مجموعة واحدة (3 سيقان + حشايش) بلون واحد
const zCluster=(cx,base,H,col,sw,neg)=>{let s='';
 for(const [dx,f,b] of [[-.16,.3,-.05],[-.05,.2,.05],[.06,.26,-.04],[.15,.18,.06]])s+=`<path d="M${cx+dx*H} ${base}Q${cx+dx*H+b*H*.2} ${base-f*H*.6} ${cx+dx*H+b*H} ${base-f*H}" fill="none" stroke="${col}" stroke-width="${sw*.8}" stroke-linecap="round"/>`;
 for(const [dx,f,b,t,r,sd] of [[-.11,.6,-.09,'u',.085,-1],[0,1,.03,'c',.095,1],[.11,.74,.1,'f',.075,-1]])s+=zStem(cx+dx*H,base,f*H,b*H,t,r*H,col,col,sw,sd,neg);return s};
const zSheet=(c,cx,oy,prod)=>zCluster(cx,oy+100,95,prod?'#000':c.mid,1,prod?'#fff':OFF); // مجموعة واحدة في نص القلبة
const zCush=(c,prod)=>zCluster(500,520,300,prod?'#000':c.mid,1.6,prod?'#fff':OFF); // مجموعة واحدة ناحية اليمين

// =================== تعريف الموديلين ===================
const MODELS=[
{id:'karoh',n:1,name:'كاروه المحلة',en:'Karoh El-Mahalla (Woven Check)',colours:3,
 story:'كاروه كبير هادي بتلات ألوان، من روح قمصان المحلة وبطاطين الصوف القديمة، بس بلغة البلايد الفاخر: المربع 20 سم، والحزام درجة واحدة أغمق من الأرضية فبيبان من النسجة أكتر من اللون، وإطار سادة بيقفل الكاروه بنضافة. والطقم أوف وايت مطرز بنفس الخطوط.',
 spec:[['المقاس','240 × 260 سم (يتأكد)'],['الخامة','100% قطن، خيوط متصبغة قبل النسيج (Yarn-dyed) بتلات ألوان'],
  ['الكاروه','تكرار 200 × 200 مم، متماثل في السدا واللحمة (2400 ÷ 200 = 12 تكرار بالعرض). مربعات كبيرة هادية زي البلايد الفاخر'],
  ['ترتيب الألوان في 200 مم','M 70 مم ← B 56 (الحزام) ← M 24 ← L 5 ← M 6 ← L 5 ← M 34. نفس الترتيب في السدا واللحمة. عدد الخيوط = المم × عدد الفتل في السم ÷ 10 (حسب كثافة المقاول)'],
  ['الألوان','الأرضية M، والحزام B (درجة واحدة بس أغمق من M)، والخطوط الرفيعة L. وD للبيبينج والتطريز بس'],
  ['التركيب','الأرضية هوبساك 2/2، والحزام B تويل 2/2، فالكاروه طالع من فرق النسجة أكتر من فرق اللون. ينفع على دوبي'],
  ['التشطيب','إطار سادة 5 سم من جوه بلون الأرضية M (من غير كاروه) عشان الكاروه يخلص بنضافة، وبعده حاشية 2 سم مقلوبة وبيبينج 1 سم من قماش سادة بلون D. من غير كرانيش ومن غير شراشيب'],
  ['الغسيل','عينة 50 × 50 واختبار غسيل وانكماش وثبات لون قبل الإنتاج (لازم مع الخيوط المتصبغة)']],
 sheet:[['الملاية','بيركال قطن أوف وايت '+OFF+'، عرض 240 سم'],['التطريز','شريط واحد نضيف بالعرض كله، من غير شرايط رأسية: حزام 10 مم (فيل/تاتامي) بلون M بتاع الكوفرتة، وبعده 4 مم فاضي، وخطين ساتان 2 مم بلون D (بينهم 2.5 مم). عرض الشريط 20.5 مم'],
  ['المكان','على بعد 60 مم من حرف القلبة، بالعرض كله 2400 مم'],['التنفيذ','تكرار 400 مم = مسافة الرؤوس في الفييا 40، فالشريط بيتعمل في مرة واحدة على 6 رؤوس ويتقابل من غير فواصل'],
  ['الغرز','حوالي 4,300 غرزة في التكرار، وحوالي 26,000 للملاية (تقريبي، يتأكد من برنامج التطريز)'],
  ['الخداديات','2 خدادية 75 × 55 أوف وايت، بيبينج 1 سم بلون D. عليها برواز من نفس شريط الملاية على بعد 7 سم من الحرف، والشرايط بتطلع 4 سم بعد كل تقاطع. وفي كل ركن شريط فوق والتاني تحت بالتبادل (الشريط اللي تحت بيتقطع 4 مم)، كأن الشرايط متنسجة في بعض. ومن غير تيكت. تتطرز على الفييا 60، حوالي 24,000 غرزة للخدادية (تقريبي)'],
  ['الخيوط','لونين: M وD. في حدود 8 إبر']],
 pack:'علبة كرتون بغطا، وحزام من قماش الكاروه نفسه ملفوف حواليها',
 open:['تأكيد المقاس 240 × 260','كثافة السدا واللحمة (فتلة/سم) عشان نحوّل الترتيب لعدد خيوط','الخيوط المتصبغة: M وB وL لكل لون من الخمسة (كروت صباغة)، وB درجة واحدة بس أغمق من M','الإطار السادة 5 سم: على الجنبين اللحمات الملونة هتعدي فيه، فمحتاج نسجة تخبيها أو دبل كلوث (يتأكد من المقاول)','الأوف وايت: الأرضية M بيج فاتح عشان الكاروه يبان'],
 en_cov:'a YARN-DYED woven cotton CHECK bedspread: a large, calm windowpane plaid with a 20 cm repeat. A 5.6 cm band only ONE shade darker than the ground, woven in 2/2 twill against a hopsack ground, so the check reads mainly through the weave texture; fine double pinstripes in the lightest colour are the crisp detail. Woven, not printed, like a luxury wool-look plaid',
 en_edge:'a 5 cm plain woven frame in the ground colour inside the edge so the check ends cleanly, then a 2 cm turned hem and a 1 cm piping in the dark colour all around, NO fringe, NO ruffle',
 en_sheet:'an off-white percale flat sheet; across the turn-down, 6 cm from the fold, ONE clean embroidered stripe band running the full width, with no vertical pieces: a 10 mm fill stripe in the bedspread ground colour, a small gap, then two 2 mm satin pinstripes in the dark colour',
 en_cush:'two off-white 75x55 cm cushions with a 1 cm piping in the dark colour; an embroidered frame made of the same stripe band, 7 cm in from the edge; the bands extend 4 cm past each crossing and at every corner one band passes over and the other under (a small gap), like interlaced woven ribbons; nothing else on the cushion, no label',
 en_macro:'the crossing of the large check: the slightly darker 2/2 twill band over the hopsack ground, the fine light double pinstripes, every yarn and both weave structures clearly visible',
 en_pack:'a lidded cardboard box in the set colour, wrapped with a band made of the same check fabric',
 colourLine:c=>`Colours (${c.en}): bedspread check in three yarn colours: ground ${c.M}, band ${c.B} (only one shade darker than the ground), pinstripes ${c.L}; plain frame ${c.M}; flat sheet and cushions off-white ${OFF}; embroidery: wide stripe ${c.M}, pinstripes ${c.D}; piping ${c.D}.`},
{id:'zahr',n:2,name:'زهر بري',en:'Zahr Barri (Wildflowers)',colours:2,
 story:'مرج زهور برية طالع من رجل الكوفرتة، مرسوم برسم نباتي رفيع: بابونج وشمر بري وترنجان وبراعم، وبينهم حشايش. الكنار قطعة واحدة بالعرض كله من غير تكرار، والورد مليان ورقيق بخيط فاتح وتفاصيله لون في لون، وفوقه زهيرات منثورة بتخف لحد ما تختفي. والطقم أوف وايت عليه مجموعة صغيرة واحدة مطرزة بلون واحد.',
 spec:[['المقاس','240 × 260 سم (يتأكد)'],['الخامة','100% قطن، خيوط متصبغة بلونين'],
  ['الرسمة','كنار واحد بالعرض كله 2400 مم من غير تكرار، ارتفاعه لحد 70 سم: سيقان رفيعة بارتفاعات وميلات مختلفة، كل ساق بوردة واحدة و3 ورقات رفيعة، وتحت بينها حشايش رفيعة. الورد مليان ورقيق، من 6 لـ 8 سم: بابونج بطبقتين بتلات ومركز بتفاصيل، وشمر بري مركب زي الدانتيل، وترنجان بطبقتين، وبرعم بكاسته'],
  ['الحقل فوق الكنار','زهيرات بابونج صغيرة 1.2 لـ 1.8 سم بخيط L، منثورة من غير شبكة (أقل مسافة 9.5 سم)، أكتر شوية قريب من الكنار وبتخف لحد ما تختفي قبل راس السرير'],
  ['الألوان','لونين بس: الأرضية M، والسيقان والورق والحشايش والزهيرات ورؤوس الورد L. والتفاصيل جوه الرؤوس (المركز وعروق البتلات) ساتان لون في لون بخيط M'],
  ['التركيب','جاكار (أو دبل كلوث) بلونين M وL، وتفاصيل الرؤوس نسجة ساتان من خيط M. الكوفرتة كلها تصميم مكان'],
  ['التشطيب','حاشية سادة 4 سم بنفس لون الأرضية M، من غير أي خط أو برواز على الأطراف التلاتة. من غير كرانيش'],
  ['الغسيل','عينة 50 × 50 واختبار غسيل وثبات لون']],
 sheet:[['الملاية','بيركال قطن أوف وايت '+OFF+'، عرض 240 سم'],['التطريز','مجموعة واحدة في نص القلبة بس: 3 سيقان (لحد 95 مم) بورودها وورقها، وحشايش رفيعة، كلها بلون واحد (الوسطاني). السيقان والحشايش Stem Stitch رفيع، والرؤوس ساتان 2 مم. وباقي القلبة سادة'],
  ['المكان','قاعدة المجموعة على بعد 40 مم من حرف القلبة، في النص بالظبط'],['التنفيذ','رأس واحد، قطعة واحدة لكل ملاية'],
  ['الغرز','حوالي 2,500 غرزة للملاية (تقريبي)'],
  ['الخداديات','2 خدادية 75 × 55 أوف وايت، فلانش 4 سم. مجموعة واحدة مش في النص (ناحية اليمين): 3 سيقان (حوالي 18 و30 و22 سم) بورودها، وحشايش طالعة من الحرف التحتاني، بلون واحد. حوالي 6,000 غرزة للخدادية (تقريبي)'],
  ['الخيوط','لون واحد: الوسطاني']],
 pack:'علبة بغطا، والزهور مطبوعة طالعة من تحت العلبة، وشريطة قطن',
 open:['تأكيد المقاس 240 × 260','الكنار والحقل من غير تكرار بالعرض: محتاج جاكار يغطي الـ2400 مم كلها (عدد الخطافات)، ولو مش متاح نعمل الرسمة مرآة على 1200 مم','تفاصيل الرؤوس الرفيعة (عروق 1 مم تقريبًا): نتأكد في العينة إنها بتطلع في الجاكار','الأوف وايت: الأرضية M بيج فاتح عشان السيقان تبان'],
 en_cov:'a woven cotton JACQUARD bedspread in only two yarn colours. Its foot end is ONE continuous, non-repeating meadow border across the full width, up to 70 cm high: slender single stems of varied heights and gentle curves, each carrying ONE full, finely drawn botanical flower about 6 to 8 cm across (a chamomile with two layers of slender petals and a detailed centre, a lacy compound wild-carrot umbel, a cornflower with two layers of fringed florets, and plump closed buds with their sepals), three slender leaves per stem and fine grasses low between the stems. Stems, leaves, grasses and flower heads are woven in the light yarn; the fine details inside the heads (the centres and the petal veins) are tone-on-tone satin in the ground yarn. Above the border a sparse, irregular scatter of tiny 1.5 cm chamomile florets in the light yarn, a little denser near the border and fading out completely toward the head of the bed. Botanical, airy and refined, never cartoonish',
 en_edge:'a plain 4 cm hem in exactly the same ground colour, the stems simply start just above the hem; absolutely NO white or light line, NO frame, NO border stripe along the bottom or the two side edges, NO ruffle, NO fringe',
 en_sheet:'an off-white percale flat sheet; at the exact centre of the turn-down ONE small embroidered cluster of three slender wildflower stems (up to 10 cm) with fine grasses, all in ONE mid-tone thread, fine stem stitch and tiny satin heads; the rest of the turn-down is plain',
 en_cush:'two off-white 75x55 cm cushions with a 4 cm flat flange; ONE small cluster of three slender wildflower stems with fine grasses rising from the bottom edge, placed off-centre toward the right, embroidered in one mid tone only, fine stem stitch and small satin heads, lots of empty space',
 en_macro:'a full chamomile head with two layers of slender petals woven in the light yarn, its centre and petal veins in tone-on-tone satin of the ground yarn, beside a fine light stem and slender leaves over the mid-tone ground, the jacquard yarns and the satin sheen clearly visible',
 en_pack:'a lidded box with wildflowers printed growing up from its bottom edge, tied with a cotton ribbon',
 colourLine:c=>`Colours (${c.en}): bedspread in two yarns: ground ${c.M} (head details in the same ${c.M} yarn as satin), stems, leaves, grasses, flower heads and tiny florets ${c.L}; flat sheet and cushions off-white ${OFF}; all embroidery in one thread ${c.mid}.`}
];

// =================== الرسومات ===================
const DEFS=`<defs>${weaveTex('tx','#000')}<pattern id="tw" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4L4 0M-1 1L1 -1M3 5L5 3" stroke="#000" stroke-opacity=".13" stroke-width="1"/></pattern></defs>`;
// 01: عينة النسيج
const swatch01=(m,c)=>m.id==='karoh'?svgDoc(600,600,DEFS+karCheck(c,600,600)+`<rect x="0" y="0" width="60" height="600" fill="${c.M}"/><rect x="0" y="540" width="600" height="60" fill="${c.M}"/><rect x="0" y="0" width="60" height="600" fill="url(#tx)"/><rect x="60" y="540" width="540" height="60" fill="url(#tx)"/><rect x="0" y="0" width="10" height="600" fill="${c.D}"/><rect x="0" y="590" width="600" height="10" fill="${c.D}"/>`) // ركن الكوفرتة 60 × 60 سم: الكاروه + الإطار السادة 5 سم + البيبينج
 :svgDoc(800,1200,DEFS+`<g transform="translate(0 -1400)">${zDraw(c)}</g><rect width="800" height="1200" fill="url(#tx)"/>`); // رجل الكوفرتة 80 × 120 سم (الكنار + الحقل اللي فوقه)
// 02: السرير من فوق (240 × 260، بمقياس 1 بكسل = 5 مم)
function bed02(m,c){const W=480,Hc=520;let cov;
 if(m.id==='karoh')cov=`<g transform="scale(.2)">${karCheck(c,2400,2600,{tex:false})}<rect x="25" y="25" width="2350" height="2550" fill="none" stroke="${c.M}" stroke-width="50"/></g><rect width="${W}" height="${Hc}" fill="none" stroke="${c.D}" stroke-width="3"/>`;
 else cov=`<g transform="scale(.2)">${zDraw(c)}</g>`;
 const sheet=m.id==='karoh'?`<rect y="0" width="${W}" height="70" fill="${OFF}"/><g transform="translate(0 12) scale(.2)">${karBand(c,2400,0)}</g>`:`<rect y="0" width="${W}" height="70" fill="${OFF}"/><g transform="translate(0 8) scale(.2)">${zSheet(c,1200,0)}</g>`;
 const cush=x=>`<g transform="translate(${x} -88) scale(.2)"><rect width="750" height="550" rx="${m.id==='zahr'?0:14}" fill="${OFF}" stroke="${m.id==='karoh'?c.D:'#0002'}" stroke-width="${m.id==='karoh'?16:4}"/>${m.id==='karoh'?karCorner(c):`<rect x="40" y="40" width="670" height="470" fill="none" stroke="#0001" stroke-width="3"/>`+zCush(c)}</g>`;
 return svgDoc(W+40,Hc+150,`<rect width="${W+40}" height="${Hc+150}" fill="#efe9df"/><g transform="translate(20 120)"><rect x="-6" y="-110" width="${W+12}" height="60" rx="6" fill="#c9bba6"/>${cov}${sheet}<rect y="70" width="${W}" height="4" fill="#0001"/>${cush(70)}${cush(260)}</g>`)}
// 03: الخدادية على الملاية
function cush03(m,c){return svgDoc(900,760,`<rect width="900" height="760" fill="#efe9df"/><g transform="translate(40 40)"><rect x="0" y="560" width="820" height="160" fill="${OFF}"/>${m.id==='karoh'?`<g transform="translate(0 620)">${karBand(c,820,0)}</g>`:`<g transform="translate(0 590)">${zSheet(c,410,0)}</g>`}
 <g transform="translate(35 0)"><rect width="750" height="550" rx="${m.id==='karoh'?14:0}" fill="${OFF}" stroke="${m.id==='karoh'?c.D:'#0002'}" stroke-width="${m.id==='karoh'?16:4}"/>${m.id==='karoh'?karCorner(c):`<rect x="40" y="40" width="670" height="470" fill="none" stroke="#0002" stroke-width="3" stroke-dasharray="10 8"/>`+zCush(c)}</g></g>`)}
// 04: الملاية لوحدها (قلبة 120 سم من العرض)
function sheet04(m,c){return svgDoc(1200,420,`<rect width="1200" height="420" fill="${OFF}"/><rect y="0" width="1200" height="12" fill="#0001"/>${m.id==='karoh'?`<g transform="translate(0 60)">${karBand(c,1200,0)}</g>`:`<g transform="translate(0 40)">${zSheet(c,600,0)}</g>`}<rect y="300" width="1200" height="120" fill="#f1ece4"/>`)}

// =================== ملفات الإنتاج (أسود ورمادي، بالمم) ===================
function production(m){const P={};const lbl=(x,y,t,s=12)=>`<text x="${x}" y="${y}" font-size="${s}" font-family="sans-serif" fill="#c00">${esc(t)}</text>`;
 if(m.id==='karoh'){
  let u='',p=0;for(const [k,w] of KAR_SEQ){u+=`<rect x="${p}" y="0" width="${w}" height="200" fill="${k==='B'?'#777':k==='L'?'#fff':'#bbb'}" stroke="#000" stroke-width=".3"/>`+lbl(p+1,214+(w<8?(p%3)*9:0),`${k} ${w}`,7);p+=w}
  P['coverlet-check-200mm.svg']=svgDoc(200,250,u+lbl(0,246,'ترتيب الألوان في 200 مم – نفسه في السدا واللحمة – B تويل 2/2، والباقي هوبساك',7),true);
  const g={L:'#fff',M:'#bbb',B:'#777',D:'#000'};P['coverlet-layout-240x260.svg']=svgDoc(2400,2600,karCheck(g,2400,2600,{tex:false})+`<rect x="25" y="25" width="2350" height="2550" fill="none" stroke="#bbb" stroke-width="50"/><rect x="10" y="10" width="2380" height="2580" fill="none" stroke="#c00" stroke-width="4" stroke-dasharray="20 10"/>`+lbl(80,120,'إطار سادة 50 مم (M) + حاشية 20 مم + بيبينج 10 مم بلون D – المقاس 2400 × 2600',40),true);
  P['sheet-band-400mm-repeat.svg']=svgDoc(400,60,`<g transform="translate(0 10)">${karBand(null,400,0,true)}</g>`+lbl(2,56,'شريط 20.5 مم: فيل 10 (M، أسود هنا) + فاضي 4 + ساتان 2 + 2.5 + ساتان 2 (D، رمادي هنا) – من غير شرايط رأسية',5),true);
  P['sheet-band-full-2400mm.svg']=svgDoc(2400,120,`<rect width="2400" height="120" fill="none" stroke="#999"/><g transform="translate(0 60)">${karBand(null,2400,0,true)}</g>`+lbl(4,30,'حرف القلبة ↑ – الشريط يبدأ على بعد 60 مم',14),true);
  P['cushion-placement-750x550.svg']=svgDoc(750,550,`<rect width="750" height="550" fill="none" stroke="#000" stroke-width="2"/>${karCorner(null,true)}`+lbl(10,30,'خدادية 750 × 550 – بيبينج 10 مم D – برواز شرائط على 70 مم من الحرف، متشابك فوق/تحت في الأركان، من غير تيكت – فييا 60',14),true);
 }else{
  const g={L:'#fff',M:'#bbb',D:'#000'};
  P['coverlet-foot-panel-2400x1100.svg']=svgDoc(2400,1160,`<g transform="translate(0 -1500)">${zDraw(null,true)}</g>`+lbl(20,1145,'الكنار كله 2400 مم من غير تكرار: رمادي = أرضية M، أبيض = L (سيقان وورق وحشايش وزهيرات)، رمادي غامق = رؤوس ساتان بخيط M',30),true);
  P['coverlet-layout-240x260.svg']=svgDoc(2400,2600,zDraw(null,true)+lbl(30,60,'الكوفرتة كلها تصميم مكان من غير تكرار بالعرض – الكنار لحد 700 مم – الحقل بيخف لفوق – حاشية 45 مم سادة',40),true);
  P['sheet-centre-cluster.svg']=svgDoc(220,130,`<g transform="translate(-490 0)">${zSheet(null,600,0,true)}</g><line x1="0" y1="100" x2="220" y2="100" stroke="#c00" stroke-dasharray="4 3"/>`+lbl(2,122,'مجموعة واحدة في نص القلبة – لون واحد (الوسطاني) – الخط الأحمر على 40 مم من حرف القلبة',6),true);
  P['cushion-placement-750x550.svg']=svgDoc(750,550,`<rect width="750" height="550" fill="none" stroke="#000" stroke-width="2"/><rect x="40" y="40" width="670" height="470" fill="none" stroke="#999" stroke-dasharray="8 6"/>${zCush(null,true)}`+lbl(10,30,'خدادية 750 × 550 – فلانش 40 مم – مجموعة واحدة ناحية اليمين، لون واحد',14),true);
 }return P}

// =================== البرومبتات ===================
const STYLE=m=>`For every image in this chat: photorealistic editorial interior photography for a quiet-luxury Egyptian home-textile brand. Calm, airy bedroom, warm off-white plaster walls, pale natural oak, linen curtains, soft natural daylight from a side window. Minimal styling: at most one ceramic vase with a few dry stems. Full-frame camera, true-to-life colours. No people, no text, no logos, no watermark.
THE BEDSPREAD IS A WOVEN COTTON COVERLET, NOT A BLANKET: thin, flat and dense (about 2-3 mm), no padding, no fluff; it lies flat on the mattress and falls at the sides in clean straight folds. The woven design is the hero: sharp, clearly readable from across the room, coloured yarns and the weave structure visible, like a real premium woven bedspread in a catalogue photo.
The product is a 3-piece set called "${m.en}": (1) ${m.en_cov}; edges: ${m.en_edge}. (2) ${m.en_sheet}. (3) ${m.en_cush}. Nothing else on the bed: no duvet cover, no pillowcases, no bed runner, no throw.
The images I attach are flat design references: copy the pattern, its scale, the embroidery placement and the colours exactly, but render everything as real fabric in a real room.`;
const SHOTS=m=>[
 {t:'الصورة الرئيسية: الطقم كامل، زاوية 3/4',up:['01','02'],size:'1024x1536',p:`Three-quarter view from the foot corner of a king bed with the full set, camera fairly close so the bedspread fills most of the frame${m.id==='zahr'?' and the wildflowers rising from the foot end are fully visible on the top and down the foot drop':''}; at the head the off-white sheet is folded over the bedspread showing its embroidery; the two cushions stand at the head. Portrait.`},
 {t:'من الجنب بنور مايل',up:['01'],size:'1536x1024',p:`Same set, same room. Eye-level side view, low raking window light across the bed so the woven structure shows clearly; the long side drapes to the floor in clean folds. Wide.`},
 {t:'ماكرو النسيج',up:['01'],size:'1024x1536',p:`Extreme close-up of the bedspread: ${m.en_macro}. Real cotton yarns, shallow depth of field. Portrait.`},
 {t:'الخدادية والقلبة',up:['03'],size:'1024x1536',p:`Close detail at the head of the bed: one cushion leaning on the headboard showing its edge and embroidery, below it the folded-over sheet with its embroidery, and the edge of the woven bedspread. Exactly like reference 03. Portrait.`},
 {t:'الملاية لوحدها',up:['04'],size:'1024x1536',p:`The off-white flat sheet on its own as a product shot: the bed made with only the sheet folded back at the head, crisp percale, the embroidery exactly like reference 04. Close three-quarter view. Portrait.`},
 {t:'متطبقة على بنش',up:['01'],size:'1024x1024',p:`The bedspread folded in neat flat layers on a pale oak bench at the foot of the bed, the edge finish at the front, the woven design visible on the folds; the two cushions beside it. Square.`},
 {t:'التغليف',up:['01','03'],size:'1024x1024',p:`Packaging product shot on a pale oak table against a warm off-white wall: ${m.en_pack}. The bedspread and a cushion corner visible inside. Square.`}];
const NEG='thick blanket, fleece, plush, fluffy or fuzzy surface, brushed cotton, quilted or padded comforter, duvet, puffy folds, ruffles, frills or gathered edges anywhere, fringe, faint or blurred woven pattern, printed pattern on the bedspread, embroidery on the bedspread, colours outside the Colours line, shiny polyester, text, logo, watermark.';

// =================== التشغيل ===================
(async()=>{const b=await chromium.launch();const pg=await b.newPage({deviceScaleFactor:1});
 const shot=async(svg,file,w)=>{fs.writeFileSync(TMP,`<!DOCTYPE html><html><head><style>html,body{margin:0}svg{display:block;width:${w}px;height:auto}</style></head><body>${svg}</body></html>`);await pg.setViewportSize({width:w,height:400});await pg.goto('file://'+TMP);const el=await pg.$('svg');await el.screenshot({path:file})};
 const jobsAll={};
 for(const m of MODELS){const dir=OUT+m.id+'/';for(const d of ['kit','production','session'])fs.mkdirSync(dir+d,{recursive:true});
  for(const [f,s] of Object.entries(production(m)))fs.writeFileSync(dir+'production/'+f,s);
  const jobs=[];let txt=[`${m.name} – برومبتات السيشن (7 صور) بالخمس ألوان`,'','== الستايل الثابت ==',STYLE(m),'','== سطر الألوان (واحد بس) ==',...K.map(k=>`${CW[k].n}: ${m.colourLine(CW[k])}`),''];
  for(const k of K){const c=CW[k];
   await shot(swatch01(m,c),`${dir}kit/01-swatch-${k}.png`,1024);await shot(bed02(m,c),`${dir}kit/02-set-top-view-${k}.png`,1024);
   await shot(cush03(m,c),`${dir}kit/03-cushion-sheet-${k}.png`,1024);await shot(sheet04(m,c),`${dir}kit/04-sheet-${k}.png`,1200);
   for(const [j,s] of SHOTS(m).entries())jobs.push({model:m.id,name:m.name,colour:k,shot:j+1,title:s.t,size:s.size,refs:s.up.map(u=>`research/karoh-zahr/${m.id}/kit/${{'01':'01-swatch','02':'02-set-top-view','03':'03-cushion-sheet','04':'04-sheet'}[u]}-${k}.png`),prompt:`${STYLE(m)}\n${m.colourLine(c)}\n\n${s.p}\n\nAvoid: ${NEG}`})}
  for(const [j,s] of SHOTS(m).entries())txt.push(`== صورة ${j+1}: ${s.t} ==`,`ارفع: ${s.up.join(' + ')}`,s.p,'',`Avoid: ${NEG}`,'');
  fs.writeFileSync(dir+'kit/prompts.txt',txt.join('\n'));fs.writeFileSync(dir+'session/jobs.json',JSON.stringify(jobs,null,1));jobsAll[m.id]=jobs.length;
  // كارت الألوان
  await shot(svgDoc(1000,300,`<rect width="1000" height="300" fill="#fff"/>${K.map((k,i)=>{const c=CW[k];return `<g transform="translate(${i*200+10} 10)"><rect width="180" height="140" fill="${c.M}"/><rect y="140" width="60" height="60" fill="${c.L}"/><rect x="60" y="140" width="60" height="60" fill="${c.D}"/><rect x="120" y="140" width="60" height="60" fill="${c.mid}"/><text x="90" y="230" text-anchor="middle" font-size="20" font-family="Readex Pro,sans-serif">${c.n}</text><text x="90" y="256" text-anchor="middle" font-size="13" font-family="monospace">M ${c.M} · L ${c.L}</text><text x="90" y="276" text-anchor="middle" font-size="13" font-family="monospace">D ${c.D} · خيط ${c.mid}</text></g>`}).join('')}`),dir+'colour-card.png',1000);
 }
 // صفحة + PDF المواصفات + PDF البرومبتات
 const u=p=>'file://'+p;const css=`@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:'Readex Pro',sans-serif;color:#2b2722;font-size:10.5pt;line-height:1.7;margin:0}h1{font-size:21pt;margin:0}h2{font-size:13.5pt;margin:5mm 0 2mm;border-bottom:1px solid #d9d0c2}
 table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #eee5d8;padding:1.4mm 1mm;vertical-align:top;text-align:start}th{width:34mm;color:#6b6257;font-weight:500}.g5{display:grid;grid-template-columns:repeat(5,1fr);gap:2.5mm}.g5 img{width:100%;border:1px solid #e4ddd2;border-radius:3px}.g5 div{text-align:center;font-size:9pt}
 img.w{width:100%;border-radius:4px}section{break-after:page}pre{direction:ltr;text-align:left;white-space:pre-wrap;font-family:monospace;font-size:7.6pt;line-height:1.4;background:#f6f3ee;padding:2.5mm;border-radius:3px}.lead{color:#6b6257}`;
 const head_=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;700&display=swap" rel="stylesheet"><style>${css}</style></head><body>`;
 for(const m of MODELS){const dir=OUT+m.id+'/';
  const tech=head_+`<section><h1>${m.n}. ${m.name} – مواصفات</h1><p class="lead">${esc(m.story)}</p><div class="g5">${K.map(k=>`<div><img src="${u(dir+'kit/01-swatch-'+k+'.png')}">${CW[k].n}</div>`).join('')}</div><h2>الكوفرتة</h2><table>${m.spec.map(([a,b])=>`<tr><th>${a}</th><td>${esc(b)}</td></tr>`).join('')}</table></section>
  <section><h2>طقم الملاية (أوف وايت مطرز)</h2><table>${m.sheet.map(([a,b])=>`<tr><th>${a}</th><td>${esc(b)}</td></tr>`).join('')}<tr><th>التغليف</th><td>${esc(m.pack)}</td></tr></table><h2>الطقم من فوق</h2><div class="g5">${K.map(k=>`<div><img src="${u(dir+'kit/02-set-top-view-'+k+'.png')}">${CW[k].n}</div>`).join('')}</div><h2>الخدادية والملاية</h2><div class="g5">${K.map(k=>`<div><img src="${u(dir+'kit/03-cushion-sheet-'+k+'.png')}">${CW[k].n}</div>`).join('')}</div></section>
  <section><h2>الألوان (تقريبية – تتطابق على كروت الصباغة والخيوط)</h2><img class="w" src="${u(dir+'colour-card.png')}"><h2>ملفات الإنتاج (بالمقاس الحقيقي بالمم)</h2><ul>${Object.keys(production(m)).map(f=>`<li dir="ltr" style="text-align:right">production/${f}</li>`).join('')}</ul><h2>لازم يتأكد</h2><ul>${m.open.map(o=>`<li>${esc(o)}</li>`).join('')}</ul></section></body></html>`;
  fs.writeFileSync(TMP,tech);await pg.goto(u(TMP));await pg.waitForTimeout(800);await pg.pdf({path:dir+'tech.pdf',format:'A4',printBackground:true});
  const pr=head_+`<section><h1>${m.name} – سيشن تصوير (7 صور × 5 ألوان)</h1><p class="lead">التوليد الأوتوماتيك: node research/coverlets5/generate.js --dir research/karoh-zahr/${m.id} --all --colour CF</p><h2>الستايل الثابت</h2><pre>${esc(STYLE(m))}</pre><h2>سطر الألوان</h2>${K.map(k=>`<pre>${esc(CW[k].n+': '+m.colourLine(CW[k]))}</pre>`).join('')}</section><section>${SHOTS(m).map((s,j)=>`<h2>صورة ${j+1}: ${s.t} (ارفع ${s.up.join(' + ')})</h2><pre>${esc(s.p+'\n\nAvoid: '+NEG)}</pre>`).join('')}</section></body></html>`;
  fs.writeFileSync(TMP,pr);await pg.goto(u(TMP));await pg.waitForTimeout(500);await pg.pdf({path:dir+'prompts.pdf',format:'A4',printBackground:true});
 }
 // الصفحة (الصور مدمجة base64 عشان الـ artifact يبقى ملف واحد)
 const b64=p=>'data:image/png;base64,'+fs.readFileSync(p).toString('base64');
 const page=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>كاروه المحلة وزهر بري</title><link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;700&display=swap" rel="stylesheet"><style>
 *{box-sizing:border-box;min-width:0}body{margin:0;background:#faf8f4;color:#2b2722;font-family:'Readex Pro',system-ui,sans-serif;line-height:1.65}main{max-width:1080px;margin:0 auto;padding:26px 16px 60px}h1{margin:0 0 4px;font-size:27px}.lead{color:#6b6257;margin:0 0 16px}
 .m{background:#fff;border:1px solid #e1d9cc;border-radius:14px;padding:18px;margin-bottom:20px}.m h2{margin:0 0 4px}.tabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.tabs button{font:inherit;font-size:13px;border:1px solid #d8cfc2;background:#fff;border-radius:20px;padding:4px 12px;cursor:pointer}.tabs button[aria-pressed=true]{background:#2b2722;color:#fff;border-color:#2b2722}
 .imgs{display:grid;grid-template-columns:1fr 1fr;gap:10px}.imgs img{width:100%;border-radius:8px;border:1px solid #eee5d8;display:block}.imgs figure{margin:0}.imgs figcaption{font-size:12.5px;color:#6b6257}
 table{width:100%;border-collapse:collapse;font-size:14px;margin-top:12px}th{width:150px;color:#6b6257;font-weight:500;text-align:start;vertical-align:top;padding:6px 0}td{padding:6px 0;border-bottom:1px solid #f0ebe3}h3{margin:16px 0 0;font-size:16px}.c{width:100%;margin-top:10px;border-radius:6px}
 @media(max-width:700px){.imgs{grid-template-columns:1fr}th{width:96px}}</style></head><body><main><h1>كاروه المحلة وزهر بري</h1><p class="lead">موديلين كوفرتة نسيج، ومع كل واحد طقم ملاية وخداديتين أوف وايت مطرزين بروح الكوفرتة وألوانها. من غير كرانيش. والألوان HEX تقريبية وبتتطابق على كروت الصباغة.</p>
 ${MODELS.map(m=>{const dir=OUT+m.id+'/';return `<section class="m" data-m="${m.id}"><h2>${m.n}. ${m.name} <small style="font-weight:400;color:#6b6257;font-size:14px">نسيج ${m.colours} ألوان</small></h2><p>${esc(m.story)}</p>
 <div class="tabs">${K.map((k,i)=>`<button data-k="${k}" aria-pressed="${k==='CF'}">${CW[k].n}</button>`).join('')}</div>
 ${K.map(k=>`<div class="imgs" data-k="${k}" ${k==='CF'?'':'hidden'}><figure><img alt="" src="${b64(dir+'kit/01-swatch-'+k+'.png')}"><figcaption>${m.id==='karoh'?'عينة الكاروه 40 × 40 سم':'رجل الكوفرتة 80 × 120 سم'}</figcaption></figure><figure><img alt="" src="${b64(dir+'kit/02-set-top-view-'+k+'.png')}"><figcaption>الطقم من فوق</figcaption></figure><figure><img alt="" src="${b64(dir+'kit/03-cushion-sheet-'+k+'.png')}"><figcaption>الخدادية والملاية</figcaption></figure><figure><img alt="" src="${b64(dir+'kit/04-sheet-'+k+'.png')}"><figcaption>قلبة الملاية</figcaption></figure></div>`).join('')}
 <h3>الكوفرتة</h3><table>${m.spec.map(([a,b])=>`<tr><th>${a}</th><td>${esc(b)}</td></tr>`).join('')}</table><h3>طقم الملاية</h3><table>${m.sheet.map(([a,b])=>`<tr><th>${a}</th><td>${esc(b)}</td></tr>`).join('')}<tr><th>التغليف</th><td>${esc(m.pack)}</td></tr></table>
 <h3>الألوان</h3><img class="c" alt="" src="${b64(dir+'colour-card.png')}"><h3>لازم يتأكد</h3><ul>${m.open.map(o=>`<li>${esc(o)}</li>`).join('')}</ul></section>`}).join('')}
 </main><script>document.querySelectorAll('.m').forEach(s=>s.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{s.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-pressed',x===b));s.querySelectorAll('.imgs').forEach(d=>d.hidden=d.dataset.k!==b.dataset.k)}))</script><style>[hidden]{display:none!important}</style></body></html>`;
 fs.writeFileSync(OUT+'index.html',page);
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));await pg.setViewportSize({width:390,height:800});await pg.goto(u(OUT+'index.html'));await pg.waitForTimeout(800);
 console.log('jobs',jobsAll,'errors',errs,'mobile scrollWidth',await pg.evaluate(()=>document.documentElement.scrollWidth));await b.close()})();
module.exports={MODELS,CW};
