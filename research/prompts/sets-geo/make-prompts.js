// يكتب research/prompts/2026-12-10-collection-geo.txt من مكان واحد.
// الصور مكتوبة بأدوار الألوان (ground / shapes / light / deep)، والدرجات نفسها في سطر «Colourway» واحد بيتغير حسب اللون.
const fs=require('fs');
const CW={
 OW:{n:'أوف وايت',en:'off-white',L:'#F8F5EF',M:'#ECE6DB',D:'#B5A996'},
 CF:{n:'كافيه',en:'café (cappuccino)',L:'#EFE7DC',M:'#A78C74',D:'#6B5646'},
 GR:{n:'رصاصي',en:'lead grey',L:'#EDECE8',M:'#A2A3A0',D:'#5B5E5E'},
 LV:{n:'لافندر',en:'dusty lavender',L:'#F1EEF4',M:'#B4AAC4',D:'#6F6684'},
 KS:{n:'كشمير',en:'cashmere (warm rosy beige)',L:'#F6EFE8',M:'#D6C2B2',D:'#9A8273'}
};
for(const k in CW)CW[k].onM=k==='OW'?CW[k].D:CW[k].L;
const line={
 H:c=>`Colourway ${c.en}: bedspread ground ${c.M}, raised shapes and border ${c.D}; sheet ${c.L} with embroidery ${c.D}; cushions ${c.D} with appliqué ${c.L}.`,
 I:c=>`Colourway ${c.en}: bedspread face ${c.M} with dots ${c.onM}, reverse side ${c.onM} with dots ${c.M}; sheet ${c.L} with embroidered dots ${c.D}; cushions ${c.M} front, ${c.onM} back, corner dots ${c.onM}.`,
 J:c=>`Colourway ${c.en}: cube top faces ${c.L}, left faces ${c.M}, right faces and border ${c.D}; sheet ${c.L} with cubes in the same three tones; cushions ${c.L} with cubes in the same three tones.`,
 K:c=>`Colourway ${c.en}: warp ${c.L}, weft and fringes ${c.D}; sheet ${c.L} with bricks embroidered in ${c.D}; cushions ${c.L} with bricks embroidered in ${c.D}.`
};
const S={
 H:{t:'دواير (ط1 + ط4: كوفرتة ماتلاسيه + ملاية مطرزة + 2 خدادية أبليك)',shots:[
  ['الصورة الرئيسية – زاوية 3/4، 4:5',`Photorealistic catalogue photo, three-quarter view from the foot corner of a king bed. Use exactly the colours in the Colourway line. On top: a woven cotton matelassé jacquard bedspread 240x260 cm in two tones of one colour family: a bold geometric grid of 12 cm squares, each holding one half-circle facing a different direction, pairs meeting to form full circles, some half-circles only as a thin outline, Bauhaus spirit, straight repeat 24x24 cm. The shapes are puffy and raised like padded relief, the ground flat and stitched down. Plain 4 cm border. Under it a cotton percale flat sheet whose top fold shows a 7 cm embroidered band: 40 mm satin half-circles alternating up and down every 100 mm between two fine lines. At the head two 75x55 cm cushions, each with one 22 cm circle split into two half-circles with a 1.5 cm gap, laser-cut appliqué in the sheet fabric with a neat 3 mm satin edge.`],
  ['من فوق – فلات لاي، 1:1','Same set, same room. Top-down view directly above the bed: the half-circle matelassé grid over most of the bed, the sheet fold with the half-circle band across the top, the two appliqué cushions at the head. Square 1:1.'],
  ['زاوية جانبية مستوى العين، 16:9','Same set, same room. Eye-level side view, low raking window light making the raised half-circles cast soft shadows on the flat ground, the bedspread draping to the floor. Wide 16:9.'],
  ['ماكرو النسيج، 4:5','Same set. Extreme close-up of the matelassé: one raised padded half-circle beside a flat stitched-down ground, real cotton weave texture, the quilted relief clearly three-dimensional, shallow depth of field.'],
  ['ماكرو الأبليك، 4:5','Same set. Close-up of a cushion: the two half-circles cut by laser with clean edges and a smooth 3 mm satin border, the bedspread blurred behind.'],
  ['ستوري – الملاية، 9:16','Same set, same room. Vertical shot of the sheet fold band with the satin half-circles in sharp focus, a cushion and the matelassé softly blurred. 9:16.'],
  ['الطقم متطبق، 1:1','Same set. The bedspread folded on a pale oak bench showing the raised half-circles and the border, the folded sheet on top with its band visible, one appliqué cushion leaning on the stack. Square 1:1.']],
  neg:'flowers, leaves, medallions, diamonds, ogee, printed fabric look, flat print, colours outside the Colourway line, shiny polyester satin, hand embroidery, crowded styling, cartoon, text, logo, duvet cover, pillowcases, extra pillows.'},
 I:{t:'نقط (ط1: كوفرتة دبل فيس بتتقلب + ملاية مطرزة + 2 خدادية بوشّين)',shots:[
  ['الصورة الرئيسية – زاوية 3/4، 4:5',`Photorealistic catalogue photo, three-quarter view from the foot corner of a king bed. Use exactly the colours in the Colourway line. On top: a reversible woven cotton double-cloth jacquard bedspread 240x260 cm, two colours only: a dot grid every 2 cm on the face colour; the dots grow from 4 mm to 18 mm and shrink again across a 48 cm mirror repeat, so the whole surface shows soft vertical waves of light and shade, a halftone effect, no motif at all. One top corner is folded back to show the reverse side with the colours swapped. Self-finished edges, 3 cm loom fringes on the short sides. Under it a cotton percale flat sheet whose top fold shows a 7 cm band of two rows of satin dots growing from 3 to 10 mm and shrinking again. At the head two 75x55 cm cushions with a triangle of satin dots in the top corner, dots getting smaller away from the corner.`],
  ['من فوق – فلات لاي، 1:1','Same set, same room. Top-down view directly above the bed: the halftone dot waves across the whole bed, the folded-back corner showing the reverse colours, the sheet band and the two cushions at the head. Square 1:1.'],
  ['الوشين – زاوية جانبية، 16:9','Same set, same room. Eye-level side view, the bedspread half turned back along its length so both faces show at once, soft daylight. Wide 16:9.'],
  ['ماكرو النسيج، 4:5','Same set. Extreme close-up at the edge of the bedspread showing the two woven layers interchanging at each dot, a large dot beside small dots, real cotton yarns, shallow depth of field.'],
  ['ماكرو التطريز، 4:5','Same set. Close-up of the sheet band: graded satin dots on percale, crisp round edges, identical stitches, the bedspread blurred below.'],
  ['ستوري – الخدادية، 9:16','Same set, same room. Vertical close shot of one cushion with its corner triangle of graded dots in focus, the bedspread softly blurred. 9:16.'],
  ['الطقم متطبق، 1:1','Same set. The bedspread folded on a pale oak bench so both faces show in the layers, the folded sheet on top with its dot band, one cushion leaning on the stack. Square 1:1.']],
  neg:'flowers, leaves, medallions, diamonds, polka-dot print look, printed fabric, uniform same-size dots, colours outside the Colourway line, lining fabric, shiny polyester, hand embroidery, crowded styling, cartoon, text, logo, duvet cover, pillowcases, extra pillows.'},
 J:{t:'مكعبات (ط1: كوفرتة 3 لحمات + ملاية مطرزة + 2 خدادية ببرواز)',shots:[
  ['الصورة الرئيسية – زاوية 3/4، 4:5',`Photorealistic catalogue photo, three-quarter view from the foot corner of a king bed. Use exactly the colours in the Colourway line. On top: a woven cotton jacquard bedspread 240x260 cm in three tones of one colour, a tumbling-blocks optical cube pattern: rhombuses grouped in threes forming 3D cubes 12 cm wide, repeating evenly over the whole spread. Each face has a different weave: the light top faces in a soft lustrous satin weave, the mid faces in a fine diagonal twill, the deep faces in plain weave, so the 3D effect comes from sheen as well as colour. Plain 4 cm border in the deep tone. Under it a cotton percale flat sheet whose top fold shows a 7 cm band of small 40 mm embroidered cubes with a fine outline. At the head two 75x55 cm cushions with a 5 cm sewn flat frame and three 8 cm embroidered cubes stacked as a small pyramid in the centre.`],
  ['من فوق – فلات لاي، 1:1','Same set, same room. Top-down view directly above the bed: the cube pattern over the whole bed, the sheet band across the top, the two framed cushions at the head. Square 1:1.'],
  ['زاوية جانبية مستوى العين، 16:9','Same set, same room. Eye-level side view, side light catching the satin top faces so they glow softly against the matte twill and plain faces, the bedspread draping to the floor. Wide 16:9.'],
  ['ماكرو النسيج، 4:5','Same set. Extreme close-up where three cube faces meet: satin, twill and plain weave side by side in the three tones, real cotton texture, shallow depth of field.'],
  ['ماكرو التطريز، 4:5','Same set. Close-up of the cushion centre: the three embroidered cubes with smooth tatami fill, a fine outline, inside the sewn frame, the bedspread blurred behind.'],
  ['ستوري – الملاية، 9:16','Same set, same room. Vertical shot of the sheet band of small embroidered cubes in focus, a cushion and the bedspread softly blurred. 9:16.'],
  ['الطقم متطبق، 1:1','Same set. The bedspread folded on a pale oak bench showing the cubes and border, the folded sheet on top with its cube band, one framed cushion leaning on the stack. Square 1:1.']],
  neg:'flowers, leaves, medallions, plain diamonds without 3D effect, printed fabric, colours outside the Colourway line, bright colours, black, shiny polyester, hand embroidery, crowded styling, cartoon, text, logo, duvet cover, pillowcases, extra pillows.'},
 K:{t:'مدماك (ط1: كوفرتة تركيبات نسج + ملاية مطرزة + 2 خدادية بشريط طوب)',shots:[
  ['الصورة الرئيسية – زاوية 3/4، 4:5',`Photorealistic catalogue photo, three-quarter view from the foot corner of a king bed. Use exactly the colours in the Colourway line. On top: a woven cotton jacquard bedspread 240x260 cm, two colours only, a light warp and a deeper weft. A running-bond brick pattern with bricks of different lengths (4, 6 and 8 cm) in 4 cm courses, repeat 24x8 cm, and no printed motif: the design comes only from weave structure, smooth light warp-faced satin bricks alternating with diagonally ribbed twill bricks, separated by thin plain-weave mortar lines in the weft colour. Very tactile, quiet luxury. 4 cm loom fringes in the weft colour on the short sides. Under it a cotton percale flat sheet whose top fold shows a 7 cm band of two rows of embroidered bricks: solid satin bricks alternating with outlined bricks filled with fine diagonal lines. At the head two 75x55 cm cushions with a 12 cm band of the same embroidered bricks across the lower part.`],
  ['من فوق – فلات لاي، 1:1','Same set, same room. Top-down view directly above the bed: the woven brick texture across the bed, the sheet band across the top, the two cushions at the head. Square 1:1.'],
  ['زاوية جانبية مستوى العين، 16:9','Same set, same room. Eye-level side view, raking light revealing the difference between the smooth satin bricks and the ribbed twill bricks, fringes hanging at the foot. Wide 16:9.'],
  ['ماكرو النسيج، 4:5','Same set. Extreme close-up of two neighbouring bricks: glossy smooth satin next to diagonal twill ribs, the plain-weave mortar line between them, real cotton yarns, shallow depth of field.'],
  ['ماكرو التطريز، 4:5','Same set. Close-up of the cushion brick band: solid satin bricks beside outlined bricks with fine diagonal running lines, crisp machine stitches.'],
  ['ستوري – الخدادية، 9:16','Same set, same room. Vertical close shot of one cushion with its brick band in focus, the woven bedspread softly blurred. 9:16.'],
  ['الطقم متطبق، 1:1','Same set. The bedspread folded on a pale oak bench showing the brick texture and fringes, the folded sheet on top with its brick band, one cushion leaning on the stack. Square 1:1.']],
  neg:'flowers, leaves, medallions, diamonds, basket weave, checks, gingham, printed bricks, wall or stone look, colours outside the Colourway line, shiny polyester, hand embroidery, crowded styling, cartoon, text, logo, duvet cover, pillowcases, extra pillows.'}
};
const H='################################################################';
let out=`بلدي تكس – برومبتات سيشن تصوير المجموعة الهندسية من الكوفرتات – 2026-12-10 (اتحدّث 2026-12-11 بالـ 5 ألوان)
4 أطقم: دواير (H)، ونقط (I)، ومكعبات (J)، ومدماك (K). لكل موديل تركيب نسيج مختلف.
كل طقم = الكوفرتة + الملاية + 2 خدادية صافي 75×55. مفيش كفر لحاف ولا أكياس مخدات.
كل موديل بيتعمل بالـ 5 ألوان: أوف وايت، وكافيه، ورصاصي، ولافندر، وكشمير.

الطريقة:
1. شات جديد لكل طقم ولكل لون.
2. الستايل الثابت الأول، وبعده سطر «Colourway» بتاع اللون اللي عايزه (من تحت)، وبعدين الصور بالترتيب في نفس الشات.
3. البرومبتات مكتوبة بأدوار الألوان (الأرضية والرسمة)، فمش محتاج تغيّر فيها حاجة. اللي بيتغير هو سطر الـ Colourway بس.
`;
for(const id of ['H','I','J','K']){const m=S[id];
 out+=`\n${H}\nالطقم ${id} – ${m.t}\n${H}\nسطر اللون (الصقه بعد الستايل الثابت، واختار واحد بس):\n`;
 for(const k in CW)out+=`- ${CW[k].n}: ${line[id](CW[k])}\n`;
 out+='\n'+m.shots.map((s,i)=>`${i+1}) ${s[0]}\n${s[1]}`).join('\n\n')+`\n\nNegative (للطقم ${id}): ${m.neg}\n`;
}
fs.writeFileSync(__dirname+'/../2026-12-10-collection-geo.txt',out);
module.exports={CW,line};
console.log('written',out.length);
