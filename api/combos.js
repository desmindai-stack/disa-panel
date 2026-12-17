// Commander Spellbook aracı: tarayıcıdan doğrudan çağrılamadığı (CORS) için bu sunucu fonksiyonu üzerinden.
// İstek: {commanders:[name], main:[{n,q}]}  Yanıt: {included:[combo], almost:[combo]} (kırpılmış)
const slim=v=>({id:v.id,uses:(v.uses||[]).map(u=>u.card&&u.card.name).filter(Boolean),req:(v.requires||[]).map(r=>r.template&&r.template.name).filter(Boolean),
  out:(v.produces||[]).map(p=>p.feature&&p.feature.name).filter(Boolean),desc:v.description||'',pre:[v.easyPrerequisites,v.notablePrerequisites].filter(Boolean).join('\n'),
  mana:v.manaNeeded||'',pop:v.popularity||0,br:v.bracketTag||''});
module.exports=async(req,res)=>{
  if(req.method!=='POST'){res.status(405).json({error:'POST'});return}
  let b=req.body;if(typeof b==='string'){try{b=JSON.parse(b)}catch(e){b=null}}
  if(!b||!Array.isArray(b.main)||b.main.length>250){res.status(400).json({error:'bad request'});return}
  const body={commanders:(b.commanders||[]).slice(0,2).map(n=>({card:String(n),quantity:1})),main:b.main.map(x=>({card:String(x.n),quantity:Math.max(1,Math.min(99,+x.q||1))}))};
  try{
    const r=await fetch('https://backend.commanderspellbook.com/find-my-combos?limit=400',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json','User-Agent':'EDHPod/1.0 (+https://edhpod.vercel.app)'},body:JSON.stringify(body)});
    if(!r.ok){res.status(502).json({error:'spellbook '+r.status});return}
    const j=await r.json();const R=j.results||j;
    res.setHeader('Cache-Control','s-maxage=21600, stale-while-revalidate=86400');
    res.status(200).json({included:(R.included||[]).map(slim),almost:(R.almostIncluded||[]).map(slim),count:j.count||null});
  }catch(e){res.status(502).json({error:String(e&&e.message||e)})}
};
