// Deste içe aktarma: link (Archidekt, Moxfield) ve hazır desteler (MTGJSON Commander precon'ları).
// GET ?url=<deste linki> → {name, commanders:[], cards:[{n,q}], source}
// GET ?precons=1 → [{f, n, s, y}]   (f: dosya adı, n: ad, s: set kodu, y: yıl)
// GET ?precon=<dosya adı> → {name, commanders, cards}
const UA={'User-Agent':'EDHPod/1.0 (+https://edhpod.vercel.app)','Accept':'application/json'};
let PRE=null,PRE_T=0;
/* Kalıcı katalog (Supabase): precon_decks + card_data. Tablo yoksa ya da anahtar yoksa sessizce atlanır. */
const SB_URL='https://zvrwrcwriutjtvifltua.supabase.co';
const SK=()=>process.env.SUPABASE_SECRET_KEY;
const sbH=()=>({apikey:SK(),Authorization:'Bearer '+SK(),'Content-Type':'application/json'});
async function sbGet(path){if(!SK())throw new Error('nokey');const r=await fetch(SB_URL+'/rest/v1/'+path,{headers:sbH()});if(!r.ok)throw new Error('db '+r.status+' '+(await r.text()).slice(0,120));return r.json()}
async function sbUpsert(table,rows,conflict){if(!SK())throw new Error('nokey');const r=await fetch(SB_URL+'/rest/v1/'+table+'?on_conflict='+conflict,{method:'POST',headers:{...sbH(),Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows)});if(!r.ok)throw new Error('db '+r.status+' '+(await r.text()).slice(0,120))}
const fromRow=r=>({name:r.name,commanders:r.commanders||[],cards:r.cards||[],source:'precon',_info:r.info||{},_ci:r.ci||[]});
async function dbPrecon(f){try{const r=await sbGet('precon_decks?f=eq.'+encodeURIComponent(f)+'&select=*');return r&&r[0]?fromRow(r[0]):null}catch(e){return null}}
async function dbSavePrecon(f,d,meta){await sbUpsert('precon_decks',[{f,name:d.name||f,set_code:(meta&&meta.s)||'',year:(meta&&meta.y)||'',commanders:d.commanders||[],cards:d.cards||[],info:d._info||{},ci:d._ci||[],fetched_at:new Date().toISOString()}],'f')}
const slimCard=k=>{const iu=k.image_uris||((k.card_faces||[])[0]||{}).image_uris||{};return {id:k.id,oracle_id:k.oracle_id||((k.card_faces||[])[0]||{}).oracle_id||null,name:k.name,layout:k.layout||'',mana_cost:k.mana_cost||'',cmc:k.cmc||0,type_line:k.type_line||'',oracle_text:k.oracle_text||'',colors:k.colors||[],color_identity:k.color_identity||[],keywords:k.keywords||[],power:k.power??null,toughness:k.toughness??null,loyalty:k.loyalty??null,edhrec_rank:k.edhrec_rank||null,set:k.set||'',collector_number:k.collector_number||'',image:iu.normal||'',legal:(k.legalities||{}).commander||'',
  faces:(k.card_faces||[]).map(x=>({name:x.name,mana_cost:x.mana_cost||'',type_line:x.type_line||'',oracle_text:x.oracle_text||'',power:x.power??null,toughness:x.toughness??null,loyalty:x.loyalty??null,image:(x.image_uris||iu).normal||''}))}};
async function saveCards(names){names=[...new Set(names.map(n=>String(n).split(' // ')[0]))];let n=0,miss=[];for(let i=0;i<names.length;i+=75){let j=null;for(let k=0;k<4&&!j;k++){const r=await fetch('https://api.scryfall.com/cards/collection',{method:'POST',headers:{...UA,'Content-Type':'application/json'},body:JSON.stringify({identifiers:names.slice(i,i+75).map(x=>({name:x}))})});if(r.status===429){await new Promise(z=>setTimeout(z,700*(k+1)));continue}if(!r.ok)throw new Error('scryfall '+r.status);j=await r.json()}
    if(!j)throw new Error('scryfall busy');const rows=(j.data||[]).map(k=>({name:k.name,oracle_id:k.oracle_id||null,data:slimCard(k),fetched_at:new Date().toISOString()}));if(rows.length){await sbUpsert('card_data',rows,'name');n+=rows.length}miss=miss.concat((j.not_found||[]).map(x=>x.name));await new Promise(z=>setTimeout(z,110))}return {n,miss}}
/* ?sync=<adet>&from=<sıra> → o aralıktaki hazır desteleri ve kartlarını kataloğa yazar (yalnız herkese açık veri; tekrar çağrılabilir) */
async function syncBatch(from,count){const l=await precons();const part=l.slice(from,from+count);const done=[],err=[];let cards=0,miss=[];
  for(const m of part){try{const d=await precon(m.f,true);await dbSavePrecon(m.f,d,m);const r=await saveCards([...d.commanders,...d.cards.map(c=>c.n)]);cards+=r.n;miss=miss.concat(r.miss);done.push(m.f)}catch(e){err.push(m.f+': '+String(e.message||e).slice(0,90))}}
  return {total:l.length,from,next:from+part.length,done,cards,miss:[...new Set(miss)].slice(0,40),err}}
async function archidekt(id){const r=await fetch(`https://archidekt.com/api/decks/${id}/`,{headers:UA});if(!r.ok)throw new Error('archidekt '+r.status);const j=await r.json();
  const skip=new Set((j.categories||[]).filter(c=>c.includedInDeck===false).map(c=>c.name));const cmd=[],cards=[];
  for(const c of j.cards||[]){const n=c.card&&c.card.oracleCard&&c.card.oracleCard.name;if(!n)continue;const cats=c.categories||[];if(cats.some(x=>skip.has(x)))continue;
    if(cats.includes('Commander'))cmd.push(n);else cards.push({n,q:c.quantity||1})}
  return {name:j.name||'Archidekt',commanders:cmd,cards,source:'archidekt'}}
async function moxfield(id){const r=await fetch(`https://api2.moxfield.com/v3/decks/all/${id}`,{headers:UA});if(!r.ok)throw new Error('moxfield '+r.status);const j=await r.json();const b=j.boards||{};
  const list=x=>Object.values((x&&x.cards)||{}).map(c=>({n:c.card&&c.card.name,q:c.quantity||1})).filter(c=>c.n);
  return {name:j.name||'Moxfield',commanders:list(b.commanders).map(c=>c.n),cards:[...list(b.mainboard),...list(b.companions)],source:'moxfield'}}
async function precons(){if(PRE&&Date.now()-PRE_T<12*3600e3)return PRE;let j;try{const r=await fetch('https://mtgjson.com/api/v5/DeckList.json',{headers:UA});if(!r.ok)throw new Error('mtgjson '+r.status);j=await r.json()}catch(e){/* dış kaynak yoksa katalogdaki liste */const rows=await sbGet('precon_decks?select=f,name,set_code,year&order=year.desc,name.asc');if(!rows.length)throw e;PRE=rows.map(x=>({f:x.f,n:x.name,s:x.set_code,y:x.year}));PRE_T=Date.now();return PRE}
  PRE=(j.data||[]).filter(d=>/Commander Deck/i.test(d.type||'')).map(d=>({f:d.fileName,n:d.name,s:d.code,y:(d.releaseDate||'').slice(0,4)})).sort((a,b)=>(b.y||'').localeCompare(a.y||'')||a.n.localeCompare(b.n));PRE_T=Date.now();return PRE}
async function precon(f,fresh){if(!/^[A-Za-z0-9_\-]+$/.test(f))throw new Error('bad');if(!fresh){const c=await dbPrecon(f);if(c)return c}const r=await fetch(`https://mtgjson.com/api/v5/decks/${f}.json`,{headers:UA});if(!r.ok)throw new Error('mtgjson '+r.status);const d=(await r.json()).data||{};
  const sum=a=>{const m={};(a||[]).forEach(c=>{m[c.name]=(m[c.name]||0)+(c.count||1)});return Object.entries(m).map(([n,q])=>({n,q}))};
  const info={};(d.mainBoard||[]).forEach(c=>{info[c.name]={rank:c.edhrecRank||null,cmc:c.manaValue||0,type:c.type||''}});const ci=[...new Set((d.commander||[]).flatMap(c=>c.colorIdentity||[]))];
  return {name:d.name,commanders:sum(d.commander).map(c=>c.n),cards:sum(d.mainBoard).filter(c=>!(d.commander||[]).some(x=>x.name===c.n)),source:'precon',_info:info,_ci:ci}}

/* ?random=1 → rastgele Commander: Scryfall'dan yasal bir komutan seçer, renk kimliğinden EDHREC sırasına göre 99 kart kurar */
const SF='https://api.scryfall.com';const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function sf(path){for(let k=0;k<6;k++){const r=await fetch(SF+path,{headers:UA});if(r.status===429){await sleep(500*(k+1));continue}if(r.status===404)return null;if(!r.ok)throw new Error('scryfall '+r.status);return r.json()}throw new Error('scryfall busy')}
async function search(q,pages=1){const out=[];let next=`/cards/search?order=edhrec&unique=cards&q=${encodeURIComponent(q)}`;for(let p=0;p<pages&&next;p++){const j=await sf(next.replace(SF,''));if(!j)break;out.push(...(j.data||[]));next=j.has_more?j.next_page:null;await sleep(90)}return out}
let CTYPES=null;
const THEMES=[[/\+1\/\+1 counter/i,'o:"+1/+1 counter"'],[/create[^.]*token/i,'o:create o:token'],[/graveyard/i,'o:graveyard'],[/sacrifice/i,'o:sacrifice'],[/\bartifacts?\b/i,'t:artifact'],[/\benchantments?\b/i,'t:enchantment'],[/instant (?:or|and) sorcery|noncreature spell/i,'(t:instant or t:sorcery)'],[/gain[^.]*life|lifelink/i,'o:"gain" o:life'],[/\bdraws?\b[^.]*cards?/i,'o:draw'],[/\blands?\b[^.]*(enters|play)/i,'o:landfall or o:"land enters"'],[/\bflying\b/i,'kw:flying'],[/\bdamage\b/i,'o:damage'],[/\battack/i,'o:attack']];
function pickW(arr,n,taken,ok){const res=[];const pool=arr.filter((c,i)=>arr.findIndex(x=>x.name===c.name)===i);for(let pass=0;pass<3&&res.length<n;pass++)for(let i=0;i<pool.length&&res.length<n;i++){const c=pool[i];if(taken.has(c.name))continue;/* üstteki kartlar daha olası */if(pass<2&&Math.random()>Math.max(0.3,1-i/(pool.length*1.1)))continue;if(!ok(c))continue;res.push(c);taken.add(c.name)}return res}
async function randomDeck(){
  const cq='is:commander legal:commander game:paper -is:digital -t:background -o:partner -o:"choose a background" -o:"friends forever" -o:"doctor\'s companion"';
  const cmd=await sf('/cards/random?q='+encodeURIComponent(cq));if(!cmd)throw new Error('no commander');
  const ci=(cmd.color_identity||[]);const idq=ci.length?ci.join('').toLowerCase():'c';const base=`id<=${idq} legal:commander game:paper -is:digital`;
  const o=(cmd.oracle_text||(cmd.card_faces||[]).map(f=>f.oracle_text).join('\n')||'').replace(new RegExp(cmd.name.split(',')[0],'g'),'~');
  if(!CTYPES){const j=await sf('/catalog/creature-types');CTYPES=(j&&j.data||[]).filter(t=>t.length>2)}
  const tribe=CTYPES.find(t=>new RegExp('\\b'+t+'(s|es)?\\b').test(o)&&!/^(Human|Wall|Spirit)$/.test(t))||null;
  const themes=THEMES.filter(([re])=>re.test(o)).slice(0,2).map(x=>x[1]);
  const pool=await search(`${base} -t:land`,2);
  const syn=[];if(tribe)syn.push(...await search(`${base} -t:land (t:${tribe} or o:${tribe})`,1));for(const t of themes)syn.push(...await search(`${base} -t:land ${t}`,1));
  const lands=await search(`${base} t:land -t:basic`,1);
  const taken=new Set([cmd.name]);let big=0;const okC=c=>{if(/Conspiracy|Attraction|Stickers/.test(c.type_line||''))return false;if((c.cmc||0)>=6){if(big>=7)return false}return true};
  const take=(arr,n)=>pickW(arr,n,taken,c=>{const ok=okC(c);if(ok&&(c.cmc||0)>=6)big++;return ok});
  const non=[...take(syn,tribe?26:20)];non.push(...take(pool,63-non.length));if(non.length<63)non.push(...take(pool.concat(syn),63-non.length));
  const nb=ci.length>=2?Math.min(14,4+ci.length*3):ci.length===1?5:8;
  const ln=pickW(lands,nb,taken,c=>{const pm=c.produced_mana||[];return ci.length?(pm.some(x=>ci.includes(x))||/Command Tower|Reliquary Tower|Rogue's Passage/.test(c.name)):true});
  const basicN={W:'Plains',U:'Island',B:'Swamp',R:'Mountain',G:'Forest'};const pips={};ci.forEach(x=>pips[x]=1);non.forEach(c=>{(c.mana_cost||'').replace(/\{([WUBRG])\}/g,(m,x)=>{if(pips[x]!=null)pips[x]++})});
  const nBasic=99-non.length-ln.length;const cards=[...non,...ln].map(c=>({n:c.name,q:1}));
  if(!ci.length)cards.push({n:'Wastes',q:nBasic});else{const tot=Object.values(pips).reduce((a,b)=>a+b,0);let left=nBasic;ci.forEach((x,i)=>{const q=i===ci.length-1?left:Math.round(nBasic*pips[x]/tot);left-=q;if(q>0)cards.push({n:basicN[x],q})})}
  const info={};[...non,...ln].forEach(c=>{info[c.name]={rank:c.edhrec_rank||null,cmc:c.cmc||0,type:c.type_line||''}});
  return {name:cmd.name+(tribe?` · ${tribe}`:''),commanders:[cmd.name],cards,source:'random',ci,tribe,_info:info,_ci:ci}}
/* Bot destesi güçlendirme (?up=N): en az oynanan N kartı çıkarır, yerine o renklerde en çok oynanan ve botların iyi kullandığı kartları koyar
   (hedefli temizlik, mana taşı, arazi arama, kart çekme, toplu temizlik, ucuz güçlü yaratık). Sonuç renk kimliği başına bellekte tutulur. */
const STAP={};
async function staples(ci,mega){const key=(ci.slice().sort().join('')||'c')+(mega?'$':'');const idk=ci.slice().sort().join('')||'c';const hit=STAP[key];if(hit&&Date.now()-hit.t<12*3600e3)return hit.v;
  const base=`id<=${idk.toLowerCase()} legal:commander game:paper -is:digital -o:"counter target"`;const one=async q=>{try{return await search(`${base} ${q}`,1)}catch(e){return []}};
  /* mega: aynı kategoriler ama yalnız pahalı kartlar (fiyat eşiği), yine en çok oynanandan başlayarak */
  const $=v=>mega?` cheapest:usd usd>=${v}`:'';
  const qs={removal:'(t:instant or t:sorcery) (o:"destroy target" or o:"exile target") (o:creature or o:permanent) cmc<=4 -o:"you control"'+$(3),
    rocks:'t:artifact -t:creature o:"{T}: Add" cmc<=3'+$(5),
    ramp:ci.includes('G')?'t:sorcery o:"search your library" o:"basic land" o:"onto the battlefield" cmc<=4'+$(2):null,
    draw:'(t:instant or t:sorcery) (o:"draw two cards" or o:"draw three cards" or o:"draw four cards" or o:"draw seven cards") cmc<=5'+$(3),
    wipe:'t:sorcery (o:"destroy all creatures" or o:"exile all creatures") -o:"target player" -o:"target opponent" cmc<=5'+$(4),
    beat:mega?'t:creature -t:god (pow>=4 or o:"whenever" or o:"when ") cmc<=7 cheapest:usd usd>=10 -o:"at the beginning of your upkeep, sacrifice" -o:"can\'t attack" -o:"can\'t block" -o:defender':'t:creature -t:god pow>=4 tou>=3 cmc<=5 -o:"at the beginning of your upkeep, sacrifice" -o:"can\'t attack" -o:"can\'t block" -o:defender'};
  const ks=Object.keys(qs);const rs=await Promise.all(ks.map(k=>qs[k]?one(qs[k]):Promise.resolve([])));const v={};ks.forEach((k,i)=>v[k]=rs[i]);
  /* mega: önce pahalı kartlar (en ucuz baskısı bile eşiğin üstünde), sayı yetmezse en çok oynananlarla tamamlanır */
  if(mega){await sleep(350);const base0=await staples(ci,false);ks.forEach(k=>{const seen=new Set(v[k].map(c=>c.name));v[k]=v[k].concat((base0[k]||[]).filter(c=>!seen.has(c.name)))})}
  if(Object.values(v).reduce((a,x)=>a+x.length,0)>=20)STAP[key]={t:Date.now(),v};return v}
async function upgrade(d,n,mega){n=Math.max(0,Math.min(48,n|0));const info=d._info||{};const ci=d._ci||[];if(!n)return d;const st=await staples(ci,mega);
  const have=new Set([...d.commanders,...d.cards.map(c=>c.n)]);const k=x=>Math.max(1,Math.round(n*x));/* mega: daha az temizlik, daha çok yaratık (45 kartta temizlik bolluğu botların birbirinin masasını silmesine yol açıyordu) */
  const quota=mega?[['removal',k(.13)],['rocks',k(.13)],['ramp',ci.includes('G')?k(.11):0],['draw',k(.16)],['wipe',1]]:[['removal',k(.27)],['rocks',k(.13)],['ramp',ci.includes('G')?k(.13):0],['draw',k(.13)],['wipe',1]];
  const add=[];const take=(arr,q)=>{for(const c of arr){if(q<=0||add.length>=n)break;if(have.has(c.name)||/Conspiracy|Attraction|Stickers/.test(c.type_line||''))continue;have.add(c.name);add.push(c.name);q--}};
  quota.forEach(([g,q])=>take(st[g]||[],q));take(st.beat||[],n-add.length);
  /* çıkarılacaklar: arazi olmayan, EDHREC sırası en kötü kartlar */
  const non=d.cards.filter(c=>(c.q||1)===1&&info[c.n]&&!/\bLand\b/.test(info[c.n].type)).sort((a,b)=>(info[b.n].rank||9e6)-(info[a.n].rank||9e6));
  const cut=new Set(non.slice(0,add.length).map(c=>c.n));const cards=d.cards.filter(c=>!cut.has(c.n)).concat(add.slice(0,cut.size).map(nm=>({n:nm,q:1})));
  return Object.assign({},d,{cards,up:cut.size,mega:mega?1:0,upAdd:add.slice(0,cut.size),upCut:[...cut]})}
const pub=d=>{const o=Object.assign({},d);delete o._info;delete o._ci;return o};
module.exports=async(req,res)=>{
  try{const q=req.query||{};
    if(q.sync){const out=await syncBatch(Math.max(0,parseInt(q.from)||0),Math.max(1,Math.min(6,parseInt(q.sync)||3)));res.setHeader('Cache-Control','no-store');res.status(200).json(out);return}
    if(q.stat){let a=null,b=null,e='';try{a=(await sbGet('precon_decks?select=f')).length;const r=await fetch(SB_URL+'/rest/v1/card_data?select=name',{method:'HEAD',headers:{...sbH(),Prefer:'count=exact',Range:'0-0'}});b=parseInt((r.headers.get('content-range')||'').split('/')[1])||0}catch(x){e=String(x.message||x).slice(0,120)}res.setHeader('Cache-Control','no-store');res.status(200).json({decks:a,cards:b,err:e});return}
    if(q.precons){const l=await precons();res.setHeader('Cache-Control','s-maxage=43200, stale-while-revalidate=86400');res.status(200).json(l);return}
    const up=Math.max(0,Math.min(48,parseInt(q.up)||0));
    if(q.random){let d=await randomDeck();res.setHeader('Cache-Control','no-store');res.status(200).json(pub(d));return}
    if(q.precon){let d=await precon(String(q.precon));if(up)d=await upgrade(d,up,!!q.mega);res.setHeader('Cache-Control',up&&(d.up||0)<up*0.6?'no-store':'s-maxage=86400');res.status(200).json(pub(d));return}
    const url=String(q.url||'').trim();let m;
    if((m=url.match(/archidekt\.com\/(?:api\/)?decks\/(\d+)/i))){res.status(200).json(await archidekt(m[1]));return}
    if((m=url.match(/moxfield\.com\/decks\/([A-Za-z0-9_\-]+)/i))){try{res.status(200).json(await moxfield(m[1]))}catch(e){res.status(502).json({error:'moxfield',detail:String(e.message||e).slice(0,80)})}return}
    res.status(400).json({error:'unsupported'})}
  catch(e){res.status(502).json({error:String(e&&e.message||e).slice(0,200)})}
};
