// EDHPod Türkçe kart metni: önce ortak önbellek (Supabase card_texts), yoksa makine çevirisi.
// Motor sırası: Chrome'un yerleşik çevirmeni (masaüstü, sınırsız) → MyMemory (ücretsiz, cihaz başına günlük sınır).
// Anahtar kelimeler (trample, haste, mill…) ve kartın kendi adı çeviriden korunur, İngilizce kalır.
(function(){
  const KW=['nontoken','tokens','token','double strike','first strike','deathtouch','lifelink','hexproof','indestructible','trample','flying','haste','menace','vigilance','reach','flash','defender','ward','shroud','prowess','cascade','convoke','cycling','equip','kicker','flashback','escape','dredge','myriad','exalted','encore','madness','miracle','changeling','storm','scry','surveil','mill','mills','milled','affinity','annihilator','infect','toxic','undying','persist','delve','emerge','evoke','foretell','connive','discover','blitz','casualty','partner','landfall','morph','megamorph','ninjutsu','unearth','embalm','eternalize','buyback','retrace','jump-start','afterlife','riot','enlist','backup','bargain','craft','offspring','treasure','clue','food','surge','spectacle','plot','saddle','disguise','manifest','crew','fabricate','proliferate','populate','investigate','amass','explore','adapt','monstrosity','bloodrush','channel','suspend','rebound','splice','entwine','replicate','overload','bestow','dash','exploit','outlast','prowl','ripple','ascend'];
  const KRE=new RegExp('\\b('+KW.map(k=>k.replace(/-/g,'\\-')).join('|')+')\\b','gi');
  const LSK='km-tr-v3';
  const TRW={token:'jeton',tokens:'jeton',nontoken:'jeton olmayan',Token:'Jeton',Tokens:'Jeton',Nontoken:'Jeton olmayan'};
  let MEM={};try{MEM=JSON.parse(localStorage.getItem(LSK)||'{}')}catch(e){}
  let SRC={};try{SRC=JSON.parse(localStorage.getItem('km-trsrc-v1')||'{}')}catch(e){}
  let saveT=null;const saveMem=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(LSK,JSON.stringify(MEM));localStorage.setItem('km-trsrc-v1',JSON.stringify(SRC))}catch(e){}},400)};
  const T={stopped:'',busy:false,done:0,left:0};const subs=[];let emitT=null;
  const emit=()=>{clearTimeout(emitT);emitT=setTimeout(()=>subs.forEach(f=>{try{f(T)}catch(e){console.error(e)}}),150)};
  T.on=f=>subs.push(f);
  T.get=k=>{const h=window.KART_TR&&window.KART_TR[k];return h?h.t:MEM[k]||null};T.src=k=>SRC[k]||'';
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  function protect(text,names){const map=[];let s=text.replace(/(\{[^}]+\})+/g,m=>{map.push(m);return '{K'+(map.length-1)+'}'});
    (names||[]).filter(Boolean).sort((a,b)=>b.length-a.length).forEach(n=>{s=s.replace(new RegExp('\\b'+esc(n)+'\\b','g'),m=>{map.push(m);return '{K'+(map.length-1)+'}'})});
    s=s.replace(KRE,m=>{map.push(m.toLowerCase()===m?m:m);return '{K'+(map.length-1)+'}'});
    return [s,map]}
  const restore=(s,map)=>s.replace(/\{\s*K\s*(\d+)\s*\}|\bK(\d+)\b/g,(m,i,j)=>{const v=map[+(i||j)];return v==null?m:(TRW[v]||v)}).replace(/fiş(?=\b|ler)/g,'jeton');
  const plain=l=>!/[A-Za-z]{3,}/.test(l.replace(/\{[^}]*\}/g,''));
  // motorlar
  let chromeTr=null,chromeState='';
  async function chromeReady(gesture){if(chromeTr)return chromeTr;if(!('Translator' in self))return null;
    try{const a=await Promise.race([Translator.availability({sourceLanguage:'en',targetLanguage:'tr'}),new Promise(r=>setTimeout(()=>r('timeout'),2500))]);chromeState=a;
      if(a==='available'||(gesture&&(a==='downloadable'||a==='downloading')))chromeTr=await Translator.create({sourceLanguage:'en',targetLanguage:'tr'})}catch(e){chromeTr=null}
    return chromeTr}
  T.warm=()=>{chromeReady(true)};// kullanıcı dokunuşunda çağrılır: gerekirse Chrome dil paketini indirir
  const bytes=s=>new TextEncoder().encode(s).length;
  async function mm(line){const r=await fetch('https://api.mymemory.translated.net/get?langpair=en|tr&q='+encodeURIComponent(line));const j=await r.json();
    const t=j&&j.responseData&&j.responseData.translatedText||'';
    if(j.responseStatus==429||/MYMEMORY WARNING|USED ALL AVAILABLE FREE/i.test(t)){T.stopped='quota';throw new Error('quota')}
    if(j.responseStatus!=200||!t)throw new Error('mm '+j.responseStatus);return t}
  async function translate(text,names){const [p,map]=protect(text,names);const tr=await chromeReady(false);let out;
    if(tr){out=(await Promise.all(p.split('\n').map(l=>l.trim()&&!plain(l)?tr.translate(l):l))).join('\n')}
    else{const parts=[];for(const line of p.split('\n')){if(!line.trim()||plain(line)){parts.push(line);continue}
        if(bytes(line)<=480){parts.push(await mm(line))}else{const ss=line.split(/(?<=\.)\s+/);let buf='';const acc=[];for(const s of ss){if(bytes(buf+' '+s)>480&&buf){acc.push(await mm(buf));buf=s}else buf=buf?buf+' '+s:s}if(buf)acc.push(await mm(buf));parts.push(acc.join(' '))}
        await new Promise(r=>setTimeout(r,250))}
      out=parts.join('\n')}
    return restore(out,map)}
  // ortak önbellek
  const sb=()=>window.EDHAuth&&EDHAuth.sb;
  const asked=new Set();
  async function prefetch(keys){const c=sb();const need=keys.filter(k=>SRC[k]!=='ai'&&!asked.has(k));need.forEach(k=>asked.add(k));if(!c||!need.length)return;
    for(let i=0;i<need.length;i+=50){const r=await c.from('card_texts').select('name,text,source').eq('lang','tr').in('name',need.slice(i,i+50));(r.data||[]).forEach(x=>{MEM[x.name]=x.text;SRC[x.name]=x.source})}
    saveMem();emit()}
  function share(key,text){const c=sb();if(!c||!window.EDHAuth.user)return;c.from('card_texts').upsert({name:key,lang:'tr',text,source:'mt'},{onConflict:'name,lang',ignoreDuplicates:true}).then(()=>{})}
  const Q=[];const queued=new Set();
  // Claude (giriş yapmış kullanıcı): kaliteli çeviri, sunucuda saklanır
  T.ai='';const AQ=[];const aq=new Set();let aiW=0;
  const loggedIn=()=>!!(sb()&&window.EDHAuth&&EDHAuth.user);
  async function aiBatch(items){const c=sb();const s=await c.auth.getSession();const tok=s.data.session&&s.data.session.access_token;if(!tok)return 'off';
    const r=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'translate',cards:items.map(x=>({n:x.key,o:x.text}))})});
    if(r.status===503||r.status===429||r.status===401){T.ai='off';T.aiWhy=r.status;return 'off'}
    if(!r.ok)return 'err';const j=await r.json();for(const [k,v] of Object.entries(j.texts||{})){MEM[k]=v;SRC[k]='ai'}saveMem();T.done+=Object.keys(j.texts||{}).length;return 'ok'}
  function aiRun(){while(aiW<2&&AQ.length&&T.ai!=='off'){aiW++;const b=AQ.splice(0,20);T.left=AQ.length+Q.length;emit();
      aiBatch(b).catch(()=>'err').then(st=>{b.forEach(x=>aq.delete(x.key));if(st==='err')b.filter(x=>!MEM[x.key]).forEach(x=>{queued.add(x.key);Q.push(x)});
        if(T.ai==='off'){b.concat(AQ.splice(0)).filter(x=>!MEM[x.key]&&!queued.has(x.key)).forEach(x=>{queued.add(x.key);Q.push(x)});run()}
        aiW--;T.left=AQ.length+Q.length;emit();aiRun();if(!AQ.length&&Q.length)run()})}}
  // items: [{key, text, names}]
  T.request=async (items,front)=>{items=items.filter(x=>x&&x.key&&x.text&&(!MEM[x.key]||(SRC[x.key]!=='ai'&&loggedIn()&&T.ai!=='off')));if(!items.length)return;
    await prefetch(items.map(x=>x.key));
    if(loggedIn()&&T.ai!=='off'){const want=items.filter(x=>SRC[x.key]!=='ai'&&!aq.has(x.key));want.forEach(x=>aq.add(x.key));if(front)AQ.unshift(...want);else AQ.push(...want);T.left=AQ.length+Q.length;emit();aiRun();return}
    const add=items.filter(x=>!MEM[x.key]);if(front){add.forEach(x=>{const i=Q.findIndex(y=>y.key===x.key);if(i>=0)Q.splice(i,1)});Q.unshift(...add.filter(x=>!T.inflight||!T.inflight.has(x.key)));add.forEach(x=>queued.add(x.key))}else add.filter(x=>!queued.has(x.key)).forEach(x=>{queued.add(x.key);Q.push(x)});T.left=Q.length;emit();run()};
  let workers=0;
  function run(){while(workers<3&&Q.length&&!T.stopped){workers++;T.busy=true;worker().finally(()=>{workers--;if(!workers){T.busy=false;emit()}})}}
  async function worker(){
    while(Q.length&&!T.stopped){const x=Q.shift();T.left=Q.length;if(MEM[x.key])continue;(T.inflight=T.inflight||new Set()).add(x.key);
      try{const t=await translate(x.text,x.names);if(t&&t.trim()){MEM[x.key]=t;SRC[x.key]='mt';saveMem();share(x.key,t);T.done++}T.inflight.delete(x.key)}catch(e){T.inflight.delete(x.key);if(T.stopped)break;await new Promise(r=>setTimeout(r,1500))}
      emit()}}
  window.EDHTr=T;
})();
