/* EDHPod ortak yardımcılar: kart arama, fiyat, desteye / koleksiyona / istek listesine ekleme. window.X */
(function(){
const X=window.X={};
X.$=id=>document.getElementById(id);
X.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const LS=X.LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
X.S=LS.get('km-ui-v1',{lang:'en'});const L=X.L=(a,b)=>EDHI.t(a,b,X.S.lang);
X.saveUI=o=>{Object.assign(X.S,o);LS.set('km-ui-v1',Object.assign(LS.get('km-ui-v1',{}),o))};
X.toast=m=>{let t=X.$('toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}const o=document.querySelector('dialog[open]');(o||document.body).appendChild(t);t.textContent=m;t.classList.add('on');clearTimeout(X.toast.h);X.toast.h=setTimeout(()=>t.classList.remove('on'),2800)};
const AU=()=>window.EDHAuth||{};X.uid=()=>AU().user&&AU().user.id;const sb=()=>AU().sb;
/* ---- fiyat ---- */
let RATE=LS.get('km-rate-v1',{r:0,t:0}),EUR=LS.get('km-rate-eur',{r:0});
X.rates=async()=>{if(Date.now()-(RATE.t||0)<12*36e5&&RATE.r&&EUR.r)return;try{const x=await fetch('https://open.er-api.com/v6/latest/USD').then(r=>r.json());if(x.rates&&x.rates.TRY){RATE={r:x.rates.TRY,t:Date.now()};EUR={r:x.rates.EUR};LS.set('km-rate-v1',RATE);LS.set('km-rate-eur',EUR)}}catch(e){}};
X.rate=()=>RATE.r||0;
const num=v=>v==null||v===''?null:+v;
X.usd=(k,foil)=>{const p=k.prices||{};const a=num(p.usd),b=num(p.usd_foil)??num(p.usd_etched);const e=num(foil?p.eur_foil:p.eur);const v=foil?(b??a):(a??b);return v!=null?v:e!=null&&EUR.r?e/EUR.r:null};
X.cur=()=>X.S.cur||'USD';X.sym=c=>({TRY:'TL',EUR:'€',USD:'$'})[c||X.cur()];X.loc=()=>EDHI.loc();
X.fromUsd=(u,c)=>{c=c||X.cur();return c==='TRY'?(RATE.r?u*RATE.r:null):c==='EUR'?(EUR.r?u*EUR.r:null):u};X.toUsd=(v,c)=>{c=c||X.cur();return c==='TRY'?(RATE.r?v/RATE.r:null):c==='EUR'?(EUR.r?v/EUR.r:null):v};
X.num=t=>{t=String(t).replace(/[^\d.,]/g,'');const m=t.match(/^(.*)[.,](\d{1,2})$/);return parseFloat(m?m[1].replace(/[.,]/g,'')+'.'+m[2]:t.replace(/[.,]/g,''))};
X.fmt=u=>{if(u==null)return '–';let c=X.cur(),v=X.fromUsd(u,c);if(v==null){c='USD';v=u}if(c==='TRY')return Math.round(v).toLocaleString('tr-TR')+' TL';const t=v.toLocaleString(X.loc(),{minimumFractionDigits:2,maximumFractionDigits:2});return c==='USD'?EDHI.usd(t):t+' €'};
/* ---- Scryfall: sıraya koyar (saniyede ~8), 429'da bekler ---- */
let chain=Promise.resolve();const zz=ms=>new Promise(r=>setTimeout(r,ms));
X.sf=(path,opt)=>{const go=async()=>{for(let i=0;i<4;i++){let r;try{r=await fetch(path.startsWith('http')?path:'https://api.scryfall.com'+path,opt)}catch(e){if(i===3)throw e;await zz(900);continue}if(r.status===429){await zz(1500*(i+1));continue}const j=await r.json();if(!r.ok&&r.status!==404)throw new Error(j.details||r.status);return j}throw new Error('scryfall')};const p=chain.then(go,go);chain=p.then(()=>zz(110),()=>zz(110));return p};
X.img=(k,s='normal')=>{const u=k.image_uris||(k.card_faces&&k.card_faces[0]&&k.card_faces[0].image_uris)||{};return u[s]||''};
X.face=(k,f)=>k.oracle_text!=null?k[f]:((k.card_faces||[]).map(c=>(f==='oracle_text'?c.name+'\n':'')+(c[f]||'')).join(f==='oracle_text'?'\n\n':' // '));
X.mana=t=>X.esc(t||'').replace(/\{([^}]+)\}/g,(m,x)=>/^[WUBRG]$/.test(x)?`<i class="pip ${x}">${x}</i>`:`<i class="pip C">${x==='T'?'↷':x}</i>`);
X.auto=async q=>q.trim().length<2?[]:((await X.sf('/cards/autocomplete?q='+encodeURIComponent(q))).data||[]);
/* yazarken öneri kutusu */
X.suggest=(inp,cb)=>{const box=document.createElement('div');box.className='xac';box.hidden=true;inp.parentNode.style.position='relative';inp.after(box);let t,n=0,sel=-1;const close=()=>{box.hidden=true;sel=-1};const pick=v=>{close();cb(v)};
  inp.setAttribute('autocomplete','off');inp.addEventListener('input',()=>{clearTimeout(t);const my=++n;const q=inp.value;if(q.trim().length<2){close();return}t=setTimeout(async()=>{let a=[];try{a=(await X.auto(q)).filter(x=>{const p=x.split(' // ');return p[0]!==p[1]})}catch(e){}if(my!==n)return;box.innerHTML=a.slice(0,8).map(x=>`<button type="button">${X.esc(x)}</button>`).join('');box.hidden=!a.length;sel=-1},180)});
  inp.addEventListener('keydown',e=>{const b=[...box.children];if(e.key==='Escape'){close();return}if(box.hidden){if(e.key==='Enter'){n++;clearTimeout(t);cb(inp.value,1)}return}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:-1)+b.length)%b.length;b.forEach((x,i)=>x.classList.toggle('on',i===sel))}else if(e.key==='Enter'){e.preventDefault();n++;clearTimeout(t);if(sel>=0)pick(b[sel].textContent);else{close();cb(inp.value,1)}}});
  box.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();n++;pick(b.textContent)}});inp.addEventListener('blur',()=>setTimeout(close,150))};
/* ---- desteler ---- */
X.decks=()=>LS.get('km-decks-v1',[]);
X.pullDecks=async()=>{if(!X.uid()||X.decks().length)return X.decks();const r=await sb().from('decks').select('*').eq('owner',X.uid()).order('updated_at',{ascending:false});if(r.data&&r.data.length)LS.set('km-decks-v1',r.data.map(d=>({id:d.id,name:d.name,cmd:d.commanders||[],cards:d.cards||[],pub:d.is_public,owner:d.owner,remote:true,created:Date.parse(d.created_at),updated:Date.parse(d.updated_at)})));return X.decks()};
const nz=s=>String(s).split(' // ')[0].toLowerCase();
X.inDeck=(d,n)=>d.cmd.some(x=>nz(x)===nz(n))||(d.cards||[]).some(x=>nz(x.n)===nz(n));
X.addToDeck=async(id,k)=>{const a=X.decks();const d=a.find(x=>x.id===id);if(!d)return false;const basic=/\bBasic\b/.test(k.type_line||'');const h=(d.cards||[]).find(x=>nz(x.n)===nz(k.name));if(!basic&&X.inDeck(d,k.name)&&!/any number of cards named/i.test(X.face(k,'oracle_text')))return 'var';if(h)h.q++;else d.cards.push({n:k.name,q:1});d.updated=Date.now();LS.set('km-decks-v1',a);
  if(X.uid()&&sb()&&(!d.owner||d.owner===X.uid())){const r=await sb().from('decks').upsert({id:d.id,name:d.name,commanders:d.cmd,cards:d.cards,is_public:d.pub===true});if(r.error){X.toast(L('Hesaba kaydedilemedi: ','Could not save: ')+r.error.message)}}return true};
X.fits=(d,k)=>{const C=LS.get('km-cards-v1',{});const cs=d.cmd.map(n=>C[n.toLowerCase()]||C[nz(n)]);if(!cs.length||cs.some(c=>!c))return true;const ci=new Set(cs.flatMap(c=>c.ci||[]));return (k.color_identity||[]).every(x=>ci.has(x))};
/* ---- koleksiyon (koleksiyon sayfasıyla aynı kayıt) ---- */
X.col=()=>LS.get('km-col-v1',{items:[],pub:false,upd:0,base:null,dirty:0});
const colSave=(c,P)=>{c.upd=Date.now();c.dirty=1;LS.set('km-col-v1',c);if(P)LS.set('km-colp-v1',P);OWN=null};
X.addToCol=(k,q=1,foil=0,folder)=>{const c=X.col();const P=LS.get('km-colp-v1',{d:'',p:{}});const f=foil?1:0,b=folder||'';const it=c.items.find(y=>y.id===k.id&&(y.f?1:0)===f&&(y.b||'')===b);if(it)it.q+=q;else{const o={id:k.id,n:k.name,s:k.set,sn:k.set_name,cn:k.collector_number,r:(k.rarity||'')[0],q,f,t:Date.now()};if(b)o.b=b;c.items.push(o)}const p=k.prices||{};P.p[k.id]=[num(p.usd),num(p.usd_foil)??num(p.usd_etched),num(p.eur),num(p.eur_foil)];colSave(c,P)};
X.takeFromCol=(id,q,foil,name)=>{const c=X.col();let left=q;const run=f=>c.items.forEach(it=>{if(left>0&&f(it)){const m=Math.min(it.q,left);it.q-=m;left-=m}});run(it=>it.id===id&&(it.f?1:0)===(foil?1:0));run(it=>it.id===id);run(it=>nz(it.n)===nz(name));c.items=c.items.filter(it=>it.q>0);colSave(c);return q-left};
let OWN=null;X.owned=n=>{if(!OWN){OWN=new Map();X.col().items.forEach(it=>OWN.set(nz(it.n),(OWN.get(nz(it.n))||0)+it.q))}return OWN.get(nz(n))||0};
/* ---- hesapla eşitlenen küçük listeler (istek, takas geçmişi). Tablo yoksa yalnız cihazda kalır ---- */
X.list=(kind,key)=>{const o={data:LS.get(key,{items:[],t:0}),remote:null};let tm;
  o.save=()=>{o.data.t=Date.now();LS.set(key,o.data);if(!X.uid()||o.remote===false)return;clearTimeout(tm);tm=setTimeout(async()=>{const r=await sb().from('user_lists').upsert({owner:X.uid(),kind,data:o.data,updated_at:new Date().toISOString()});o.remote=!r.error;o.on&&o.on()},700)};
  o.pull=async()=>{if(!X.uid())return;const r=await sb().from('user_lists').select('data').eq('owner',X.uid()).eq('kind',kind).maybeSingle();if(r.error){o.remote=false;o.on&&o.on();return}o.remote=true;const d=r.data&&r.data.data;if(!d){if(o.data.items.length)o.save()}else if(!o.data.t||d.t>o.data.t){if(o.data.items.length&&!o.data.own){const m=new Map(d.items.map(x=>[x.id||x.t,x]));o.data.items.forEach(x=>m.has(x.id||x.t)||m.set(x.id||x.t,x));d.items=[...m.values()]}o.data=d;o.data.own=1;LS.set(key,o.data)}else if(d.t<o.data.t)o.save();o.on&&o.on()};return o};
X.wish=X.list('wish','km-wish-v1');
X.wishHas=n=>X.wish.data.items.some(x=>nz(x.n)===nz(n));
X.wishAdd=k=>{if(X.wishHas(k.name))return false;X.wish.data.items.unshift({id:k.id,n:k.name,s:k.set,sn:k.set_name,q:1,u:X.usd(k),t:Date.now()});X.wish.save();return true};
X.wishDel=n=>{X.wish.data.items=X.wish.data.items.filter(x=>nz(x.n)!==nz(n));X.wish.save()};
X.dlg=()=>{let d=X.$('xd');if(!d){d=document.createElement('dialog');d.id='xd';d.className='xd';document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-x]'))d.close()});d.addEventListener('close',()=>{const t=X.$('toast');if(t)document.body.appendChild(t)})}return d};
X.head=t=>`<div class="xh"><h2>${t}</h2><button class="btn sm" data-x aria-label="${L('Kapat','Close')}">✕</button></div>`;
X.rates();
})();
