/* yeni sayfaların ortak üst çubuğu */
(function(){const {S,L,$,esc,saveUI}=X;X.onLang=[];const AU=window.EDHAuth;
function paint(){document.documentElement.lang=S.lang;document.querySelectorAll('#lang button').forEach(b=>b.classList.toggle('on',b.dataset.lg===S.lang));
  document.querySelectorAll('#nav a[data-k]').forEach(a=>{const t={decks:L('Destelerim','My decks'),add:L('Deste ekle','Add deck'),col:L('Koleksiyon','Collection'),tables:L('Masalar','Tables'),friends:L('Arkadaşlar','Friends')}[a.dataset.k];if(a.firstChild)a.firstChild.textContent=t});if(window.EDHPres&&EDHPres.badge)EDHPres.badge();
  $('foot').textContent=L('EDHPod resmi olmayan bir hayran içeriğidir; Wizards of the Coast tarafından onaylanmamıştır. Kart verisi ve fiyatlar Scryfall’dan, TL değeri güncel kurla hesaplanır.','EDHPod is unofficial Fan Content, not approved by Wizards of the Coast. Card data and prices from Scryfall.');
  const u=$('user');if(u)u.innerHTML=X.uid()?`<a class="av" href="/app/#/giris" style="text-decoration:none">${esc((AU.name()[0]||'?').toUpperCase())}</a>`:`<a class="btn sm" href="/app/#/giris">${L('Giriş','Sign in')}</a>`}
document.addEventListener('click',e=>{const b=e.target.closest('#lang button');if(b){saveUI({lang:b.dataset.lg});paint();X.onLang.forEach(f=>f())}});
paint();if(AU)AU.on(()=>{paint();if(X.uid()){X.wish.pull();X.pullDecks()}})})();
