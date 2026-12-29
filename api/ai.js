// EDHPod yapay zekâ katmanı (Claude Haiku 5.5). Yalnız giriş yapmış kullanıcılar; günlük sınırlar; sonuçlar Supabase'de saklanır.
// action:'translate' {cards:[{n,o}]} → {texts:{name:tr}}
// action:'notes' {deckId} → {notes}
const SB_URL='https://zvrwrcwriutjtvifltua.supabase.co';
const SB_PUB='sb_publishable_ep0O1CeeusHBq-p_J9RxEQ_IP4LkaEz';
const MODEL='claude-haiku-5-5';
const LIM={userCalls:150,userOut:1200000,siteOut:4000000};// out: Haiku çıktı tokeni eşdeğeri (Sonnet ×20)// günlük
const SK=()=>process.env.SUPABASE_SECRET_KEY,AK=()=>process.env.ANTHROPIC_API_KEY;
const sbH=()=>({apikey:SK(),'Content-Type':'application/json'});
async function sbGet(path){const r=await fetch(SB_URL+'/rest/v1/'+path,{headers:sbH()});if(!r.ok)throw new Error('db '+r.status+' '+await r.text());return r.json()}
async function sbUpsert(table,rows,conflict){const r=await fetch(SB_URL+'/rest/v1/'+table+(conflict?'?on_conflict='+conflict:''),{method:'POST',headers:{...sbH(),Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows)});if(!r.ok)throw new Error('db '+r.status+' '+await r.text())}
async function who(req){const t=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');if(!t)return null;
  const r=await fetch(SB_URL+'/auth/v1/user',{headers:{apikey:SB_PUB,Authorization:'Bearer '+t}});if(!r.ok)return null;const u=await r.json();return u&&u.id?u:null}
const today=()=>new Date().toISOString().slice(0,10);
async function checkLimits(uid){const d=today();const rows=await sbGet(`ai_usage?day=eq.${d}&select=user_id,calls,out_tokens`);
  const mine=rows.find(x=>x.user_id===uid)||{calls:0,out_tokens:0};const site=rows.reduce((a,x)=>a+x.out_tokens,0);
  if(mine.calls>=LIM.userCalls||mine.out_tokens>=LIM.userOut)return 'user';if(site>=LIM.siteOut)return 'site';return null}
async function addUsage(uid,inT,outT){const d=today();const rows=await sbGet(`ai_usage?day=eq.${d}&user_id=eq.${uid}&select=calls,in_tokens,out_tokens`);const m=rows[0]||{calls:0,in_tokens:0,out_tokens:0};
  await sbUpsert('ai_usage',[{user_id:uid,day:d,calls:m.calls+1,in_tokens:m.in_tokens+inT,out_tokens:m.out_tokens+outT}],'user_id,day')}
const claude=(system,user,maxTok)=>claudeModel(MODEL,system,user,maxTok);
async function claudeModel(model,system,user,maxTok,fast){const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'x-api-key':AK(),'anthropic-version':'2023-06-01','content-type':'application/json'},
    body:JSON.stringify({model,max_tokens:maxTok,system,messages:[{role:'user',content:user}],...(fast?{output_config:{effort:'low'},thinking:{type:'between_tools'}}:{})})});
  const j=await r.json();if(!r.ok)throw new Error('claude '+r.status+' '+(j.error&&j.error.message||''));
  const text=(j.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('');const u=j.usage||{};
  return {text,inT:(u.input_tokens||0)+(u.cache_creation_input_tokens||0),outT:u.output_tokens||0}}
// Yapılandırılmış çıktı: model sonucu bir araç çağrısı olarak döndürür (her zaman geçerli JSON)
async function claudeTool(system,user,schema,maxTok,model){const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'x-api-key':AK(),'anthropic-version':'2023-06-01','content-type':'application/json'},
    body:JSON.stringify({model:model||MODEL,max_tokens:maxTok,system,tools:[{name:'kaydet',description:'Sonucu kaydet',input_schema:schema}],tool_choice:{type:'tool',name:'kaydet'},messages:[{role:'user',content:user}]})});
  const j=await r.json();if(!r.ok)throw new Error('claude '+r.status+' '+(j.error&&j.error.message||''));
  const t=(j.content||[]).find(c=>c.type==='tool_use');const u=j.usage||{};if(!t)throw new Error('araç çıktısı yok');
  return {obj:t.input,inT:(u.input_tokens||0)+(u.cache_creation_input_tokens||0),outT:u.output_tokens||0}}
async function retry(f){try{return await f()}catch(e){return await f()}}
function json(text){const a=text.indexOf('{'),b=text.lastIndexOf('}');if(a<0||b<a)throw new Error('json yok');return JSON.parse(text.slice(a,b+1))}
const STYLE=`Türkçe Magic: The Gathering terimleri (bu sözlüğe sıkı uy):
battlefield=masa, graveyard=mezarlık, library=kütüphane, hand=el, exile=sürgün (sürgün et), token=jeton, nontoken=jeton olmayan, counter (+1/+1 vb.)=sayaç, counter target spell=karşıla, sacrifice=kurban et, discard=elden at, draw=çek, mill=mill (İngilizce kalır), cast=oyna, permanent=kalıcı, spell=büyü, instant=anlık büyü, sorcery=sorcery büyüsü, creature=yaratık, enchantment=efsun, artifact=eser, land=arazi, mana value=mana değeri, upkeep=bakım adımı, end step=tur sonu, combat damage=savaş hasarı, attack=saldır, block=blokla, tap=tap et, untap=untap et, owner=sahibi, controller=kontrol eden, opponent=rakip, player=oyuncu, commander=komutan, command zone=komuta bölgesi, search your library=kütüphaneni ara, shuffle=karıştır, enters=girer, dies=ölür, return=geri döndür.
Anahtar kelime yetenekleri İngilizce kalır: flying, trample, haste, deathtouch, lifelink, hexproof, indestructible, menace, vigilance, reach, flash, first strike, double strike, ward, cascade, cycling, equip, kicker, flashback, escape, dredge, changeling, myriad, exalted, madness, scry, surveil vb. Kart adları İngilizce kalır. {T}, {G}, {2}, {B/G} gibi mana sembollerini aynen koru. "Sen" diye hitap et (ikinci tekil). Kısa, doğal, oyuncu ağzıyla yaz; anlamı değiştirme, bilgi ekleme.`;
async function translate(cards){const list=cards.slice(0,25).map(c=>({n:String(c.n).slice(0,120),o:String(c.o||'').slice(0,1500)})).filter(c=>c.o);
  if(!list.length)return {texts:{},inT:0,outT:0};
  const sys='Sen Magic: The Gathering kart metinlerini Türkçeye çeviren bir çevirmensin. '+STYLE+'\nHer kartın metnini çevir; satır sonlarını koru; parantez içindeki hatırlatma metinlerini de çevir. Sonucu kaydet aracıyla ver; "n" alanına kart adını aynen yaz.';
  const schema={type:'object',properties:{items:{type:'array',items:{type:'object',properties:{n:{type:'string'},tr:{type:'string'}},required:['n','tr']}}},required:['items']};
  const r=await retry(()=>claudeTool(sys,JSON.stringify(list),schema,6000));const texts={};const by={};(r.obj.items||[]).forEach(x=>{if(x&&x.n)by[x.n]=x.tr});
  for(const c of list){const v=by[c.n];if(typeof v==='string'&&v.trim())texts[c.n]=v.trim()}
  return {texts,inT:r.inT,outT:r.outT}}
async function scry(names){const out={};for(let i=0;i<names.length;i+=75){const r=await fetch('https://api.scryfall.com/cards/collection',{method:'POST',headers:{'Content-Type':'application/json','User-Agent':'EDHPod/1.0','Accept':'application/json'},body:JSON.stringify({identifiers:names.slice(i,i+75).map(n=>({name:n.split(' // ')[0]}))})});const j=await r.json();
  for(const k of j.data||[]){const f=(k.card_faces||[]);const o=k.oracle_text||f.map(x=>x.name+': '+(x.oracle_text||'')).join('\n');const v={t:k.type_line||(f[0]||{}).type_line||'',c:k.mana_cost||(f[0]||{}).mana_cost||'',o,pt:k.power!=null?k.power+'/'+k.toughness:''};out[k.name.toLowerCase()]=v;out[k.name.split(' // ')[0].toLowerCase()]=v}}return out}
const sig=d=>(d.commanders||[]).join('|')+'#'+(d.cards||[]).map(x=>x.n+x.q).join('|');
const NOTES_MODEL='claude-sonnet-5-5';const BATCH=15;
function parseSummary(t){const o={plan:'',acilis:'',mulligan:'',kazanma:[],zayif:[],ipucu:[]};let cur=null;
  const key=w=>/^PLAN/i.test(w)?'plan':/^A[CÇ]ILI/i.test(w)?'acilis':/^MULL/i.test(w)?'mulligan':/^KAZAN/i.test(w)?'kazanma':/^ZAYIF/i.test(w)?'zayif':/^[Iİı]PUCU/i.test(w)?'ipucu':null;
  for(const raw of t.split('\n')){const l=raw.replace(/\*\*/g,'').trim();if(!l)continue;const m=l.match(/^#*\s*([A-Za-zÇİıŞçş]+)\s*:\s*(.*)$/);const k=m&&key(m[1]);
    if(k){cur=k;const v=m[2].trim();if(v){if(Array.isArray(o[k]))o[k].push(v.replace(/^[-•*]\s*/,''));else o[k]=v}continue}
    if(!cur)continue;const v=l.replace(/^[-•*]\s*|^\d+[.)]\s*/,'');if(Array.isArray(o[cur]))o[cur].push(v);else o[cur]=(o[cur]?o[cur]+' ':'')+v}
  return o}
const LNG={en:'İngilizce',de:'Almanca'};const lg=(s,l)=>LNG[l]?s.replace(/Türkçe yazıyorsun\. [\s\S]*?(?=\n(Kurallara|Sadece))/,LNG[l]+' yazıyorsun. Kart adları ve anahtar kelimeler İngilizce kalır.')+`\nÖNEMLİ: Bütün açıklamaları ${LNG[l]} yaz. Biçimdeki etiketleri (PLAN, ACILIS, MULLIGAN, KAZANMA, ZAYIF, IPUCU, G, N, K, T, EKLE, ÇIKAR, NEDEN) aynen koru.`:s;
async function notes(deckId,uid,step,lang){
  const ds=await sbGet(`decks?id=eq.${encodeURIComponent(deckId)}&select=id,name,owner,is_public,commanders,cards`);const d=ds[0];
  if(!d||!(d.is_public||d.owner===uid))return {err:'notfound'};
  const g=sig(d);const ex=(await sbGet(`deck_notes?deck_id=eq.${d.id}&select=sig,notes`))[0];
  const names=[...new Set([...(d.commanders||[]),...(d.cards||[]).map(x=>x.n)])];
  const nonBasic=names.filter(n=>!(d.commanders||[]).includes(n)&&!/^(Forest|Island|Swamp|Mountain|Plains|Wastes|Snow-Covered .*)$/.test(n));
  const total=1+Math.ceil(nonBasic.length/BATCH);
  const same=ex&&ex.sig===g&&ex.notes;
  if(same&&(ex.notes.complete||(ex.notes.done||[]).includes(step)))return {notes:ex.notes,total,cached:true,inT:0,outT:0};
  if(step>0&&!same)return {err:'restart'};
  const S=await scry(step===0?[...(d.commanders||[])]:[...(d.commanders||[]),...nonBasic.slice((step-1)*BATCH,step*BATCH)]);
  const line=n=>{const k=S[n.toLowerCase()]||S[n.split(' // ')[0].toLowerCase()]||{};return `${n} | ${k.c||''} | ${k.t||''}${k.pt?' | '+k.pt:''} | ${(k.o||'').replace(/\n/g,' / ')}`};
  const cmdTxt=(d.commanders||[]).map(line).join('\n');
  const sysC='Sen deneyimli bir Commander (EDH) koçusun ve Türkçe yazıyorsun. '+STYLE+'\nKurallara sadık kal: kart metninde yazmayan bir etki uydurma, mana maliyetlerini verilen metinden oku, emin olmadığın etkileşimi yazma. Kısa ve net yaz.';
  let r,notesObj;
  if(step===0){
    r=await retry(()=>claudeModel(NOTES_MODEL,lg(sysC,lang),`Komutan (ad | mana | tür | güç | metin):\n${cmdTxt}\n\nDeste listesi:\n${(d.cards||[]).map(x=>x.q+' '+x.n).join('\n')}\n\nBu deste için oyun rehberi yaz. TAM OLARAK bu biçimi kullan, başka bir şey yazma:\nPLAN: destenin kazanma planı, 2-3 cümle\nACILIS: iyi açılış eli ve ilk 3 tur, 2 cümle\nMULLIGAN: hangi el geri atılır, 1 cümle\nKAZANMA:\n- kazanma yolu (2-4 madde)\nZAYIF:\n- zayıf yan (2-4 madde)\nIPUCU:\n- oyun ipucu (3-5 madde)\nHer madde tek cümle olsun.`,4000,true));
    notesObj={summary:parseSummary(r.text),cards:{},done:[0],total,complete:total===1,at:new Date().toISOString(),up:(same&&ex.notes.up)||{}};
  }else{
    const b=nonBasic.slice((step-1)*BATCH,step*BATCH);
    const ask=list=>retry(()=>claudeModel(NOTES_MODEL,lg(sysC,lang),`Komutan (ad | mana | tür | güç | metin):\n${cmdTxt}\n\nAşağıdaki ${list.length} kartın HER BİRİ için, BU DESTE VE BU KOMUTANLA nasıl oynanacağını yaz. Hiçbir kartı atlama. TAM OLARAK bu biçimi kullan, her kart için:\n### Kart Adı (aynen)\nG: destedeki görevi, 2-5 kelime\nN: ne zaman ve nasıl oynanır, 1 cümle\nK: komutanla/desteyle uyumu, 1 cümle; zayıfsa açıkça söyle\nT: dikkat edilecek kural ya da tuzak, 1 kısa cümle; yoksa "-"\n\nKartlar (ad | mana | tür | güç | metin):\n${list.map(line).join('\n')}`,5000,true));
    const add={};const parse=(txt,list)=>{let cur=null;for(const raw of txt.split('\n')){const l=raw.replace(/\*\*/g,'').trim();if(!l)continue;const h=l.match(/^#{2,4}\s*(?:\d+[.)]\s*)?(.+)$/);
      if(h){const nm=h[1].trim();cur=list.find(x=>x.toLowerCase()===nm.toLowerCase())||list.find(x=>nm.toLowerCase().startsWith(x.toLowerCase().split(' // ')[0]))||nm;add[cur]={g:'',n:'',k:'',t:''};continue}
      const m=l.match(/^([GNKT])\s*:\s*(.*)$/);if(cur&&m){const v=m[2].trim();add[cur][m[1].toLowerCase()]=v==='-'?'':v}}};
    r=await ask(b);parse(r.text,b);const miss=b.filter(n=>!add[n]);
    if(miss.length&&miss.length<b.length){try{const r2=await ask(miss);parse(r2.text,miss);r={...r,inT:r.inT+r2.inT,outT:r.outT+r2.outT}}catch(e){}}
    if(!Object.keys(add).length)throw new Error('kart notu çıkmadı');
    notesObj={...ex.notes,cards:{...(ex.notes.cards||{}),...add},done:[...new Set([...(ex.notes.done||[]),step])],total,at:new Date().toISOString()};
    notesObj.complete=notesObj.done.length>=total;
  }
  await sbUpsert('deck_notes',[{deck_id:d.id,sig:g,lang:'tr',notes:notesObj,model:NOTES_MODEL}],'deck_id');
  return {notes:notesObj,total,inT:r.inT,outT:r.outT}}
// ---- Yükseltme önerileri
async function scryFull(names){const out={};for(let i=0;i<names.length;i+=75){const r=await fetch('https://api.scryfall.com/cards/collection',{method:'POST',headers:{'Content-Type':'application/json','User-Agent':'EDHPod/1.0','Accept':'application/json'},body:JSON.stringify({identifiers:names.slice(i,i+75).map(n=>({name:n.split(' // ')[0]}))})});const j=await r.json();
  for(const k of j.data||[]){const f=k.card_faces||[];const v={n:k.name,o:k.oracle_text||f.map(x=>x.name+': '+(x.oracle_text||'')).join(' // '),t:k.type_line||(f[0]||{}).type_line||'',c:k.mana_cost||(f[0]||{}).mana_cost||'',ci:k.color_identity||[],leg:(k.legalities||{}).commander||'',gc:!!k.game_changer,usd:parseFloat(k.prices&&(k.prices.usd||k.prices.usd_foil||k.prices.usd_etched))||null};out[k.name.toLowerCase()]=v;out[k.name.split(' // ')[0].toLowerCase()]=v}
  await new Promise(r=>setTimeout(r,90))}return out}
function roleCount(rows){const rc={ramp:0,draw:0,removal:0,wipe:0,tutor:0,protect:0,land:0};for(const {k,q} of rows){if(!k)continue;const o=(k.o||'').toLowerCase(),t=k.t||'';const land=/\bLand\b/.test(t)&&!/Creature/.test(t);if(land){rc.land+=q;continue}
  if(/\{t\}[^.\n]*: add \{|add (one|two|three|x) mana|add \{[wubrgc]\}/.test(o)||/search your library for (a|an|up to (two|three)) (basic )?(land|forest|swamp|mountain|plains|island)/.test(o))rc.ramp+=q;
  if(/\bdraws? (a|an|one|two|three|four|five|seven|x|that many) cards?/.test(o))rc.draw+=q;
  const w=/(destroy|exile) all (other )?(creatures|nonland permanents|permanents)|(all|each) (other )?creatures? gets? -|deals? (\d+|x) damage to each creature|each (player|opponent) sacrifices/.test(o);if(w)rc.wipe+=q;
  if(!w&&/(destroy|exile) (up to (one|two) )?target (creature|artifact|enchantment|planeswalker|permanent|nonland)|deals? (\d+|x) damage to (any target|target creature)|target (opponent|player) sacrifices/.test(o))rc.removal+=q;
  if(/search your library for (a|an|up to \w+) /.test(o)&&!/(land|forest|swamp|mountain|plains|island)/.test(o.match(/search your library for [^.]*/)[0]))rc.tutor+=q;
  if(/(gains?|has|have) [^.\n]{0,30}\b(hexproof|indestructible|shroud|protection from)/.test(o))rc.protect+=q}return rc}
const FOCUS={dengeli:'dengeli: destenin eksik görevlerini (rampa, kart çekme, removal, board wipe, koruma) tamamla ve komutanla uyumu zayıf kartları çıkar',guc:'güç ve kombo: destenin kazanma gücünü artır; komutanla güçlü sinerji, verimli tutorlar, kombo parçaları ve kazanma yolları ekle',koruma:'koruma ve dayanıklılık: komutanı ve kilit kalıcıları korumaya, masa silmeye karşı toparlanmaya, mezarlık/sürgün etkilerine karşı dayanıklılığa odaklan'};
async function upgrade(b,uid){
  const ds=await sbGet(`decks?id=eq.${encodeURIComponent(String(b.deckId||''))}&select=id,owner,is_public,commanders,cards`);const d=ds[0];
  if(!d||!(d.is_public||d.owner===uid))return {err:'notfound'};
  const focus=FOCUS[b.focus]?b.focus:'dengeli';const count=[5,10,20].includes(+b.count)?+b.count:10;const bracket=[2,3,4].includes(+b.bracket)?+b.bracket:3;
  const budget=b.budgetUSD>0?Math.round(b.budgetUSD):0;const key=`${focus}|${budget}|${count}|${bracket}`+(LNG[b.lang]?'|'+b.lang:'');
  const g=sig(d);const ex=(await sbGet(`deck_notes?deck_id=eq.${d.id}&select=sig,notes`))[0];const same=ex&&ex.sig===g&&ex.notes;
  if(same&&ex.notes.up&&ex.notes.up[key])return {up:ex.notes.up[key],key,cached:true,inT:0,outT:0};
  const names=[...new Set([...(d.commanders||[]),...(d.cards||[]).map(x=>x.n)])];const S=await scryFull(names);const get=n=>S[n.toLowerCase()]||S[n.split(' // ')[0].toLowerCase()];
  const ci=new Set((d.commanders||[]).flatMap(n=>(get(n)||{}).ci||[]));const gcNow=names.filter(n=>(get(n)||{}).gc).length;
  const gcMax=bracket<=2?0:bracket===3?3:99;
  const basicRe=/^(Forest|Island|Swamp|Mountain|Plains|Wastes)$/;
  const list=(d.cards||[]).map(x=>{const k=get(x.n)||{};return basicRe.test(x.n)?`${x.q} ${x.n}`:`${x.q} ${x.n} | ${k.c||''} | ${k.t||''}${k.gc?' | GC':''} | ${(k.o||'').replace(/\n/g,' / ').slice(0,260)}`}).join('\n');
  const cmdText=(d.commanders||[]).map(n=>{const k=get(n)||{};return `${n} | ${k.c||''} | ${k.t||''} | ${(k.o||'').replace(/\n/g,' / ')}`}).join('\n');
  const rc=roleCount((d.cards||[]).map(x=>({k:get(x.n),q:x.q})));
  const sys='Sen deneyimli bir Commander (EDH) deste kurucususun ve Türkçe yazıyorsun. '+STYLE+'\nSadece gerçek, Commander’da yasal kartlar öner. Komutanın renk kimliği dışına çıkma. Destede zaten olan kartı ekleme önerme.';
  const user=`Komutan (ad | mana | tür | metin):\n${cmdText}\nRenk kimliği: ${[...ci].join('')||'renksiz'}\nDestedeki görev sayıları (otomatik sayım): rampa ${rc.ramp}, kart çekme ${rc.draw}, removal ${rc.removal}, board wipe ${rc.wipe}, tutor ${rc.tutor}, koruma ${rc.protect}, arazi ${rc.land}\nHedef bracket: ${bracket} (Game Changer sınırı: ${gcMax===99?'yok':gcMax}; destede şu an ${gcNow} Game Changer var)\nBütçe: ${budget?('eklenecek kartların toplamı en fazla '+budget+' USD; ucuz ama etkili kartları seç'):'sınırsız'}\nOdak: ${FOCUS[focus]}\n\nDeste (adet ad | mana | tür | metin):\n${list}\n\nÖnce komutanın metnini ve destenin planını anla. Komutanla güçlü sinerjisi olan ya da destenin ana motoru olan kartları ÇIKARMA (kart metinlerine bakarak karar ver). Çıkarılacaklar en zayıf, temaya en az hizmet eden kartlar olsun. Görev sayılarını hesaba kat; olmayan bir eksikliği iddia etme.\nBu deste için ${count+Math.max(3,Math.ceil(count/2))} adet değişim öner (en iyiden başlayarak sırala; fazlası yedek). Her değişim bir kart ekler, bir kart çıkarır; deste 100 kartta kalır. Temel arazi çıkarmak serbest. TAM OLARAK bu biçimde, her değişim tek satır:\nEKLE: kart adı | ÇIKAR: kart adı | NEDEN: bir cümle`;
  const r=await retry(()=>claudeModel(NOTES_MODEL,lg(sys,b.lang),user,4000,true));
  const cand=[];for(const raw of r.text.split('\n')){const l=raw.replace(/\*\*/g,'').trim();const m=l.match(/EKLE:\s*(.+?)\s*\|\s*[ÇC]IKAR:\s*(.+?)\s*\|\s*NEDEN:\s*(.+)$/i);if(m)cand.push({add:m[1].trim(),cut:m[2].trim(),why:m[3].trim()})}
  const A=await scryFull([...new Set(cand.map(x=>x.add))]);const getA=n=>A[n.toLowerCase()]||A[n.split(' // ')[0].toLowerCase()];
  const inDeck=new Set(names.flatMap(n=>[n.toLowerCase(),n.split(' // ')[0].toLowerCase()]));const cutQ={};(d.cards||[]).forEach(x=>{cutQ[x.n.toLowerCase()]=(cutQ[x.n.toLowerCase()]||0)+x.q});
  const pairs=[];const usedA=new Set();let spent=0,gc=gcNow;
  for(const c of cand){if(pairs.length>=count)break;const a=getA(c.add);if(!a||a.leg!=='legal')continue;if(a.ci.some(x=>!ci.has(x)))continue;
    if(inDeck.has(a.n.toLowerCase())||usedA.has(a.n))continue;const cutK=Object.keys(cutQ).find(k=>k===c.cut.toLowerCase()||k.split(' // ')[0]===c.cut.toLowerCase());if(!cutK||cutQ[cutK]<=0)continue;
    const cutName=(d.cards||[]).find(x=>x.n.toLowerCase()===cutK).n;const cutGc=(get(cutName)||{}).gc;
    const ng=gc+(a.gc?1:0)-(cutGc?1:0);if(ng>gcMax&&a.gc)continue;
    if(budget&&(spent+(a.usd||0))>budget)continue;
    pairs.push({add:a.n,usd:a.usd,gc:a.gc,cut:cutName,why:c.why});usedA.add(a.n);cutQ[cutK]--;spent+=a.usd||0;gc=ng}
  const up={pairs,total:Math.round(spent*100)/100,asked:cand.length,at:new Date().toISOString(),focus,budget,count,bracket};
  const base=same?ex.notes:{summary:null,cards:{},done:[],total:0,complete:false};
  await sbUpsert('deck_notes',[{deck_id:d.id,sig:g,lang:'tr',notes:{...base,up:{...(same&&ex.notes.up||{}),[key]:up}},model:NOTES_MODEL}],'deck_id');
  return {up,key,inT:r.inT,outT:r.outT}}
module.exports=async(req,res)=>{
  if(req.method!=='POST'){res.status(405).json({error:'POST'});return}
  if(!AK()||!SK()){res.status(503).json({error:'notconfigured'});return}
  let b=req.body;if(typeof b==='string'){try{b=JSON.parse(b)}catch(e){b=null}}if(!b){res.status(400).json({error:'bad'});return}
  try{const u=await who(req);if(!u){res.status(401).json({error:'auth'});return}
    const lim=await checkLimits(u.id);if(lim){res.status(429).json({error:'limit',scope:lim});return}
    let r;
    if(b.action==='translate'){if(!Array.isArray(b.cards)){res.status(400).json({error:'bad'});return}
      r=await translate(b.cards);const rows=Object.entries(r.texts).map(([name,text])=>({name,lang:'tr',text:text.slice(0,2900),source:'ai'}));
      if(rows.length)await sbUpsert('card_texts',rows,'name,lang');
      await addUsage(u.id,r.inT,r.outT);res.status(200).json({texts:r.texts});return}
    if(b.action==='notes'){r=await notes(String(b.deckId||''),u.id,Math.max(0,parseInt(b.step)||0),b.lang);if(r.err){res.status(r.err==='restart'?409:404).json({error:r.err});return}
      if(!r.cached)await addUsage(u.id,r.inT,r.outT*20);res.status(200).json({notes:r.notes,total:r.total,cached:!!r.cached});return}
    if(b.action==='upgrade'){r=await upgrade(b,u.id);if(r.err){res.status(404).json({error:r.err});return}
      if(!r.cached)await addUsage(u.id,r.inT,r.outT*20);res.status(200).json({up:r.up,key:r.key,cached:!!r.cached});return}
    res.status(400).json({error:'action'})}
  catch(e){console.error(e);res.status(500).json({error:String(e&&e.message||e).slice(0,300)})}
};
