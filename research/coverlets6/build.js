// 6 أفكار جديدة بعيدة عن بعض (طلب أحمد 2026-12-12): حاجات 3 لون وحاجات 2 لون، ومرجعيات مختلفة،
// وطرق طقم مختلفة: ملاية مطبوعة + خداديات أوف وايت مطرزة، ملاية وخداديات أوف وايت مطرزين، الطقم كله مطبوع، ملاية ملونة سادة.
// ممنوع: كرانيش، ونفس العيلات المرفوضة في feedback.md، وتكرار براويز والخمسة اللي في coverlets5.
// التشغيل: node research/coverlets6/build.js → index.html + board.png + cards/<n>.png
const {chromium}=require('playwright');const fs=require('fs');
const OUT='/home/user/portfolio/research/coverlets6/';
const CW={OW:{n:'أوف وايت',L:'#F8F5EF',M:'#E4DCCD',D:'#B5A996'},CF:{n:'كافيه',L:'#EFE7DC',M:'#A78C74',D:'#6B5646'},GR:{n:'رصاصي',L:'#EDECE8',M:'#A2A3A0',D:'#5B5E5E'},MV:{n:'موف غامق',L:'#EDE8EB',M:'#857680',D:'#54484F'},KS:{n:'كشمير',L:'#F6EFE8',M:'#D6C2B2',D:'#9A8273'}};
const K=Object.keys(CW),OFF='#F8F5EF';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
// أوف وايت في التصاميم اللي لونين: الأرضية لازم تبقى أغمق شوية عشان النقشة تبان (M = بيج فاتح)

// ---------- موتيفات ----------
const flower5=(x,y,r,f,cc)=>{let s='';for(let i=0;i<5;i++){const a=i*72*Math.PI/180;s+=`<ellipse cx="${x+Math.sin(a)*r*.62}" cy="${y-Math.cos(a)*r*.62}" rx="${r*.42}" ry="${r*.42}" fill="${f}"/>`}return s+`<circle cx="${x}" cy="${y}" r="${r*.3}" fill="${cc}"/>`};
const pom=(x,y,s,f,st,rot=0)=>`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 -46 C-4 -60 -14 -62 -16 -54 L-8 -50 L-12 -62 L-2 -54 L0 -66 L2 -54 L12 -62 L8 -50 L16 -54 C14 -62 4 -60 0 -46Z" fill="${f}"/><path d="M0 -48C34 -48 50 -20 46 8C42 40 20 56 0 56C-20 56 -42 40 -46 8C-50 -20 -34 -48 0 -48Z" fill="${f}"/><path d="M-22 -10C-26 10 -18 30 0 38" fill="none" stroke="${st}" stroke-width="3" stroke-linecap="round" opacity=".55"/></g>`;
const lf=(x,y,l,rot,f)=>`<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 0C${l*.3} ${-l*.28} ${l*.75} ${-l*.22} ${l} 0C${l*.75} ${l*.22} ${l*.3} ${l*.28} 0 0Z" fill="${f}"/>`;
const branch=(c1,c2)=>`<path d="M20 330C90 300 120 230 200 210S330 120 390 60" fill="none" stroke="${c1}" stroke-width="7" stroke-linecap="round"/>${lf(70,312,60,-60,c1)+lf(120,262,60,30,c1)+lf(150,236,58,-80,c1)+lf(250,182,62,20,c1)+lf(300,150,60,-95,c1)+lf(345,104,58,10,c1)}${pom(205,215,1.25,c1,c2,-8)+pom(330,120,.85,c1,c2,12)+pom(80,312,.7,c1,c2,-20)}`;
const pebble=(x,y,r,rot,f,o)=>`<path transform="translate(${x} ${y}) rotate(${rot})" d="M${-r} 0C${-r} ${-r*.75} ${-r*.35} ${-r*.9} ${r*.2} ${-r*.8}S${r*1.1} ${-r*.2} ${r} ${r*.25}S${r*.2} ${r*.85} ${-r*.3} ${r*.75}S${-r} ${r*.45} ${-r} 0Z" fill="${f}" ${o||''}/>`;
const felucca=(x,y,s,f)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${f}"><path d="M-40 20H40L30 32H-30Z"/><path d="M-2 18L-2 -50L-4 -50L-4 18Z"/><path d="M0 -56L36 14H0Z"/><path d="M-6 -40L-30 12H-6Z" opacity=".75"/><path d="M-60 40C-40 34 -20 46 0 40S40 34 60 40" fill="none" stroke="${f}" stroke-width="3"/></g>`;
const palm=(x,y,s,f)=>{let g=`<g transform="translate(${x} ${y}) scale(${s})" fill="${f}"><path d="M-3 60C-2 30 2 0 0 -30L4 -30C6 0 3 30 4 60Z"/>`;for(const a of [-150,-115,-75,-40,-10,20])g+=`<path transform="rotate(${a} 2 -32)" d="M2 -32C14 -40 34 -40 46 -30C32 -34 16 -32 2 -30Z"/>`;return g+'</g>'};
const bird=(x,y,s,f)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${f}"><path d="M-20 4C-10 -10 10 -12 22 -4L32 -8L26 2C20 12 0 16 -14 10L-28 14L-20 4Z"/><path d="M-4 -2C2 -16 12 -22 18 -20C10 -12 6 -6 2 0Z" opacity=".7"/></g>`;

// فرع ياسمين طويل ماشي على خط أفقي (بيتلف بـ transform للجناب)
const jas=(x,y,r,f,cc)=>{let s='';for(let i=0;i<5;i++){const a=i*72;s+=`<ellipse transform="rotate(${a} ${x} ${y})" cx="${x}" cy="${y-r*.6}" rx="${r*.26}" ry="${r*.6}" fill="${f}"/>`}return s+`<circle cx="${x}" cy="${y}" r="${r*.18}" fill="${cc}"/>`};
const vine=(len,f,cc,lc)=>{let s=`<path d="M0 0${Array.from({length:Math.ceil(len/80)},(_,i)=>`C${i*80+20} -16 ${i*80+60} 16 ${i*80+80} 0`).join('').replace(/C/g,' C')}" fill="none" stroke="${f}" stroke-width="3"/>`;
 for(let x=0;x<len;x+=80){const up=(x/80)%2?1:-1;s+=lf(x+30,0,22,up*-55,lc)+lf(x+52,0,18,up*-125,lc)+`<path d="M${x+40} 0q6 ${up*-10} 2 ${up*-20}" stroke="${f}" stroke-width="2" fill="none"/>`+jas(x+42,up*-24,10,f,cc)+lf(x+8,0,16,up*60,lc)+`<path d="M${x+14} 0q-4 ${up*10} 0 ${up*18}" stroke="${f}" stroke-width="2" fill="none"/>`+jas(x+14,up*22,7,f,cc)+`<circle cx="${x+64}" cy="${up*10}" r="3" fill="${f}"/><circle cx="${x+70}" cy="${up*14}" r="2.4" fill="${f}"/>`}return s};

// زهور برية: سيقان طويلة من تحت لفوق، ورؤوس مختلفة
const head=(t,x,y,k,hc,sc,bg)=>{if(t===0){let g='';for(let i=0;i<12;i++){const a=i*30*Math.PI/180;g+=`<path d="M${x} ${y}L${x+Math.sin(a)*14*k} ${y-Math.cos(a)*14*k}" stroke="${sc}" stroke-width="${1.2*k}"/><circle cx="${x+Math.sin(a)*15*k}" cy="${y-Math.cos(a)*15*k}" r="${3*k}" fill="${hc}"/>`}return g+`<circle cx="${x}" cy="${y}" r="${4*k}" fill="${hc}"/>`}
 if(t===1)return `<path d="M${x} ${y+4*k}C${x-12*k} ${y} ${x-10*k} ${y-16*k} ${x-6*k} ${y-20*k}L${x-2*k} ${y-12*k}L${x} ${y-22*k}L${x+2*k} ${y-12*k}L${x+6*k} ${y-20*k}C${x+10*k} ${y-16*k} ${x+12*k} ${y} ${x} ${y+4*k}Z" fill="${hc}"/>`;
 if(t===2){let g='';for(let i=0;i<8;i++){const a=i*45;g+=`<ellipse transform="rotate(${a} ${x} ${y})" cx="${x}" cy="${y-8*k}" rx="${3*k}" ry="${7*k}" fill="${hc}"/>`}return g+`<circle cx="${x}" cy="${y}" r="${3.5*k}" fill="${sc}"/>`}
 let g='';for(let i=0;i<5;i++)g+=`<ellipse cx="${x+(i%2?4:-4)*k}" cy="${y-i*7*k}" rx="${3.4*k}" ry="${4.2*k}" fill="${hc}"/>`;return g};
const stem=(x,base,h,bend,t,k,sc,hc,bg)=>{const tx=x+bend,ty=base-h;let s=`<path d="M${x} ${base}C${x} ${base-h*.4} ${tx-bend*.2} ${ty+h*.3} ${tx} ${ty}" fill="none" stroke="${sc}" stroke-width="${2*k}"/>`;
 const ly=base-h*.35,lx=x+bend*.15;s+=lf(lx,ly,26*k,bend>0?-70:-110,sc)+lf(x+bend*.3,base-h*.55,20*k,bend>0?-30:-150,sc);return s+head(t,tx,ty,k,hc,sc,bg)};
const meadow=(c,w,h,k,sc,hc,bg,full)=>{let s=full?`<rect width="${w}" height="${h}" fill="${bg}"/>`:'';if(full){for(let y=10;y<h*.32;y+=16)for(let x=8+(y/16%2)*8;x<w;x+=16)s+=`<circle cx="${x}" cy="${y}" r="1.6" fill="${sc}" opacity=".8"/>`;s+=`<rect y="${h-14}" width="${w}" height="3" fill="${sc}"/>`}
 const base=full?h-16:h-4;const S=[[18,.62,10,0],[46,.78,-8,1],[70,.55,14,2],[98,.86,6,3],[122,.66,-12,0],[150,.5,8,1],[176,.8,-6,2],[200,.6,12,3],[228,.72,-10,0],[256,.84,6,1],[280,.56,-8,2],[306,.7,10,3],[332,.82,-6,0],[358,.6,8,1],[382,.74,-10,2]];
 for(const [x,f,b,t] of S)s+=stem(x*w/400,base,f*(full?h*.66:h*.9)/(full?1:1),b*k,t,k,sc,hc,bg);return s};
const meadowFew=(c)=>stem(70,158,110,10,0,1.1,c.M,c.D,OFF)+stem(110,158,128,-6,1,1.1,c.M,c.D,OFF)+stem(150,158,96,12,2,1.1,c.M,c.D,OFF);
const pat=(id,w,h,body,bg)=>`<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${bg?`<rect width="${w}" height="${h}" fill="${bg}"/>`:''}${body}</pattern>`;
const weave=(id,col)=>pat(id,4,4,`<rect width="2" height="2" fill="${col}" opacity=".18"/><rect x="2" y="2" width="2" height="2" fill="${col}" opacity=".18"/>`);

// ---------- الأفكار ----------
const D=[
{id:'karoh',name:'كاروه المحلة',colours:3,world:'نسيج تراثي: قمصان المحلة وبطاطين الصوف الويلزي والاسكتلندي',
 spirit:'دافي وكلاسيكي ومن غير ورد خالص. ده الموديل اللي بيبان «نسيج» من أول نظرة، لأن الكاروه نفسه هو تركيب النسيج.',
 constr:'3 ألوان خيوط متصبغة (L و M و D) في السدا واللحمة. تركيب سادة وتويل بالتبادل، على دوبي من غير جاكار. سهل وأرخص من الجاكار.',
 rep:'كاروه 8 × 8 سم (2400 ÷ 80 = 30)',finish:'حاشية 2 سم بخياطة، وبيبينج 1 سم باللون الغامق',
 setType:'ملاية مطبوعة + خداديات أوف وايت مطرزة',
 sheet:'ملاية مطبوعة ورد صغير بخمس بتلات بألوان الكاروه التلاتة على أرضية أوف وايت',
 cush:'أوف وايت، وردة صغيرة من الطباعة في الركن، وخطين تطريز في الحرف التحتاني بنفس ترتيب خطوط الكاروه',
 pack:'علبة كرتون بغطا عليها شريط كاروه من نفس القماش ملفوف زي الحزام',
 prod:'أسهل حاجة على المقاول: ما محتاجش جاكار. المطلوب بس تأكيد إن الخيوط المتصبغة بالتلات ألوان متاحة.',
 tile:(c)=>{let s=`<rect width="400" height="400" fill="${c.M}"/>`;for(let i=0;i<5;i++){const o=i*80;s+=`<rect x="${o+24}" y="0" width="30" height="400" fill="${c.D}" opacity=".55"/><rect y="${o+24}" x="0" width="400" height="30" fill="${c.D}" opacity=".55"/><rect x="${o+64}" y="0" width="4" height="400" fill="${c.L}" opacity=".9"/><rect x="${o+72}" y="0" width="4" height="400" fill="${c.L}" opacity=".9"/><rect y="${o+64}" x="0" width="400" height="4" fill="${c.L}" opacity=".9"/><rect y="${o+72}" x="0" width="400" height="4" fill="${c.L}" opacity=".9"/>`}return s},
 sheetSVG:(c)=>{let s=`<rect width="400" height="130" fill="${OFF}"/>`;for(let y=14;y<130;y+=28)for(let x=(y/28%2)*18+10;x<400;x+=36)s+=flower5(x,y,6,(x+y)%3?c.M:c.D,c.L)+lf(x+6,y+6,9,40,c.D);return s},
 cushSVG:(c)=>flower5(180,40,10,c.M,c.D)+lf(190,50,14,40,c.D)+`<rect x="20" y="132" width="180" height="5" fill="${c.D}"/><rect x="20" y="142" width="180" height="2" fill="${c.M}"/>`},

{id:'rumman',name:'رمّان',colours:2,world:'المنسوجات القبطية والعثمانية القديمة: الرمانة رمز الخير والبركة',
 spirit:'ورد وفاكهة بحجم كبير وبلونين صريحين. فخم وشرقي من غير ما يبقى مشربية ولا ميداليات.',
 constr:'دبل كلوث جاكار بلونين، وهو اللي المقاول بيشتغله: النقشة بخيط فاتح (L) والأرضية بلون الطقم (M). الكوفرتة بتتقلب على الوش التاني بالعكس.',
 rep:'فرع رمان كبير، نص نقلة 60 × 60 سم (2400 ÷ 600 = 4)',finish:'حاشية سادة 6 سم بلون الأرضية، بخياطة مزدوجة',
 setType:'ملاية أوف وايت + خداديات أوف وايت، الاتنين مطرزين بروح النسيج',
 sheet:'ملاية أوف وايت، وعلى القلبة فرع رمان مطرز متصل بلونين النسيج (الرمانة ساتان، والورق خطوط)',
 cush:'أوف وايت، ورمانة واحدة كبيرة مع ورقتين في النص بلونين النسيج',
 pack:'علبة كرتون صلبة بلون الطقم، وعليها رمانة مطبوعة بالذهبي المطفي، وشريطة قطن',
 prod:'النسيج دبل كلوث عادي. التطريز فيه مساحات ساتان صغيرة في الرمانة بس، والورق خطوط. كل ده في حدود 8 إبر.',
 tile:(c)=>`<rect width="400" height="400" fill="${c.M}"/><g transform="translate(0 0)">${branch(c.L,c.M)}</g>`,
 sheetSVG:(c)=>{let s=`<rect width="400" height="130" fill="${OFF}"/><path d="M0 70C40 50 60 90 100 70S160 50 200 70S260 90 300 70S360 50 400 70" fill="none" stroke="${c.M}" stroke-width="2"/>`;for(let x=50;x<400;x+=100)s+=pom(x,64,.32,c.D,OFF,0)+lf(x+18,74,20,30,c.M)+lf(x-18,60,20,200,c.M);return s},
 cushSVG:(c)=>pom(110,82,.75,c.D,OFF,-6)+lf(140,52,34,-40,c.M)+lf(78,54,34,220,c.M)},

{id:'hasa',name:'حصى النيل',colours:3,world:'مودرن أورجانيك: أشكال حصى حرة بروح الديزاين الإسكندنافي وفن منتصف القرن',
 spirit:'مودرن وشبابي ومن غير أي زخرفة تقليدية: أشكال حرة بتلات ألوان. الطقم كله لغة واحدة.',
 constr:'جاكار بتلات لحمات (أرضية M، حصى L، وحصى D). ممكن كمان دبل كلوث، واللون التالت يتعمل بلحمة زيادة في الحصى الغامق بس. محتاج تأكيد من المقاول.',
 rep:'48 × 48 سم (2400 ÷ 480 = 5)',finish:'أركان مدورة، وبرواز ببيه (بايس) 1.5 سم باللون الغامق',
 setType:'الطقم كله مطبوع (ملاية + خداديات) + كوفرتة نسيج',
 sheet:'ملاية مطبوعة حصى صغير مبعتر بالتلات ألوان على أرضية L',
 cush:'خداديات مطبوعة حصى كبير بنفس الألوان، وبيبينج باللون الغامق',
 pack:'شنطة قطن مطبوعة بالحصى بسوستة، تنفع بعد كده شنطة تخزين',
 prod:'الطباعة بره (الملاية والخداديات). ما فيش تطريز خالص، فده أوفر طقم في الشغل. أصعب حاجة فيه الكوفرتة بالتلات ألوان.',
 tile:(c)=>{let s=`<rect width="400" height="400" fill="${c.M}"/>`;const P=[[60,70,46,10,'L'],[200,50,30,60,'D'],[330,90,52,-20,'L'],[110,200,34,40,'D'],[250,190,58,15,'L'],[370,250,28,80,'D'],[60,320,52,-30,'L'],[190,330,30,0,'D'],[320,350,44,25,'L']];for(const [x,y,r,a,k] of P)s+=pebble(x,y,r,a,c[k]);return s},
 sheetSVG:(c)=>{let s=`<rect width="400" height="130" fill="${c.L}"/>`;let i=0;for(let y=16;y<130;y+=30)for(let x=(y/30%2)*20+12;x<400;x+=40){s+=pebble(x,y,9,i*37,i%2?c.D:c.M);i++}return s},
 cushSVG:(c)=>`<rect x="0" y="0" width="220" height="160" fill="${c.L}"/>`+pebble(60,50,30,10,c.M)+pebble(150,60,22,60,c.D)+pebble(110,120,34,-20,c.M)+pebble(190,130,18,40,c.D),
 cushBg:'L'},

{id:'farka',name:'فركة',colours:3,world:'فركة نقادة: النسيج اليدوي المصري من الصعيد، أحزمة خطوط وفيها نقط صغيرة منسوجة',
 spirit:'مصري أصيل وبألوان هادية: أحزمة عريضة وخطوط رفيعة، وصف حبوب صغيرة منسوجة. مختلف خالص عن الورد والهندسي.',
 constr:'3 ألوان: الأرضية M، وأحزمة L، وخطوط وحبوب D. الأحزمة بتتعمل بتغيير لون اللحمة، والحبوب بلحمة زيادة صغيرة (pick-up). دوبي أو جاكار بسيط.',
 rep:'تكرار الأحزمة 20 سم (2400 ÷ 200 = 12)',finish:'شراشيب معقودة قصيرة 6 سم على العرض بس، زي الفركة الأصلية',
 setType:'ملاية أوف وايت + خداديات أوف وايت، الاتنين مطرزين بروح النسيج',
 sheet:'ملاية أوف وايت، وعلى القلبة شريط مطرز بنفس ترتيب الحزام: خطين وبينهم صف حبوب',
 cush:'أوف وايت، وحزام مطرز طولي على جنب الخدادية بنفس الترتيب',
 pack:'شنطة منسوجة يدوي صغيرة من نفس الخيوط، وعليها كارت عن الفركة وأصلها',
 prod:'التطريز خطوط وحبوب ساتان صغيرة، يعني سهل وأقل غرز. لازم نسأل المقاول عن اللحمة الزيادة في الحبوب.',
 tile:(c)=>{let s=`<rect width="400" height="400" fill="${c.M}"/>`;for(let y=0;y<400;y+=200){s+=`<rect y="${y+40}" width="400" height="70" fill="${c.L}"/><rect y="${y+52}" width="400" height="4" fill="${c.D}"/><rect y="${y+94}" width="400" height="4" fill="${c.D}"/><rect y="${y+130}" width="400" height="3" fill="${c.D}"/><rect y="${y+140}" width="400" height="3" fill="${c.L}"/><rect y="${y+150}" width="400" height="3" fill="${c.D}"/>`;for(let x=10;x<400;x+=20)s+=`<rect x="${x}" y="${y+70}" width="8" height="8" fill="${c.D}"/>`;for(let x=20;x<400;x+=40)s+=`<rect x="${x}" y="${y+170}" width="5" height="5" fill="${c.L}"/>`}return s},
 sheetSVG:(c)=>{let s=`<rect width="400" height="130" fill="${OFF}"/><rect y="50" width="400" height="3" fill="${c.D}"/><rect y="82" width="400" height="3" fill="${c.D}"/>`;for(let x=8;x<400;x+=16)s+=`<rect x="${x}" y="63" width="7" height="7" fill="${c.M}"/>`;return s},
 cushSVG:(c)=>{let s=`<rect x="166" y="0" width="3" height="160" fill="${c.D}"/><rect x="194" y="0" width="3" height="160" fill="${c.D}"/>`;for(let y=6;y<160;y+=14)s+=`<rect x="178" y="${y}" width="7" height="7" fill="${c.M}"/>`;return s}},

{id:'reef',name:'ريف',colours:2,world:'توال دو جوي الفرنسي بمناظر من الريف المصري: مراكب شراعي ونخل وعصافير',
 spirit:'حكاية ومناظر بدل الزخرفة. هادي ورومانسي، والملاية المطبوعة هي اللي بتحكي الحكاية.',
 constr:'دبل كلوث جاكار بلونين: مناظر صغيرة متفرقة (مركب، ونخلة، وعصفورة) بخيط L على أرضية M.',
 rep:'نص نقلة 48 × 48 سم (2400 ÷ 480 = 5)',finish:'حاشية 4 سم بلون فاتح (L) مركّبة على الحرف زي البرواز',
 setType:'ملاية مطبوعة + خداديات أوف وايت مطرزة',
 sheet:'ملاية مطبوعة توال: مناظر ريف كاملة بلون واحد غامق (D) على أوف وايت',
 cush:'أوف وايت، مركب شراعي مطرز خطوط بلون D وموجة صغيرة بلون M',
 pack:'علبة بشباك بيبان منه الملاية التوال، وكارت عليه حكاية المنظر',
 prod:'التوال طباعة بره بلون واحد، وده أرخص من الطباعة الملونة. التطريز خطوط بس.',
 tile:(c)=>`<rect width="400" height="400" fill="${c.M}"/>${felucca(90,90,1.1,c.L)+palm(300,80,1,c.L)+bird(200,200,1.2,c.L)+felucca(300,300,1.1,c.L)+palm(90,300,1,c.L)}`,
 sheetSVG:(c)=>`<rect width="400" height="130" fill="${OFF}"/>`+felucca(50,60,.55,c.D)+palm(120,55,.55,c.D)+bird(180,40,.6,c.D)+felucca(250,70,.5,c.D)+palm(320,58,.6,c.D)+bird(370,90,.5,c.D)+bird(90,105,.45,c.D)+palm(210,108,.4,c.D),
 cushSVG:(c)=>felucca(110,80,1,c.D).replace(/<path d="M-60 40[^>]*>/,'')+`<path d="M40 128C70 120 90 136 110 128S150 120 180 128" fill="none" stroke="${c.M}" stroke-width="3"/>`},

{id:'sashiko',name:'ساشيكو',colours:2,world:'الساشيكو الياباني: غرزة جري بيضا على قماش غامق، صلبان وخطوط متقطعة',
 spirit:'مينيمال وجرافيك: أرضية غامقة وخطوط متقطعة فاتحة. أول موديل بأرضية غامقة في الكولكشن.',
 constr:'دبل كلوث بلونين، أو لحمة زيادة قصيرة (طفو قصير) بتعمل شكل الغرزة المتقطعة. الأرضية D والخطوط L، يعني تباين عالي.',
 rep:'شبكة صلبان 10 × 10 سم (2400 ÷ 100 = 24)',finish:'برواز 5 سم بلون L مركّب بزوايا مشطوفة (ميتر)',
 setType:'ملاية سادة بلون الطقم + خداديات أوف وايت مطرزة',
 sheet:'ملاية سادة بلون M من غير تطريز، بتبرز الكوفرتة الغامقة والخداديات الفاتحة',
 cush:'أوف وايت، شبكة صلبان ساشيكو مطرزة غرزة جري بلون D على الخدادية كلها',
 pack:'لفة ورق كرافت بحزام قماش مكتوب عليه اسم الموديل',
 prod:'غرزة الجري أسهل حاجة على الفييا. الخدادية كلها مطرزة بس الغرز قليلة لأنها خطوط متقطعة.',
 tile:(c)=>{let s=`<rect width="400" height="400" fill="${c.D}"/>`;for(let y=0;y<400;y+=100)for(let x=0;x<400;x+=100){s+=`<path d="M${x+50} ${y+30}V${y+70}M${x+30} ${y+50}H${x+70}" stroke="${c.L}" stroke-width="5" stroke-linecap="round"/>`;for(let k=0;k<4;k++)s+=`<path d="M${x+5+k*24} ${y+2}h12M${x+5+k*24} ${y+98}h12" stroke="${c.L}" stroke-width="3" stroke-linecap="round" opacity=".85"/>`}return s},
 sheetSVG:(c)=>`<rect width="400" height="130" fill="${c.M}"/>`,
 cushSVG:(c)=>{let s='';for(let y=20;y<160;y+=34)for(let x=20;x<220;x+=34)s+=`<path d="M${x} ${y-8}V${y+8}M${x-8} ${y}H${x+8}" stroke="${c.D}" stroke-width="2" stroke-dasharray="4 3"/>`;return s}},
{id:'zahr',name:'زهر بري',colours:3,world:'زهور برية طويلة طالعة من تحت لفوق، زي المرجع اللي بعته أحمد (فروع طالعة من الكنار)',
 spirit:'غيط زهور برية طالع من رجل الكوفرتة لفوق: سيقان طويلة رفيعة، وكل ساق في آخرها زهرة مختلفة (كورة، أو برعم توليب، أو وردة صغيرة). وفوق الكوفرتة هادي.',
 constr:'جاكار بتلات ألوان: الأرضية M، والسيقان والورق بخيط L، ورؤوس الزهور بخيط D. ممكن دبل كلوث بلونين، واللون التالت يتعمل بلحمة زيادة في الرؤوس بس.',
 rep:'بالعرض تكرار 40 سم (2400 ÷ 400 = 6)، يعني نفس المجموعة بتتكرر 6 مرات. بالطول الزهور في أول 90 سم من رجل الكوفرتة وطالعة لفوق، والباقي أرضية فيها حبوب صغيرة',
 finish:'حاشية سادة 4 سم، وقبلها خط منسوج رفيع بلون السيقان كأنه الأرض اللي الزهور طالعة منها',
 setType:'ملاية أوف وايت + خداديات أوف وايت، الاتنين مطرزين بنفس الزهور',
 sheet:'ملاية أوف وايت، وعلى القلبة صف زهور صغيرة طالعة من حرف الملاية، طولها حوالي 10 سم، بتلات ألوان خيط',
 cush:'أوف وايت، و3 سيقان طويلة طالعة من الحرف التحتاني لحد تلتين الخدادية، زي المرجع',
 pack:'علبة بغطا، وعليها الزهور طالعة من تحت العلبة، وشريطة قطن',
 prod:'الزهور تصميم مكان ثابت في رجل الكوفرتة بس بيتكرر بالعرض، وده مقبول على الجاكار من غير ما نحتاج العرض كله. التطريز سيقان خطوط ورؤوس صغيرة، والتلات ألوان في حدود 8 إبر. اللون التالت في النسيج محتاج تأكيد من المقاول.',
 cap:'رجل الكوفرتة (حوالي 80 × 80 سم من تحت)، لون كافيه',
 tile:(c)=>meadow(c,400,400,1,c.L,c.D,c.M,true),
 sheetSVG:(c)=>`<rect width="400" height="130" fill="${OFF}"/>`+meadow(c,400,130,.42,c.M,c.D,OFF,false),
 cushSVG:(c)=>meadowFew(c)}
];

// ---------- رسم ----------
const swatch=(d,k,sz=400)=>{const c=CW[k];return `<svg viewBox="0 0 400 400" width="${sz}" height="${sz}"><defs>${weave('w'+d.id+k,'#000')}</defs>${d.tile(c)}<rect width="400" height="400" fill="url(#w${d.id+k})"/></svg>`};
const setSVG=(d,k)=>{const c=CW[k];const cb=d.cushBg?c[d.cushBg]:OFF;return `<svg viewBox="0 0 660 200" width="100%"><defs>${weave('s'+d.id+k,'#000')}</defs>
<g transform="translate(0 30)"><svg width="400" height="130" viewBox="0 0 400 130">${d.sheetSVG(c)}</svg><rect width="400" height="130" fill="none" stroke="#0002"/><text x="200" y="158" text-anchor="middle" font-size="15" fill="#6b6257">الملاية (القلبة)</text></g>
<g transform="translate(430 10)"><rect width="220" height="160" rx="8" fill="${cb}" stroke="#0002"/><svg width="220" height="160" viewBox="0 0 220 160">${d.cushSVG(c)}</svg><text x="110" y="182" text-anchor="middle" font-size="15" fill="#6b6257">الخدادية 75 × 55</text></g></svg>`};
const card=(d,i)=>`<section class="card" id="${d.id}"><div class="hd"><span class="num">${i+1}</span><h2>${esc(d.name)}</h2><span class="tag t${d.colours}">${d.colours} لون</span><span class="tag set">${esc(d.setType)}</span></div>
<p class="spirit">${esc(d.spirit)}</p><div class="world">المرجعية: ${esc(d.world)}</div>
<div class="grid"><div class="sw">${swatch(d,'CF')}<div class="cap">${esc(d.cap||'عينة 40 × 40 سم، لون كافيه')}</div><div class="chips">${K.map(k=>`<div>${swatch(d,k,64)}<span>${CW[k].n}</span></div>`).join('')}</div></div>
<div><div class="set">${setSVG(d,'CF')}</div><table>
<tr><th>النسيج</th><td>${esc(d.constr)}</td></tr><tr><th>التكرار</th><td>${esc(d.rep)}</td></tr><tr><th>التشطيب</th><td>${esc(d.finish)}</td></tr>
<tr><th>الملاية</th><td>${esc(d.sheet)}</td></tr><tr><th>الخداديات</th><td>${esc(d.cush)}</td></tr><tr><th>التغليف</th><td>${esc(d.pack)}</td></tr><tr><th>الإنتاج</th><td>${esc(d.prod)}</td></tr></table></div></div></section>`;
const css=`:root{--ink:#2b2722;--mute:#6b6257;--line:#e1d9cc;--bg:#faf8f4}*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font-family:'Readex Pro',system-ui,sans-serif;line-height:1.6}
main{max-width:1080px;margin:0 auto;padding:28px 18px 60px}h1{font-size:28px;margin:0 0 6px}.lead{color:var(--mute);margin:0 0 18px}
.sum{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line);border-radius:10px;margin-bottom:22px;font-size:14px}.sum th,.sum td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:start}.sum th{background:#f3eee6}
.card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px;margin:0 0 18px}.hd{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.hd h2{margin:0;font-size:22px}
.num{width:30px;height:30px;border-radius:50%;background:var(--ink);color:#fff;display:grid;place-items:center;font-weight:700}.tag{font-size:12.5px;padding:3px 10px;border-radius:20px;background:#f3eee6}.t3{background:#e9dcc9}.t2{background:#dfe5e0}
.spirit{margin:8px 0 2px}.world{color:var(--mute);font-size:13.5px;margin-bottom:12px}.grid{display:grid;grid-template-columns:340px 1fr;gap:18px}.sw svg{width:100%;height:auto;border-radius:8px;display:block}
.cap{font-size:12.5px;color:var(--mute);margin:4px 0 8px}.chips{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.chips div{text-align:center;font-size:11px;color:var(--mute)}.chips svg{width:100%;height:auto;border-radius:5px}
.set{background:#f6f2ec;border-radius:10px;padding:10px;margin-bottom:10px}table{width:100%;border-collapse:collapse;font-size:13.5px}th{width:78px;color:var(--mute);font-weight:500;vertical-align:top;padding:5px 0;text-align:start}td{padding:5px 0;border-bottom:1px solid #f0ebe3}
.note{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px 18px;font-size:14px}
@media(max-width:760px){.grid{grid-template-columns:1fr}.sum{font-size:12.5px}}`;
const html=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>6 أفكار كوفرتات جديدة</title>
<link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;700&display=swap" rel="stylesheet"><style>${css}</style></head><body><main>
<h1>أفكار الكوفرتات الجديدة</h1><p class="lead">قبل أي صور: الأفكار دي، كل واحدة بمرجعية مختلفة، وعدد ألوان مختلف (3 أو 2)، وطريقة طقم مختلفة. ما فيش كرانيش، وما فيش رجوع للعيلات المرفوضة. براويز زي ما هو ومش جوه الأفكار دي.</p>
<table class="sum"><tr><th>#</th><th>الفكرة</th><th>ألوان النسيج</th><th>المرجعية</th><th>الطقم</th></tr>${D.map((d,i)=>`<tr><td>${i+1}</td><td><a href="#${d.id}">${esc(d.name)}</a></td><td>${d.colours}</td><td>${esc(d.world.split(':')[0])}</td><td>${esc(d.setType)}</td></tr>`).join('')}</table>
${D.map(card).join('')}
<div class="note"><b>لازم يتأكد قبل ما نكمل:</b> الأفكار اللي بلونين ماشية على الدبل كلوث اللي المقاول بيشتغله. أما اللي بتلات ألوان: الكاروه دوبي وخيوط متصبغة، ودي سهلة. الحصى محتاج جاكار بتلات لحمات أو لحمة زيادة. والفركة محتاجة لحمة زيادة للحبوب. كل الألوان HEX تقريبية وبتتطابق على كروت الصباغة.</div>
</main></body></html>`;
fs.writeFileSync(OUT+'index.html',html);
if(require.main===module)(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1100,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+OUT+'index.html');await p.waitForTimeout(1500);fs.mkdirSync(OUT+'cards',{recursive:true});
 for(const [i,d] of D.entries()){const el=await p.$('#'+d.id);await el.screenshot({path:`${OUT}cards/${i+1}-${d.id}.png`})}
 await p.setViewportSize({width:390,height:800});const sw=await p.evaluate(()=>document.documentElement.scrollWidth);console.log('errors',errs,'mobile scrollWidth',sw);await b.close()})();
module.exports={D,CW,lf,head,stem,meadow,flower5};
