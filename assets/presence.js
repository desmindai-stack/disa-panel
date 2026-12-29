// EDHPod site geneli çevrimiçi + davet + arkadaşlık isteği rozeti.
// Masalar sayfası kendi 'lobby' kanalını açar; orada window.EDHPRES_NOCH=true ile yalnız rozet çalışır.
(function(){
  const A=window.EDHAuth;if(!A||!A.sb)return;const sb=A.sb;
  const lang=()=>{try{return (JSON.parse(localStorage.getItem('km-ui-v1'))||{}).lang||'en'}catch(e){return 'en'}};
  const L=(a,b)=>EDHI.t(a,b,lang());
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const P={online:{},ch:null,uid:null,pending:0,subs:[],page:document.body&&document.body.dataset.page||'site'};
  P.on=f=>{P.subs.push(f);try{f(P)}catch(e){}};
  const emit=()=>P.subs.forEach(f=>{try{f(P)}catch(e){console.error(e)}});
  P.send=p=>P.ch?P.ch.send({type:'broadcast',event:'invite',payload:p}):Promise.reject(new Error('offline'));
  function badge(){document.querySelectorAll('[data-k="friends"],[data-r="arkadaslar"]').forEach(a=>{let b=a.querySelector('.nbadge');
    if(P.pending){if(!b){b=document.createElement('span');b.className='nbadge';a.appendChild(b)}b.textContent=P.pending}else if(b)b.remove()})}
  P.badge=badge;
  async function countPending(){if(!P.uid){P.pending=0;badge();return}
    const r=await sb.from('friendships').select('from_id',{count:'exact',head:true}).eq('to_id',P.uid).eq('status','pending');
    P.pending=r.count||0;badge();emit()}
  P.refresh=countPending;
  function inviteBar(p){let el=document.getElementById('pinv');if(!el){el=document.createElement('div');el.id='pinv';document.body.appendChild(el)}
    el.innerHTML=`<div class="invbar">✉️ <span><b>${esc(p.from)}</b> ${L('seni','invites you to')} <b>${esc(p.tname)}</b> ${L('masasına çağırıyor','')}</span><a class="btn sm pri" href="/masa/?kod=${encodeURIComponent(p.code)}">${L('Masaya git','Go to table')}</a><button class="btn sm ghost" id="pinvx">✕</button></div>`;
    document.getElementById('pinvx').onclick=()=>el.innerHTML=''}
  let FCH=null;
  function connect(){const id=A.user&&A.user.id||null;if(id===P.uid)return;
    if(P.ch){sb.removeChannel(P.ch);P.ch=null}if(FCH){sb.removeChannel(FCH);FCH=null}
    P.uid=id;P.online={};countPending();emit();if(!id)return;
    FCH=sb.channel('fr-'+id).on('postgres_changes',{event:'*',schema:'public',table:'friendships'},()=>{countPending()}).subscribe();
    if(window.EDHPRES_NOCH)return;
    const ch=sb.channel('lobby',{config:{presence:{key:id}}});P.ch=ch;
    ch.on('presence',{event:'sync'},()=>{const st=ch.presenceState();P.online={};for(const k in st)P.online[k]=st[k][0];emit()})
      .on('broadcast',{event:'invite'},({payload:p})=>{if(p&&p.to===P.uid)inviteBar(p)})
      .subscribe(s=>{if(s==='SUBSCRIBED')ch.track({name:A.name(),page:P.page})})}
  A.on(connect);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)countPending()});
  window.EDHPres=P;
})();
