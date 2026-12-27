// Eski adres (disa-panel.vercel.app) → edhpod.vercel.app. İlk seferde kayıtlar da taşınır, sonra hep yönlendirir.
(function(){if(location.hostname!=='disa-panel.vercel.app')return;try{if(localStorage.getItem('claude-iso'))return}catch(e){}
  var next=(location.pathname==='/'||location.pathname==='/index.html'?'/disa/':location.pathname)+location.hash,data='';
  try{if(!localStorage.getItem('edhpod-moved-v2')){var o={};for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(/^(disa-|km-)/.test(k)&&!/^km-(cards|tr|trsrc|game)/.test(k))o[k]=localStorage.getItem(k)}
    data=encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(o)))));localStorage.setItem('edhpod-moved-v2','1')}}catch(e){}
  location.replace('https://edhpod.vercel.app/'+(data?'#import='+data+'&next='+encodeURIComponent(next):next.slice(1)));
})();
