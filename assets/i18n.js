/* Dil ve para birimi: tr / en / de. İlk girişte tarayıcı dilinden seçilir; Türkçe ve Almanca dışındaki herkes İngilizce görür. */
(function(){
/* Doldurulunca altbilgide görünür */
const DONATE='',CONTACT='';
const K='km-ui-v1';let u={};try{u=JSON.parse(localStorage.getItem(K))||{}}catch(e){}
const nl=((navigator.languages&&navigator.languages[0])||navigator.language||'en').toLowerCase(),p=nl.slice(0,2);let ch=0;
if(!/^(tr|en|de)$/.test(u.lang||'')){u.lang=p==='tr'?'tr':p==='de'?'de':'en';ch=1}
if(!u.cur){u.cur=u.lang==='tr'?'TRY':/^(de|fr|it|nl|pt|es|el|fi|sk|sl|et|lv|lt|hr)$/.test(p)&&!/-(br|mx|ar|cl|co|pe|us|ch)$/.test(nl)?'EUR':'USD';ch=1}
if(ch)try{localStorage.setItem(K,JSON.stringify(u))}catch(e){}
document.documentElement.lang=u.lang;
if(u.lang==='de')document.write('<script src="/assets/de.js?v=1"><\/script>');
let PT=null;const MEM=new Map(),q=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function pats(){PT=[];for(const k in window.EDHDE){if(!/\{\d\}/.test(k))continue;const lit=k.replace(/\{\d+\}/g,'');if(lit.trim().length<2)continue;PT.push([new RegExp('^'+k.split(/\{\d+\}/).map(q).join('([\\s\\S]*?)')+'$'),window.EDHDE[k],lit.length])}PT.sort((a,b)=>b[2]-a[2])}
function de(b){const D=window.EDHDE;if(!D||typeof b!=='string')return b;if(Object.prototype.hasOwnProperty.call(D,b))return D[b];if(MEM.has(b))return MEM.get(b);if(!PT)pats();let r=b;for(const [re,t] of PT){const m=re.exec(b);if(m){r=t.replace(/\{(\d+)\}/g,(x,i)=>m[+i+1]??'');break}}if(MEM.size>800)MEM.clear();MEM.set(b,r);return r}
const cur=()=>{try{return JSON.parse(localStorage.getItem(K))||{}}catch(e){return u}};
window.EDHI={t:(a,b,l)=>l==='tr'?a:l==='de'?de(b):b,lang:()=>cur().lang||'en',usd:s=>cur().lang==='en'||!cur().lang?'$'+s:s+' $',loc:()=>({tr:'tr-TR',de:'de-DE'})[cur().lang]||'en-GB'};
/* Almanca sözlük yalnız gerektiğinde iner */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lg]');if(!b||b.dataset.lg!=='de'||window.EDHDE)return;e.preventDefault();e.stopImmediatePropagation();const o=cur();o.lang='de';localStorage.setItem(K,JSON.stringify(o));location.reload()},true);
/* altbilgi bağlantıları */
function foot(){const f=document.getElementById('foot');if(!f)return;let e=document.getElementById('flinks');if(!e){e=document.createElement('p');e.id='flinks';if(f.classList.contains('w'))e.className='w';e.style.cssText='margin-top:8px;margin-bottom:0;display:flex;gap:16px;flex-wrap:wrap';f.after(e)}const l=cur().lang,t=(a,b)=>EDHI.t(a,b,l);e.innerHTML=`<a href="/privacy/">${t('Gizlilik','Privacy')}</a>`+(DONATE?`<a href="${DONATE}" target="_blank" rel="noopener">☕ ${t('EDHPod’a destek ol','Support EDHPod')}</a>`:'')+(CONTACT?`<a href="mailto:${CONTACT}">${CONTACT}</a>`:'')}
document.addEventListener('DOMContentLoaded',foot);document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-lg]'))setTimeout(foot,60)});
window.EDHI.contact=CONTACT;window.EDHI.donate=DONATE;
})();
