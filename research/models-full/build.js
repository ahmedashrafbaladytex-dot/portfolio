// باقي الموديلات (اتجاهات 1 و2 و3 و5 و6 من coverlets4) كموديلات كاملة زي براويز:
// كوفرتة + ملاية مطرزة من نفس الروح + 2 خدادية، بالخمس ألوان.
// بيطلع لكل موديل: فولدر فيه kit/ (صور الرفع) و production/ (SVG بالمقاس الحقيقي) و tech.pdf و prompts.pdf، وصفحة واحدة index.html للكل.
// التشغيل: node research/models-full/build.js
const {chromium}=require('playwright');
const fs=require('fs');
const OUT='/home/user/portfolio/research/models-full/';
const TMP='/tmp/claude-0/s/692673877142/scratchpad/mf-tmp.html';

const CW={OW:{n:'أوف وايت',en:'off-white',L:'#F8F5EF',M:'#ECE6DB',D:'#B5A996'},CF:{n:'كافيه',en:'café (cappuccino)',L:'#EFE7DC',M:'#A78C74',D:'#6B5646'},GR:{n:'رصاصي',en:'warm lead grey',L:'#EDECE8',M:'#A2A3A0',D:'#5B5E5E'},MV:{n:'موف غامق',en:'dark greyish mauve (mauve leaning to grey)',L:'#EDE8EB',M:'#857680',D:'#54484F'},KS:{n:'كشمير',en:'cashmere (warm rosy beige)',L:'#F6EFE8',M:'#D6C2B2',D:'#9A8273'}};
const K=Object.keys(CW);
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),toH=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('').toUpperCase();
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return toH(x.map((v,i)=>v+(y[i]-v)*t))};
for(const k of K){const c=CW[k];c.hi=mix(c.M,'#ffffff',.45);c.sh=mix(c.M,c.D,.6);c.tx=mix(c.M,c.D,.1);c.Ltx=mix(c.L,c.M,.25);c.mid=mix(c.M,c.D,.4)}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f2=n=>+n.toFixed(2);

// ---------- أدوات الرسم ----------
// خط بارز (سم): ضل، ونور، ونص الخط أهدى
const R=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c.sh}" stroke-width="${w}" stroke-linecap="butt" stroke-linejoin="round" transform="translate(.12 .16)" opacity=".85"/><path d="${d}" fill="none" stroke="${c.hi}" stroke-width="${w}" stroke-linecap="butt" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c.M}" stroke-width="${f2(w*.35)}" stroke-linecap="butt" stroke-linejoin="round" transform="translate(${f2(w*.18)} ${f2(w*.22)})" opacity=".4"/>`;
const circ=(x,y,r)=>`M${f2(x-r)} ${y}a${r} ${r} 0 1 0 ${f2(2*r)} 0a${r} ${r} 0 1 0 ${f2(-2*r)} 0`;
const sq=(x,y,s)=>`M${f2(x-s/2)} ${f2(y-s/2)}h${s}v${s}h${-s}Z`;
const weave=(id,g,t)=>`<pattern id="${id}" width=".4" height=".4" patternUnits="userSpaceOnUse"><rect width=".4" height=".4" fill="${g}"/><rect width=".2" height=".2" fill="${t}"/><rect x=".2" y=".2" width=".2" height=".2" fill="${t}"/></pattern>`;
const G=(k,w,h)=>`<rect width="${w}" height="${h}" fill="url(#wv_${k})"/>`;
// مفتاح يوناني: وحدة 50×50 مم تتكرر
const keyUnit=(x0,y0,u)=>{const p=[[0,1],[0,0],[.8,0],[.8,.8],[.2,.8],[.2,.2],[.6,.2],[.6,.6],[.4,.6]];return 'M'+p.map(([a,b])=>`${f2(x0+a*u)} ${f2(y0+(1-b)*u)}`).join('L')};

// ---------- الموديلات ----------
const COMMON={
 size:'240 × 260 سم (المقاس يتأكد من صاحب الشغل).',
 dye:'ينسج خام 100% قطن، وبعدين يتصبغ قطعة (ريأكتيف) بالخمس ألوان من نفس التوب. ممنوع أي بوليستر، عشان مش هياخد صبغة القطن.',
 sheetFab:'بيركال قطن سادة بالدرجة الفاتحة (L) من كل لون، 240 × 260، ومعاها قلبة. الشريط ارتفاعه 110 مم، وماشي بالعرض كله، وبيبدأ 80 مم تحت حرف القلبة (مبدئي).',
 sheetRep:'تكرار 400 مم = المسافة بين الرؤوس على ماكينة الـ 40. أي وحدة مقفولة جوه حدود الراس، واللي بيعدي حد الراس خطوط متصلة بس. و2400 ÷ 400 = 6 تكرارات، فالشريط بيقفل نضيف عند الحرفين.',
 cushFab:'قطن سادة بالدرجة الأساسية (M)، نفس لون الكوفرتة، صافي 75 عرض × 55 ارتفاع. برواز 5 سم داير ما يدور على السنجر، بخيط قطن بنفس لون القماش.',
};
const M=[
{slug:'1-dawayer-elmaya',name:'دواير الميه',tw:24,th:24,edge:'fringe',
 lead:'دواير بارزة جوه بعض زي الموج على وش الميه، لون في لون، بنص نقلة 24 سم.',
 tile:(k,c)=>{const g=(x,y)=>[3,6,9].map(r=>circ(x,y,r)).join('');return G(k,24,24)+R(g(12,12)+g(0,0)+g(24,0)+g(0,24)+g(24,24),c,.8)},
 spec:{rep:'نص نقلة (Half-drop) 24 × 24 سم. 240 ÷ 24 = 10 وحدات بالعرض بالظبط. وبالطول: 10 صفوف (240 سم)، و10 سم أرضية سادة في كل طرف.',
  motif:'مجموعات 3 دواير جوه بعض، نص القطر 3 و6 و9 سم، والمجموعات بتلمس بعض بالكاد، فبتبان زي موج متداخل.',
  line:'الخط البارز 8–9 مم. الدواير مفيهاش اتجاه واحد، فالجزء الرأسي من الدايرة هيبقى أهدى شوية من الأفقي. نشوفه في العينة، ولو باين قوي نعرّض الخط لـ 10 مم.',
  constr:'زي براويز بالظبط: جاكار دبل كلوث، والحشو في الخطوط بس. الأرضية الطبقتين مربوطين.',
  loom:'جاكار إلكتروني بطبقتين. ✅ المقاول بيشتغل طبقتين عادي (أحمد، 2026-12-11). الدوبي ميعرفش يعمل دواير.',
  edge:'شراشيب مبرومة 5–6 سم في الراس والرجلين بس.'},
 en:'groups of three concentric circles (3, 6 and 9 cm radius) in a half-drop 24x24 cm repeat, the groups just touching like ripples on water; each circle is a soft PUFFED ridge about 9 mm wide woven INTO a double cloth (cotton filler inside the ridge), on a flat matte plain-weave ground, tone-on-tone',
 edgeEn:'10 cm plain border at head and foot, then twisted 5-6 cm fringes ONLY on those two short ends; long sides plain selvedges',
 macro:'one set of three concentric puffed ridges, the ground weave rising into each soft ridge',
 band:(cF,cL,w,len)=>{let p='',s='';for(let x=50;x<len;x+=100){const y=(x/100|0)%2?60:50;p+=[34,23,12].map(r=>circ(x,y,r)).join('');s+=`<circle cx="${x}" cy="${y}" r="3" fill="${cF}"/>`}
  return `<path d="M0 6H${len}M0 104H${len}" stroke="${cL}" stroke-width="${w}" fill="none"/><path d="${p}" stroke="${cF}" stroke-width="${w}" fill="none"/>${s}`},
 bandAr:'«موج»: مجموعات 3 دواير جوه بعض (نص القطر 34 و23 و12 مم) وفي نصها نقطة ساتان 6 مم، كل 100 مم، وطالعة ونازلة 10 مم بالتبادل، فبتمشي زي موجة. وفوق الشريط وتحته خط Triple Run واحد.',
 bandEn:'groups of three fine concentric embroidered circles every 10 cm, alternating slightly up and down like a gentle wave, a tiny satin dot in each centre, a single fine line above and below',
 cush:(cF,w,x,y)=>`<path d="${[45,30,15].map(r=>circ(x,y,r)).join('')}" stroke="${cF}" stroke-width="${w}" fill="none"/><circle cx="${x}" cy="${y}" r="5" fill="${cF}"/>`,
 cushAr:'في الركن اللي فوق على اليمين: 3 دواير جوه بعض (نص القطر 45 و30 و15 مم)، وفي النص نقطة ساتان 10 مم. المركز 120 مم من فوق ومن اليمين.',
 cushEn:'three fine concentric embroidered circles with a small satin dot in the top right corner',
 threads:'لونين من 8: الدواير والنقط بالدرجة الغامقة (D)، والخطين بدرجة نصّية.'},
{slug:'2-chevron',name:'شيفرون مضلع',tw:40,th:1.2,edge:'fringe',
 lead:'ضلوع بارزة رفيعة ماشية في زجزاج واسع 40 سم، لون في لون. القماش كله مضلع زي التريكو.',
 tile:(k,c)=>{let d='';for(let i=-10;i<=2;i++){const y=f2(i*1.2+.3);d+=`M0 ${y}L20 ${f2(y+10)}L40 ${y}`}return G(k,40,1.2)+R(d,c,.55)},
 spec:{rep:'زجزاج عرضه 40 سم (240 ÷ 40 = 6 بالعرض)، والضلع بيتكرر كل 12 مم. بالطول: 10 سم سادة في كل طرف.',
  motif:'ضلوع عرضها 6 مم، وبينها 6 مم أرضية مسطحة، ماشية في زجزاج: 20 سم طالع و20 سم نازل، والفرق في الارتفاع 10 سم.',
  line:'الضلع 6 مم. الضلع المايل بينفخ كويس لأن الحشو بيعدي عليه بزاوية، وده أحسن من الرأسي الصريح.',
  constr:'جاكار دبل كلوث، والحشو في الضلوع بس (زي البيكيه المضلع بس مايل). والأرضية بين الضلوع الطبقتين مربوطين.',
  loom:'جاكار إلكتروني بطبقتين. ✅ المقاول بيشتغل طبقتين عادي (أحمد، 2026-12-11). الزجزاج الواسع ده أكبر من قدرة الدوبي.',
  edge:'شراشيب مبرومة 5–6 سم في الراس والرجلين دلوقتي. ولما ماكينة غرزة البطانية توصل، ممكن نحوّل لغرزة بطانية بالدرجة الغامقة.'},
 en:'fine PUFFED ribs 6 mm wide every 12 mm, running across the whole surface in one large soft zigzag (chevron) 40 cm wide and 10 cm high, woven into a double cloth with cotton filler inside each rib, tone-on-tone, like a fine knit',
 edgeEn:'10 cm plain border at head and foot, then twisted 5-6 cm fringes ONLY on those two short ends; long sides plain selvedges',
 macro:'the ribs turning at the point of the chevron, each rib a soft padded ridge with the plain ground between',
 band:(cF,cL,w,len)=>{let p='';for(const o of [-12,0,12]){p+=`M0 ${30+o}`;for(let x=50;x<=len;x+=100)p+=`L${x} ${80+o}L${Math.min(x+50,len)} ${30+o}`}
  return `<path d="M0 6H${len}M0 104H${len}" stroke="${cL}" stroke-width="${w}" fill="none"/><path d="${p}" stroke="${cF}" stroke-width="${w}" fill="none" stroke-linejoin="miter"/>`},
 bandAr:'3 خطوط زجزاج جنب بعض (بينهم 12 مم)، والزجزاج دورته 100 مم وارتفاعه 50 مم، بخط Triple Run. وفوق الشريط وتحته خط واحد. الزجزاج بيقفل على نفس النقطة عند حد كل راس.',
 bandEn:'three parallel fine embroidered zigzag lines (chevron) running the full width, a single fine line above and below',
 cush:(cF,w,x,y)=>`<path d="${[-12,0,12].map(o=>`M${x-45} ${y-15+o}L${x} ${y+15+o}L${x+45} ${y-15+o}`).join('')}" stroke="${cF}" stroke-width="${w}" fill="none"/>`,
 cushAr:'في الركن اللي فوق على اليمين: 3 شيفرونات جوه بعض (عرضها 90 مم وبينهم 12 مم). المركز 120 مم من فوق ومن اليمين.',
 cushEn:'three small nested chevrons in fine embroidered lines in the top right corner',
 threads:'لونين من 8: الزجزاج بالدرجة الغامقة (D)، والخطين بدرجة نصّية.'},
{slug:'3-meftah-shash',name:'مفتاح على شاش',tw:10,th:10,edge:'fringe',two:true,
 lead:'شاش (موسلين) بطبقتين مجعد، وعليه مفتاح يوناني صغير بلونين: الأرضية بالدرجة الأساسية، والمفتاح بالغامقة.',
 tile:(k,c)=>{let w='';for(const y of [1.6,3.6,5.6,7.6,9.6])w+=`<path d="M0 ${y}q1.25 -.5 2.5 0t2.5 0t2.5 0t2.5 0" fill="none" stroke="${c.tx}" stroke-width=".35"/><path d="M0 ${f2(y+.35)}q1.25 -.5 2.5 0t2.5 0t2.5 0t2.5 0" fill="none" stroke="${c.hi}" stroke-width=".2" opacity=".7"/>`;
  return `<rect width="10" height="10" fill="${c.M}"/>${w}<path d="M1 9V1H9V7H3V3H7V5" fill="none" stroke="${c.D}" stroke-width=".7" stroke-linejoin="miter"/>`},
 spec:{rep:'مستقيم 10 × 10 سم (240 ÷ 10 = 24). المفتاح 8 سم.',
  motif:'مفتاح يوناني صغير (حلزون مربع) بخط 7 مم.',
  line:'المفتاح مش بارز: هو تبديل الطبقتين، يعني الطبقة الغامقة بتطلع على الوش في المفتاح بس.',
  constr:'دبل كلوث شاش (طبقتين موسلين خفاف). طبقة بالدرجة الأساسية وطبقة بالغامقة، وبيتبدلوا في المفتاح. التجعيد بييجي من لحمة قطن عالية البرم (كريب) في طبقة واحدة، بتنكمش في الغسيل والتشطيب.',
  loom:'جاكار إلكتروني بطبقتين وكثافة خفيفة. ✅ المقاول بيشتغل طبقتين عادي (أحمد، 2026-12-11). الصعوبة دلوقتي في الخيوط المصبوغة والتجعيد، مش في النول.',
  edge:'شراشيب من النول دلوقتي. ولما ماكينة غرزة البطانية توصل، تبقى غرزة بطانية بلون المفتاح.'},
 dye:'⚠️ ده الموديل الوحيد اللي ميتصبغش قطعة، لأنه لونين. محتاج خيوط مصبوغة: سدا ولحمة بالدرجة الأساسية للطبقة الأولى، وبالغامقة للتانية. يعني كل لون من الخمسة له سدا خاص، ودي تكلفة وحد أدنى للتشغيلة. البديل الأرخص: سدا واحد أوف وايت للكل، والألوان من اللحمات بس، بس المفتاح هيطلع أهدى. يتقرر مع المقاول.',
 en:'a soft crinkled double-cloth cotton gauze (muslin): the ground layer in the main colour and, only where the small 8 cm Greek-key motif is, the deeper-colour layer comes to the face; straight 10x10 cm repeat; the gauze naturally puckered all over',
 edgeEn:'twisted 5-6 cm fringes ONLY on the two short ends; long sides plain selvedges',
 macro:'the crinkled two-layer gauze, the key motif woven in the deeper colour sitting inside the puckers',
 band:(cF,cL,w,len)=>{let p='';for(let x=0;x<len;x+=50)p+=keyUnit(x,30,50);return `<path d="M0 20H${len}M0 90H${len}" stroke="${cF}" stroke-width="${w}" fill="none"/><path d="${p}" stroke="${cF}" stroke-width="${f2(w*1.6)}" fill="none" stroke-linejoin="miter"/>`},
 bandAr:'مفتاح يوناني متصل: وحدة 50 × 50 مم بتتكرر 8 مرات في الـ 400، بخط Triple Run دبل (أتقل من باقي الموديلات عشان يبان زي مفتاح النسيج). وفوقه وتحته خط واحد.',
 bandEn:'a continuous Greek-key meander 5 cm high in a slightly bolder embroidered line, with a fine line above and below',
 cush:(cF,w,x,y)=>`<path d="${keyUnit(x-45,y-45,90)}" stroke="${cF}" stroke-width="${f2(w*1.6)}" fill="none" stroke-linejoin="miter"/><path d="${sq(x,y,104)}" stroke="${cF}" stroke-width="${w}" fill="none"/>`,
 cushAr:'في الركن اللي فوق على اليمين: وحدة مفتاح 90 مم جوه مربع 104 مم. المركز 120 مم من فوق ومن اليمين.',
 cushEn:'one small Greek-key unit inside a fine square, embroidered in the top right corner',
 threads:'لون واحد من 8: الدرجة الغامقة (D)، نفس لون المفتاح في النسيج.'},
{slug:'5-cloque',name:'كلوكيه مخطط',tw:16,th:1.6,edge:'hem',
 lead:'باندات 8 سم منفوخة كلوكيه، جنبها باندات مسطحة فيها 3 خطوط بارزة رفيعة. كلها لون في لون.',
 tile:(k,c)=>G(k,16,1.6)+[0,1,2,3,4,5,6,7].map(i=>{const x=.5+i*.95;return `<ellipse cx="${f2(x+.1)}" cy=".92" rx=".42" ry=".55" fill="${c.sh}" opacity=".6"/><ellipse cx="${f2(x)}" cy=".8" rx=".42" ry=".55" fill="${c.hi}"/>`}).join('')+R('M10 0V1.6M12 0V1.6M14 0V1.6',c,.5),
 spec:{rep:'مستقيم 16 سم بالعرض (240 ÷ 16 = 15). الباندات ماشية بالطول.',
  motif:'باند 8 سم كلوكيه (فقاقيع صغيرة منفوخة)، وجنبه باند 8 سم مسطح فيه 3 خطوط بارزة 5 مم على 2 و4 و6 سم.',
  line:'الخطوط 5 مم بحشو، والكلوكيه من غير حشو.',
  constr:'كلوكيه دبل كلوث: الطبقة اللي ورا فيها لحمة قطن عالية البرم (كريب) بتنكمش في التشطيب، فالطبقة اللي قدام بتنفخ فقاقيع في الباند الكلوكيه. والباند المسطح الطبقتين مربوطين، وخطوطه بحشو.',
  loom:'جاكار إلكتروني بطبقتين. ✅ المقاول بيشتغل طبقتين عادي (أحمد، 2026-12-11). ⚠️ الانكماش كبير (ممكن 10–20%)، فعرض النول لازم يتحسب من العينة.',
  edge:'حرف مسطح 4 سم مخيط على السنجر (من غير شراشيب، عشان الكلوكيه بيتجعد عند الشراشيب).'},
 en:'vertical 8 cm bands of puffy cloqué blister texture (small raised bubbles) alternating with 8 cm flat bands that carry three fine raised lines, 16 cm repeat, tone-on-tone, woven as a cloqué double cloth',
 edgeEn:'a flat 4 cm hemmed border all round, no fringe',
 macro:'a puffy blistered band next to a flat band with its three fine padded lines',
 band:(cF,cL,w,len)=>{let s='';for(let x=6.25;x<len;x+=12.5)for(const y of [47.5,62.5])s+=`<circle cx="${x}" cy="${y}" r="2.5" fill="${cF}"/>`;return `<path d="M0 6H${len}M0 104H${len}M0 40H${len}M0 55H${len}M0 70H${len}" stroke="${cL}" stroke-width="${w}" fill="none"/>${s}`},
 bandAr:'3 خطوط Triple Run بالعرض (بينهم 15 مم)، وبين كل خطين صف نقط ساتان 5 مم كل 12.5 مم، زي فقاقيع الكلوكيه. وفوق الشريط وتحته خط واحد.',
 bandEn:'three fine parallel embroidered lines with two rows of tiny satin dots between them, like the cloqué bubbles, a single fine line above and below',
 cush:(cF,w,x,y)=>{let s='';for(let i=0;i<7;i++)for(const yy of [y-7.5,y+7.5])s+=`<circle cx="${x-37.5+i*12.5}" cy="${yy}" r="2.5" fill="${cF}"/>`;return `<path d="M${x-45} ${y-15}h90M${x-45} ${y}h90M${x-45} ${y+15}h90" stroke="${cF}" stroke-width="${w}" fill="none"/>${s}`},
 cushAr:'في الركن اللي فوق على اليمين: حتة من شريط الملاية بطول 90 مم (3 خطوط وصفين نقط ساتان). المركز 120 مم من فوق ومن اليمين.',
 cushEn:'a short 9 cm piece of the sheet band (three fine lines with satin dots) in the top right corner',
 threads:'لونين من 8: النقط بالدرجة الغامقة (D)، والخطوط بدرجة نصّية.'},
{slug:'6-shoka',name:'شوكة',tw:12,th:6,edge:'fringe',
 lead:'هيرينجبون كبير: أعمدة 6 سم، كل عمود مبرد مايل عكس اللي جنبه، وبينهم خط بارز رفيع. أهدى موديل في المجموعة.',
 tile:(k,c)=>{let a='',b='';for(let i=-6;i<=10;i++){const y=i*1.2;a+=`M0 ${f2(y)}L6 ${f2(y-6)}`;b+=`M6 ${f2(y-6)}L12 ${f2(y)}`}
  return G(k,12,6)+`<path d="${a}${b}" stroke="${c.sh}" stroke-width=".28" fill="none" opacity=".7"/><path d="${a}${b}" stroke="${c.hi}" stroke-width=".14" fill="none" transform="translate(-.12 0)" opacity=".8"/>`+R('M6 0V6M0 0V6M12 0V6',c,.6)},
 spec:{rep:'مستقيم 12 × 6 سم (240 ÷ 12 = 20). بالطول: 10 سم سادة في كل طرف.',
  motif:'مبرد (تويل) 2/2 بيعكس اتجاهه كل 6 سم، وبين كل عمودين خط 6 مم.',
  line:'خط العمود 6 مم ساتان سدا، بيلقط النور ويبان كأنه بارز. مش محتاج حشو.',
  constr:'طبقة واحدة. المبرد هو الملمس، واتجاهه بيعكس كل عمود. ده أبسط تركيب في الخمسة.',
  loom:'✅ دوبي يكفي (حوالي 10–12 درأة: 4 لكل اتجاه، و2–4 للخط)، أو جاكار. أرخص موديل وأسرعه.',
  edge:'شراشيب مبرومة 5–6 سم في الراس والرجلين بس.'},
 en:'a large herringbone: fine diagonal twill lines in 6 cm columns, each column slanting the opposite way to its neighbour, separated by a 6 mm smooth warp-satin spine line that catches the light, 12 cm repeat, single-layer weave, tone-on-tone, very calm',
 edgeEn:'10 cm plain border at head and foot, then twisted 5-6 cm fringes ONLY on those two short ends; long sides plain selvedges',
 macro:'two neighbouring herringbone columns meeting at the smooth satin spine, the twill lines catching the light differently on each side',
 band:(cF,cL,w,len)=>{let p='';for(let x=4;x<len;x+=8)p+=`M${x} 55L${x-14} 30M${x} 55L${x-14} 80`;return `<path d="M0 6H${len}M0 104H${len}M0 55H${len}" stroke="${cL}" stroke-width="${w}" fill="none"/><path d="${p}" stroke="${cF}" stroke-width="${w}" fill="none"/>`},
 bandAr:'«شوكة سمكة»: خط في النص، وطالع منه خطوط مايلة قصيرة لفوق ولتحت كل 8 مم (50 في الـ 400). وفوق الشريط وتحته خط واحد.',
 bandEn:'a fishbone: a fine centre line with short slanted embroidered strokes going up and down every 8 mm along the full width, a single fine line above and below',
 cush:(cF,w,x,y)=>{let p='';for(let i=0;i<11;i++){const xx=x-40+i*8;p+=`M${xx} ${y}L${xx-14} ${y-25}M${xx} ${y}L${xx-14} ${y+25}`}return `<path d="M${x-50} ${y}H${x+45}" stroke="${cF}" stroke-width="${w}" fill="none"/><path d="${p}" stroke="${cF}" stroke-width="${w}" fill="none"/>`},
 cushAr:'في الركن اللي فوق على اليمين: شوكة سمكة بطول 95 مم (11 ريشة كل 8 مم). المركز 120 مم من فوق ومن اليمين.',
 cushEn:'a short fishbone of fine embroidered strokes in the top right corner',
 threads:'لونين من 8: الريش بالدرجة الغامقة (D)، والخطوط بدرجة نصّية.'}
];
const SL={size:'المقاس',rep:'التكرار',motif:'الرسمة',line:'الخط',constr:'التركيب',dye:'الصباغة',loom:'النول',edge:'التشطيب',test:'العينة'};
for(const m of M){m.SPEC={size:COMMON.size,rep:m.spec.rep,motif:m.spec.motif,line:m.spec.line,constr:m.spec.constr,dye:m.dye||COMMON.dye,loom:m.spec.loom,edge:m.spec.edge,
 test:'عينة 50 × 50 سم فيها وحدة كاملة، تتغسل 40° وتتنشف، ونقيس: الملمس باين؟ والانكماش كام؟ ووزن المتر.'};
 m.SHEET={fab:COMMON.sheetFab,motif:m.bandAr,rep:COMMON.sheetRep,thread:m.threads};
 m.CUSH={fab:COMMON.cushFab,motif:m.cushAr,thread:'لون واحد: الدرجة الغامقة (D). والخدادية التانية زي الأولى بالظبط.'}}

// ---------- SVG لكل موديل ولون ----------
const pid=(m,k)=>`t${m.slug[0]}_${k}`;
const DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${K.map(k=>weave('wv_'+k,CW[k].M,CW[k].tx)+weave('wvL_'+k,CW[k].L,CW[k].Ltx)).join('')}${M.map(m=>K.map(k=>`<pattern id="${pid(m,k)}" width="${m.tw}" height="${m.th}" patternUnits="userSpaceOnUse">${m.tile(k,CW[k])}</pattern>`).join('')).join('')}</defs></svg>`;
const bandOf=(m,c,len,prod)=>m.band(prod?'#000':c.D,prod?'#888':c.mid,prod?.6:1.1,len);
const cushOf=(m,c,prod)=>m.cush(prod?'#000':c.D,prod?.6:1.4,630,120);
const strip=s=>s.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
const swatch=(m,k,n=80)=>`<svg viewBox="0 0 ${n} ${n}" xmlns="http://www.w3.org/2000/svg"><rect width="${n}" height="${n}" fill="url(#${pid(m,k)})"/></svg>`;
const cushionSVG=(m,k)=>{const c=CW[k];return `<svg viewBox="-20 -20 790 590" xmlns="http://www.w3.org/2000/svg"><rect x="-6" y="-2" width="762" height="562" rx="14" fill="#0000000d"/><rect width="750" height="550" rx="10" fill="url(#wv_${k})" stroke="${c.sh}" stroke-width="2"/><rect x="50" y="50" width="650" height="450" fill="none" stroke="${c.sh}" stroke-width="1.6" stroke-dasharray="5 3" opacity=".8"/>${cushOf(m,c)}</svg>`};
const sheetSVG=(m,k,len=600)=>{const c=CW[k];return `<svg viewBox="0 0 ${len} 260" xmlns="http://www.w3.org/2000/svg"><rect width="${len}" height="260" fill="url(#wvL_${k})"/><path d="M0 40H${len}" stroke="${c.D}" stroke-width=".8" opacity=".35"/><g transform="translate(0 120)">${bandOf(m,c,len)}</g><rect y="254" width="${len}" height="6" fill="#00000010"/></svg>`};
function bedSVG(m,k){const c=CW[k];
 const fr=m.edge==='fringe'?Array.from({length:100},(_,i)=>`<path d="M${f2(1+i*2.4)} 270q.4 3 -.2 6" stroke="${c.sh}" stroke-width=".9" fill="none" stroke-linecap="round"/>`).join(''):'';
 const border=m.edge==='fringe'?`<rect x="0" y="240" width="240" height="10" fill="url(#wv_${k})"/>`:'';
 const hem=m.edge==='hem'?`<rect x="0" y="46" width="240" height="224" fill="none" stroke="${c.sh}" stroke-width=".35" stroke-dasharray="1 .6" transform="translate(0 0)"/><rect x="4" y="50" width="232" height="216" fill="none" stroke="${c.sh}" stroke-width=".3"/>`:'';
 const cu=x=>`<g transform="translate(${x} -6)"><rect width="75" height="55" rx="2" fill="url(#wv_${k})" stroke="${c.sh}" stroke-width=".4"/><rect x="5" y="5" width="65" height="45" fill="none" stroke="${c.sh}" stroke-width=".25" stroke-dasharray=".8 .5"/><g transform="scale(.1)">${m.cush(c.D,2.6,630,120)}</g></g>`;
 return `<svg viewBox="-12 -42 264 330" xmlns="http://www.w3.org/2000/svg"><rect x="-12" y="-42" width="264" height="330" fill="#EFEAE2"/>
 <rect x="-2" y="-38" width="244" height="24" rx="4" fill="#B9AD9C"/>
 <rect x="0" y="-14" width="240" height="60" fill="url(#wvL_${k})" stroke="#0002" stroke-width=".4"/><path d="M0 14H240" stroke="#0002" stroke-width=".4"/>
 <g transform="translate(0 27) scale(.1)">${m.band(c.D,c.mid,2.2,2400)}</g>${cu(22)}${cu(143)}
 <g transform="translate(0 20)"><rect x="0" y="26" width="240" height="224" fill="url(#${pid(m,k)})"/>${border}</g>
 <rect x="0" y="46" width="240" height="224" fill="none" stroke="#0003" stroke-width=".5"/>${hem}${fr}</svg>`}

// ---------- البرومبتات ----------
const STYLE=m=>`For every image in this chat: photorealistic editorial interior photography for a quiet-luxury Egyptian home-textile brand. Calm, airy bedroom, warm off-white plaster walls, pale natural oak, linen curtains, soft natural morning light from a side window, gentle realistic shadows. Fabrics look real: matte cotton, visible weave texture, natural soft creases, no plastic sheen. Minimal styling: at most one ceramic vase with a few dry stems. Shot on a full-frame camera, true-to-life colours, no filters. No people, no text, no logos, no watermark.
The product is a 3-piece set: (1) a woven cotton jacquard bedspread, (2) a plain cotton percale flat sheet with an 11 cm machine-embroidered band across the turn-down: ${m.bandEn}, (3) two 75x55 cm cushions with a 5 cm flat flange and ${m.cushEn}. Nothing else on the bed: no duvet cover, no pillowcases, no bed runner, no throw.
Bedspread (follow exactly): ${m.en}. NOT printed, NOT embroidered. The same pattern everywhere, also on the parts hanging down the sides. Edges: ${m.edgeEn}.
The images I attach are flat design references: copy the pattern, its scale, the embroidery placement and the colours exactly, but render everything as real fabric in a real room.`;
const colourLine=(m,c)=>m.two
 ?`Colours (${c.en}): bedspread gauze ground ${c.M} with the key motif in ${c.D}; flat sheet ${c.L} with the embroidery in ${c.D}; cushions ${c.M} with flange stitched in the same colour and the corner embroidery in ${c.D}.`
 :`Colours (${c.en}): bedspread ${c.M} (texture the same colour, visible only by light and shadow); flat sheet ${c.L} with the main embroidery in ${c.D} and the fine lines in ${c.mid}; cushions ${c.M} with flange stitched in the same colour and the corner embroidery in ${c.D}.`;
const SHOTS=m=>[
 {t:'الصورة الرئيسية: الطقم كامل، زاوية 3/4، 4:5',up:['01','02'],p:`Three-quarter view from the foot corner of a king bed with the full set. The bedspread 240x260 cm covers the bed and drops to the floor on the sides; at the head the flat sheet is folded over the bedspread showing its embroidered band exactly like references 02 and 04; the two cushions stand at the head. Pattern scale exactly as the swatch (01 is 40x40 cm). Portrait 4:5.`},
 {t:'من الجنب بنور مايل، 16:9',up:['01'],p:`Same set, same room. Eye-level side view, low raking window light across the bed so the woven texture shows clearly in light and shadow; the long side drapes to the floor and the SAME pattern continues on the drop. Wide 16:9.`},
 {t:'ماكرو النسيج، 4:5',up:['01'],p:`Extreme close-up of the bedspread: ${m.macro}. Real cotton yarns, warp and weft visible, no stitching, shallow depth of field. Portrait 4:5.`},
 {t:'الخدادية والقلبة، 4:5',up:['03'],p:`Close detail at the head of the bed: one cushion leaning on the headboard with its 5 cm flat flange and the small embroidered motif in the top right corner; below it the folded-over sheet with the embroidered band, and the edge of the woven bedspread. Exactly like reference 03. Portrait 4:5.`},
 {t:'الملاية لوحدها، 4:5',up:['04'],p:`The flat sheet on its own as a product shot: the bed made with only the sheet folded back at the head, the 11 cm embroidered band running the full width of the turn-down, crisp percale, fine machine-embroidery lines, exactly like reference 04. Close three-quarter view. Portrait 4:5.`},
 {t:'متطبقة على بنش، 1:1',up:['01'],p:`The bedspread folded in neat layers on a pale oak bench at the foot of the bed, the edge finish visible at the front, the texture visible on the folds; the two cushions stacked beside it. Square 1:1.`}];
const NEG='flowers, leaves, medallions, printed pattern, embroidery on the bedspread, fringe on the long sides, bed runner, duvet cover, pillowcases, extra pillows, throw blanket, wide satin fills, colourful embroidery, high-contrast colours, colours outside the Colours line, shiny polyester, text, logo.';
const FIX=`Fix and regenerate, same room, light and colours: the bedspread texture is WOVEN (not embroidered, not printed) and the same pattern continues on the side drops; follow the edge finish exactly; no bed runner or extra pieces; embroidery only on the sheet band and the cushion corner, in fine lines.`;

(async()=>{
 const b=await chromium.launch();const pg=await b.newPage({deviceScaleFactor:1});
 async function png(svg,w,h,file){await pg.setViewportSize({width:w,height:h});
  fs.writeFileSync(TMP,`<!DOCTYPE html><html><head><style>html,body{margin:0;background:#fff}svg{display:block;width:${w}px;height:${h}px}</style></head><body>${DEFS}${svg}</body></html>`);
  await pg.goto('file://'+TMP);await pg.waitForTimeout(200);await pg.screenshot({path:file,clip:{x:0,y:0,width:w,height:h}})}
 // طول خطوط التطريز في تكرار 400 مم → غرز تقريبية
 async function stitches(m){fs.writeFileSync(TMP,`<!DOCTYPE html><svg id="s" viewBox="0 0 400 110">${bandOf(m,null,400,true)}</svg>`);await pg.goto('file://'+TMP);
  return pg.evaluate(()=>{let L=0,dots=0;document.querySelectorAll('#s path').forEach(p=>L+=p.getTotalLength());dots=document.querySelectorAll('#s circle,#s rect').length;return{L,dots}})}
 const pdfp=await b.newPage();
 const css=`@page{size:A4;margin:12mm}body{font-family:'Readex Pro',sans-serif;color:#2b2722;font-size:10.5pt;line-height:1.7;margin:0}
h1{font-size:22pt;margin:0}h2{font-size:14pt;margin:4mm 0 2mm;padding-bottom:1mm;border-bottom:1px solid #d9d0c2}h3{font-size:11.5pt;margin:0 0 1mm}
.sub{color:#6f665b;margin:0 0 4mm}.pg{page-break-after:always}img{max-width:100%}
table{border-collapse:collapse;width:100%;margin:0 0 3mm}td,th{border:1px solid #e1d9cc;padding:1.5mm 2.5mm;vertical-align:top;text-align:start}th{background:#f6f3ee;width:28mm;font-weight:500}
.box{border:1px solid #d9d0c2;border-radius:5px;padding:3mm 4mm;margin:0 0 3.5mm;break-inside:avoid}
pre{direction:ltr;text-align:left;white-space:pre-wrap;font-family:'DejaVu Sans Mono',monospace;font-size:8pt;line-height:1.45;background:#f6f3ee;border-radius:4px;padding:2.5mm;margin:0}
.num{display:inline-block;min-width:7mm;text-align:center;background:#2b2722;color:#fff;border-radius:4mm;font-size:8.5pt;margin-inline-end:1mm;padding:0 1mm}
.sw{display:inline-block;width:5mm;height:5mm;border-radius:1mm;vertical-align:-1mm;border:1px solid #0002;margin-inline-end:1mm}
.g5{display:grid;grid-template-columns:repeat(5,1fr);gap:2.5mm}.g5 img{width:100%;border:1px solid #e4ddd2;border-radius:4px}.g5 div{text-align:center;font-size:9pt}`;
 const head=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;700&display=swap" rel="stylesheet"><style>${css}</style></head><body>`;
 const u=f=>'file://'+f;
 const rows=(o,lab)=>`<table>${Object.keys(o).map(x=>`<tr><th>${lab[x]}</th><td>${esc(o[x])}</td></tr>`).join('')}</table>`;
 const ShL={fab:'القماش والمكان',motif:'التطريز',rep:'التكرار',thread:'الخيط',stitch:'الغرز'},CL={fab:'القماش',motif:'التطريز',thread:'الخيط'};
 const colTable=m=>`<table><tr><th>اللون</th><th style="width:auto">الكوفرتة</th><th style="width:auto">الملاية</th><th style="width:auto">التطريز</th>${m.two?'':'<th style="width:auto">خطوط الملاية</th>'}</tr>${K.map(k=>{const c=CW[k],s=h=>`<span class="sw" style="background:${h}"></span><span dir="ltr">${h}</span>`;return `<tr><td>${c.n}${k==='KS'?' ⚠️ مستني العينة':''}</td><td>${s(c.M)}${m.two?' + '+s(c.D):''}</td><td>${s(c.L)}</td><td>${s(c.D)}</td>${m.two?'':`<td>${s(c.mid)}</td>`}</tr>`}).join('')}</table>`;
 for(const m of M){const dir=OUT+m.slug+'/';for(const d of ['','kit','production'])fs.mkdirSync(dir+d,{recursive:true});
  const st=await stitches(m);const rep=Math.round((st.L*3/2.5+st.dots*30)/100)*100;
  m.SHEET.stitch=`تقريبًا ${rep.toLocaleString('en')} غرزة في التكرار، و${(rep*6).toLocaleString('en')} للملاية (Triple Run بغرزة 2.5 مم). الرقم الحقيقي من برنامج التطريز.`;
  const files={};
  for(const k of K){const F=files[k]={s:dir+`kit/01-swatch-40cm-${k}.png`,b:dir+`kit/02-set-top-view-${k}.png`,d:dir+`kit/03-cushion-sheet-${k}.png`,sh:dir+`kit/04-sheet-${k}.png`};
   const n=40;await png(`<svg viewBox="0 0 ${n} ${n}"><rect width="${n}" height="${n}" fill="url(#${pid(m,k)})"/></svg>`,1400,1400,F.s);
   await png(bedSVG(m,k),1320,1650,F.b);
   await png(`<svg viewBox="0 0 1000 1250"><rect width="1000" height="1250" fill="#EFEAE2"/><g transform="translate(125 60)">${strip(cushionSVG(m,k))}</g><g transform="translate(0 640) scale(1.667)">${strip(sheetSVG(m,k))}</g><g transform="translate(0 1075)"><svg width="1000" height="175" viewBox="0 0 100 17.5" preserveAspectRatio="xMidYMid slice"><rect width="100" height="17.5" fill="url(#${pid(m,k)})"/></svg></g></svg>`,1000,1250,F.d);
   await png(sheetSVG(m,k,800),1600,520,F.sh)}
  const card=`<svg viewBox="0 0 2000 840"><rect width="2000" height="840" fill="#fff"/>${K.map((k,i)=>{const c=CW[k];return `<g transform="translate(${20+i*396} 20)"><svg width="376" height="376" viewBox="0 0 40 40"><rect width="40" height="40" fill="url(#${pid(m,k)})"/></svg><rect y="396" width="376" height="110" fill="${c.L}"/><g transform="translate(0 400) scale(.94)">${bandOf(m,c,400).replace(/stroke-width="1.1"/g,'stroke-width="1.4"')}</g><g transform="translate(0 526) scale(.5)">${strip(cushionSVG(m,k))}</g></g>`}).join('')}</svg>`;
  await png(card,2000,840,dir+'colour-card.png');m.card=dir+'colour-card.png';
  // ملفات التنفيذ
  fs.writeFileSync(dir+'production/sheet-band-400mm-repeat.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="400mm" height="110mm" viewBox="0 0 400 110"><title>${esc(m.name)} – شريط الملاية 110 مم، تكرار 400 مم (ماكينة الـ 40). الأسود = لون 1 (D)، والرمادي = لون 2.</title><rect width="400" height="110" fill="#fff" stroke="#bbb" stroke-width=".3"/>${bandOf(m,null,400,true)}</svg>`);
  fs.writeFileSync(dir+'production/sheet-band-full-2400mm.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="2400mm" height="110mm" viewBox="0 0 2400 110"><title>${esc(m.name)} – الشريط بعرض الملاية 2400 مم = 6 تكرارات، والخط الأحمر حد الراس.</title><rect width="2400" height="110" fill="#fff" stroke="#bbb" stroke-width=".5"/>${bandOf(m,null,2400,true)}<path d="${[1,2,3,4,5].map(i=>`M${i*400} 0V110`).join('')}" stroke="#c00" stroke-width=".4" stroke-dasharray="3 3"/></svg>`);
  fs.writeFileSync(dir+'production/cushion-placement-750x550.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="750mm" height="550mm" viewBox="0 0 750 550"><title>${esc(m.name)} – الخدادية 750×550 مم: برواز سنجر 50 مم، والتطريز مركزه 120 مم من فوق و120 مم من اليمين.</title><rect width="750" height="550" fill="#fff" stroke="#000"/><rect x="50" y="50" width="650" height="450" fill="none" stroke="#777" stroke-dasharray="6 4"/>${cushOf(m,null,true)}<path d="M630 0V550M0 120H750" stroke="#c00" stroke-width=".4" stroke-dasharray="4 4"/></svg>`);
  fs.writeFileSync(dir+'production/coverlet-repeat.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="${m.tw*10}mm" height="${Math.max(m.th,m.tw===40&&m.th<2?12:m.th)*10}mm" viewBox="0 0 ${m.tw} ${Math.max(m.th,m.tw===40&&m.th<2?12:m.th)}"><title>${esc(m.name)} – وحدة التكرار بالمقاس الحقيقي (مرجع لمصمم الجاكار، بالألوان أوف وايت).</title>${DEFS.replace('<svg width="0" height="0" style="position:absolute" aria-hidden="true">','').replace(/<\/svg>$/,'')}<rect width="100%" height="100%" fill="url(#${pid(m,'OW')})"/></svg>`);
  // البرومبتات
  const S=SHOTS(m);
  fs.writeFileSync(dir+'kit/prompts.txt',[`${m.name} – برومبتات الطقم بالخمس ألوان`,'','== الستايل الثابت (ارفع معاه 01 و02 و03 و04 بتوع اللون) ==',STYLE(m),'','== سطر الألوان (واحد بس) ==',...K.map(k=>`${CW[k].n}: ${colourLine(m,CW[k])}`),'',...S.map((s,i)=>`== صورة ${i+1}: ${s.t} ==\nارفع: ${s.up.join(' + ')}\n${s.p}\n\nAvoid: ${NEG}\n`),'== التصليح ==',FIX].join('\n'));
  const tech=`${head}<section class="pg"><h1>${esc(m.name)}</h1><p class="sub">${esc(m.lead)} موديل كامل: كوفرتة + ملاية مطرزة + 2 خدادية، بالخمس ألوان. 2026-12-11.</p><img src="${u(m.card)}" style="border:1px solid #e4ddd2;border-radius:5px"><h2>الألوان الخمسة</h2>${colTable(m)}<p class="sub">الأكواد تقريبية، وتتطابق على كارتة الصباغة والخيط.</p></section>
  <section class="pg"><h2>1. الكوفرتة (للمقاول)</h2>${rows(m.SPEC,SL)}<div class="box">الوحدة بالمقاس الحقيقي: production/coverlet-repeat.svg</div></section>
  <section><h2>2. الملاية</h2><img src="${u(files.OW.sh)}" style="width:100%;border:1px solid #e4ddd2;border-radius:5px;margin-bottom:3mm">${rows(m.SHEET,ShL)}<div class="box">production/sheet-band-400mm-repeat.svg و sheet-band-full-2400mm.svg. ملف الـ DST بيتعمل على برنامج التطريز عندكم، والملفات دي مرجع للمقاسات.</div>
  <h2>3. الخداديتين</h2>${rows(m.CUSH,CL)}<div class="box">production/cushion-placement-750x550.svg</div></section></body></html>`;
  fs.writeFileSync(TMP,tech);await pdfp.goto('file://'+TMP);await pdfp.waitForTimeout(1300);
  await pdfp.pdf({path:dir+'tech.pdf',format:'A4',printBackground:true,margin:{top:'12mm',bottom:'12mm',left:'12mm',right:'12mm'}});
  const pr=`${head}<section class="pg"><h1>${esc(m.name)}: برومبتات الطقم</h1><p class="sub">صور الرفع في فولدر kit، ولكل لون 4: 01 القصاصة، و02 الطقم من فوق، و03 الخدادية والقلبة، و04 الملاية.</p><div class="g5">${K.map(k=>`<div><img src="${u(files[k].b)}">${CW[k].n}</div>`).join('')}</div>
  <div class="box" style="margin-top:4mm"><h3>طريقة الشغل</h3><ol style="margin:0;padding-inline-start:6mm"><li>شات جديد لكل لون.</li><li>أول رسالة: الستايل الثابت + سطر اللون، وارفع معاهم <span class="num">01</span><span class="num">02</span><span class="num">03</span><span class="num">04</span>.</li><li>بعدين الصور بالترتيب، ومع كل واحدة الصورة المكتوبة.</li><li>لو حاجة طلعت غلط ابعت جملة التصليح.</li></ol></div></section>
  <section><div class="box"><h3>الستايل الثابت</h3><pre>${esc(STYLE(m))}</pre></div><div class="box"><h3>سطر الألوان (واحد بس)</h3>${K.map(k=>`<div style="margin:1mm 0 .5mm">${CW[k].n}</div><pre>${esc(colourLine(m,CW[k]))}</pre>`).join('')}</div>
  ${S.map((s,i)=>`<div class="box"><h3>صورة ${i+1}: ${esc(s.t)}</h3><div>ارفع: ${s.up.map(x=>`<span class="num">${x}</span>`).join('')}</div><pre>${esc(s.p)}\n\nAvoid: ${esc(NEG)}</pre></div>`).join('')}<div class="box"><h3>جملة التصليح</h3><pre>${esc(FIX)}</pre></div></section></body></html>`;
  fs.writeFileSync(TMP,pr);await pdfp.goto('file://'+TMP);await pdfp.waitForTimeout(1300);
  await pdfp.pdf({path:dir+'prompts.pdf',format:'A4',printBackground:true,margin:{top:'12mm',bottom:'12mm',left:'12mm',right:'12mm'}});
  console.log(m.slug,'ok',rep);
 }

 // ---------- الصفحة ----------
 const views=M.map((m,i)=>K.map(k=>`<div class="v" data-m="${i}" data-k="${k}"${i===0&&k==='OW'?'':' hidden'}>
  <div class="hero"><figure><svg viewBox="0 0 80 80" role="img" aria-label="${esc(m.name)} ${CW[k].n}">${strip(swatch(m,k))}</svg><figcaption>الكوفرتة: 80 × 80 سم</figcaption></figure>
  <figure><svg viewBox="-12 -42 264 330" role="img" aria-label="الطقم من فوق">${strip(bedSVG(m,k))}</svg><figcaption>الطقم من فوق</figcaption></figure></div>
  <div class="two"><figure><svg viewBox="-20 -20 790 590" role="img" aria-label="الخدادية">${strip(cushionSVG(m,k))}</svg><figcaption>الخدادية 75 × 55</figcaption></figure>
  <figure><svg viewBox="0 0 600 260" role="img" aria-label="قلبة الملاية">${strip(sheetSVG(m,k))}</svg><figcaption>قلبة الملاية والشريط المطرز</figcaption></figure></div></div>`).join('')).join('');
 const specs=M.map((m,i)=>`<section class="spec" data-m="${i}"${i?' hidden':''}><p class="lead">${esc(m.lead)}</p>
  <h2>1. الكوفرتة (للمقاول)</h2><table>${Object.keys(m.SPEC).map(x=>`<tr><th>${SL[x]}</th><td>${esc(m.SPEC[x])}</td></tr>`).join('')}</table>
  <h2>2. الملاية</h2><table>${Object.keys(m.SHEET).map(x=>`<tr><th>${ShL[x]}</th><td>${esc(m.SHEET[x])}</td></tr>`).join('')}</table>
  <h2>3. الخداديتين</h2><table>${Object.keys(m.CUSH).map(x=>`<tr><th>${CL[x]}</th><td>${esc(m.CUSH[x])}</td></tr>`).join('')}</table>
  <p class="note">الملفات: <span dir="ltr">research/models-full/${m.slug}/</span>، وفيه tech.pdf و prompts.pdf و kit/ و production/.</p></section>`).join('');
 const cmp=[['طبقتين عند المقاول','✅','✅','✅','✅','مش محتاج'],['التركيب','دبل كلوث بحشو','دبل كلوث بحشو','شاش بطبقتين لونين','كلوكيه بلحمة كريب','طبقة واحدة مبرد'],['النول','جاكار','جاكار','جاكار','جاكار','✅ دوبي يكفي'],['الصباغة','قطعة','قطعة','⚠️ خيوط مصبوغة','قطعة','قطعة'],['التشطيب','شراشيب','شراشيب','شراشيب، وبعدين بطانية','حرف 4 سم','شراشيب'],['الصعوبة','متوسطة','متوسطة','الأصعب','صعب (الانكماش)','الأسهل']];
 const page=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>باقي الموديلات الكاملة</title><meta name="claude:search" content="صفحة خمس موديلات كوفرتات جاكار كاملة: دواير الميه، وشيفرون مضلع، ومفتاح على شاش، وكلوكيه مخطط، وشوكة. لكل موديل كوفرتة وملاية مطرزة وخداديتين بخمس ألوان، بأزرار لاختيار الموديل واللون، وجداول مواصفات النسيج والتطريز. ملف موديلات وتك باك مفروشات.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;700&display=swap" rel="stylesheet">
<style>:root{--ink:#2b2722;--mute:#6b6257;--line:#e1d9cc;--bg:#faf8f4}*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font-family:'Readex Pro',system-ui,sans-serif;line-height:1.75}
main{max-width:1100px;margin:auto;padding:28px 18px 60px}h1{font-size:clamp(28px,5vw,40px);margin:0;line-height:1.15}h2{font-size:20px;margin:30px 0 10px}.lead{color:var(--mute);margin:6px 0 18px;max-width:62ch}
.tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.tabs button{font:inherit;display:flex;align-items:center;gap:8px;padding:8px 14px;border:1px solid var(--line);background:#fff;border-radius:999px;cursor:pointer;min-height:44px;color:var(--ink)}
.tabs button[aria-pressed="true"]{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}.tabs.m button[aria-pressed="true"]{background:var(--ink);color:#fff}.dot{width:18px;height:18px;border-radius:50%;border:1px solid #0002}
figure{margin:0}figure svg{width:100%;height:auto;display:block;border-radius:8px;background:#fff}figcaption{font-size:14px;color:var(--mute);margin-top:6px}
.hero{display:grid;grid-template-columns:1.25fr 1fr;gap:16px;margin-top:8px}.two{display:grid;grid-template-columns:1fr 1.2fr;gap:16px;margin-top:16px;align-items:start}
table{border-collapse:collapse;width:100%;background:#fff;font-size:15px}td,th{border:1px solid var(--line);padding:8px 10px;text-align:start;vertical-align:top}th{background:#f3efe8;font-weight:500;width:110px}
.scroll{overflow-x:auto}.cmp th,.cmp td{white-space:nowrap}.note{color:var(--mute);font-size:14px}
@media(max-width:720px){.hero,.two{grid-template-columns:1fr}th{width:84px}}</style></head><body>${DEFS}<main>
<h1>باقي الموديلات الكاملة</h1><p class="lead">الخمس اتجاهات الباقية من لوحة الاتجاهات، كل واحد موديل كامل زي براويز: كوفرتة جاكار وملاية مطرزة من نفس الروح وخداديتين ببرواز، بالخمس ألوان. اختار الموديل واللون.</p>
<div class="tabs m" role="group" aria-label="الموديل">${M.map((m,i)=>`<button type="button" data-m="${i}" aria-pressed="${!i}">${esc(m.name)}</button>`).join('')}</div>
<div class="tabs c" role="group" aria-label="اللون">${K.map(k=>`<button type="button" data-k="${k}" aria-pressed="${k==='OW'}"><span class="dot" style="background:${CW[k].M}"></span>${CW[k].n}</button>`).join('')}</div>
${views}${specs}
<h2>المقارنة على المصنع</h2><div class="scroll"><table class="cmp"><thead><tr><th></th>${M.map(m=>`<th>${esc(m.name)}</th>`).join('')}</tr></thead><tbody>${cmp.map(r=>`<tr><th>${r[0]}</th>${r.slice(1).map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
<p class="note">كل الأكواد تقريبية وتتطابق على الكارتات. الكشمير مستني العينة. ومقاس الكوفرتة 240 × 260 يتأكد. ✅ المقاول بيشتغل طبقتين (2026-12-11).</p>
</main><script>{let m='0',k='OW';const show=()=>{document.querySelectorAll('.v').forEach(v=>v.hidden=!(v.dataset.m===m&&v.dataset.k===k));document.querySelectorAll('.spec').forEach(s=>s.hidden=s.dataset.m!==m);
document.querySelectorAll('.tabs.m button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));document.querySelectorAll('.tabs.c button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k))};
document.querySelectorAll('.tabs.m button').forEach(b=>b.addEventListener('click',()=>{m=b.dataset.m;show()}));document.querySelectorAll('.tabs.c button').forEach(b=>b.addEventListener('click',()=>{k=b.dataset.k;show()}))}</script></body></html>`;
 fs.writeFileSync(OUT+'index.html',page);
 // كارتة مجمعة للموديلات الخمسة (أوف وايت + كافيه)
 await b.close();console.log('page',Math.round(page.length/1024)+'KB');
})();
