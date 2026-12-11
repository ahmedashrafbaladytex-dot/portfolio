// براويز: الموديل الكامل (كوفرتة + ملاية + 2 خدادية) بالخمس ألوان.
// بيطلع: index.html (صفحة المعاينة)، وملفات التنفيذ SVG بالمقاس الحقيقي، وصور الرفع، وملفين PDF (المواصفات والبرومبتات).
// التشغيل: node research/baraweez/build.js
const {chromium}=require('playwright');
const fs=require('fs');
const OUT='/home/user/portfolio/research/baraweez/';
const TMP='/tmp/claude-0/s/692673877142/scratchpad/baraweez-tmp.html';
for(const d of ['','production','kit'])fs.mkdirSync(OUT+d,{recursive:true});

// ---------- الألوان (research/colors.md) ----------
const CW={OW:{n:'أوف وايت',en:'off-white',L:'#F8F5EF',M:'#ECE6DB',D:'#B5A996'},CF:{n:'كافيه',en:'café (cappuccino)',L:'#EFE7DC',M:'#A78C74',D:'#6B5646'},GR:{n:'رصاصي',en:'warm lead grey',L:'#EDECE8',M:'#A2A3A0',D:'#5B5E5E'},MV:{n:'موف غامق',en:'dark greyish mauve (mauve leaning to grey)',L:'#EDE8EB',M:'#857680',D:'#54484F'},KS:{n:'كشمير',en:'cashmere (warm rosy beige)',L:'#F6EFE8',M:'#D6C2B2',D:'#9A8273'}};
const K=Object.keys(CW);
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),toH=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('').toUpperCase();
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return toH(x.map((v,i)=>v+(y[i]-v)*t))};
for(const k of K){const c=CW[k];c.hi=mix(c.M,'#ffffff',.45);c.sh=mix(c.M,c.D,.6);c.tx=mix(c.M,c.D,.1);c.Ltx=mix(c.L,c.M,.25)}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ---------- المواصفات (مكان واحد، والصفحة والـ PDF بياخدوا منه) ----------
const SPEC={
 size:'240 × 260 سم (المقاس يتأكد من صاحب الشغل)',
 rep:'مستقيم 40 × 40 سم. 240 ÷ 40 = 6 وحدات بالعرض بالظبط، والحرف الجانبي بيقفل على 3 سم أرضية سادة من الناحيتين.',
 len:'بالطول: 6 وحدات (240 سم) في النص، و10 سم أرضية سادة (رأسية) في كل طرف قبل الشراشيب. يعني 10 + 240 + 10 = 260.',
 frames:'4 مربعات جوه بعض، مقاس الخط من بره لبره: 34 و24 و14 و4 سم، وكلهم على نفس المركز.',
 line:'الخط البارز: 8 مم في الخطوط الأفقية (بالعرض)، و10 مم في الخطوط الرأسية (بالطول) عشان يعوّض إن الحشو ماشي بالعرض. والأرقام دي تتظبط من العينة.',
 constr:'جاكار دبل كلوث (طبقتين). في الخطوط: الطبقتين منفصلين وبينهم لحمة حشو فبتنفخ. وفي الأرضية: الطبقتين مربوطين في بعض فبتطلع قماشة واحدة مسطحة. يعني الحشو في الخطوط بس، عكس الماتلاسيه العادي.',
 ground:'سادة (Plain) على الوشين، مطفي.',
 yarn:'100% قطن، السدا واللحمة ولحمة الحشو. اقتراح مبدئي والمقاول يحدد: سدا 20/2، ولحمة أرضية 20/1، ولحمة حشو قطن طري تخين (6–8 إنجليزي).',
 dye:'ينسج خام، وبعدين يتصبغ قطعة (صبغة ريأكتيف للقطن) بالخمس ألوان. كده اللون في اللون يطلع مظبوط من نفس التوب، والشراشيب تتصبغ معاه. ممنوع أي بوليستر في الحشو، عشان مش هياخد صبغة القطن.',
 fringe:'من أطراف السدا في الراس والرجلين بس، طولها 5–6 سم ومبرومة (يدوي أو ماكينة برم). الجنبين حرف نول (برسل) من غير شراشيب.',
 loom:'جاكار إلكتروني بطبقتين. ✅ المقاول بيشتغل طبقتين عادي (أحمد، 2026-12-11). لسه: عدد الخطاطيف والفتل في السنتي، وعرض النول بهامش للانكماش (تقريبًا 250–260 سم).',
 test:'عينة 50 × 50 سم فيها مربع كامل، بخط 8 مم أفقي و10 مم رأسي وحشو قطن. تتغسل 40° وتتنشف، ونقيس: البروز باين في الاتجاهين؟ ونسبة الانكماش في الخطوط والأرضية؟ ووزن المتر.'
};
const SHEET={
 fab:'بيركال قطن سادة بالدرجة الفاتحة (L) من كل لون، 240 × 260 سم. ومعاها قلبة.',
 band:'شريط تطريز ارتفاعه 110 مم بالعرض كله، وبيبدأ 80 مم تحت حرف القلبة (مبدئي).',
 motif:'«براويز متصلة»: خط Triple Run في نص الشريط، ومتعلق عليه براويز كبيرة وصغيرة بالتبادل كل 100 مم. البرواز الكبير 3 مربعات 70 و50 و30 مم وفي نصه مربع ساتان 6 مم. والصغير مربعين 30 و14 مم وفي نصه مربع ساتان 4 مم. وفوق وتحت الشريط خط دبل (خطين Triple Run بينهم 6 مم)، زي الخط البارز في الكوفرتة.',
 rep:'تكرار 400 مم = المسافة بين الرؤوس على ماكينة الـ 40، وفيه كبير وصغير وكبير وصغير على 50 و150 و250 و350 مم. يعني مفيش برواز بيعدي حد الراس، واللي بيعدي الخطوط بس. 2400 ÷ 400 = 6 تكرارات، فالبراويز بتقفل نضيف عند حرف الملاية من الناحيتين.',
 thread:'لونين من 8: البراويز بالدرجة الغامقة (D)، والخطوط بدرجة نصّية بين الأساسية والغامقة، عشان الشريط يفضل هادي والبراويز هي اللي تبان.',
 stitch:''
};
const CUSH={
 fab:'قطن سادة بالدرجة الأساسية (M)، نفس لون الكوفرتة. صافي 75 عرض × 55 ارتفاع.',
 flange:'برواز 5 سم داير ما يدور، على ماكينة السنجر، بخيط قطن بنفس لون القماش (زي خدادية سنابل)، فالجزء الداخلي 65 × 45.',
 motif:'في الركن اللي فوق على اليمين: براويز 90 و60 و30 مم بخط Triple Run، وفي النص مربع ساتان 10 مم. مركزها 120 مم من الحرف اللي فوق و120 مم من الحرف اليمين (يعني 70 مم جوه خط البرواز).',
 thread:'لون واحد: الدرجة الغامقة (D). والخدادية التانية نفس الأولى بالظبط.'
};

// ---------- الرسم (وحدة = 1 سم) ----------
const LH=.8,LV=1.0; // عرض الخط الأفقي والرأسي
const weave=(k,c,L)=>`<pattern id="wv${L?'L':''}_${k}" width=".4" height=".4" patternUnits="userSpaceOnUse"><rect width=".4" height=".4" fill="${L?c.L:c.M}"/><rect width=".2" height=".2" fill="${L?c.Ltx:c.tx}"/><rect x=".2" y=".2" width=".2" height=".2" fill="${L?c.Ltx:c.tx}"/></pattern>`;
// إطار بارز: مستطيلات للخط، ضل تحت/يمين ونور فوق/شمال
function frame(cx,cy,s,c){const h=s/2;let o='';
 const segs=[[cx-h-LV/2,cy-h-LH/2,s+LV,LH],[cx-h-LV/2,cy+h-LH/2,s+LV,LH],[cx-h-LV/2,cy-h-LH/2,LV,s+LH],[cx+h-LV/2,cy-h-LH/2,LV,s+LH]];
 for(const[x,y,w,hh]of segs)o+=`<rect x="${(x+.12).toFixed(2)}" y="${(y+.16).toFixed(2)}" width="${w.toFixed(2)}" height="${hh.toFixed(2)}" fill="${c.sh}" opacity=".85"/>`;
 for(const[x,y,w,hh]of segs)o+=`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${hh.toFixed(2)}" fill="${c.hi}"/>`;
 for(const[x,y,w,hh]of segs){const hor=w>hh;o+=hor?`<rect x="${x.toFixed(2)}" y="${(y+hh*.55).toFixed(2)}" width="${w.toFixed(2)}" height="${(hh*.45).toFixed(2)}" fill="${c.M}" opacity=".35"/>`:`<rect x="${(x+w*.55).toFixed(2)}" y="${y.toFixed(2)}" width="${(w*.45).toFixed(2)}" height="${hh.toFixed(2)}" fill="${c.M}" opacity=".35"/>`}
 return o}
const tile=(k)=>{const c=CW[k];return `<pattern id="bw_${k}" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="url(#wv_${k})"/>${[34,24,14,4].map(s=>frame(20,20,s,c)).join('')}</pattern>`};
const DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${K.map(k=>weave(k,CW[k])+weave(k,CW[k],1)+tile(k)).join('')}</defs></svg>`;

// تطريز (وحدة = مم): مربعات Triple Run
const tsq=(cx,cy,s)=>`M${cx-s/2} ${cy-s/2}h${s}v${s}h${-s}Z`;
// شريط الملاية «براويز متصلة» 110 مم: كبير/صغير بالتبادل كل 100 مم
const BIG=[70,50,30],SML=[30,14];
const bandParts=len=>{const big=[],sml=[];for(let x=50;x<len;x+=100)(((x-50)/100)%2?sml:big).push(x);return{big,sml}};
function bandSVG(c,len=400,{prod=false}={}){
 const cF=prod?'#000':c.D,cL=prod?'#888':mix(c.M,c.D,.4),w=prod?.6:1.1;const{big,sml}=bandParts(len);
 let f='',sat='';for(const x of big){f+=BIG.map(s=>tsq(x,55,s)).join('');sat+=`<rect x="${x-3}" y="52" width="6" height="6" fill="${cF}"/>`}
 for(const x of sml){f+=SML.map(s=>tsq(x,55,s)).join('');sat+=`<rect x="${x-2}" y="53" width="4" height="4" fill="${cF}"/>`}
 // الخط اللي في النص بيتقطع عند كل برواز
 const edges=[...big.map(x=>[x-35,x+35]),...sml.map(x=>[x-15,x+15])].sort((a,b)=>a[0]-b[0]);let l='',from=0;
 for(const[a,b]of edges){if(a>from)l+=`M${from} 55H${a}`;from=b}if(from<len)l+=`M${from} 55H${len}`;
 return `<path d="M0 8H${len}M0 14H${len}M0 96H${len}M0 102H${len}${l}" fill="none" stroke="${cL}" stroke-width="${w}"/><path d="${f}" fill="none" stroke="${cF}" stroke-width="${w}"/>${sat}`}
// عدد الغرز التقريبي لتكرار 400 مم (Triple Run بغرزة 2.5 مم)
const STITCH=(()=>{const run=4*400+2*BIG.reduce((a,s)=>a+4*s,0)+2*SML.reduce((a,s)=>a+4*s,0)+4*50;const sat=2*40+2*25;const r=Math.round((run*3/2.5+sat)/100)*100;return{run,r,sheet:r*6}})();
SHEET.stitch=`تقريبًا ${STITCH.r.toLocaleString('en')} غرزة في التكرار، و${STITCH.sheet.toLocaleString('en')} للملاية (Triple Run بغرزة 2.5 مم). الرقم الحقيقي من برنامج التطريز.`;
function cushionMotif(c,cx,cy,{prod=false}={}){const col=prod?'#000':c.D,w=prod?.6:1.4;
 return `<path d="${[90,60,30].map(s=>tsq(cx,cy,s)).join('')}" fill="none" stroke="${col}" stroke-width="${w}"/><rect x="${cx-5}" y="${cy-5}" width="10" height="10" fill="${col}"/>`}

// الخدادية (مم)
function cushionSVG(k,W=750,H=550){const c=CW[k];
 return `<svg viewBox="-20 -20 ${W+40} ${H+40}" xmlns="http://www.w3.org/2000/svg"><rect x="-6" y="-2" width="${W+12}" height="${H+12}" rx="14" fill="#0000000d"/>
 <rect width="${W}" height="${H}" rx="10" fill="url(#wv_${k})" stroke="${c.sh}" stroke-width="2"/>
 <rect x="50" y="50" width="${W-100}" height="${H-100}" fill="none" stroke="${c.sh}" stroke-width="1.6" stroke-dasharray="5 3" opacity=".8"/>
 ${cushionMotif(c,W-120,120)}</svg>`}
// القلبة (مم)
function sheetSVG(k,len=600){const c=CW[k];
 return `<svg viewBox="0 0 ${len} 260" xmlns="http://www.w3.org/2000/svg"><rect width="${len}" height="260" fill="url(#wvL_${k})"/>
 <path d="M0 40H${len}" stroke="${c.D}" stroke-width=".8" opacity=".35"/><g transform="translate(0 120)">${bandSVG(c,len)}</g>
 <rect y="254" width="${len}" height="6" fill="#00000010"/></svg>`}
// سرير من فوق (سم)
function bedSVG(k){const c=CW[k];
 const fr=[];for(let x=1;x<240;x+=2.4)fr.push(`<path d="M${x} 270q.4 3 -.2 6" stroke="${c.sh}" stroke-width=".9" fill="none" stroke-linecap="round"/>`);
 const band=[`<g transform="translate(0 27) scale(.1)">${bandSVG(c,2400).replace(/stroke-width="1.1"/g,'stroke-width="2.2"')}</g>`];
 const cush=x=>`<g transform="translate(${x} -6)"><rect width="75" height="55" rx="2" fill="url(#wv_${k})" stroke="${c.sh}" stroke-width=".4"/><rect x="5" y="5" width="65" height="45" fill="none" stroke="${c.sh}" stroke-width=".25" stroke-dasharray=".8 .5"/>${[9,6,3].map(s=>`<rect x="${63-s/2}" y="${12-s/2}" width="${s}" height="${s}" fill="none" stroke="${c.D}" stroke-width=".25"/>`).join('')}<rect x="62.5" y="11.5" width="1" height="1" fill="${c.D}"/></g>`;
 return `<svg viewBox="-12 -42 264 330" xmlns="http://www.w3.org/2000/svg"><rect x="-12" y="-42" width="264" height="330" fill="#EFEAE2"/>
 <rect x="-2" y="-38" width="244" height="24" rx="4" fill="#B9AD9C"/>
 <rect x="0" y="-14" width="240" height="60" fill="url(#wvL_${k})" stroke="#0002" stroke-width=".4"/>
 <rect x="0" y="14" width="240" height="32" fill="url(#wvL_${k})"/><path d="M0 14H240" stroke="#0002" stroke-width=".4"/>
 ${band.join('')}
 ${cush(22)}${cush(143)}
 <g transform="translate(0 20)"><rect x="0" y="26" width="240" height="224" fill="url(#bw_${k})"/><rect x="0" y="240" width="240" height="10" fill="url(#wv_${k})"/></g>
 <rect x="0" y="46" width="240" height="224" fill="none" stroke="#0003" stroke-width=".5"/>${fr.join('')}</svg>`}
// القصاصة 40 سم
const swatchSVG=k=>`<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><rect width="40" height="40" fill="url(#bw_${k})"/></svg>`;
const swatch80=k=>`<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><rect width="80" height="80" fill="url(#bw_${k})"/></svg>`;

// ---------- ملفات التنفيذ (مم، 1:1) ----------
const prodTile=()=>{let o='';const h=s=>s/2;for(const s of [340,240,140,40]){const a=200-s/2;
 o+=`<rect x="${a-5}" y="${a-4}" width="${s+10}" height="8" fill="#000"/><rect x="${a-5}" y="${a+s-4}" width="${s+10}" height="8" fill="#000"/><rect x="${a-5}" y="${a-4}" width="10" height="${s+8}" fill="#000"/><rect x="${a+s-5}" y="${a-4}" width="10" height="${s+8}" fill="#000"/>`}return o};
const PROD={
 'coverlet-repeat-400mm.svg':`<svg xmlns="http://www.w3.org/2000/svg" width="400mm" height="400mm" viewBox="0 0 400 400"><title>براويز – وحدة التكرار 400×400 مم. الأسود = خط بارز (حشو بين الطبقتين)، الأبيض = أرضية مربوطة. خط أفقي 8 مم، رأسي 10 مم.</title><rect width="400" height="400" fill="#fff"/>${prodTile()}</svg>`,
 'coverlet-layout-240x260.svg':(()=>{let t='';for(let i=0;i<6;i++)for(let j=0;j<6;j++)t+=`<g transform="translate(${i*400} ${100+j*400})">${prodTile()}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2400mm" height="2600mm" viewBox="0 0 2400 2600"><title>براويز – الكوفرتة كاملة 2400×2600 مم: 6×6 وحدات، و100 مم أرضية سادة في كل طرف، والشراشيب بعدها في الراس والرجلين بس.</title><rect width="2400" height="2600" fill="#fff" stroke="#000" stroke-width="2"/>${t}<path d="M0 100H2400M0 2500H2400" stroke="#888" stroke-dasharray="20 10" stroke-width="2"/></svg>`})(),
 'sheet-band-400mm-repeat.svg':`<svg xmlns="http://www.w3.org/2000/svg" width="400mm" height="110mm" viewBox="0 0 400 110"><title>ملاية براويز – شريط «براويز متصلة» 110 مم، تكرار 400 مم (ماكينة الـ 40). كبير 70/50/30 + ساتان 6 مم على 50 و250، وصغير 30/14 + ساتان 4 مم على 150 و350، وخط في النص على 55 مم، وخط دبل على 8/14 و96/102 مم. الأسود = لون 1 (D)، والرمادي = لون 2 (الخطوط).</title><rect width="400" height="110" fill="#fff" stroke="#bbb" stroke-width=".3"/>${bandSVG(null,400,{prod:true})}</svg>`,
 'sheet-band-full-2400mm.svg':`<svg xmlns="http://www.w3.org/2000/svg" width="2400mm" height="110mm" viewBox="0 0 2400 110"><title>ملاية براويز – الشريط بعرض الملاية كله 2400 مم = 6 تكرارات.</title><rect width="2400" height="110" fill="#fff" stroke="#bbb" stroke-width=".5"/>${bandSVG(null,2400,{prod:true})}<path d="${[1,2,3,4,5].map(i=>`M${i*400} 0V110`).join('')}" stroke="#c00" stroke-width=".4" stroke-dasharray="3 3"/></svg>`,
 'cushion-placement-750x550.svg':`<svg xmlns="http://www.w3.org/2000/svg" width="750mm" height="550mm" viewBox="0 0 750 550"><title>براويز – الخدادية 750×550 مم: برواز سنجر 50 مم، والتطريز مركزه 120 مم من فوق و120 مم من اليمين.</title><rect width="750" height="550" fill="#fff" stroke="#000" stroke-width="1"/><rect x="50" y="50" width="650" height="450" fill="none" stroke="#777" stroke-dasharray="6 4"/>${cushionMotif(null,630,120,{prod:true})}<path d="M630 0V550M0 120H750" stroke="#c00" stroke-width=".4" stroke-dasharray="4 4"/></svg>`
};
for(const f in PROD)fs.writeFileSync(OUT+'production/'+f,PROD[f]);

// ---------- البرومبتات ----------
const STYLE=`For every image in this chat: photorealistic editorial interior photography for a quiet-luxury Egyptian home-textile brand. Calm, airy bedroom, warm off-white plaster walls, pale natural oak, linen curtains, soft natural morning light from a side window, gentle realistic shadows. Fabrics look real: matte cotton, visible weave texture, natural soft creases, no plastic sheen. Minimal styling: at most one ceramic vase with a few dry stems. Shot on a full-frame camera, true-to-life colours, no filters. No people, no text, no logos, no watermark.
The product is a 3-piece set: (1) a woven cotton jacquard bedspread, (2) a plain cotton percale flat sheet with an 11 cm embroidered band across the turn-down: fine-line concentric squares, large (7 cm) and small (3 cm) alternating every 10 cm, threaded on a thin centre line, between two double lines; machine embroidery, fine triple-run lines, tiny satin squares in the centres, (3) two 75x55 cm cushions with a 5 cm flat flange and one small embroidered motif in the top corner. Nothing else on the bed: no duvet cover, no pillowcases, no bed runner, no throw.
Bedspread construction (follow exactly): double-cloth jacquard, 100% cotton, tone-on-tone. Large concentric squares (34, 24, 14 and 4 cm) in a straight 40x40 cm repeat; each square outline is a soft PUFFED ridge about 1 cm wide, woven INTO the cloth (the two layers separate and a soft cotton filler yarn sits inside the ridge); between the ridges a flat, matte plain-weave ground. The ridges are the same yarn and the same colour as the ground: visible only through light and shadow. NOT embroidered, NOT couched cord, NOT printed. The same square pattern everywhere, also on the parts hanging down the sides (never rotated into diamonds). 10 cm plain border at the head and the foot, then twisted 5-6 cm fringes ONLY on those two short ends; the long sides are plain woven selvedges with NO fringe.
The images I attach are flat design references: copy the pattern, its scale, the embroidery placement and the colours exactly, but render everything as real fabric in a real room.`;
const colourLine=c=>`Colours (${c.en}): bedspread ${c.M} (ridges the same colour); flat sheet ${c.L} with the embroidered squares in ${c.D} and the embroidered lines in ${mix(c.M,c.D,.4)}; cushions ${c.M} with flange stitched in the same colour and the corner embroidery in ${c.D}.`;
const SHOTS=[
 {t:'الصورة الرئيسية: الطقم كامل، زاوية 3/4، 4:5',up:['01','02'],p:`Three-quarter view from the foot corner of a king bed with the full set. The bedspread 240x260 cm covers the bed and drops to the floor on the sides; at the head the flat sheet is folded over the bedspread showing its embroidered band (connected concentric squares, exactly like references 02 and 04); the two cushions stand at the head. Fringes only at the foot end. Pattern scale exactly as the 40x40 cm swatch. Portrait 4:5.`},
 {t:'من الجنب بنور مايل، 16:9',up:['01'],p:`Same set, same room. Eye-level side view, low raking window light across the bed so the puffed square ridges cast soft shadows; the long side of the bedspread drapes to the floor with a plain selvedge edge (no fringe) and the SAME square pattern continues on the drop. Wide 16:9.`},
 {t:'ماكرو النسيج، 4:5',up:['01'],p:`Extreme close-up of the bedspread: the corner of one square, where a soft puffed ridge about 1 cm wide turns 90 degrees. The ridge is woven: the same plain-weave yarns of the ground rise into a padded ridge, you can see the cloth continuing over it, no stitching, no cord, no satin. Shallow depth of field, real cotton. Portrait 4:5.`},
 {t:'الخدادية والقلبة، 4:5',up:['03'],p:`Close detail at the head of the bed: one cushion leaning on the headboard, its 5 cm flat flange and the small embroidered concentric-square motif in the top right corner (fine triple-run lines with a tiny satin square in the centre); below it the folded-over sheet with the embroidered band, and the edge of the woven bedspread. Exactly like reference 03. Portrait 4:5.`},
 {t:'ملاية براويز لوحدها، 4:5',up:['04'],p:`The flat sheet on its own, as a product shot: the bed made with only the sheet folded back at the head over a plain duvet-free mattress top, the 11 cm embroidered band of connected concentric squares running the full width of the turn-down, crisp percale, fine machine-embroidery lines slightly raised, exactly like reference 04. Close three-quarter view of the turn-down. Portrait 4:5.`},
 {t:'متطبقة على بنش، 1:1',up:['01'],p:`The bedspread folded in neat layers on a pale oak bench at the foot of the bed, the fringed short end hanging at the front, the puffed square ridges visible on the folds; the two cushions stacked beside it. Square 1:1.`}
];
const NEG='flowers, wide satin fills, colourful embroidery, leaves, medallions, diamonds, printed pattern, embroidered or couched cord on the bedspread, vertical ribs, stripes, fringe on the long sides, bed runner, duvet cover, pillowcases, extra pillows, throw blanket, high-contrast colours, colours outside the Colours line, shiny polyester, text, logo.';
const FIX=`Fix and regenerate, same room, light and colours: fringes ONLY on the two short ends; no bed runner or coloured band across the bed; the same square pattern on the side drops (no diamonds); the ridges are woven puffed double-cloth, not embroidered cord; no ribs between the squares.`;

(async()=>{
 const b=await chromium.launch();const pg=await b.newPage({deviceScaleFactor:1});
 async function png(svg,w,h,file){await pg.setViewportSize({width:w,height:h});
  fs.writeFileSync(TMP,`<!DOCTYPE html><html><head><style>html,body{margin:0;background:#fff}svg{display:block;width:${w}px;height:${h}px}</style></head><body>${DEFS}${svg}</body></html>`);
  await pg.goto('file://'+TMP);await pg.waitForTimeout(250);await pg.screenshot({path:file,clip:{x:0,y:0,width:w,height:h}})}
 const det=k=>`<svg viewBox="0 0 1000 1250" xmlns="http://www.w3.org/2000/svg"><rect width="1000" height="1250" fill="#EFEAE2"/>
  <g transform="translate(125 60) scale(1)">${cushionSVG(k).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')}</g>
  <g transform="translate(0 640) scale(1.667)">${sheetSVG(k,600).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')}</g>
  <g transform="translate(0 1075)"><svg width="1000" height="175" viewBox="0 0 100 17.5" preserveAspectRatio="xMidYMid slice"><rect width="100" height="17.5" fill="url(#bw_${k})"/></svg></g></svg>`;
 const files={};
 for(const k of K){files[k]={s:OUT+`kit/01-swatch-40cm-${k}.png`,b:OUT+`kit/02-set-top-view-${k}.png`,d:OUT+`kit/03-cushion-sheet-${k}.png`};
  await png(swatchSVG(k),1400,1400,files[k].s);await png(bedSVG(k),1320,1650,files[k].b);await png(det(k),1000,1250,files[k].d);files[k].sh=OUT+`kit/04-sheet-${k}.png`;await png(sheetSVG(k,800),1600,520,files[k].sh)}
 // كارتة الألوان (5 ألوان جنب بعض)
 const card=`<svg viewBox="0 0 2000 840" xmlns="http://www.w3.org/2000/svg"><rect width="2000" height="840" fill="#fff"/>${K.map((k,i)=>{const c=CW[k],x=20+i*396;return `<g transform="translate(${x} 20)"><svg width="376" height="376" viewBox="0 0 40 40"><rect width="40" height="40" fill="url(#bw_${k})"/></svg><rect y="396" width="376" height="110" fill="${c.L}"/><g transform="translate(0 400) scale(.94)">${bandSVG(c,400).replace(/stroke-width="1.1"/g,'stroke-width="1.4"')}</g><g transform="translate(0 526) scale(.5)">${cushionSVG(k).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')}</g></g>`}).join('')}</svg>`;
 await png(card,2000,840,OUT+'colour-card.png');

 // prompts.txt
 const txt=['براويز – برومبتات الطقم الكامل بالخمس ألوان','',
  '== 1. الستايل الثابت: أول رسالة في الشات (ارفع معاه 01 و02 و03 و04 بتوع اللون اللي هتشتغل عليه) ==',STYLE,'',
  '== 2. سطر الألوان: الصق واحد بس تحت الستايل ==',...K.map(k=>`${CW[k].n} (${k}): ${colourLine(CW[k])}`),'',
  ...SHOTS.map((s,i)=>`== صورة ${i+1}: ${s.t} ==\nارفع: ${s.up.map(u=>u+'-…-<اللون>.png').join(' + ')}\n${s.p}\n\nAvoid: ${NEG}\n`),
  '== لو حاجة طلعت غلط ==',FIX].join('\n');
 fs.writeFileSync(OUT+'kit/prompts.txt',txt);

 const css=`@page{size:A4;margin:12mm}body{font-family:'Readex Pro',sans-serif;color:#2b2722;font-size:10.5pt;line-height:1.7;margin:0}
h1{font-size:22pt;margin:0}h2{font-size:14pt;margin:4mm 0 2mm;padding-bottom:1mm;border-bottom:1px solid #d9d0c2}h3{font-size:11.5pt;margin:0 0 1mm}
.sub{color:#6f665b;margin:0 0 4mm}.pg{page-break-after:always}img{max-width:100%}
table{border-collapse:collapse;width:100%;margin:0 0 3mm}td,th{border:1px solid #e1d9cc;padding:1.5mm 2.5mm;vertical-align:top;text-align:start}th{background:#f6f3ee;width:30mm;font-weight:500}
.box{border:1px solid #d9d0c2;border-radius:5px;padding:3mm 4mm;margin:0 0 3.5mm;break-inside:avoid}
pre{direction:ltr;text-align:left;white-space:pre-wrap;font-family:'DejaVu Sans Mono',monospace;font-size:8pt;line-height:1.45;background:#f6f3ee;border-radius:4px;padding:2.5mm;margin:0}
.num{display:inline-block;min-width:7mm;text-align:center;background:#2b2722;color:#fff;border-radius:4mm;font-size:8.5pt;margin-inline-end:1mm;padding:0 1mm}
.sw{display:inline-block;width:5mm;height:5mm;border-radius:1mm;vertical-align:-1mm;border:1px solid #0002;margin-inline-end:1mm}
.g5{display:grid;grid-template-columns:repeat(5,1fr);gap:2.5mm}.g5 img{width:100%;border:1px solid #e4ddd2;border-radius:4px}.g5 div{text-align:center;font-size:9pt}
.warn{color:#8a4b1f}`;
 const head=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;700&display=swap" rel="stylesheet"><style>${css}</style></head><body>`;
 const colTable=`<table><tr><th>اللون</th><th style="width:auto">الكوفرتة (M)</th><th style="width:auto">الملاية (L)</th><th style="width:auto">خيط التطريز (D)</th><th style="width:auto">الخدادية (M)</th></tr>${K.map(k=>{const c=CW[k];const s=h=>`<span class="sw" style="background:${h}"></span><span dir="ltr">${h}</span>`;return `<tr><td>${c.n}${k==='KS'?' <span class="warn">⚠️ مستني العينة</span>':''}</td><td>${s(c.M)}</td><td>${s(c.L)}</td><td>${s(c.D)}</td><td>${s(c.M)}</td></tr>`}).join('')}</table><p class="sub">كل الأكواد تقريبية، وتتطابق على كارتة الصباغة وكارتة الخيط.</p>`;
 const rows=(o,lab)=>`<table>${Object.keys(o).map(x=>`<tr><th>${lab[x]}</th><td>${esc(o[x])}</td></tr>`).join('')}</table>`;
 const SL={size:'المقاس',rep:'التكرار',len:'الطول',frames:'الرسمة',line:'عرض الخط',constr:'التركيب',ground:'الأرضية',yarn:'الخيوط',dye:'الصباغة',fringe:'الشراشيب',loom:'النول',test:'العينة'};
 const ShL={fab:'القماش',band:'الشريط',motif:'التطريز',rep:'التكرار',thread:'الخيط',stitch:'الغرز'},CL={fab:'القماش',flange:'البرواز',motif:'التطريز',thread:'الخيط'};
 const u=f=>'file://'+f;
 const tech=`${head}<section class="pg"><h1>براويز</h1><p class="sub">موديل كامل: كوفرتة جاكار + ملاية مطرزة + 2 خدادية. مواصفات التنفيذ، 2026-12-11.</p>
 <img src="${u(OUT+'colour-card.png')}" style="border:1px solid #e4ddd2;border-radius:5px">
 <h2>الألوان الخمسة</h2>${colTable}</section>
 <section class="pg"><h2>1. الكوفرتة (للمقاول)</h2>${rows(SPEC,SL)}
 <div class="box"><h3>ملفات الرسم بالمقاس الحقيقي</h3>production/coverlet-repeat-400mm.svg (الوحدة)، وproduction/coverlet-layout-240x260.svg (الكوفرتة كاملة). الأسود = الخط البارز (حشو)، والأبيض = الأرضية المربوطة.</div></section>
 <section><h2>2. ملاية براويز</h2><img src="${u(OUT+'kit/04-sheet-OW.png')}" style="width:100%;border:1px solid #e4ddd2;border-radius:5px;margin-bottom:3mm">${rows(SHEET,ShL)}<div class="box"><h3>ملف التطريز</h3>production/sheet-band-400mm-repeat.svg (التكرار) و production/sheet-band-full-2400mm.svg (عرض الملاية كله). ملف الـ DST نفسه بيتعمل على برنامج التطريز عندكم، والملف ده مرجع للمقاسات.</div>
 <h2>3. الخداديتين</h2>${rows(CUSH,CL)}<div class="box"><h3>ملف المكان</h3>production/cushion-placement-750x550.svg</div>
 <h2>اللي محتاج يتأكد</h2><table><tr><td>1. مقاس الكوفرتة 240 × 260.</td></tr><tr><td>2. المقاول: ✅ بيشتغل طبقتين. لسه عدد الخطاطيف والفتل في السنتي، وعرض النول.</td></tr><tr><td>3. عينة 50 × 50 واختبار الغسيل: البروز في الاتجاهين، والانكماش، والوزن.</td></tr><tr><td>4. لون الكشمير من العينة، ومطابقة الخمس ألوان على كارتة الصباغة والخيط.</td></tr><tr><td>5. مكان شريط الملاية من حرف القلبة (80 مم مبدئي).</td></tr></table></section></body></html>`;
 const pdfp=await b.newPage();
 fs.writeFileSync(TMP,tech);await pdfp.goto('file://'+TMP);await pdfp.waitForTimeout(1500);
 await pdfp.pdf({path:OUT+'baraweez-tech.pdf',format:'A4',printBackground:true,margin:{top:'12mm',bottom:'12mm',left:'12mm',right:'12mm'}});
 const pr=`${head}<section class="pg"><h1>براويز: برومبتات الطقم</h1><p class="sub">الصور اللي تترفع في فولدر kit، ولكل لون 4 صور: 01 القصاصة، و02 الطقم من فوق، و03 الخدادية والقلبة، و04 ملاية براويز.</p>
 <div class="g5">${K.map(k=>`<div><img src="${u(files[k].b)}">${CW[k].n}</div>`).join('')}</div>
 <div class="box" style="margin-top:4mm"><h3>طريقة الشغل</h3><ol style="margin:0;padding-inline-start:6mm"><li>شات جديد لكل لون.</li><li>أول رسالة: الستايل الثابت + سطر اللون، وارفع معاهم <span class="num">01</span><span class="num">02</span><span class="num">03</span><span class="num">04</span> بتوع اللون ده.</li><li>بعدين الصور بالترتيب، ومع كل واحدة الصورة المكتوبة.</li><li>لو حاجة طلعت غلط ابعت جملة التصليح اللي في الآخر.</li></ol></div></section>
 <section><div class="box"><h3>الستايل الثابت</h3><pre>${esc(STYLE)}</pre></div>
 <div class="box"><h3>سطر الألوان (واحد بس)</h3>${K.map(k=>`<div style="margin:1mm 0 .5mm">${CW[k].n}</div><pre>${esc(colourLine(CW[k]))}</pre>`).join('')}</div>
 ${SHOTS.map((s,i)=>`<div class="box"><h3>صورة ${i+1}: ${esc(s.t)}</h3><div>ارفع: ${s.up.map(x=>`<span class="num">${x}</span>`).join('')}</div><pre>${esc(s.p)}\n\nAvoid: ${esc(NEG)}</pre></div>`).join('')}
 <div class="box"><h3>جملة التصليح</h3><pre>${esc(FIX)}</pre></div></section></body></html>`;
 fs.writeFileSync(TMP,pr);await pdfp.goto('file://'+TMP);await pdfp.waitForTimeout(1500);
 await pdfp.pdf({path:OUT+'baraweez-prompts.pdf',format:'A4',printBackground:true,margin:{top:'12mm',bottom:'12mm',left:'12mm',right:'12mm'}});

 // ---------- الصفحة ----------
 const strip=s=>s.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
 const views=K.map(k=>`<div class="cw" data-k="${k}"${k==='OW'?'':' hidden'}>
  <div class="hero"><figure><svg viewBox="0 0 80 80" role="img" aria-label="الكوفرتة ${CW[k].n}، 80 × 80 سم">${strip(swatch80(k))}</svg><figcaption>الكوفرتة: 80 × 80 سم (4 وحدات)</figcaption></figure>
  <figure><svg viewBox="-12 -42 264 330" role="img" aria-label="الطقم من فوق">${strip(bedSVG(k))}</svg><figcaption>الطقم من فوق</figcaption></figure></div>
  <div class="two"><figure><svg viewBox="-20 -20 790 590" role="img" aria-label="الخدادية">${strip(cushionSVG(k))}</svg><figcaption>الخدادية 75 × 55</figcaption></figure>
  <figure><svg viewBox="0 0 600 260" role="img" aria-label="قلبة الملاية">${strip(sheetSVG(k))}</svg><figcaption>قلبة الملاية والشريط المطرز</figcaption></figure></div></div>`).join('');
 const page=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>براويز: الموديل الكامل</title><meta name="claude:search" content="صفحة موديل كوفرتة جاكار براويز: مربعات متداخلة بارزة لون في لون، مع ملاية بشريط مطرز وخداديتين ببرواز. أزرار لاختيار واحد من خمس ألوان وعرض الكوفرتة والطقم والخدادية والقلبة، وجداول مواصفات النسيج والتطريز. ملف موديل وتك باك لمنتج مفروشات.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;700&display=swap" rel="stylesheet">
<style>:root{--ink:#2b2722;--mute:#6b6257;--line:#e1d9cc;--bg:#faf8f4}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:'Readex Pro',system-ui,sans-serif;line-height:1.75}
main{max-width:1100px;margin:auto;padding:28px 18px 60px}h1{font-size:clamp(28px,5vw,42px);margin:0}h2{font-size:21px;margin:36px 0 10px}
.lead{color:var(--mute);margin:4px 0 20px;max-width:60ch}
.tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px}.tabs button{font:inherit;display:flex;align-items:center;gap:8px;padding:8px 14px;border:1px solid var(--line);background:#fff;border-radius:999px;cursor:pointer;min-height:44px}
.tabs button[aria-pressed="true"]{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}.dot{width:18px;height:18px;border-radius:50%;border:1px solid #0002}
figure{margin:0}figure svg{width:100%;height:auto;display:block;border-radius:8px;background:#fff}figcaption{font-size:14px;color:var(--mute);margin-top:6px}
.hero{display:grid;grid-template-columns:1.25fr 1fr;gap:16px}.two{display:grid;grid-template-columns:1fr 1.2fr;gap:16px;margin-top:16px;align-items:start}
table{border-collapse:collapse;width:100%;background:#fff;font-size:15px}td,th{border:1px solid var(--line);padding:8px 10px;text-align:start;vertical-align:top}th{background:#f3efe8;font-weight:500;width:120px}
.sw{display:inline-block;width:16px;height:16px;border-radius:4px;border:1px solid #0002;vertical-align:-3px;margin-inline-end:6px}
.note{background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px 16px}.warn{color:#8a4b1f}
.photos{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.photos img{width:100%;border-radius:8px}
@media(max-width:720px){.hero,.two{grid-template-columns:1fr}.photos{grid-template-columns:1fr 1fr}th{width:90px}}
</style></head><body>${DEFS}<main>
<h1>براويز</h1><p class="lead">موديل معتمد في 11 ديسمبر 2026. كوفرتة جاكار بطبقتين، فيها مربعات جوه بعض بارزة لون في لون، ومعاها ملاية بشريط مطرز وخداديتين ببرواز. كل حاجة هنا بالخمس ألوان.</p>
<div class="tabs" role="group" aria-label="اللون">${K.map(k=>`<button type="button" data-k="${k}" aria-pressed="${k==='OW'}"><span class="dot" style="background:${CW[k].M}"></span>${CW[k].n}</button>`).join('')}</div>
${views}
<h2>الألوان الخمسة</h2>
<table><thead><tr><th>اللون</th><th>الكوفرتة والخدادية (M)</th><th>الملاية (L)</th><th>خيط التطريز (D)</th></tr></thead><tbody>${K.map(k=>{const c=CW[k],s=h=>`<span class="sw" style="background:${h}"></span><span dir="ltr">${h}</span>`;return `<tr><td>${c.n}${k==='KS'?' <span class="warn">⚠️ مستني العينة</span>':''}</td><td>${s(c.M)}</td><td>${s(c.L)}</td><td>${s(c.D)}</td></tr>`}).join('')}</tbody></table>
<p class="lead">الأكواد تقريبية، وتتطابق على كارتة الصباغة وكارتة الخيط.</p>
<h2>1. الكوفرتة (للمقاول)</h2><table>${Object.keys(SPEC).map(x=>`<tr><th>${SL[x]}</th><td>${esc(SPEC[x])}</td></tr>`).join('')}</table>
<h2>2. ملاية براويز</h2><table>${Object.keys(SHEET).map(x=>`<tr><th>${ShL[x]}</th><td>${esc(SHEET[x])}</td></tr>`).join('')}</table>
<h2>3. الخداديتين</h2><table>${Object.keys(CUSH).map(x=>`<tr><th>${CL[x]}</th><td>${esc(CUSH[x])}</td></tr>`).join('')}</table>
<h2>اللي محتاج يتأكد</h2><div class="note"><ol style="margin:0">
<li>مقاس الكوفرتة 240 × 260.</li><li>المقاول: ✅ بيشتغل طبقتين. لسه عدد الخطاطيف والفتل في السنتي، وعرض النول.</li>
<li>عينة 50 × 50 واختبار غسيل: البروز في الاتجاهين، والانكماش، والوزن.</li><li>لون الكشمير من العينة، ومطابقة الألوان على الكارتات.</li><li>مكان شريط الملاية من حرف القلبة (80 مم مبدئي).</li></ol></div>
<h2>الملفات</h2><div class="note">في الريبو تحت <span dir="ltr">research/baraweez/</span>:
<ul style="margin:6px 0 0"><li><span dir="ltr">baraweez-tech.pdf</span>: المواصفات للمصنع والمقاول.</li><li><span dir="ltr">baraweez-prompts.pdf</span> و<span dir="ltr">kit/</span>: البرومبتات وصور الرفع لكل لون.</li><li><span dir="ltr">production/</span>: رسم الوحدة والكوفرتة كاملة وشريط الملاية ومكان تطريز الخدادية، بالمقاس الحقيقي.</li></ul></div>
</main><script>
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.k;
document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-pressed',x===b));
document.querySelectorAll('.cw').forEach(v=>v.hidden=v.dataset.k!==k)}));
</script></body></html>`;
 fs.writeFileSync(OUT+'index.html',page);
 await b.close();console.log('done');
})();
