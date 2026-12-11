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
const DIR=ROOT+'research/coverlets5/session/';
const a=process.argv.slice(2),arg=n=>{const i=a.indexOf('--'+n);return i<0?null:(a[i+1]&&!a[i+1].startsWith('--')?a[i+1]:true)};
// --tier draft (الافتراضي): نسخة رخيصة للفرز. --tier final: جودة عالية بالموديل الرخيص. --tier pro: الموديل الأغلى لو final مش كفاية.
const TIERS={draft:{model:'gpt-image-1-mini',quality:'medium'},final:{model:'gpt-image-1-mini',quality:'high'},pro:{model:'gpt-image-1',quality:'high'}};
const TIER=TIERS[arg('tier')]?arg('tier'):'draft';
const MODEL=process.env.IMAGE_MODEL||TIERS[TIER].model;
const QUALITY=process.env.IMAGE_QUALITY||TIERS[TIER].quality;
const jobs=JSON.parse(fs.readFileSync(DIR+'jobs.json','utf8'));
let sel=jobs.filter(j=>(arg('all')||!arg('model')||j.model===arg('model'))&&(!arg('colour')||j.colour===arg('colour'))&&(!arg('shots')||String(arg('shots')).split(',').map(Number).includes(j.shot)));
if(!arg('all')&&!arg('model')&&!arg('list')){console.error('حدد --model أو --all (أو --list)');process.exit(1)}
if(arg('list')){for(const j of sel)console.log(j.model,j.colour,j.shot,j.title,j.refs.join(' + '));console.log(sel.length,'صورة');process.exit(0)}

async function one(j){
 const out=`${DIR}renders-${TIER}/${j.model}/${j.colour}/shot-${j.shot}.png`;
 if(fs.existsSync(out)&&!arg('force')){console.log('موجودة',out);return}
 fs.mkdirSync(path.dirname(out),{recursive:true});
 const fd=new FormData();fd.append('model',MODEL);fd.append('prompt',j.prompt);fd.append('size',j.size);fd.append('quality',QUALITY);fd.append('n','1');
 for(const r of j.refs)fd.append('image[]',new Blob([fs.readFileSync(ROOT+r)],{type:'image/png'}),path.basename(r));
 for(let t=1;t<=3;t++){
  const res=await fetch('https://api.openai.com/v1/images/edits',{method:'POST',headers:{Authorization:'Bearer '+(process.env.OPENAI_API_KEY||'sk-proxy-injects-this')},body:fd});
  const txt=await res.text();
  if(res.ok){const b64=JSON.parse(txt).data[0].b64_json;fs.writeFileSync(out,Buffer.from(b64,'base64'));console.log('✅',out);return}
  console.error(`❌ ${res.status} (محاولة ${t})`,txt.slice(0,300));if(res.status<500&&res.status!==429)throw new Error('وقف: '+res.status);
  await new Promise(r=>setTimeout(r,5000*t))}
}
(async()=>{console.log(`هيتولّد ${sel.length} صورة بموديل ${MODEL}`);for(const j of sel)await one(j)})().catch(e=>{console.error(e.message);process.exit(1)});
