// كولكشن الكوفرتات الجاية: 5 اتجاهات، كل واحد بروح مختلفة (موضوع + تركيب + تشطيب + طريقة طقم + تغليف).
// القاعدة من أحمد (2026-12-11): مش تكرار بشكل مختلف. براويز بيفضل زي ما هو.
// التشغيل: node research/coverlets5/build.js  → index.html + directions.jpg
const {chromium}=require('playwright');
const fs=require('fs');
const OUT='/home/user/portfolio/research/coverlets5/';
const TMP='/tmp/claude-0/s/692673877142/scratchpad/c5-tmp.html';

const CW={OW:{n:'أوف وايت',L:'#F8F5EF',M:'#ECE6DB',D:'#B5A996',dit:'#F5EDDD'},CF:{n:'كافيه',L:'#EFE7DC',M:'#A78C74',D:'#6B5646',dit:'#D0C0B0'},GR:{n:'رصاصي',L:'#EDECE8',M:'#A2A3A0',D:'#5B5E5E',dit:'#BCC0CC'},MV:{n:'موف غامق',L:'#EDE8EB',M:'#857680',D:'#54484F',dit:'#D8CFD4'},KS:{n:'كشمير',L:'#F6EFE8',M:'#D6C2B2',D:'#9A8273',dit:'#ECD0C8'}};
const K=Object.keys(CW),OFF='#F8F5EF';
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),toH=a=>'#'+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('').toUpperCase();
const mix=(a,b,t)=>{const x=hex(a),y=hex(b);return toH(x.map((v,i)=>v+(y[i]-v)*t))};
for(const k of K){const c=CW[k];c.hi=mix(c.M,'#ffffff',.42);c.sh=mix(c.M,c.D,.6);c.tx=mix(c.M,c.D,.1);c.mid=mix(c.M,c.D,.45);c.th=k==='OW'?mix(c.D,'#8a7a66',.3):c.D}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f=n=>+n.toFixed(2);
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

// ---------- رسومات النسيج (سم) ----------
const weave=(id,g,t,s=.4)=>`<pattern id="${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse"><rect width="${s}" height="${s}" fill="${g}"/><rect width="${s/2}" height="${s/2}" fill="${t}"/><rect x="${s/2}" y="${s/2}" width="${s/2}" height="${s/2}" fill="${t}"/></pattern>`;
const R=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c.sh}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" transform="translate(.12 .16)" opacity=".8"/><path d="${d}" fill="none" stroke="${c.hi}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
// وردة جوري: بتلات ملفوفة
const rose=(x,y,r,fill,line,lw)=>{let p='';for(let i=0;i<5;i++){const rr=r*(1-i*.17),a=i*1.3;p+=`M${f(x+rr*Math.cos(a))} ${f(y+rr*Math.sin(a))}A${f(rr)} ${f(rr*.92)} 0 1 1 ${f(x+rr*Math.cos(a+4.2))} ${f(y+rr*Math.sin(a+4.2))}`}
 return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/><path d="${p}" fill="none" stroke="${line}" stroke-width="${lw}" stroke-linecap="round"/>`};
const leaf=(x,y,l,a,fill,line,lw)=>`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M0 0Q${f(l*.5)} ${f(-l*.32)} ${l} 0Q${f(l*.5)} ${f(l*.32)} 0 0Z" fill="${fill}"/><path d="M0 0H${f(l*.9)}" stroke="${line}" stroke-width="${lw}"/></g>`;
// ورقة تين (3 فصوص)
// ورقة تين: 5 فصوص مدورة (اتحاد أشكال بيضاوي حوالين العنق)
const LOBES=[[0,.3,.2,-.06],[-48,.27,.17,-.02],[48,.27,.17,-.02],[-100,.2,.13,.06],[100,.2,.13,.06]];
const figShapes=s=>LOBES.map(([a,ry,rx,dy])=>`<ellipse cx="0" cy="${f(-s*ry+s*dy)}" rx="${f(s*rx)}" ry="${f(s*ry)}" transform="rotate(${a} 0 ${f(s*.12)})"/>`).join('')+`<circle cx="0" cy="${f(s*.05)}" r="${f(s*.2)}"/>`;
const figFill=(s,fill)=>`<g fill="${fill}">${figShapes(s)}</g>`;
const figLine=(s,col,w,bg)=>`<g fill="none" stroke="${col}" stroke-width="${w*2}">${figShapes(s)}</g><g fill="${bg}">${figShapes(s)}</g>`;
const figVeins=s=>`M0 ${s*.5}V${-s*.55}M0 ${s*.12}L${-s*.5} ${s*.02}M0 ${s*.12}L${s*.5} ${s*.02}M0 ${s*.05}L${-s*.38} ${-s*.38}M0 ${s*.05}L${s*.38} ${-s*.38}`;
// ريشة
const feather=(L)=>{let b='';for(let t=.1;t<.98;t+=.028){const y=-L*t,w=L*.16*Math.sin(Math.PI*Math.min(1,t*1.15));b+=`M0 ${f(y)}Q${f(-w*.5)} ${f(y-w*.25)} ${f(-w)} ${f(y-w*.55)}M0 ${f(y)}Q${f(w*.5)} ${f(y-w*.25)} ${f(w)} ${f(y-w*.55)}`}return{spine:`M0 0Q${f(L*.03)} ${f(-L*.5)} 0 ${-L}`,barbs:b}};

const D=[
{id:'ward',name:'ورد جوري',spirit:'رومانسي كلاسيك',story:'ورد جوري ماشي على الكوفرتة كلها، لامع على أرضية مطفية. روح الجهاز والهدية.',
 constr:'دامسك قطن، طبقة واحدة: الورد ساتان سدا لامع، والأرضية سادة مطفية. لون في لون، وبيتصبغ قطعة.',rep:'نص نقلة 60 × 60 سم (240 ÷ 60 = 4)',finish:'حاشية سادة 6 سم من نفس القماش بخياطة مزدوجة (من غير كرانيش)',
 sheet:'ملاية أوف وايت، وعلى حرف القلبة فرع ورد جوري متصل مطرز بلونين من ألوان الكوفرتة (زي Matouk Daphne)',cush:'أوف وايت بحرف سادة وبيبينج رفيع 0.5 سم من نفس القماش (من غير كرانيش)، وفرع ورد صغير في الركن بنفس الألوان',setType:'ملاية أوف وايت + خداديات مطرزة بروح النسيج',pack:'علبة كرتون بشباك وريبون (سوق الجهاز، زي Taç «Kutulu»)',loom:'جاكار. طبقة واحدة',ref:'Zara Home 5163، Pottery Barn Floral Stitch، McGee Floral Matelassé',
 tile:(c,k)=>{let o=`<rect width="60" height="60" fill="url(#wv_${k})"/>`;const grp=(x,y)=>{let g='';g+=`<path d="M${x-26} ${y+8}C${x-14} ${y-6} ${x-6} ${y+14} ${x+4} ${y+2}S${x+20} ${y-12} ${x+30} ${y-4}" fill="none" stroke="${c.hi}" stroke-width="1.1"/>`;
  for(const[lx,ly,a,l]of [[x-17,y+4,-25,9],[x-9,y+9,45,8],[x+11,y-7,-55,9],[x+21,y-7,25,8],[x-3,y-6,-100,7],[x+5,y+9,70,7]])g+=leaf(lx,ly,l,a,c.hi,c.sh,.2);g+=rose(x+2,y+1,7,c.hi,c.sh,.3)+rose(x-21,y+6,4.2,c.hi,c.sh,.25)+rose(x+26,y-5,4.6,c.hi,c.sh,.25);return g};
  for(const[x,y]of [[15,18],[45,48],[-15,48],[75,48],[45,-12],[15,78],[45,18],[15,48],[-15,18],[75,18]])o+=(((x+y)/30)%2?'':grp(x,y));for(const[x,y]of [[45,20],[15,50],[-15,20],[75,20],[45,80],[15,-10]])o+=`<g transform="translate(${x} ${y}) scale(-.75 .75)">${grp(0,0)}</g>`;return o},tw:60,th:60,
 sheetSVG:(c,len)=>{let p=`M0 40`;for(let x=0;x<len;x+=100)p+=`C${x+25} 20 ${x+50} 60 ${x+75} 40S${x+100} 40 ${x+100} 40`;let s=`<path d="${p}" fill="none" stroke="${c.mid}" stroke-width="1.4"/>`;for(let x=50;x<len;x+=100){s+=leaf(x-22,42,16,-150,c.mid,OFF,.6)+leaf(x+20,38,16,-20,c.mid,OFF,.6)+rose(x,40,10,c.th,OFF,1.2)}return s},
 cushSVG:(c)=>{let s=`<path d="M500 140C540 110 590 150 640 110" fill="none" stroke="${c.mid}" stroke-width="2"/>`;s+=leaf(560,125,26,-140,c.mid,OFF,.8)+leaf(610,120,26,-30,c.mid,OFF,.8)+rose(640,110,16,c.th,OFF,1.6)+rose(520,135,10,c.th,OFF,1.2);return s}},
{id:'khaleya',name:'خلية',spirit:'ملمس صافي، الأساسي في الكولكشن',story:'مفيش رسمة: الملمس هو الموديل. ده اللي بيبيع كمية عند كل الماركات، وبيتعمل بأكتر عدد ألوان.',
 constr:'خلية نحل (Honeycomb/Waffle) على دوبي: خانات عميقة 2 سم بتعمل ضل ونور. طبقة واحدة، وبتتصبغ قطعة.',rep:'خانة 2 × 2 سم (240 ÷ 2 = 120)',finish:'فلانش مزدوج 8 سم من نفس القماش على السنجر (زي Peacock Alley Juliet)',
 sheet:'ملاية مطبوعة «جنينة صغيرة» باللون اللي بيمشي مع الكوفرتة',cush:'أوف وايت، حرف فستون ساتان بلون الكوفرتة، ووردة 5 بتلات من الطباعة في الركن',setType:'ملاية مطبوعة + خداديات أوف وايت مطرزة',pack:'شنطة PVC شفافة بسوستة ويد، وكارت مطبوع جواها (الخط الأساسي)',loom:'✅ دوبي يكفي',ref:'Peacock Alley Juliet، Sferra Favo، Matouk Perla',
 tile:(c,k)=>`<rect width="2" height="2" fill="${c.M}"/><rect x=".25" y=".25" width="1.5" height="1.5" fill="${c.sh}" opacity=".55"/><rect x=".45" y=".45" width="1.3" height="1.3" fill="${c.tx}"/><path d="M0 .12H2M.12 0V2" stroke="${c.hi}" stroke-width=".25"/><path d="M0 1.94H2M1.94 0V2" stroke="${c.sh}" stroke-width=".12"/>`,tw:2,th:2,printed:true,
 sheetSVG:(c,len)=>{seed=11;let s='';for(let i=0;i<len*.9;i++){const x=rnd()*len,y=rnd()*260,t=rnd();if(t<.35){s+=`<g transform="translate(${f(x)} ${f(y)})">${[0,1,2,3,4].map(j=>`<circle cx="${f(4*Math.cos(j*1.256))}" cy="${f(4*Math.sin(j*1.256))}" r="3.2" fill="#F3E2B0"/>`).join('')}<circle r="1.6" fill="#E5B9A0"/></g>`}else if(t<.6)s+=leaf(x,y,9,rnd()*360,'#8E9B78','#8E9B78',.1);else if(t<.7)s+=`<path d="M${f(x)} ${f(y)}q6 -5 12 -2" stroke="#6b6157" stroke-width=".6" fill="none"/>`;else s+=`<circle cx="${f(x)}" cy="${f(y)}" r="1" fill="#fff"/>`}return s},
 cushSVG:(c)=>{let s='';for(let x=0;x<750;x+=25)s+=`<path d="M${x} 0a12.5 12 0 0 0 25 0" fill="none" stroke="${c.th}" stroke-width="3"/><path d="M${x} 550a12.5 12 0 0 1 25 0" fill="none" stroke="${c.th}" stroke-width="3"/>`;for(let y=0;y<550;y+=25)s+=`<path d="M0 ${y}a12 12.5 0 0 1 0 25" fill="none" stroke="${c.th}" stroke-width="3"/><path d="M750 ${y}a12 12.5 0 0 0 0 25" fill="none" stroke="${c.th}" stroke-width="3"/>`;
  s+=`<g transform="translate(640 110)">${[0,1,2,3,4].map(j=>`<circle cx="${f(13*Math.cos(j*1.256-1.57))}" cy="${f(13*Math.sin(j*1.256-1.57))}" r="10" fill="none" stroke="${c.th}" stroke-width="2"/>`).join('')}<circle r="5" fill="${c.mid}"/></g>`;return s}},
{id:'teen',name:'ورق التين',spirit:'طبيعي، جنينة على البحر المتوسط',story:'أوراق تين كبيرة متناثرة، ملمسها ناعم زي القطيفة. روح جنينة ريفي هادية.',
 constr:'جاكار بلحمة شنيل قطن ناعمة: الورقة شنيل مخملي بارز، والأرضية سادة مطفية. لون في لون، وبيتصبغ قطعة.',rep:'نص نقلة 40 × 40 سم (240 ÷ 40 = 6)، والورقة 30 سم',finish:'حرف بكوردون (بايبينج) 1 سم بالدرجة الغامقة',
 sheet:'ملاية أوف وايت، وأوراق تين صغيرة 7 سم متناثرة على القلبة (عمق 30 سم) بخط رفيع لونين',cush:'أوف وايت، ورقة تين واحدة كبيرة 30 سم بخط رفيع في النص',setType:'ملاية أوف وايت + خداديات مطرزة بروح النسيج',pack:'علبة كرتون مطفي بغطا، من غير شباك، وكارت قصة الموديل',loom:'جاكار بلحمة شنيل (يتأكد إن المقاول بيشتغل شنيل)',ref:'Yves Delorme (أوراق)، John Lewis (بوتانيكال)، Chakra (طبيعي)',
 tile:(c,k)=>{let o=`<rect width="40" height="40" fill="url(#wv_${k})"/>`;for(const[x,y,a]of [[11,12,-18],[31,32,24],[-9,32,24],[49,32,24],[31,-8,24],[11,52,-18]])o+=`<g transform="translate(${x} ${y}) rotate(${a})"><g transform="translate(.35 .45)" opacity=".6">${figFill(21,c.sh)}</g>${figFill(21,c.hi)}<path d="${figVeins(21)}" stroke="${c.M}" stroke-width=".5" fill="none" opacity=".8"/></g>`;return o},tw:40,th:40,
 sheetSVG:(c,len)=>{seed=5;let s='';for(let x=40;x<len;x+=95){const y=40+rnd()*70,a=rnd()*80-40;s+=`<g transform="translate(${f(x+rnd()*30)} ${f(y)}) rotate(${f(a)})">${figLine(70,c.th,1.1,OFF)}<path d="${figVeins(70)}" fill="none" stroke="${c.mid}" stroke-width="1"/></g>`}return s},
 cushSVG:(c)=>`<g transform="translate(375 275) rotate(-12)">${figLine(300,c.th,2,OFF)}<path d="${figVeins(300)}" fill="none" stroke="${c.mid}" stroke-width="1.8"/></g>`,piping:true},
{id:'shash',name:'شاش البحر',spirit:'ساحلي مريح',story:'شاش مغسول مكرمش، مخطط بالملمس: شرايط شفافة خفيفة جنب شرايط أتقل. روح صيف وبيت على البحر.',
 constr:'دبل جوز (شاش بطبقتين) قطن، والخطوط من الملمس: شريط شاش خفيف جنب شريط مضلع أتقل، بالطول. مغسول بعد الصباغة عشان يتكرمش. لون واحد، بيتصبغ قطعة.',rep:'مستقيم 12 سم بالعرض (240 ÷ 12 = 20)',finish:'حرف مشرشر قصير 2 سم (وغرزة بطانية لما الماكينة توصل)',
 sheet:'ملاية أوف وايت، و3 خطوط ساتان بالعرض على القلبة (3 و8 و3 مم) بدرجتين من لون الكوفرتة',cush:'أوف وايت، و3 خطوط ساتان بالطول على الجنب اليمين بنفس الدرجتين',setType:'ملاية أوف وايت + خداديات مطرزة بروح النسيج',pack:'شنطة قطن (Drawstring) بلون الطقم، وتاج ورق (زي Bed Threads و IN BED)',loom:'جاكار أو دوبي بطبقتين خفاف',ref:'Zara Home (Muslin)، Bed Threads، Madame Coco Müslin',
 tile:(c,k)=>{let o=`<rect width="12" height="12" fill="${c.M}"/>`;for(const[x,w]of [[0,3],[5,1],[8,2.5]])o+=`<rect x="${x}" y="0" width="${w}" height="12" fill="${c.sh}" opacity=".6"/>`+Array.from({length:Math.round(w/.35)},(_,i)=>`<path d="M${f(x+.17+i*.35)} 0V12" stroke="${c.hi}" stroke-width=".14" opacity=".8"/>`).join('');
  for(let y=.6;y<12;y+=1.2)o+=`<path d="M0 ${f(y)}q1.5 -.45 3 0t3 0t3 0t3 0" fill="none" stroke="${c.hi}" stroke-width=".22" opacity=".8"/><path d="M0 ${f(y+.25)}q1.5 -.45 3 0t3 0t3 0t3 0" fill="none" stroke="${c.sh}" stroke-width=".15" opacity=".5"/>`;return o},tw:12,th:12,
 sheetSVG:(c,len)=>`<rect y="60" width="${len}" height="3" fill="${c.mid}"/><rect y="70" width="${len}" height="8" fill="${c.th}"/><rect y="85" width="${len}" height="3" fill="${c.mid}"/>`,
 cushSVG:(c)=>`<rect x="600" y="0" width="3" height="550" fill="${c.mid}"/><rect x="612" y="0" width="8" height="550" fill="${c.th}"/><rect x="629" y="0" width="3" height="550" fill="${c.mid}"/>`},
{id:'risha',name:'ريشة',spirit:'هادي فني',story:'ريش متناثر بخيط تخين ملموس، كأنه مرسوم بالقلم على القماش. روح هادية فيها فن.',
 constr:'لانسيه: لحمة إضافية قطن «سلب» (Slub) تخينة بتطفو على الوش في الريشة بس، وبتتقص من الضهر. الأرضية سادة مطفية. لون في لون، وبيتصبغ قطعة.',rep:'نص نقلة 48 × 48 سم (240 ÷ 48 = 5)، والريشة 24 سم',finish:'4 شرابات (Tassels) في الأركان، والحرف سادة مخيط',
 sheet:'ملاية أوف وايت، و3 ريشات طايرة في نص القلبة (مكان واحد، مش شريط)',cush:'أوف وايت، ريشة واحدة مايلة 30 سم',setType:'ملاية أوف وايت + خداديات مطرزة بروح النسيج',pack:'شنطة كتان (Drawstring) وتاج ورق معاد تدويره (الخط الأعلى والتصدير)',loom:'جاكار (لحمة إضافية)',ref:'Anthropologie، H&M Home (ريش وفروع بخط)، Zara Home',
 tile:(c,k)=>{let o=`<rect width="48" height="48" fill="url(#wv_${k})"/>`;const F=feather(24);for(const[x,y,a]of [[14,34,30],[38,10,-25],[38,58,-25],[-10,10,-25],[62,34,30],[14,-14,30]])o+=`<g transform="translate(${x} ${y}) rotate(${a})">${R(F.spine,c,.45)}<path d="${F.barbs}" fill="none" stroke="${c.sh}" stroke-width=".4" transform="translate(.14 .16)" opacity=".8"/><path d="${F.barbs}" fill="none" stroke="${c.hi}" stroke-width=".4"/></g>`;return o},tw:48,th:48,
 sheetSVG:(c,len)=>{const F=feather(95);let s='';for(const[x,a]of [[len/2-110,-60],[len/2,-75],[len/2+110,-55]])s+=`<g transform="translate(${x} 130) rotate(${a})"><path d="${F.spine}" fill="none" stroke="${c.th}" stroke-width="1.6"/><path d="${F.barbs}" fill="none" stroke="${c.mid}" stroke-width=".9"/></g>`;return s},
 cushSVG:(c)=>{const F=feather(300);return `<g transform="translate(250 430) rotate(55)"><path d="${F.spine}" fill="none" stroke="${c.th}" stroke-width="2.6"/><path d="${F.barbs}" fill="none" stroke="${c.mid}" stroke-width="1.5"/></g>`},tassel:true}
];

const DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${K.map(k=>weave('wv_'+k,CW[k].M,CW[k].tx)+D.map(d=>`<pattern id="p_${d.id}_${k}" width="${d.tw}" height="${d.th}" patternUnits="userSpaceOnUse">${d.tile(CW[k],k)}</pattern>`).join('')).join('')}${weave('wvOff',OFF,mix(OFF,'#B5A996',.12),.6)}</defs></svg>`;
const swatch=(d,k)=>`<svg viewBox="0 0 80 80" role="img" aria-label="${esc(d.name)} ${CW[k].n}"><rect width="80" height="80" fill="url(#p_${d.id}_${k})"/></svg>`;
const sheet=(d,k)=>{const c=CW[k],bg=d.printed?c.dit:OFF;return `<svg viewBox="0 0 600 260" role="img" aria-label="قلبة الملاية"><rect width="600" height="260" fill="${d.printed?bg:'url(#wvOff)'}"/><path d="M0 22H600" stroke="#0002" stroke-width="1"/>${d.sheetSVG(c,600)}<rect y="252" width="600" height="8" fill="#0000000f"/></svg>`};
const cushion=(d,k)=>{const c=CW[k];const ruf=d.cushRuffle?`<rect x="-30" y="-30" width="810" height="610" rx="18" fill="${OFF}" stroke="#0001" stroke-width="2" stroke-dasharray="7 5"/>`:'';const pip=d.piping?'':'';
 const tas=d.tassel?'':'';return `<svg viewBox="-40 -40 830 630" role="img" aria-label="الخدادية">${ruf}<rect width="750" height="550" rx="${d.id==='khaleya'?0:10}" fill="url(#wvOff)" stroke="#0002" stroke-width="2"/>${d.cushSVG(c)}</svg>`};
const edge=(d,k)=>{const c=CW[k];if(d.ruffle)return`<path d="M0 78${Array.from({length:20},(_,i)=>`q2 3 4 0`).join('')}" fill="none" stroke="${c.sh}" stroke-width="1.4"/>`;return''};

module.exports={D,CW,K,OFF,DEFS,swatch,sheet,cushion,mix,esc,f,feather,figLine,figFill,figVeins,rose,leaf};
if(require.main===module)(async()=>{
 const cards=D.map((d,i)=>`<article class="card" id="${d.id}">
  <header><span class="n">${i+1}</span><div><h2>${esc(d.name)}</h2><p class="sp">${esc(d.spirit)}</p></div></header>
  <div class="vis">${K.map(k=>`<div class="cw" data-k="${k}"${k==='OW'?'':' hidden'}><figure class="sw">${swatch(d,k)}<figcaption>الكوفرتة: 80 × 80 سم</figcaption></figure>
   <div class="set"><figure>${sheet(d,k)}<figcaption>${d.printed?'الملاية المطبوعة':'قلبة الملاية'}</figcaption></figure><figure>${cushion(d,k)}<figcaption>الخدادية 75 × 55</figcaption></figure></div></div>`).join('')}</div>
  <p class="story">${esc(d.story)}</p>
  <dl><dt>التركيب</dt><dd>${esc(d.constr)}</dd><dt>التكرار</dt><dd>${esc(d.rep)}</dd><dt>التشطيب</dt><dd>${esc(d.finish)}</dd>
  <dt>الطقم</dt><dd><b>${esc(d.setType)}.</b> الملاية: ${esc(d.sheet)}. الخدادية: ${esc(d.cush)}.</dd><dt>التغليف</dt><dd>${esc(d.pack)}</dd><dt>النول</dt><dd>${esc(d.loom)}</dd><dt>زي</dt><dd dir="ltr" style="text-align:right">${esc(d.ref)}</dd></dl></article>`).join('');
 const rows=[['الموضوع',...D.map(d=>d.spirit)],['التركيب',...D.map(d=>d.constr.split(':')[0].split('،')[0])],['التشطيب',...D.map(d=>d.finish.split('(')[0].split('،')[0])],['الملاية',...D.map(d=>d.printed?'مطبوعة':'أوف وايت مطرزة')],['التغليف',...D.map(d=>d.pack.split('،')[0].split('(')[0])]];
 const page=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>كولكشن الكوفرتات الجاية</title>
<meta name="claude:search" content="لوحة كولكشن كوفرتات نسيج جاكار جديدة: خمس اتجاهات كل واحد بروح مختلفة، ورد جوري وخلية وورق التين وشاش البحر وريشة. لكل اتجاه رسم الكوفرتة وقلبة الملاية والخدادية بخمس ألوان، والتركيب والتشطيب والتغليف، وجدول مقارنة. لوحة اتجاهات تصميم مفروشات.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;700&display=swap" rel="stylesheet">
<style>:root{--ink:#2b2722;--mute:#6b6257;--line:#e1d9cc;--bg:#faf8f4}*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}body{margin:0;background:var(--bg);color:var(--ink);font-family:'Readex Pro',system-ui,sans-serif;line-height:1.75}
main{max-width:1180px;margin:auto;padding:28px 18px 60px}h1{font-size:clamp(28px,5vw,42px);margin:0;line-height:1.15}.lead{color:var(--mute);max-width:66ch;margin:8px 0 18px}
.bar{position:sticky;top:0;z-index:2;background:var(--bg);padding:10px 0;border-bottom:1px solid var(--line);margin-bottom:18px}
.tabs{display:flex;flex-wrap:wrap;gap:8px}.tabs button{font:inherit;display:flex;align-items:center;gap:8px;padding:8px 14px;border:1px solid var(--line);background:#fff;border-radius:999px;cursor:pointer;min-height:44px;color:var(--ink)}.tabs button[aria-pressed="true"]{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}.dot{width:18px;height:18px;border-radius:50%;border:1px solid #0002}
.card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px;margin:0 0 22px}.card header{display:flex;gap:12px;align-items:center;margin-bottom:12px}.n{width:38px;height:38px;border-radius:50%;background:var(--ink);color:#fff;display:grid;place-items:center;font-weight:700;flex:none}
h2{margin:0;font-size:24px;line-height:1.2}.sp{margin:0;color:var(--mute)}
.cw{display:grid;grid-template-columns:1fr 1.25fr;gap:14px}.set{display:grid;gap:10px}figure{margin:0}figure svg{width:100%;height:auto;display:block;border-radius:8px}figcaption{font-size:13px;color:var(--mute);margin-top:4px}
.story{font-size:17px;margin:14px 0 8px}dl{display:grid;grid-template-columns:88px 1fr;gap:6px 12px;margin:0;font-size:15px}dt{color:var(--mute)}dd{margin:0}
table{border-collapse:collapse;width:100%;background:#fff;font-size:14px}td,th{border:1px solid var(--line);padding:8px 10px;text-align:start;vertical-align:top}th{background:#f3efe8;font-weight:500}.scroll{overflow-x:auto}
.note{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px 18px;margin:18px 0}.note h2{font-size:19px;margin-bottom:6px}
@media(max-width:720px){.cw{grid-template-columns:1fr}dl{grid-template-columns:70px 1fr}}</style></head><body>${DEFS}<main>
<h1>كولكشن الكوفرتات الجاية</h1><p class="lead">5 موديلات، وكل واحد بروح مختلفة عن التاني في 5 حاجات: الموضوع، وتركيب النسيج، والتشطيب، وطريقة الطقم، والتغليف. براويز بيفضل زي ما هو. والأفكار متبنية على مراجعة الماركات العالمية والتركي (<span dir="ltr">research/reports/2026-12-11-global-brands.md</span>).</p>
<div class="bar"><div class="tabs" role="group" aria-label="اللون">${K.map(k=>`<button type="button" data-k="${k}" aria-pressed="${k==='OW'}"><span class="dot" style="background:${CW[k].M}"></span>${CW[k].n}</button>`).join('')}</div></div>
${cards}
<h2 style="margin:28px 0 10px">الفرق بين الخمسة</h2><div class="scroll"><table><thead><tr><th></th>${D.map(d=>`<th>${esc(d.name)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><th>${r[0]}</th>${r.slice(1).map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
<div class="note"><h2>اللي اتعلمناه من الماركات</h2><ul style="margin:0">
<li>كل ماركة كبيرة عندها ورد في موديل أو اتنين بس، والباقي أوراق وملمس وهندسي. والموديل اللي ملمس بس (زي Juliet و Perla) هو اللي بيبيع كمية.</li>
<li>الورد في النسيج دايمًا لون في لون أو لونين بس. والورد الملون الكتير بيبقى طباعة.</li>
<li>التشطيب لوحده بيفرّق الروح: حاشية سادة، وفستون، وفلانش، وكوردون، وشرابات.</li>
<li>كل موديل ليه اسم وجملة قصة على الكارت، والأتراك بيكتبوا اسم التقنية في اسم المنتج (Jakar، Nakışlı، Müslin).</li>
<li>التغليف: الجهاز التركي بيحب العلبة («Kutulu»)، والماركات الغربية بتتحول لشنط قطن وكتان، والخط الأساسي شنطة PVC بسوستة.</li></ul></div>
<div class="note"><h2>محتاج يتأكد</h2><ul style="margin:0"><li>المقاول: بيشتغل شنيل (ورق التين) ولحمة إضافية لانسيه (ريشة)؟</li><li>الملاية المطبوعة لخلية: لون الموف الغامق مش موجود في «جنينة صغيرة»، فمحتاج لون أرضية جديد (مبدئي <span dir="ltr">#D8CFD4</span>) من المطبعة.</li><li>فستون الخدادية: الساتان على الـ Feiya وبعدين القص يتجرب على عينة.</li></ul></div>
</main><script>{document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.k;document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-pressed',x===b));document.querySelectorAll('.cw').forEach(v=>v.hidden=v.dataset.k!==k)}))}</script></body></html>`;
 fs.writeFileSync(OUT+'index.html',page);
 // صورة اللوحة للشات
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1100,height:900},deviceScaleFactor:1});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+OUT+'index.html');await p.waitForTimeout(1500);
 await p.screenshot({path:'/tmp/claude-0/s/692673877142/scratchpad/c5full.png',fullPage:true});
 // كارتة: كل موديل بالخمس ألوان
 const grid=`<!DOCTYPE html><html><body style="margin:0;background:#fff;font-family:sans-serif">${DEFS}<div style="display:grid;grid-template-columns:repeat(5,300px);gap:8px;padding:8px">${D.map(d=>K.map(k=>`<div>${swatch(d,k).replace('<svg','<svg width="300" height="300"')}</div>`).join('')).join('')}</div></body></html>`;
 fs.writeFileSync(TMP,grid);await p.goto('file://'+TMP);await p.setViewportSize({width:1548,height:1548});await p.waitForTimeout(800);
 await p.screenshot({path:OUT+'colour-grid.png',clip:{x:0,y:0,width:1548,height:1548}});
 console.log('errors',errs);await b.close();
})();
