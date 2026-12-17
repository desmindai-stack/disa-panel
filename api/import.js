// Deste içe aktarma: link (Archidekt, Moxfield) ve hazır desteler (MTGJSON Commander precon'ları).
// GET ?url=<deste linki> → {name, commanders:[], cards:[{n,q}], source}
// GET ?precons=1 → [{f, n, s, y}]   (f: dosya adı, n: ad, s: set kodu, y: yıl)
// GET ?precon=<dosya adı> → {name, commanders, cards}
const UA={'User-Agent':'EDHPod/1.0 (+https://edhpod.vercel.app)','Accept':'application/json'};
let PRE=null,PRE_T=0;
async function archidekt(id){const r=await fetch(`https://archidekt.com/api/decks/${id}/`,{headers:UA});if(!r.ok)throw new Error('archidekt '+r.status);const j=await r.json();
  const skip=new Set((j.categories||[]).filter(c=>c.includedInDeck===false).map(c=>c.name));const cmd=[],cards=[];
  for(const c of j.cards||[]){const n=c.card&&c.card.oracleCard&&c.card.oracleCard.name;if(!n)continue;const cats=c.categories||[];if(cats.some(x=>skip.has(x)))continue;
    if(cats.includes('Commander'))cmd.push(n);else cards.push({n,q:c.quantity||1})}
  return {name:j.name||'Archidekt',commanders:cmd,cards,source:'archidekt'}}
async function moxfield(id){const r=await fetch(`https://api2.moxfield.com/v3/decks/all/${id}`,{headers:UA});if(!r.ok)throw new Error('moxfield '+r.status);const j=await r.json();const b=j.boards||{};
  const list=x=>Object.values((x&&x.cards)||{}).map(c=>({n:c.card&&c.card.name,q:c.quantity||1})).filter(c=>c.n);
  return {name:j.name||'Moxfield',commanders:list(b.commanders).map(c=>c.n),cards:[...list(b.mainboard),...list(b.companions)],source:'moxfield'}}
async function precons(){if(PRE&&Date.now()-PRE_T<12*3600e3)return PRE;const r=await fetch('https://mtgjson.com/api/v5/DeckList.json',{headers:UA});if(!r.ok)throw new Error('mtgjson '+r.status);const j=await r.json();
  PRE=(j.data||[]).filter(d=>/Commander Deck/i.test(d.type||'')).map(d=>({f:d.fileName,n:d.name,s:d.code,y:(d.releaseDate||'').slice(0,4)})).sort((a,b)=>(b.y||'').localeCompare(a.y||'')||a.n.localeCompare(b.n));PRE_T=Date.now();return PRE}
async function precon(f){if(!/^[A-Za-z0-9_\-]+$/.test(f))throw new Error('bad');const r=await fetch(`https://mtgjson.com/api/v5/decks/${f}.json`,{headers:UA});if(!r.ok)throw new Error('mtgjson '+r.status);const d=(await r.json()).data||{};
  const sum=a=>{const m={};(a||[]).forEach(c=>{m[c.name]=(m[c.name]||0)+(c.count||1)});return Object.entries(m).map(([n,q])=>({n,q}))};
  return {name:d.name,commanders:sum(d.commander).map(c=>c.n),cards:sum(d.mainBoard).filter(c=>!(d.commander||[]).some(x=>x.name===c.n)),source:'precon'}}
module.exports=async(req,res)=>{
  try{const q=req.query||{};
    if(q.moxsearch){const r=await fetch('https://api2.moxfield.com/v2/decks/search?q='+encodeURIComponent(q.moxsearch)+'&pageSize=3&sortType=views',{headers:UA});res.status(r.status).send(await r.text());return}
    if(q.precons){const l=await precons();res.setHeader('Cache-Control','s-maxage=43200, stale-while-revalidate=86400');res.status(200).json(l);return}
    if(q.precon){const d=await precon(String(q.precon));res.setHeader('Cache-Control','s-maxage=86400');res.status(200).json(d);return}
    const url=String(q.url||'').trim();let m;
    if((m=url.match(/archidekt\.com\/(?:api\/)?decks\/(\d+)/i))){res.status(200).json(await archidekt(m[1]));return}
    if((m=url.match(/moxfield\.com\/decks\/([A-Za-z0-9_\-]+)/i))){try{res.status(200).json(await moxfield(m[1]))}catch(e){res.status(502).json({error:'moxfield',detail:String(e.message||e).slice(0,80)})}return}
    res.status(400).json({error:'unsupported'})}
  catch(e){res.status(502).json({error:String(e&&e.message||e).slice(0,200)})}
};
