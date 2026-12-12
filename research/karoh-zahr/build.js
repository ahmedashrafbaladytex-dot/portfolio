// موديلين كاملين (طلب أحمد 2026-12-12): كاروه المحلة + زهر بري.
// الاتنين كوفرتة نسيج + طقم ملاية أوف وايت وخداديتين أوف وايت، مطرزين بروح الكوفرتة وألوانها. من غير كرانيش.
// التشغيل: node research/karoh-zahr/build.js
// بيطلع لكل موديل: production/*.svg (بالمقاس الحقيقي بالمم)، kit/01..04-<لون>.png، colour-card.png، tech.pdf، prompts.pdf،
// وsession/jobs.json لسكريبت التوليد (node research/coverlets5/generate.js --dir research/karoh-zahr/<id>)، و index.html للموديلين.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const {lf}=require('../coverlets6/build.js');
// رؤوس الزهور (2026-12-12): كلها من عيلة الزهرة اللي أحمد اختارها: بتلات مدورة + مركز دواير جوه بعض (خطوط بلون الساق)
const rings=(x,y,r,hc,sc,k)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${hc}"/><circle cx="${x}" cy="${y}" r="${r*.64}" fill="none" stroke="${sc}" stroke-width="${1.1*k}"/><circle cx="${x}" cy="${y}" r="${r*.3}" fill="${hc}" stroke="${sc}" stroke-width="${.9*k}"/>`;
const head=(t,x,y,k,hc,sc)=>{let g='';
 if(t===0){for(let i=0;i<12;i++){const a=i*30*Math.PI/180;g+=`<circle cx="${x+Math.sin(a)*15*k}" cy="${y-Math.cos(a)*15*k}" r="${3.7*k}" fill="${hc}"/>`}return g+rings(x,y,9.5*k,hc,sc,k)} // الشمسية (المختارة)
 if(t===1){for(const a of [-50,-25,0,25,50])g+=`<ellipse transform="rotate(${a} ${x} ${y})" cx="${x}" cy="${y-15*k}" rx="${4.2*k}" ry="${9*k}" fill="${hc}"/>`;return g+rings(x,y,7*k,hc,sc,k)} // الكاسة: 5 بتلات مفرودة لفوق
 if(t===2){for(let i=0;i<8;i++){const a=i*45+22.5;g+=`<ellipse transform="rotate(${a} ${x} ${y})" cx="${x}" cy="${y-13*k}" rx="${4*k}" ry="${8*k}" fill="${hc}"/><circle transform="rotate(${a} ${x} ${y})" cx="${x}" cy="${y-23*k}" r="${1.6*k}" fill="${hc}"/>`}return g+rings(x,y,8*k,hc,sc,k)} // النجمة المفرودة: 8 بتلات طويلة ونقطة في آخر كل بتلة
 // البرعم المزدوج: الساق بتتفرع لاتنين، وفي آخر كل فرع شمسية صغيرة
 const f=(dx,dy,s)=>{let h=`<path d="M${x} ${y}Q${x+dx*.2} ${y+dy*.6} ${x+dx} ${y+dy}" fill="none" stroke="${sc}" stroke-width="${2*k}"/>`;for(let i=0;i<10;i++){const a=i*36*Math.PI/180;h+=`<circle cx="${x+dx+Math.sin(a)*9.5*s*k}" cy="${y+dy-Math.cos(a)*9.5*s*k}" r="${2.6*s*k}" fill="${hc}"/>`}return h+rings(x+dx,y+dy,6*s*k,hc,sc,k)};
 return f(-17*k,-16*k,1)+f(15*k,-30*k,1.15)+rings(x,y,2.6*k,hc,sc,k)};
const ROOT='/home/user/portfolio/',OUT=ROOT+'research/karoh-zahr/',TMP='/tmp/claude-0/s/692673877142/scratchpad/kz-tmp.html';
const CW={OW:{n:'أوف وايت',en:'off-white',L:'#F8F5EF',M:'#E4DCCD',D:'#B5A996'},CF:{n:'كافيه',en:'café (cappuccino)',L:'#EFE7DC',M:'#A78C74',D:'#6B5646'},GR:{n:'رصاصي',en:'warm lead grey',L:'#EDECE8',M:'#A2A3A0',D:'#5B5E5E'},MV:{n:'موف غامق',en:'dark greyish mauve',L:'#EDE8EB',M:'#857680',D:'#54484F'},KS:{n:'كشمير',en:'cashmere (warm rosy beige)',L:'#F6EFE8',M:'#D6C2B2',D:'#9A8273'}};
const K=Object.keys(CW),OFF='#F8F5EF';
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),toH=a=>'#'+a.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase();
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return toH(x.map((v,i)=>v+(y[i]-v)*t))};
for(const k of K){const c=CW[k];c.mid=mix(c.M,c.D,.45)} // لون خيط التطريز الوسطاني
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const svgDoc=(w,h,body,mm)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${mm?` width="${w}mm" height="${h}mm"`:''}>${body}</svg>`;
const weaveTex=(id,dark)=>`<pattern id="${id}" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="${dark}" opacity=".10"/><rect x="1" y="1" width="1" height="1" fill="${dark}" opacity=".10"/></pattern>`;

// =================== كاروه المحلة ===================
// ترتيب الألوان في 80 مم، نفس الترتيب في السدا واللحمة (كاروه متماثل)
const KAR_SEQ=[['M',24],['D',30],['M',10],['L',4],['M',4],['L',4],['M',4]];
const karCheck=(c,W,H,o={})=>{let s=`<rect width="${W}" height="${H}" fill="${c.M}"/>`;
 for(let base=0;base<Math.max(W,H);base+=80){let p=base;for(const [k,w] of KAR_SEQ){if(k!=='M'){const op=k==='D'?.62:.92;
  if(p<W)s+=`<rect x="${p}" y="0" width="${w}" height="${H}" fill="${c[k]}" opacity="${op}"/>`;if(p<H)s+=`<rect x="0" y="${p}" width="${W}" height="${w}" fill="${c[k]}" opacity="${op}"/>`}p+=w}}
 if(o.tex!==false)s+=`<rect width="${W}" height="${H}" fill="url(#tx)"/>`;return s};
// شريط التطريز على قلبة الملاية: نفس ترتيب خطوط الكاروه (حزام غامق + خطين رفيعين)
const KAR_BAND=[{t:'fill',w:12,col:'D'},{t:'gap',w:6},{t:'satin',w:2.5,col:'mid'},{t:'gap',w:2.5},{t:'satin',w:2.5,col:'mid'}]; // 25.5 مم
const karBandPlain=(c,len,y0,prod)=>{let s='',y=y0;for(const b of KAR_BAND){if(b.t!=='gap')s+=prod?`<rect x="0" y="${y}" width="${len}" height="${b.w}" fill="${b.t==='fill'?'#000':'#666'}"/>`:`<rect x="0" y="${y}" width="${len}" height="${b.w}" fill="${c[b.col]}"/>`;y+=b.w}return s};
// شريط الكاروه أفقي أو رأسي، ولو under=true بيتقطع مكان ما الشريط التاني معدّي فوقه (فوق/تحت زي النسيج)
const BW=25.5;
const kBand=(c,o,x,y,len,prod,cuts=[])=>{let s='',p=0;const col=b=>prod?(b.t==='fill'?'#000':'#666'):c[b.col];
 for(const b of KAR_BAND){if(b.t!=='gap'){let segs=[[0,len]];for(const [a0,a1] of cuts)segs=segs.flatMap(([s0,s1])=>a1<=s0||a0>=s1?[[s0,s1]]:[[s0,Math.max(s0,a0)],[Math.min(s1,a1),s1]].filter(([u,v])=>v-u>.5));
  for(const [s0,s1] of segs)s+=o==='h'?`<rect x="${x+s0}" y="${y+p}" width="${s1-s0}" height="${b.w}" fill="${col(b)}"/>`:`<rect x="${x+p}" y="${y+s0}" width="${b.w}" height="${s1-s0}" fill="${col(b)}"/>`}p+=b.w}return s};
// الخدادية: إطار من شريط الكاروه على بعد 70 مم من الحرف، الشرايط بتطلع 40 مم بعد التقاطع، وفي كل ركن واحد فوق والتاني تحت بالتبادل (زي خيوط النسيج)
const karCorner=(c,prod)=>{const I=70,E=40,W=750,H=550,g=4;const xs=[I,W-I-BW],ys=[I,H-I-BW];let s='';
 // over: [أفقي فوق في الركن ده؟] بالتبادل
 const over={'0,0':true,'1,0':false,'0,1':false,'1,1':true};
 for(const [j,y] of ys.entries()){const cuts=[];for(const [i,x] of xs.entries())if(!over[i+','+j])cuts.push([x-I+E-g,x-I+E+BW+g]);s+=kBand(c,'h',I-E,y,W-2*(I-E),prod,cuts)}
 for(const [i,x] of xs.entries()){const cuts=[];for(const [j,y] of ys.entries())if(over[i+','+j])cuts.push([y-I+E-g,y-I+E+BW+g]);s+=kBand(c,'v',x,I-E,H-2*(I-E),prod,cuts)}
 // كارت كاروه صغير 90 × 90 مم جوه البرواز في الركن التحتاني اليمين، زي التيكت المنسوج
 const tx=W-I-BW-30-90,ty=H-I-BW-30-90,col=k=>prod?(k==='D'?'#000':'#666'):c[k];s+=`<rect x="${tx}" y="${ty}" width="90" height="90" fill="none" stroke="${col('D')}" stroke-width="2"/>`;
 for(const o of [14,58]){s+=`<rect x="${tx+o}" y="${ty+2}" width="9" height="86" fill="${col('D')}" opacity="${prod?1:.85}"/><rect x="${tx+2}" y="${ty+o}" width="86" height="9" fill="${col('D')}" opacity="${prod?1:.85}"/>`;
  for(const d of [14,18])s+=`<rect x="${tx+o+d+5}" y="${ty+2}" width="1.6" height="86" fill="${col('mid')}"/><rect x="${tx+2}" y="${ty+o+d+5}" width="86" height="1.6" fill="${col('mid')}"/>`}
 return s};
const karBand=(c,len,y0,prod)=>{const segs=[];for(let x=200,i=0;x<len;x+=400,i++)segs.push([x-BW/2,i%2===0]);
 let s=kBand(c,'h',0,y0,len,prod,segs.filter(([x,o])=>o).map(([x])=>[x-4,x+BW+4]));
 for(const [x,o] of segs)s+=kBand(c,'v',x,y0-30,BW+60,prod,o?[]:[[30-4,30+BW+4]]);return s};
// =================== زهر بري ===================
// وحدة الزهور (تعديل 2026-12-12 «زحمة ومافيش تجانس، محتاج حاجة أنعم وأرقى»): عرض 600 مم × ارتفاع 900 مم، بتتكرر 4 مرات بالعرض.
// في كل وحدة باقة واحدة: 3 سيقان طالعين من نقطة واحدة وبيتفردوا لفوق، والباقي أرضية هادية.
const ZW=600;
const head4=(x,y,k,hc,sc)=>`<path d="M${x} ${y+4*k}C${x-7*k} ${y} ${x-6*k} ${y-12*k} ${x} ${y-16*k}C${x+6*k} ${y-12*k} ${x+7*k} ${y} ${x} ${y+4*k}Z" fill="${hc}"/><path d="M${x} ${y+2*k}V${y-11*k}" stroke="${sc}" stroke-width="${.9*k}"/>`; // برعم مقفول
const zStem=(x,base,h,bend,t,k,sc,hc,side=1)=>{const tx=x+bend,ty=base-h;let s=`<path d="M${x} ${base}C${x+bend*.05} ${base-h*.45} ${tx-bend*.35} ${ty+h*.25} ${tx} ${ty}" fill="none" stroke="${sc}" stroke-width="${1.6*k}" stroke-linecap="round"/>`;
 const px=f=>x+bend*(f*f*.9);s+=lf(px(.32),base-h*.32,18*k,side>0?-62:-118,sc)+lf(px(.55),base-h*.55,14*k,side>0?-128:-52,sc);
 return s+(t===4?head4(tx,ty,k,hc,sc):head(0,tx,ty,k,hc,sc))};
// تعديل 2026-12-12: «الكنار فاضي من تحت… وبلاش الفرع يطلع منه 3 و4 وردات، كل فرع فيه وردته وورقه».
// كل ساق لوحدها بوردة واحدة وورقها. طويلة وقصيرة بالتبادل عشان الرجل تتملي من تحت بنعومة.
// [x, الطول من ارتفاع المنطقة, الميل, نوع الرأس (0 شمسية / 4 برعم), حجم الرأس]
const ZS=[[45,.90,14,0,1],[120,.36,-6,4,.85],[195,.66,-12,0,.8],[270,.30,7,0,.62],[350,.82,10,0,1],[425,.44,-8,4,.9],[500,.60,12,0,.78],[565,.27,-5,0,.6]];
const zUnit=(c,ox,oy,H,sc,hc,k=2.4)=>{let s='';ZS.forEach(([x,f,b,t,hk],i)=>{s+=zStem(ox+x,oy+H,f*H*.8,b*1.6,t,k*hk,sc,hc,i%2?-1:1)});return s};
// باقي الكوفرتة فوق الكنار (2026-12-12 «شغل هادي ورقيق»): زهيرات صغيرة 2 سم من نفس العيلة (8 نقط حوالين مركز) بخيط L بس،
// نص نقلة 120 × 120 مم (2400 ÷ 120 = 20)، وبينها نقطتين صغيرين. لون واحد على الأرضية، فهادية جدًا.
const floret=(x,y,col)=>{let g=`<circle cx="${x}" cy="${y}" r="2.6" fill="${col}"/><circle cx="${x}" cy="${y}" r="5.2" fill="none" stroke="${col}" stroke-width="1.1"/>`;for(let i=0;i<8;i++){const a=i*45*Math.PI/180;g+=`<circle cx="${x+Math.sin(a)*9}" cy="${y-Math.cos(a)*9}" r="2.1" fill="${col}"/>`}return g};
const zField=(W,H,col)=>{let s='';for(let r=0,y=60;y<H;y+=120,r++)for(let x=(r%2)*60+30;x<W+60;x+=120){s+=floret(x,y,col);s+=`<circle cx="${x+60}" cy="${y+20}" r="1.8" fill="${col}"/><circle cx="${x+68}" cy="${y+30}" r="1.4" fill="${col}"/>`}return s};
const zSeeds=(W,H,col,step=48)=>{let s='';for(let y=step/2;y<H;y+=step)for(let x=(Math.round(y/step)%2)*step/2+step/4;x<W;x+=step)s+=`<circle cx="${x}" cy="${y}" r="2.2" fill="${col}"/>`;return s};
// قلبة الملاية: 4 سيقان لوحدها كل 400 مم، طويلة وقصيرة بالتبادل
const zSheetUnit=(c,ox,oy,prod)=>{const sc=prod?'#666':c.mid,hc=prod?'#000':c.D;let s='';[[50,.95,4,0,1],[150,.5,-3,4,.9],[250,.8,-4,0,.85],[340,.42,3,0,.65]].forEach(([x,f,b,t,hk],i)=>{s+=zStem(ox+x,oy+100,f*96,b,t,.7*hk,sc,hc,i%2?-1:1)});return s};
// الخدادية: 3 سيقان منفصلة طالعة من الحرف التحتاني، كل واحدة بوردتها وورقها
const zCush=(c,prod)=>{const sc=prod?'#666':c.mid,hc=prod?'#000':c.D;return zStem(285,520,250,-14,4,1.8,sc,hc,-1)+zStem(370,520,390,8,0,1.9,sc,hc,1)+zStem(460,520,300,16,0,1.5,sc,hc,-1)};

// =================== تعريف الموديلين ===================
const MODELS=[
{id:'karoh',n:1,name:'كاروه المحلة',en:'Karoh El-Mahalla (Woven Check)',colours:3,
 story:'كاروه كلاسيكي دافي بتلات ألوان، من روح قمصان المحلة وبطاطين الصوف القديمة. النسيج نفسه هو التصميم، فبيبان «نسيج» من أول نظرة. والطقم أوف وايت مطرز بنفس خطوط الكاروه.',
 spec:[['المقاس','240 × 260 سم (يتأكد)'],['الخامة','100% قطن، خيوط متصبغة قبل النسيج (Yarn-dyed) بتلات ألوان'],
  ['الكاروه','تكرار 80 × 80 مم، متماثل في السدا واللحمة (2400 ÷ 80 = 30 تكرار بالعرض)'],
  ['ترتيب الألوان في 80 مم','M 24 مم ← D 30 مم ← M 10 ← L 4 ← M 4 ← L 4 ← M 4. نفس الترتيب في السدا واللحمة. عدد الخيوط = المم × عدد الفتل في السم ÷ 10 (حسب كثافة المقاول)'],
  ['التركيب','الأرضية سادة (1/1)، والحزام الغامق D تويل 2/2 عشان يبان ملمسه. ينفع على دوبي من غير جاكار'],
  ['التشطيب','حاشية 2 سم مقلوبة بخياطة، وبيبينج 1 سم من قماش سادة بلون D داير ما يدور. من غير كرانيش ومن غير شراشيب'],
  ['الغسيل','عينة 50 × 50 واختبار غسيل وانكماش وثبات لون قبل الإنتاج (لازم مع الخيوط المتصبغة)']],
 sheet:[['الملاية','بيركال قطن أوف وايت '+OFF+'، عرض 240 سم'],['التطريز','شريط على القلبة بنفس خطوط الكاروه: حزام 12 مم (غرزة فيل/تاتامي) بلون D، وبعده 6 مم فاضي، وخطين ساتان 2.5 مم بلون وسطاني (بينهم 2.5 مم). عرض الشريط كله 25.5 مم. وكل 40 سم شريط رأسي قصير (85 مم) بيعدّي عليه، مرة فوقه ومرة تحته، كأن الخيوط متنسجة في بعض'],
  ['المكان','على بعد 60 مم من حرف القلبة، بالعرض كله 2400 مم'],['التنفيذ','تكرار 400 مم = مسافة الرؤوس في الفييا 40، فالشريط بيتعمل في مرة واحدة على 6 رؤوس ويتقابل من غير فواصل'],
  ['الغرز','حوالي 6,300 غرزة في التكرار، وحوالي 37,500 للملاية (تقريبي، يتأكد من برنامج التطريز)'],
  ['الخداديات','2 خدادية 75 × 55 أوف وايت، بيبينج 1 سم بلون D. عليها برواز من نفس شريط الملاية على بعد 7 سم من الحرف، والشرايط بتطلع 4 سم بعد كل تقاطع. وفي كل ركن شريط فوق والتاني تحت بالتبادل، والشريط اللي تحت بيتقطع 4 مم من الناحيتين، فيبان كأن الشرايط متنسجة في بعض زي خيوط الكاروه. وجوه البرواز في الركن التحتاني «تيكت» كاروه صغير 9 × 9 سم مطرز بنفس الخطوط، كأنه علامة منسوجة. تتطرز على الفييا 60. حوالي 35,000 غرزة للخدادية (تقريبي)'],
  ['الخيوط','لونين: D والوسطاني. في حدود 8 إبر']],
 pack:'علبة كرتون بغطا، وحزام من قماش الكاروه نفسه ملفوف حواليها',
 open:['تأكيد المقاس 240 × 260','كثافة السدا واللحمة (فتلة/سم) عشان نحوّل الترتيب لعدد خيوط','الخيوط المتصبغة بالتلات ألوان لكل لون من الخمسة (كروت صباغة)','الأوف وايت: الأرضية M بيج فاتح عشان الكاروه يبان'],
 en_cov:'a YARN-DYED woven cotton CHECK bedspread (plaid) in three colours, 8 cm repeat: a wide 3 cm band in the darkest colour crossing in both directions, thin double pinstripes in the lightest colour, on a mid-tone ground; plain weave ground with the dark band in 2/2 twill, the check is formed by the coloured yarns themselves (woven, not printed)',
 en_edge:'a 2 cm turned hem and a 1 cm piping in the dark colour all around, NO fringe, NO ruffle',
 en_sheet:'an off-white percale flat sheet; across the turn-down, 6 cm from the fold, an embroidered stripe band echoing the check: a 12 mm solid fill stripe in the dark colour, a gap, then two 2.5 mm satin pinstripes in a mid tone, running the full width; every 40 cm a short vertical piece of the same stripe band crosses it, alternately passing over and under, like interlaced woven ribbons',
 en_cush:'two off-white 75x55 cm cushions with a 1 cm piping in the dark colour; an embroidered frame made of the same stripe band, 7 cm in from the edge; the bands extend 4 cm past each crossing and at every corner one band passes over and the other under (a small gap), alternating, like interlaced woven ribbons; inside the frame near the lower corner a small 9 cm embroidered check square like a woven label',
 en_macro:'the crossing of the check: dark twill band over the mid-tone plain-weave ground, thin light pinstripes, every coloured yarn visible',
 en_pack:'a lidded cardboard box in the set colour, wrapped with a band made of the same check fabric',
 colourLine:c=>`Colours (${c.en}): bedspread check in three yarn colours: ground ${c.M}, wide band ${c.D}, pinstripes ${c.L}; flat sheet and cushions off-white ${OFF}; embroidery: wide stripe ${c.D}, pinstripes ${c.mid}; piping ${c.D}.`},
{id:'zahr',n:2,name:'زهر بري',en:'Zahr Barri (Wildflowers)',colours:3,
 story:'غيط زهور برية طالع من رجل الكوفرتة لفوق. سيقان طويلة رفيعة، وكل ساق في آخرها زهرة مختلفة، وفوق الكوفرتة هادي. والطقم أوف وايت عليه نفس الزهور مطرزة بنفس الألوان.',
 spec:[['المقاس','240 × 260 سم (يتأكد)'],['الخامة','100% قطن، خيوط متصبغة بتلات ألوان'],
  ['الرسمة','وحدة 600 × 900 مم فيها 8 سيقان، كل ساق لوحدها بوردة واحدة وورقها. السيقان طويلة وقصيرة بالتبادل (من 19 لـ 65 سم)، عشان الكنار يتملي من تحت بنعومة من غير زحمة. الرؤوس من عيلة واحدة: الشمسية بأحجام مختلفة، وبرعم مقفول'],
  ['التكرار','بالعرض 600 مم (2400 ÷ 600 = 4). بالطول الزهور في آخر 90 سم من رجل الكوفرتة بس، وطالعة لفوق. باقي الكوفرتة فوق الكنار: زهيرات صغيرة 2 سم من نفس العيلة (8 نقط حوالين مركز) بخيط L بس، نص نقلة 120 × 120 مم (2400 ÷ 120 = 20)، وبينها نقطتين صغيرين. لون واحد، فبتبقى هادية ورقيقة'],
  ['الألوان','الأرضية M، والسيقان والورق والحبوب L، ورؤوس الزهور D'],
  ['التركيب','جاكار بتلات لحمات. أو دبل كلوث بلونين (M و L)، واللون التالت D بلحمة زيادة في صف الرؤوس بس (لازم تأكيد من المقاول)'],
  ['التشطيب','حاشية سادة 4 سم، وفوقها خط منسوج 5 مم بلون L كأنه الأرض اللي الزهور طالعة منها. من غير كرانيش'],
  ['الغسيل','عينة 50 × 50 واختبار غسيل وثبات لون']],
 sheet:[['الملاية','بيركال قطن أوف وايت '+OFF+'، عرض 240 سم'],['التطريز','4 سيقان صغيرة كل 40 سم على القلبة (لحد 100 مم، طويلة وقصيرة بالتبادل، وردة واحدة لكل ساق): السيقان والورق Run Stitch مزدوج بلون وسطاني، والرؤوس ساتان بلون D'],
  ['المكان','قاعدة الزهور على بعد 40 مم من حرف القلبة، بالعرض كله'],['التنفيذ','تكرار 400 مم على 6 رؤوس في الفييا 40'],
  ['الغرز','حوالي 3,500 غرزة في التكرار، وحوالي 21,000 للملاية (تقريبي)'],
  ['الخداديات','2 خدادية 75 × 55 أوف وايت، فلانش 4 سم. 3 سيقان منفصلة طالعة من الحرف التحتاني قريب من النص (25 و39 و30 سم)، كل ساق بوردتها وورقها، بنفس الرؤوس والألوان. حوالي 7,500 غرزة للخدادية'],
  ['الخيوط','لونين: الوسطاني وD. في حدود 8 إبر']],
 pack:'علبة بغطا، والزهور مطبوعة طالعة من تحت العلبة، وشريطة قطن',
 open:['تأكيد المقاس 240 × 260','اللون التالت في النسيج: تلات لحمات ولا لحمة زيادة؟','عدد الخطافات (الوحدة 600 مم عرض)','الأوف وايت: الأرضية M بيج فاتح عشان الزهور تبان'],
 en_cov:'a woven cotton JACQUARD bedspread whose foot end is a soft, evenly flowing border of slender wildflowers rising from the bottom edge: single stems, each carrying ONE flower and its own two or three slender leaves (never several flowers on one stem); tall and short stems alternate (about 20 to 65 cm) so the lower part of the border is gently filled and the tops form a soft wave; the heads are one harmonious family: sun flowers of different sizes with small round petals around a centre of concentric rings, and a few closed buds; stems and leaves in the light yarn, heads in the dark yarn, on a mid-tone ground; calm, refined spacing, above the border the rest of the bedspread has a calm, delicate all-over pattern: tiny 2 cm florets (eight dots around a small ring, same flower family) woven only in the light yarn, in a sparse half-drop 12 cm grid with two tiny dots between them, very quiet and refined',
 en_edge:'a plain 4 cm hem with a thin woven line just above it like the ground the flowers grow from, NO ruffle, NO fringe, NO extra frame line or border stripe around the bedspread edges',
 en_sheet:'an off-white percale flat sheet; along the turn-down, small single wildflower stems (up to 10 cm, tall and short alternating, one flower per stem) across the full width, fine stems and leaves in a mid tone, small satin flower heads in the dark colour',
 en_cush:'two off-white 75x55 cm cushions with a 4 cm flat flange; three separate slender stems rising from the bottom edge near the centre of each cushion, each with one flower and its leaves, different heights, same flower family and colours, lots of empty space',
 en_macro:'one flower head woven in the dark yarn and the light stem and leaves floating over the mid-tone ground, the jacquard yarns clearly visible',
 en_pack:'a lidded box with wildflowers printed growing up from its bottom edge, tied with a cotton ribbon',
 colourLine:c=>`Colours (${c.en}): bedspread ground ${c.M}, stems, leaves and seed dots ${c.L}, flower heads ${c.D}; flat sheet and cushions off-white ${OFF}; embroidery: stems and leaves ${c.mid}, flower heads ${c.D}.`}
];

// =================== الرسومات ===================
const DEFS=`<defs>${weaveTex('tx','#000')}</defs>`;
// 01: عينة النسيج
const swatch01=(m,c)=>m.id==='karoh'?svgDoc(400,400,DEFS+karCheck(c,400,400)) // 40 × 40 سم
 :svgDoc(800,1200,DEFS+`<rect width="800" height="1200" fill="${c.M}"/>`+zField(800,1200,c.L)+zFoot(c,800,1200)+`<rect width="800" height="1200" fill="url(#tx)"/>`); // رجل الكوفرتة 80 × 120 سم (الكنار + الشغل اللي فوقه)
function zFoot(c,W,H){ // آخر H مم من رجل الكوفرتة: حاشية 40 + خط 5 + زهور 900 (بيتقص من فوق)
 const hem=40,line=5,base=H-hem-line-6;let s=`<rect x="0" y="${base-900}" width="${W}" height="${900+6}" fill="${c.M}"/>`+zField(W,base-760,c.L);
 for(let x=0;x<W;x+=ZW)s+=zUnit(c,x,base-900,900,c.L,c.D);s+=`<rect x="0" y="${H-hem-line}" width="${W}" height="${line}" fill="${c.L}"/><rect x="0" y="${H-hem}" width="${W}" height="${hem}" fill="${mix(c.M,c.D,.12)}"/>`;return s}
// 02: السرير من فوق (240 × 260، بمقياس 1 بكسل = 5 مم)
function bed02(m,c){const W=480,Hc=520;let cov;
 if(m.id==='karoh')cov=`<g transform="scale(.2)">${karCheck(c,2400,2600,{tex:false})}</g><rect width="${W}" height="${Hc}" fill="none" stroke="${c.D}" stroke-width="3"/>`;
 else cov=`<g transform="scale(.2)"><rect width="2400" height="2600" fill="${c.M}"/>${zField(2400,1650,c.L)}${zFoot(c,2400,2600).replace(/<rect x="0" y="[^"]*" width="2400" height="906" fill="[^"]*"\/>/,'')}</g>`;
 const sheet=m.id==='karoh'?`<rect y="0" width="${W}" height="70" fill="${OFF}"/><g transform="translate(0 12) scale(.2)">${karBand(c,2400,0)}</g>`:`<rect y="0" width="${W}" height="70" fill="${OFF}"/><g transform="translate(0 8) scale(.2)">${[0,400,800,1200,1600,2000].map(x=>zSheetUnit(c,x,0)).join('')}</g>`;
 const cush=x=>`<g transform="translate(${x} -88) scale(.2)"><rect width="750" height="550" rx="${m.id==='zahr'?0:14}" fill="${OFF}" stroke="${m.id==='karoh'?c.D:'#0002'}" stroke-width="${m.id==='karoh'?16:4}"/>${m.id==='karoh'?karCorner(c):`<rect x="40" y="40" width="670" height="470" fill="none" stroke="#0001" stroke-width="3"/>`+zCush(c)}</g>`;
 return svgDoc(W+40,Hc+150,`<rect width="${W+40}" height="${Hc+150}" fill="#efe9df"/><g transform="translate(20 120)"><rect x="-6" y="-110" width="${W+12}" height="60" rx="6" fill="#c9bba6"/>${cov}${sheet}<rect y="70" width="${W}" height="4" fill="#0001"/>${cush(70)}${cush(260)}</g>`)}
// 03: الخدادية على الملاية
function cush03(m,c){return svgDoc(900,760,`<rect width="900" height="760" fill="#efe9df"/><g transform="translate(40 40)"><rect x="0" y="560" width="820" height="160" fill="${OFF}"/>${m.id==='karoh'?`<g transform="translate(0 620)">${karBand(c,820,0)}</g>`:`<g transform="translate(0 590)">${zSheetUnit(c,0,0)+zSheetUnit(c,400,0)}</g>`}
 <g transform="translate(35 0)"><rect width="750" height="550" rx="${m.id==='karoh'?14:0}" fill="${OFF}" stroke="${m.id==='karoh'?c.D:'#0002'}" stroke-width="${m.id==='karoh'?16:4}"/>${m.id==='karoh'?karCorner(c):`<rect x="40" y="40" width="670" height="470" fill="none" stroke="#0002" stroke-width="3" stroke-dasharray="10 8"/>`+zCush(c)}</g></g>`)}
// 04: الملاية لوحدها (قلبة 120 سم من العرض)
function sheet04(m,c){return svgDoc(1200,420,`<rect width="1200" height="420" fill="${OFF}"/><rect y="0" width="1200" height="12" fill="#0001"/>${m.id==='karoh'?`<g transform="translate(0 60)">${karBand(c,1200,0)}</g>`:`<g transform="translate(0 40)">${zSheetUnit(c,0,0)+zSheetUnit(c,400,0)+zSheetUnit(c,800,0)}</g>`}<rect y="300" width="1200" height="120" fill="#f1ece4"/>`)}

// =================== ملفات الإنتاج (أسود ورمادي، بالمم) ===================
function production(m){const P={};const lbl=(x,y,t,s=12)=>`<text x="${x}" y="${y}" font-size="${s}" font-family="sans-serif" fill="#c00">${esc(t)}</text>`;
 if(m.id==='karoh'){
  let u='',p=0;for(const [k,w] of KAR_SEQ){u+=`<rect x="${p}" y="0" width="${w}" height="80" fill="${k==='D'?'#000':k==='L'?'#fff':'#bbb'}" stroke="#000" stroke-width=".2"/>`+lbl(p+1,92+(w<6?(p%3)*8:0),`${k} ${w}`,4);p+=w}
  P['coverlet-check-80mm.svg']=svgDoc(80,110,u+lbl(0,108,'ترتيب الألوان في 80 مم – نفسه في السدا واللحمة',4),true);
  const g={L:'#fff',M:'#bbb',D:'#000'};P['coverlet-layout-240x260.svg']=svgDoc(2400,2600,karCheck(g,2400,2600,{tex:false})+`<rect x="10" y="10" width="2380" height="2580" fill="none" stroke="#c00" stroke-width="4" stroke-dasharray="20 10"/>`+lbl(30,60,'حاشية 20 مم + بيبينج 10 مم بلون D – المقاس 2400 × 2600',40),true);
  P['sheet-band-400mm-repeat.svg']=svgDoc(400,60,`<g transform="translate(0 10)">${karBand(null,400,0,true)}</g>`+lbl(2,56,'شريط 25.5 مم: فيل 12 (D) + فاضي 6 + ساتان 2.5 + 2.5 + ساتان 2.5 (وسطاني) – وفي النص شريط رأسي 85 مم معدّي فوقه',5),true);
  P['sheet-band-full-2400mm.svg']=svgDoc(2400,120,`<rect width="2400" height="120" fill="none" stroke="#999"/><g transform="translate(0 60)">${karBand(null,2400,0,true)}</g>`+lbl(4,30,'حرف القلبة ↑ – الشريط يبدأ على بعد 60 مم',14),true);
  P['cushion-placement-750x550.svg']=svgDoc(750,550,`<rect width="750" height="550" fill="none" stroke="#000" stroke-width="2"/>${karCorner(null,true)}`+lbl(10,30,'خدادية 750 × 550 – بيبينج 10 مم D – برواز شرائط على 70 مم من الحرف، متشابك فوق/تحت في الأركان – فييا 60',14),true);
 }else{
  const g={L:'#fff',M:'#bbb',D:'#000'};
  P['coverlet-foot-unit-600x900.svg']=svgDoc(600,960,`<rect width="600" height="900" fill="#bbb"/>${zUnit(g,0,0,900,'#fff','#000')}`+lbl(4,930,'وحدة 600 × 900 مم: رمادي = أرضية M، أبيض = L (سيقان وورق)، أسود = D (رؤوس)',9),true);
  P['coverlet-layout-240x260.svg']=svgDoc(2400,2600,`<rect width="2400" height="2600" fill="#bbb"/>${zField(2400,1650,'#fff')}${zFoot(g,2400,2600).replace(/fill="#bbb" opacity="0"/,'')}`+lbl(30,60,'الزهور في آخر 900 مم من رجل الكوفرتة، والحاشية 40 مم + خط 5 مم L',40),true);
  P['sheet-band-400mm-repeat.svg']=svgDoc(400,130,`<g transform="translate(0 10)">${zSheetUnit(null,0,0,true)}</g><line x1="0" y1="110" x2="400" y2="110" stroke="#c00" stroke-dasharray="4 3"/>`+lbl(2,126,'رمادي = سيقان وورق (وسطاني، Run مزدوج) – أسود = رؤوس (D، ساتان)',7),true);
  P['sheet-band-full-2400mm.svg']=svgDoc(2400,180,`<rect width="2400" height="180" fill="none" stroke="#999"/><g transform="translate(0 0)">${[0,400,800,1200,1600,2000].map(x=>zSheetUnit(null,x,0,true)).join('')}</g>`+lbl(4,170,'قاعدة الزهور على بعد 40 مم من حرف القلبة (الحرف تحت)',14),true);
  P['cushion-placement-750x550.svg']=svgDoc(750,550,`<rect width="750" height="550" fill="none" stroke="#000" stroke-width="2"/><rect x="40" y="40" width="670" height="470" fill="none" stroke="#999" stroke-dasharray="8 6"/>${zCush(null,true)}`+lbl(10,30,'خدادية 750 × 550 – فلانش 40 مم – 3 سيقان من الحرف التحتاني',14),true);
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
