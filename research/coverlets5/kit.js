// سيشن تصوير كامل للخمس موديلات (كولكشن الكوفرتات الجاية): صور الرفع + البرومبتات + jobs.json للتوليد الآلي.
// التشغيل: node research/coverlets5/kit.js
const {chromium}=require('playwright');
const fs=require('fs');
const {D,CW,K,OFF,DEFS,mix,esc}=require('./build.js');
const OUT='/home/user/portfolio/research/coverlets5/session/';
const TMP='/tmp/claude-0/s/692673877142/scratchpad/c5k-tmp.html';
const strip=s=>s.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');

// ---------- وصف كل موديل بالإنجليزي للبرومبت ----------
const EN={
 ward:{name:'Ward Gouri (Damask Rose)',
  cov:'a cotton DAMASK bedspread, single layer: trailing roses with leaves and curving stems, all-over in a half-drop 60x60 cm repeat; the roses and leaves are woven in lustrous warp-satin, the ground is matte plain weave, SAME colour (tone-on-tone), the pattern shows only by the sheen difference. It looks exactly like a crisp hotel DAMASK TABLECLOTH stretched over the bed: smooth, tight, fine mercerised cotton with a gentle silky lustre on the roses, flat and thin, sharp folds; NOT soft, NOT brushed, NOT heathered, NOT fuzzy',
  edge:'a clean flat 6 cm self-fabric border all around with a neat double-stitched hem, NO ruffle, NO frill, NO gathering',
  sheet:'an off-white percale flat sheet; along the turn-down edge a continuous embroidered rose vine (small roses, leaves, a fine wavy stem) in two thread colours',
  cush:'two off-white 75x55 cm cushions with a plain flat knife edge finished with a fine 0.5 cm self-fabric piping (NO ruffle, NO frill), a small embroidered rose sprig in the top right corner',
  macro:'one woven rose: the satin petals catching the light against the matte plain-weave ground, same colour',
  pack:'the folded set inside a rigid off-white gift box with a clear window on the lid showing the rose damask, a satin ribbon in the set colour, a small printed story card',
  thread:c=>`rose embroidery ${c.D}, leaves and stem ${c.mid}`},
 khaleya:{name:'Khaleya (Honeycomb)',
  cov:'a cotton HONEYCOMB / waffle-weave bedspread with deep 2 cm cells all over, no motif at all, pure texture, single colour; the cells create a soft grid of light and shadow',
  edge:'an 8 cm flat double flange border of the same fabric all around',
  sheet:'a PRINTED cotton flat sheet: a small scattered ditsy floral (cream five-petal flowers, sage leaves, fine brown twigs, tiny white dots) on a ground colour that matches the bedspread',
  cush:'two off-white 75x55 cm cushions with a satin-stitch scalloped edge in the bedspread colour and one small embroidered five-petal flower in the top right corner',
  macro:'the deep honeycomb cells, raised ridges and sunken centres, real cotton yarns',
  pack:'the folded set inside a clear PVC zipper bag with a carry handle, a printed card insert showing the made bed',
  thread:c=>`scallop edge and flower ${c.D}`},
 teen:{name:'Teen (Fig Leaf)',
  cov:'a cotton jacquard bedspread with large FIG LEAVES (about 30 cm, five rounded lobes, visible veins) scattered in a half-drop 40x40 cm repeat; the leaves are woven in soft CHENILLE yarn, slightly raised and velvety, on a flat matte ground, tone-on-tone',
  edge:'a 1 cm piped edge (cord piping) in the deeper colour all around',
  sheet:'an off-white percale flat sheet; on the turn-down, small fig leaves (7 cm) scattered loosely, embroidered as fine outlines with veins in two thread colours',
  cush:'two off-white 75x55 cm cushions, each with one large fig leaf (30 cm) embroidered as a fine single-line outline with veins in the centre',
  macro:'the velvety chenille fig leaf with its veins, raised from the flat matte ground, same colour',
  pack:'the folded set in a matte rigid box with a lift-off lid (no window), a story card on top',
  thread:c=>`leaf outline ${c.D}, veins ${c.mid}`},
 shash:{name:'Shash El-Bahr (Sea Gauze)',
  cov:'a washed, softly crinkled cotton DOUBLE GAUZE (muslin) bedspread with vertical stripes made only by texture: sheer airy gauze bands next to denser ribbed bands (12 cm repeat), single colour, relaxed and lived-in',
  edge:'a short 2 cm frayed edge',
  sheet:'an off-white percale flat sheet with three embroidered satin stripes across the turn-down (3 mm, 8 mm, 3 mm) in two tones of the bedspread colour',
  cush:'two off-white 75x55 cm cushions with three embroidered satin stripes running vertically near the right side, same two tones',
  macro:'the crinkled double gauze: a sheer stripe next to a denser ribbed stripe, two soft layers visible at the frayed edge',
  pack:'the folded set inside a natural cotton drawstring bag in the set colour, with a kraft paper hang tag',
  thread:c=>`wide stripe ${c.D}, narrow stripes ${c.mid}`},
 risha:{name:'Risha (Feather)',
  cov:'a cotton jacquard bedspread with large FEATHERS (about 24 cm) scattered in a half-drop 48x48 cm repeat, drawn by a thick soft SLUB cotton yarn floating on the surface (lancé / extra weft), clearly tactile, on a flat matte plain-weave ground, tone-on-tone. The ground is a FINE, TIGHT, SMOOTH plain-weave cotton like crisp canvas or poplin, flat and thin with clean sharp folds; the ONLY raised element is the feather yarn. NOT soft, NOT brushed, NOT fleecy, NOT fuzzy, NOT heathered',
  edge:'a plain stitched hem and four soft tassels, one on each corner',
  sheet:'an off-white percale flat sheet with three embroidered feathers floating diagonally in the centre of the turn-down (one placement, not a border)',
  cush:'two off-white 75x55 cm cushions, each with one large embroidered feather placed diagonally',
  macro:'one feather: the thick slub yarn floating over the flat ground in short floats, its barbs catching the light',
  pack:'the folded set inside a natural linen drawstring sack with a recycled paper tag tied with cotton string',
  thread:c=>`feather spine ${c.D}, barbs ${c.mid}`}
};
for(const k of K){const c=CW[k];c.en={OW:'off-white',CF:'café (cappuccino)',GR:'warm lead grey',MV:'dark greyish mauve',KS:'cashmere (warm rosy beige)'}[k]}

const STYLE=e=>`For every image in this chat: photorealistic editorial interior photography for a quiet-luxury Egyptian home-textile brand. Calm, airy bedroom, warm off-white plaster walls, pale natural oak, linen curtains, soft natural morning light from a side window, gentle realistic shadows. Fabrics look real: matte cotton, no plastic sheen.
THE BEDSPREAD IS A WOVEN JACQUARD COVERLET, NOT A BLANKET: a thin, flat, dense woven cotton cloth about 2-3 mm thick (like a heavy woven tablecloth), no padding, no filling, no pile, no fluff. It lies flat and smooth on the mattress top with crisp edges and falls at the sides in clean, straight, slightly stiff vertical folds. The woven design is the hero of every image: the motif is sharp and clearly readable across the whole bedspread at first glance, with crisp edges and visible yarn interlacing (warp and weft), lit by low raking side light that grazes the surface so the weave structure and relief stand out. Minimal styling: at most one ceramic vase with a few dry stems. Shot on a full-frame camera, true-to-life colours, no filters. No people, no text, no logos, no watermark.
The product is a 3-piece set called "${e.name}": (1) ${e.cov}; edges: ${e.edge}. (2) ${e.sheet}. (3) ${e.cush}. Nothing else on the bed: no duvet cover, no pillowcases, no bed runner, no throw.
The images I attach are flat design references: copy the pattern, its scale, the embroidery placement and the colours exactly, but render everything as real fabric in a real room.`;
const colourLine=(d,e,c)=>`Colours (${c.en}): bedspread ${c.M}${d.id==='ward'||d.id==='teen'||d.id==='risha'?' (the motif is the same colour but must read clearly and sharply through the woven texture, sheen and relief, never faint or blurred)':''}; ${d.printed?`printed sheet ground ${c.dit} with the ditsy floral in cream, peach and sage`:`flat sheet off-white ${OFF}`}; cushions off-white ${OFF}; embroidery: ${e.thread(c)}.`;
const SHOTS=e=>[
 {t:'الصورة الرئيسية: الطقم كامل، زاوية 3/4، 4:5',up:['01','02'],size:'1024x1536',p:`Three-quarter view from the foot corner of a king bed with the full set, camera fairly close so the bedspread fills most of the frame and its woven motif is sharp and legible: the bedspread covers the bed and drops to the floor, its edge finish clearly visible; at the head the sheet is folded over the bedspread; the two cushions stand at the head. Pattern scale exactly as the swatch (01 is 40x40 cm). Portrait 4:5.`},
 {t:'من الجنب بنور مايل، 16:9',up:['01'],size:'1536x1024',p:`Same set, same room. Eye-level side view, low raking window light across the bed so the woven texture shows clearly; the long side drapes to the floor with its edge finish, the SAME pattern continues on the drop. Wide 16:9.`},
 {t:'ماكرو النسيج، 4:5',up:['01'],size:'1024x1536',p:`Extreme close-up of the bedspread: ${e.macro}. Real cotton yarns, shallow depth of field. Portrait 4:5.`},
 {t:'الخدادية والقلبة، 4:5',up:['03'],size:'1024x1536',p:`Close detail at the head of the bed: one cushion leaning on the headboard showing its edge and embroidery, below it the folded-over sheet, and the edge of the bedspread. Exactly like reference 03. Portrait 4:5.`},
 {t:'الملاية لوحدها، 4:5',up:['04'],size:'1024x1536',p:`The flat sheet on its own as a product shot: the bed made with only the sheet folded back at the head, crisp percale, exactly like reference 04. Close three-quarter view. Portrait 4:5.`},
 {t:'متطبقة على بنش، 1:1',up:['01'],size:'1024x1024',p:`The bedspread folded in neat layers on a pale oak bench at the foot of the bed, the edge finish at the front, the texture visible on the folds; the two cushions beside it. Square 1:1.`},
 {t:'التغليف، 1:1',up:['01','03'],size:'1024x1024',p:`Packaging product shot on a pale oak table against a warm off-white wall: ${e.pack}. The bedspread and a cushion corner visible inside. Soft daylight. Square 1:1.`}
];
const NEG='thick blanket, brushed or napped cotton, heathered melange look, soft cosy throw look, rounded puffy folds, fleece, plush, fluffy or fuzzy surface, knitted throw, quilted, padded or puffy comforter, duvet, chunky texture, faint or blurred woven pattern, ruffles, frills or gathered edges anywhere (bedspread or cushions), medallions, printed pattern on the bedspread, embroidery on the bedspread, bed runner, duvet cover, pillowcases, extra pillows, throw blanket, wide satin fills, high-contrast colours, colours outside the Colours line, shiny polyester, text, logo, watermark.';
const FIX='Fix and regenerate, same room, light and colours: follow the bedspread construction and the edge finish exactly; the same pattern continues on the side drops; embroidery only on the sheet and the cushions; no extra pieces on the bed.';

// ---------- السرير من فوق (سم) ----------
function bed(d,k){const c=CW[k];
 const sheetBg=d.printed?c.dit:'url(#wvOff)';
 const cu=x=>`<g transform="translate(${x} -6) scale(.1)"><rect width="750" height="550" rx="10" fill="url(#wvOff)" stroke="#0003" stroke-width="3"/>${d.cushSVG(c)}</g>`;
 let edge='';const box='x="0" y="46" width="240" height="224"';
 if(d.ruffle)edge=`<path d="M-4 46V274H244V46" fill="none" stroke="${c.sh}" stroke-width="4" stroke-dasharray="1.2 .8" opacity=".9"/><path d="M-4 46V274H244V46" fill="none" stroke="${c.M}" stroke-width="3"/>`;
 if(d.id==='khaleya')edge=`<rect ${box} fill="none" stroke="${c.M}" stroke-width="16"/><rect x="8" y="54" width="224" height="208" fill="none" stroke="${c.sh}" stroke-width=".4"/>`;
 if(d.piping)edge=`<rect ${box} fill="none" stroke="${c.D}" stroke-width="1"/>`;
 if(d.id==='shash')edge=Array.from({length:120},(_,i)=>`<path d="M${i*2+.5} 270v2" stroke="${c.sh}" stroke-width=".5"/>`).join('');
 if(d.tassel)edge=[[0,270],[240,270]].map(([x,y])=>`<path d="M${x} ${y}l${x?3:-3} 8" stroke="${c.D}" stroke-width="2.2" stroke-linecap="round"/>`).join('');
 return `<svg viewBox="-12 -42 264 330" xmlns="http://www.w3.org/2000/svg"><rect x="-12" y="-42" width="264" height="330" fill="#EFEAE2"/>
 <rect x="-2" y="-38" width="244" height="24" rx="4" fill="#B9AD9C"/>
 <rect x="0" y="-14" width="240" height="60" fill="${sheetBg}" stroke="#0002" stroke-width=".4"/>
 <g transform="translate(0 18) scale(.1)">${d.sheetSVG(c,2400)}</g><path d="M0 14H240" stroke="#0002" stroke-width=".4"/>${cu(22)}${cu(143)}
 <rect ${box} fill="url(#p_${d.id}_${k})"/>${edge}</svg>`}

(async()=>{
 const b=await chromium.launch();const pg=await b.newPage({deviceScaleFactor:1});
 async function png(svg,w,h,file){await pg.setViewportSize({width:w,height:h});
  fs.writeFileSync(TMP,`<!DOCTYPE html><html><head><style>html,body{margin:0;background:#fff}svg{display:block;width:${w}px;height:${h}px}</style></head><body>${DEFS}${svg}</body></html>`);
  await pg.goto('file://'+TMP);await pg.waitForTimeout(200);await pg.screenshot({path:file,clip:{x:0,y:0,width:w,height:h}})}
 const {sheet,cushion}=require('./build.js');
 const jobs=[];const pdfp=await b.newPage();
 const css=`@page{size:A4;margin:12mm}body{font-family:'Readex Pro',sans-serif;color:#2b2722;font-size:10.5pt;line-height:1.7;margin:0}h1{font-size:22pt;margin:0}h3{font-size:11.5pt;margin:0 0 1mm}.sub{color:#6f665b;margin:0 0 4mm}.pg{page-break-after:always}
.box{border:1px solid #d9d0c2;border-radius:5px;padding:3mm 4mm;margin:0 0 3.5mm;break-inside:avoid}pre{direction:ltr;text-align:left;white-space:pre-wrap;font-family:'DejaVu Sans Mono',monospace;font-size:8pt;line-height:1.45;background:#f6f3ee;border-radius:4px;padding:2.5mm;margin:0}
.num{display:inline-block;min-width:7mm;text-align:center;background:#2b2722;color:#fff;border-radius:4mm;font-size:8.5pt;margin-inline-end:1mm;padding:0 1mm}.g5{display:grid;grid-template-columns:repeat(5,1fr);gap:2.5mm}.g5 img{width:100%;border:1px solid #e4ddd2;border-radius:4px}.g5 div{text-align:center;font-size:9pt}`;
 for(const [i,d] of D.entries()){const e=EN[d.id],dir=OUT+`${i+1}-${d.id}/`;fs.mkdirSync(dir,{recursive:true});const F={};
  for(const k of K){F[k]={'01':dir+`01-swatch-40cm-${k}.png`,'02':dir+`02-set-top-view-${k}.png`,'03':dir+`03-cushion-sheet-${k}.png`,'04':dir+`04-sheet-${k}.png`};
   await png(`<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="url(#p_${d.id}_${k})"/></svg>`,1400,1400,F[k]['01']);
   await png(bed(d,k),1320,1650,F[k]['02']);
   await png(`<svg viewBox="0 0 1000 1250"><rect width="1000" height="1250" fill="#EFEAE2"/><g transform="translate(110 40) scale(.95)">${strip(cushion(d,k))}</g><g transform="translate(0 660) scale(1.667)">${strip(sheet(d,k))}</g><g transform="translate(0 1095)"><svg width="1000" height="155" viewBox="0 0 100 15.5" preserveAspectRatio="xMidYMid slice"><rect width="100" height="15.5" fill="url(#p_${d.id}_${k})"/></svg></g></svg>`,1000,1250,F[k]['03']);
   await png(`<svg viewBox="0 0 600 260">${strip(sheet(d,k))}</svg>`,1600,693,F[k]['04']);
   for(const [j,s] of SHOTS(e).entries())jobs.push({model:d.id,name:d.name,colour:k,shot:j+1,title:s.t,size:s.size,refs:s.up.map(u=>F[k][u].replace('/home/user/portfolio/','')),prompt:`${STYLE(e)}\n${colourLine(d,e,CW[k])}\n\n${s.p}\n\nAvoid: ${NEG}`})}
  const S=SHOTS(e);
  fs.writeFileSync(dir+'prompts.txt',[`${d.name} – سيشن تصوير كامل (7 صور) بالخمس ألوان`,'','== الستايل الثابت (أول رسالة، وارفع معاه 01 و02 و03 و04 بتوع اللون) ==',STYLE(e),'','== سطر الألوان (واحد بس) ==',...K.map(k=>`${CW[k].n}: ${colourLine(d,e,CW[k])}`),'',...S.map((s,j)=>`== صورة ${j+1}: ${s.t} ==\nارفع: ${s.up.join(' + ')}\n${s.p}\n\nAvoid: ${NEG}\n`),'== التصليح ==',FIX].join('\n'));
  const u=f=>'file://'+f;
  const html=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;700&display=swap" rel="stylesheet"><style>${css}</style></head><body>
  <section class="pg"><h1>${esc(d.name)}: سيشن تصوير كامل</h1><p class="sub">${esc(d.story)} 7 صور لكل لون. صور الرفع في نفس الفولدر، ولكل لون 4: 01 القصاصة، و02 الطقم من فوق، و03 الخدادية والقلبة، و04 الملاية.</p>
  <div class="g5">${K.map(k=>`<div><img src="${u(F[k]['02'])}">${CW[k].n}</div>`).join('')}</div><div class="g5" style="margin-top:3mm">${K.map(k=>`<div><img src="${u(F[k]['03'])}"></div>`).join('')}</div>
  <div class="box" style="margin-top:4mm"><h3>طريقة الشغل</h3><ol style="margin:0;padding-inline-start:6mm"><li>شات جديد لكل لون.</li><li>أول رسالة: الستايل الثابت + سطر اللون، وارفع <span class="num">01</span><span class="num">02</span><span class="num">03</span><span class="num">04</span>.</li><li>بعدين الـ 7 صور بالترتيب، ومع كل واحدة الصور المكتوبة.</li><li>لو حاجة طلعت غلط ابعت جملة التصليح.</li></ol></div></section>
  <section><div class="box"><h3>الستايل الثابت</h3><pre>${esc(STYLE(e))}</pre></div><div class="box"><h3>سطر الألوان (واحد بس)</h3>${K.map(k=>`<div style="margin:1mm 0 .5mm">${CW[k].n}</div><pre>${esc(colourLine(d,e,CW[k]))}</pre>`).join('')}</div>
  ${S.map((s,j)=>`<div class="box"><h3>صورة ${j+1}: ${esc(s.t)}</h3><div>ارفع: ${s.up.map(x=>`<span class="num">${x}</span>`).join('')}</div><pre>${esc(s.p)}\n\nAvoid: ${esc(NEG)}</pre></div>`).join('')}<div class="box"><h3>جملة التصليح</h3><pre>${esc(FIX)}</pre></div></section></body></html>`;
  fs.writeFileSync(TMP,html);await pdfp.goto('file://'+TMP);await pdfp.waitForTimeout(1300);
  await pdfp.pdf({path:OUT+`${i+1}-${d.id}.pdf`,format:'A4',printBackground:true,margin:{top:'12mm',bottom:'12mm',left:'12mm',right:'12mm'}});
  console.log(d.id,'ok')}
 fs.writeFileSync(OUT+'jobs.json',JSON.stringify(jobs,null,1));
 console.log('jobs',jobs.length);await b.close();
})();
