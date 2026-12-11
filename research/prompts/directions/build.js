// برومبتات معاينة واقعية للـ 6 اتجاهات (research/coverlets4)، مع الصور اللي تترفع مع كل برومبت.
// التشغيل: node research/prompts/directions/build.js
const {chromium}=require('playwright');
const fs=require('fs');const path=require('path');
const R='/home/user/portfolio/research';
const SRC=R+'/coverlets4/index.html';
const OUT=R+'/prompts/directions/';
const TMP='/tmp/claude-0/s/692673877142/scratchpad/dir-tmp.html';

const CW={OW:{n:'أوف وايت',en:'off-white',L:'#F8F5EF',M:'#ECE6DB',D:'#B5A996'},CF:{n:'كافيه',en:'café (cappuccino)',L:'#EFE7DC',M:'#A78C74',D:'#6B5646'},GR:{n:'رصاصي',en:'lead grey (warm)',L:'#EDECE8',M:'#A2A3A0',D:'#5B5E5E'},MV:{n:'موف غامق',en:'dark greyish mauve (mauve leaning to grey)',L:'#EDE8EB',M:'#857680',D:'#54484F'},KS:{n:'كشمير',en:'cashmere (warm rosy beige)',L:'#F6EFE8',M:'#D6C2B2',D:'#9A8273'}};

const STYLE=`For every image in this chat: photorealistic editorial interior photography for a quiet-luxury Egyptian home-textile brand. Calm, airy bedroom, warm off-white plaster walls, pale natural oak, linen curtains, soft natural morning light from a side window, gentle realistic shadows. Fabrics look real: matte cotton, visible weave texture, natural soft creases, no plastic sheen. Minimal styling: at most one ceramic vase with a few dry stems. Shot on a full-frame camera, true-to-life colours, no filters. No people, no text, no logos, no watermark.
Weaving rule: the bedspread is a woven cotton jacquard, tone-on-tone; the pattern comes from TEXTURE (raised yarn, relief, crinkle), not from printed colour. Never printed, never a central medallion, never flowers.
The images I attach are flat design references (a fabric swatch drawing and a top view of the bed): copy the pattern, its scale and the colours exactly, but render everything as real woven fabric in a real room.`;

const D=[
 {p:'p1',slug:'1-dawayer-elmaya',name:'دواير الميه',two:false,
  en:'fine raised rings: groups of three concentric circles (3, 6 and 9 cm radius) overlapping in a half-drop 24x24 cm repeat, drawn only as thin raised lines of thicker yarn on a matte flat ground, like ripples on water, tone-on-tone',
  edge:'4 cm loom fringes in the ground colour on the two short sides',macro:'one set of raised rings, the thicker yarn floating above the flat matte ground, crisp relief and soft shadow along each ring'},
 {p:'p2',slug:'2-chevron',name:'شيفرون مضلع',two:false,
  en:'fine raised ribs every 1.2 cm running in a large soft zigzag (chevron) 40 cm wide, the whole surface ribbed like a fine knit, tone-on-tone, no other motif',
  edge:'a blanket-stitch edge in the deeper tone',macro:'the ribs turning at the point of the chevron, each rib a raised cord with a soft shadow beside it'},
 {p:'p3',slug:'3-meftah-shash',name:'مفتاح على شاش',two:true,
  en:'a soft crinkled double-cloth cotton gauze (muslin) with a small Greek-key meander motif 8 cm, in a straight 10x10 cm repeat, the motif in the deeper tone on the lighter ground, the gauze naturally puckered all over',
  edge:'edges finished with a blanket stitch in the motif colour',macro:'the crinkled gauze puckers with the woven key motif sitting in the fabric, two soft layers visible at the edge with the blanket stitch'},
 {p:'p4',slug:'4-baraweez',name:'براويز',two:false,
  en:'large concentric squares (34, 24 and 14 cm, with a small 4 cm square in the centre) in a straight 40x40 cm repeat, drawn as thin raised lines on a matte flat ground, tone-on-tone, calm and architectural',
  edge:'4 cm loom fringes in the ground colour on the two short sides',macro:'the corner of one square frame: the raised line of thicker yarn turning 90 degrees on the flat ground'},
 {p:'p5',slug:'5-cloque',name:'كلوكيه مخطط',two:false,
  en:'vertical 8 cm bands of puffy cloqué blister texture (small raised bubbles) alternating with flat bands that carry three fine raised lines, 16 cm repeat, tone-on-tone, woven as a cloqué double cloth',
  edge:'a plain 4 cm hemmed border',macro:'the puffy blistered band next to the flat band with its fine raised lines, strong three-dimensional relief'},
 {p:'p6',slug:'6-shoka',name:'شوكة',two:false,
  en:'a large herringbone: fine diagonal twill lines in 6 cm columns, each column slanting the opposite way to its neighbour, separated by a slightly raised spine line, 12 cm repeat, tone-on-tone, very calm',
  edge:'4 cm loom fringes on the two short sides',macro:'two neighbouring herringbone columns meeting at the raised spine, the twill lines catching the light differently on each side'}
];
const colourLine=(d,c)=>d.two
 ?`Colours (${c.en}): gauze ground ${c.M}, key motif and blanket stitch ${c.D}; plain sheet ${c.L}; two plain 75x55 cushions in the same gauze ${c.M}.`
 :`Colours (${c.en}): bedspread ${c.M}, the raised texture is the same colour (tone-on-tone, it shows only by light and shadow); plain sheet ${c.L}; two plain 75x55 cushions ${c.L}.`;
const shots=d=>[
 {t:'الصورة الرئيسية – زاوية 3/4، 4:5',up:[1,2],p:`Photorealistic catalogue photo, three-quarter view from the foot corner of a king bed. On top: a woven cotton jacquard bedspread 240x260 cm: ${d.en}. The pattern repeats evenly over the whole bedspread, exactly at the scale of the attached swatch (the swatch is 40x40 cm). ${d.edge[0].toUpperCase()+d.edge.slice(1)}. Under it a plain cotton percale sheet folded over at the top, and two plain 75x55 cm cushions at the head. Use exactly the colours in the Colours line. Portrait 4:5.`},
 {t:'زاوية جانبية بنور جانبي، 16:9',up:[1],p:`Same bedspread, same room. Eye-level side view, low raking window light across the bed so the woven texture shows clearly in light and shadow, the bedspread draping to the floor with soft folds. Wide 16:9.`},
 {t:'ماكرو النسيج، 4:5',up:[1],p:`Same bedspread. Extreme close-up of the woven fabric: ${d.macro}. Real cotton yarns, warp and weft visible, shallow depth of field. Portrait 4:5.`},
 {t:'متطبقة على بنش، 1:1',up:[1],p:`Same bedspread. Folded in neat layers on a pale oak bench at the foot of the bed, the folds showing the texture and the edge finish, soft daylight. Square 1:1.`}
];
const NEG='flowers, leaves, medallions, printed pattern, flat print look, high-contrast graphic shapes, colours outside the Colours line, shiny polyester, embroidery, crowded styling, cartoon, text, logo, duvet cover, pillowcases, extra pillows.';

(async()=>{
 const b=await chromium.launch();
 const p=await b.newPage();await p.goto('file://'+SRC);await p.waitForTimeout(1200);
 const defs=await p.evaluate(()=>document.querySelector('svg[aria-hidden="true"]').outerHTML);
 const shot=await b.newPage({deviceScaleFactor:1});
 async function png(svg,w,h,file){await shot.setViewportSize({width:w,height:h});
  fs.writeFileSync(TMP,`<!DOCTYPE html><html><head><style>html,body{margin:0;background:#fff}</style></head><body>${defs}${svg}</body></html>`);
  await shot.goto('file://'+TMP);await shot.waitForTimeout(300);await shot.screenshot({path:file,clip:{x:0,y:0,width:w,height:h}})}
 const bed=(id,k)=>`<svg viewBox="-10 -40 260 320" width="1300" height="1600" xmlns="http://www.w3.org/2000/svg"><rect x="-10" y="-40" width="260" height="320" fill="#EFEAE2"/>
  <rect x="0" y="-36" width="240" height="22" rx="4" fill="#8a7a66"/>
  <rect x="0" y="-12" width="240" height="60" fill="${CW[k].L}" stroke="#0002" stroke-width=".5"/>
  <rect x="22" y="-8" width="82" height="60" rx="6" fill="${CW[k].L}" stroke="#0003" stroke-width=".6"/><rect x="136" y="-8" width="82" height="60" rx="6" fill="${CW[k].L}" stroke="#0003" stroke-width=".6"/>
  <rect x="0" y="56" width="240" height="214" fill="url(#${id}_${k})" stroke="#0003" stroke-width=".6"/></svg>`;
 const pdf=await b.newPage();
 const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 const all=[];
 for(const d of D){
  const dir=OUT+d.slug+'/';fs.mkdirSync(dir,{recursive:true});
  const f1=dir+'01-swatch-40cm.png',f2=dir+'02-bed-top-view.png';
  await png(`<svg viewBox="0 0 40 40" width="1400" height="1400"><rect width="40" height="40" fill="url(#${d.p}_OW)"/></svg>`,1400,1400,f1);
  await png(bed(d.p,'OW'),1300,1600,f2);
  const cw={};for(const k in CW){cw[k]=dir+`colour-${k}.png`;await png(`<svg viewBox="0 0 30 30" width="500" height="500"><rect width="30" height="30" fill="url(#${d.p}_${k})"/></svg>`,500,500,cw[k])}
  const S=shots(d),img=f=>'file://'+f;
  const txt=[`${d.name} – برومبتات معاينة واقعية`,'',
   '== 1. الستايل الثابت: أول رسالة في الشات، وارفع معاها الصورتين 01 و02 ==',STYLE,'',
   '== 2. سطر الألوان: الصقه بعد الستايل (اختار لون واحد) ==',...Object.keys(CW).map(k=>`${CW[k].n}: ${colourLine(d,CW[k])}`),'',
   ...S.map((s,i)=>`== صورة ${i+1}: ${s.t} ==\nارفع: ${s.up.map(n=>n===1?'01-swatch-40cm.png':'02-bed-top-view.png').join(' + ')}\n${s.p}\n\nAvoid: ${NEG}\n`)].join('\n');
  fs.writeFileSync(dir+'prompts.txt',txt);
  const html=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;700&display=swap" rel="stylesheet">
<style>@page{size:A4;margin:13mm}body{font-family:'Readex Pro',sans-serif;color:#2b2722;font-size:11pt;line-height:1.7;margin:0}
h1{font-size:22pt;margin:0 0 1mm}h2{font-size:14pt;margin:0 0 3mm;padding-bottom:1.5mm;border-bottom:1px solid #d9d0c2}
.sub{color:#6f665b;margin:0 0 5mm}.pg{page-break-after:always}
.two{display:grid;grid-template-columns:1fr 1fr;gap:5mm}.two img{width:100%;border:1px solid #e4ddd2;border-radius:5px}
.cap{font-size:9.5pt;color:#6f665b}.num{display:inline-block;min-width:7mm;text-align:center;background:#2b2722;color:#fff;border-radius:4mm;font-size:9pt;margin-inline-end:1.5mm}
.box{border:1px solid #d9d0c2;border-radius:5px;padding:3mm 4mm;margin:0 0 4mm;break-inside:avoid}.box h3{margin:0 0 1mm;font-size:12pt}
.att{font-size:10pt;color:#6f665b;margin-bottom:1.5mm}
pre{direction:ltr;text-align:left;white-space:pre-wrap;font-family:'DejaVu Sans Mono',monospace;font-size:8.3pt;line-height:1.45;background:#f6f3ee;border-radius:4px;padding:2.5mm;margin:0}
.cws{display:grid;grid-template-columns:repeat(5,1fr);gap:3mm;margin-top:4mm}.cws img{width:100%;border-radius:4px;border:1px solid #e4ddd2}.cws div{text-align:center;font-size:9.5pt}
ol{margin:0;padding-inline-start:6mm}</style></head><body>
<section class="pg"><h1>${esc(d.name)}</h1><p class="sub">برومبتات معاينة واقعية للكوفرتة. الصور اللي تترفع موجودة كملفات جنب الملف ده.</p>
<div class="two"><div><img src="${img(f1)}"><div class="cap"><span class="num">01</span>القصاصة 40 × 40 سم (01-swatch-40cm.png)</div></div>
<div><img src="${img(f2)}"><div class="cap"><span class="num">02</span>الكوفرتة على السرير من فوق (02-bed-top-view.png)</div></div></div>
<div class="cws">${Object.keys(CW).map(k=>`<div><img src="${img(cw[k])}">${esc(CW[k].n)}</div>`).join('')}</div>
<div class="box" style="margin-top:5mm"><h3>طريقة الشغل</h3><ol><li>افتح شات جديد في ChatGPT للموديل ده بس.</li><li>أول رسالة: الصق «الستايل الثابت»، وارفع معاه الصورتين <span class="num">01</span><span class="num">02</span>.</li><li>في نفس الرسالة، تحت الستايل، الصق سطر الألوان اللي انت عايزه (أوف وايت للبداية).</li><li>بعدين ابعت الصور بالترتيب، وارفع مع كل واحدة الصور المكتوب رقمها فوقها.</li><li>لو الملمس طلع مطبوع مش منسوج: <span dir="ltr">make the pattern woven relief only, same colour, visible only by light and shadow</span></li></ol></div></section>
<section><h2>البرومبتات</h2>
<div class="box"><h3>الستايل الثابت (أول رسالة)</h3><div class="att">ارفع معاه: <span class="num">01</span><span class="num">02</span></div><pre>${esc(STYLE)}</pre></div>
<div class="box"><h3>سطر الألوان (الصق واحد بس تحت الستايل)</h3>${Object.keys(CW).map(k=>`<div class="att" style="margin:1.5mm 0 .5mm">${esc(CW[k].n)}</div><pre>${esc(colourLine(d,CW[k]))}</pre>`).join('')}</div>
${S.map((s,i)=>`<div class="box"><h3>صورة ${i+1}: ${esc(s.t)}</h3><div class="att">ارفع معاه: ${s.up.map(n=>`<span class="num">0${n}</span>`).join('')}</div><pre>${esc(s.p)}\n\nAvoid: ${esc(NEG)}</pre></div>`).join('')}
</section></body></html>`;
  fs.writeFileSync(TMP,html);await pdf.goto('file://'+TMP);await pdf.waitForTimeout(1500);
  await pdf.pdf({path:OUT+d.slug+'.pdf',format:'A4',printBackground:true,margin:{top:'13mm',bottom:'13mm',left:'13mm',right:'13mm'}});
  all.push(d.slug);console.log(d.slug,'ok');
 }
 await b.close();
})();
