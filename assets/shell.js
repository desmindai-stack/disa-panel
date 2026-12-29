/* EDHPod iskeleti: üst menüyü tamamlar, telefonda alt menü, araçlar listesi, ana ekrana ekleme, internetsiz açılma */
(function(){
let S={lang:'en'};const rd=()=>{try{S=JSON.parse(localStorage.getItem('km-ui-v1'))||S}catch(e){}};rd();const L=(a,b)=>EDHI.t(a,b,S.lang);
const P=location.pathname;const at=p=>P.startsWith(p);
if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
const IC={decks:'<path d="M4 7l9-3 3 13-9 3z"/><path d="M15 6l5 2-3 11-2-1"/>',col:'<rect x="3.5" y="4" width="9" height="13" rx="1.5"/><path d="M15 6.5l4.6 1.3a1 1 0 0 1 .7 1.2L17.5 19"/><path d="M6.5 20.5h8"/>',trade:'<path d="M4 9h14l-4-4M20 15H6l4 4"/>',pod:'<circle cx="12" cy="12" r="4"/><circle cx="12" cy="3.6" r="1.6"/><circle cx="12" cy="20.4" r="1.6"/><circle cx="3.6" cy="12" r="1.6"/><circle cx="20.4" cy="12" r="1.6"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
/* Düzen masanın etrafında: Desteler · Kartlar · (Oyna) · Takas · Ekip */
const h=()=>location.hash;const inCards=()=>at('/kartlar')||at('/koleksiyon')||at('/tara');
const PL=()=>[['/masa/','🌐',L('Arkadaşlarla','With friends'),L('İnternette masa kur ya da kodla katıl','Host an online table or join with a code')],['/masa/oyun/','🤖',L('Tek başına','Solo'),L('Desteni botlara karşı dene','Try your deck against bots')],['/can/','❤️',L('Gerçek masada','At a real table'),L('Can sayacı: 2–6 kişi, komutan hasarı, zar','Life counter: 2–6 players, commander damage, dice')]];
const CS=()=>[['/kartlar/#ara','🔎',L('Kart bul','Find cards'),at('/kartlar')&&!/^#(setler|istek)$/.test(h())],['/koleksiyon/','📦',L('Bendekiler','What I own'),at('/koleksiyon')],['/kartlar/#istek','⭐',L('Alacaklarım','To buy'),at('/kartlar')&&h()==='#istek'],['/kartlar/#setler','🗂',L('Setler','Sets'),at('/kartlar')&&h()==='#setler'],['/tara/','📷',L('Kamerayla ekle','Add by camera'),false]];
function nav(){const n=document.getElementById('nav');if(!n)return;let c=n.querySelector('[data-k2=cards]');
  if(!c){const mk=(k,u,on)=>{const a=document.createElement('a');a.href=u;a.dataset.k2=k;if(on)a.className='on';n.append(a);return a};c=mk('cards','/kartlar/#ara',inCards());mk('trade','/takas/',at('/takas'));const b=mk('play','/masa/',at('/masa'));b.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();sheet()})}
  c.textContent=L('Kartlar','Cards');n.querySelector('[data-k2=trade]').textContent=L('Takas','Trade');n.querySelector('[data-k2=play]').textContent='▶ '+L('Oyna','Play');
  const f=n.querySelector('[data-k=friends],[data-r=arkadaslar]');if(f&&f.firstChild)f.firstChild.textContent=L('Ekip','Pod')}
function strip(){if(!at('/kartlar')&&!at('/koleksiyon'))return;let e=document.getElementById('cstrip');if(!e){e=document.createElement('div');e.id='cstrip';const m=document.getElementById('main');m.parentNode.insertBefore(e,m)}
  e.innerHTML=`<div class="w">${CS().map(x=>`<a href="${x[0]}" class="${x[3]?'on':''}">${x[1]} ${x[2]}</a>`).join('')}</div>`;const o=e.querySelector('.on');if(o)o.parentNode.scrollLeft=Math.max(0,o.offsetLeft-60)}
addEventListener('hashchange',()=>setTimeout(strip));addEventListener('edh-tab',strip);
function bar(){let b=document.getElementById('tabbar');if(!b){b=document.createElement('nav');b.id='tabbar';document.body.appendChild(b);document.body.classList.add('hastab')}
  const a=(u,k,t,on,x)=>`<a href="${u}" class="${on?'on':''}" ${x||''}>${svg(k)}<span>${t}</span></a>`;
  b.setAttribute('aria-label',L('Ana menü','Main menu'));b.innerHTML=a('/app/','decks',L('Desteler','Decks'),at('/app'))+a('/kartlar/#ara','col',L('Kartlar','Cards'),inCards())+`<button type="button" id="tabplay" class="${at('/masa')?'on':''}"><img src="/assets/logo-128.png" alt=""><span>${L('Oyna','Play')}</span></button>`+a('/takas/','trade',L('Takas','Trade'),at('/takas'))+a('/arkadaslar/','pod',L('Ekip','Pod'),at('/arkadaslar'),'data-k="friends"');
  document.getElementById('tabplay').onclick=sheet;if(window.EDHPres&&EDHPres.badge)EDHPres.badge()}
let IP=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();IP=e});
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
function sheet(){let d=document.getElementById('sheet');if(!d){d=document.createElement('dialog');d.id='sheet';document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target===d||e.target.closest('a,[data-x]'))d.close()})}
  const ios=/iPhone|iPad/.test(navigator.userAgent);d.innerHTML=`<div class="shi"><div class="grab" data-x></div><h2>${L('Nasıl oynayalım?','How do we play?')}</h2>${PL().map(x=>`<a href="${x[0]}"><i>${x[1]}</i><span><b>${x[2]}</b><small>${x[3]}</small></span></a>`).join('')}${standalone()?'':IP?`<button type="button" id="ipb"><i>📲</i><span><b>${L('Telefona yükle','Install')}</b><small>${L('Ana ekrana uygulama gibi eklenir','Adds the app to your home screen')}</small></span></button>`:ios?`<p>📲 ${L('Ana ekrana eklemek için Safari’de Paylaş → “Ana Ekrana Ekle”.','To install: Safari → Share → “Add to Home Screen”.')}</p>`:''}</div>`;
  const b=document.getElementById('ipb');if(b)b.onclick=async()=>{d.close();const p=IP;IP=null;p.prompt()};d.showModal()}
function paint(){rd();nav();bar();strip()}
function init(){const c=document.createElement('link');c.rel='stylesheet';c.href='/assets/shell.css?v=4';document.head.appendChild(c);paint();document.addEventListener('click',e=>{if(e.target.closest('#lang button'))setTimeout(paint,60)})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
