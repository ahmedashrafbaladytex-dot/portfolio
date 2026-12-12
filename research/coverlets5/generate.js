// توليد صور السيشن آليًا من session/jobs.json عن طريق OpenAI Images API (تعديل بصور مرجعية).
// المفتاح بيتحط من إعدادات البيئة (الـ proxy بيضيفه للطلبات على api.openai.com)، فمش محتاج يتكتب هنا.
// أمثلة:
//   node research/coverlets5/generate.js --model ward --colour OW            (سيشن موديل واحد بلون واحد، 7 صور)
//   node research/coverlets5/generate.js --model ward --colour OW --shots 1,3
//   node research/coverlets5/generate.js --all --colour OW                   (الخمس موديلات بالأوف وايت)
//   node research/coverlets5/generate.js --list                              (يعرض الشغل من غير ما يولّد)
//   --tier final  (جودة عالية، للموديلات اللي اتختارت بس)
// الصور بتتحفظ في session/renders-<tier>/<model>/<colour>/shot-<n>.png، واللي موجود قبل كده بيتساب (إلا مع --force).
const fs=require('fs'),path=require('path');
const ROOT='/home/user/portfolio/';
const a=process.argv.slice(2),arg=n=>{const i=a.indexOf('--'+n);return i<0?null:(a[i+1]&&!a[i+1].startsWith('--')?a[i+1]:true)};
// --dir research/karoh-zahr/karoh  → يقرا jobs.json من <dir>/session ويحفظ الصور هناك
const DIR=ROOT+(arg('dir')?String(arg('dir')).replace(/\/$/,'')+'/session/':'research/coverlets5/session/');
// --tier draft (الافتراضي): جودة متوسطة للفرز. --tier final: جودة عالية للموديلات المختارة. شغّله بـ NODE_USE_ENV_PROXY=1 عشان يعدي من الـ proxy.
const TIERS={draft:{model:'gpt-image-2',quality:'medium'},final:{model:'gpt-image-2',quality:'high'}};
const TIER=TIERS[arg('tier')]?arg('tier'):'draft';
const MODEL=process.env.IMAGE_MODEL||TIERS[TIER].model;
const QUALITY=process.env.IMAGE_QUALITY||TIERS[TIER].quality;
const jobs=JSON.parse(fs.readFileSync(DIR+'jobs.json','utf8'));
let sel=jobs.filter(j=>(arg('all')||!arg('model')||j.model===arg('model'))&&(!arg('colour')||j.colour===arg('colour'))&&(!arg('shots')||String(arg('shots')).split(',').map(Number).includes(j.shot)));
if(!arg('all')&&!arg('model')&&!arg('list')){console.error('حدد --model أو --all (أو --list)');process.exit(1)}
if(arg('list')){for(const j of sel)console.log(j.model,j.colour,j.shot,j.title,j.refs.join(' + '));console.log(sel.length,'صورة');process.exit(0)}

async function one(j){
 const out=`${DIR}renders-${TIER}${arg('twotone')?'-twotone':''}/${j.model}/${j.colour}/shot-${j.shot}.png`;
 if(fs.existsSync(out)&&!arg('force')){console.log('موجودة',out);return}
 fs.mkdirSync(path.dirname(out),{recursive:true});
 // لو فيه صورة ماكرو واقعية للنسيج (لقطة 3) بتترفع أول صورة كمرجع للقماش نفسه، عشان الكوفرتة ما تطلعش شبه بطانية.
 const macro=['renders-final','renders-draft'].map(f=>`${DIR}${f}/${j.model}/${j.colour}/shot-3.png`).find(f=>fs.existsSync(f));
 const useMacro=j.shot!==3&&j.shot!==5&&macro&&!arg('no-macro')&&!arg('twotone');
 const prompt=useMacro?j.prompt+'\n\nFABRIC REFERENCE: the FIRST attached image is a real close-up photograph of the actual bedspread cloth. The bedspread in this image must be exactly that woven fabric: the same thin, crisp, flat woven structure, sheen and relief, seen from further away. The other attached images are only for layout, pattern scale and colours.':j.prompt;
 // --twotone: النقشة بخيط أوف وايت على أرضية بلون الطقم (زي صورة Kizza) عشان ملامح النسيج تبان من بعيد.
 const CW=(arg('dir')?require(ROOT+'research/karoh-zahr/build-colours.js'):require('./build.js')).CW;const c=CW[j.colour];
 const tt=arg('twotone')?`\n\nTWO-TONE WOVEN LOOK (overrides tone-on-tone): the bedspread ground is ${c.M} and the woven motif is in off-white #F8F5EF yarn, so the pattern reads strongly from across the room, like a real premium Turkish woven cotton bedspread in a catalogue photo. Coarse, clearly visible cotton yarns, a slightly rustic textured weave, real relief where the motif yarn floats over the ground, the cloth structure readable in every part of the image. Product-catalogue lighting, sharp focus on the bedspread.`:'';
 const fd=new FormData();fd.append('model',MODEL);fd.append('prompt',prompt+tt);fd.append('size',process.env.IMAGE_SIZE||(TIER==='final'?j.size.split('x').map(n=>n*2).join('x'):j.size));fd.append('quality',QUALITY);fd.append('n','1');
 if(useMacro)fd.append('image[]',new Blob([fs.readFileSync(macro)],{type:'image/png'}),'fabric-closeup.png');
 for(const r of j.refs)fd.append('image[]',new Blob([fs.readFileSync(ROOT+r)],{type:'image/png'}),path.basename(r));
 for(let t=1;t<=3;t++){
  const res=await fetch('https://api.openai.com/v1/images/edits',{method:'POST',headers:{Authorization:'Bearer '+(process.env.OPENAI_API_KEY||'sk-proxy-injects-this')},body:fd});
  const txt=await res.text();
  if(res.ok){const b64=JSON.parse(txt).data[0].b64_json;fs.writeFileSync(out,Buffer.from(b64,'base64'));console.log('✅',out);return}
  console.error(`❌ ${res.status} (محاولة ${t})`,txt.slice(0,300));if(res.status<500&&res.status!==429)throw new Error('وقف: '+res.status);
  await new Promise(r=>setTimeout(r,5000*t))}
}
(async()=>{console.log(`هيتولّد ${sel.length} صورة بموديل ${MODEL}`);for(const j of sel)await one(j)})().catch(e=>{console.error(e.message);process.exit(1)});
