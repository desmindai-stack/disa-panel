// EDHPod masa müziği: resmi Magic: The Gathering YouTube kanalındaki albümler (YouTube oynatıcısıyla gömülü çalınır).
// Ayar: localStorage 'km-mus-v1' {on, vol(0-100), alb('mix'|id), x, y}
(function(){
  const ALB=[
    {id:'snc',tr:'Streets of New Capenna · Resmi Soundtrack (caz)',en:'Streets of New Capenna · Official Soundtrack (jazz)',v:'4bqCz5wd_T0'},
    {id:'neo',tr:'Kamigawa: Neon Dynasty · Resmi Soundtrack (15 parça)',en:'Kamigawa: Neon Dynasty · Official Soundtrack (15 tracks)',list:'PL3rP64NRtmbhJrSFVKxb_59X8mgmcbavK'},
    {id:'dft',tr:'Aetherdrift · Lo-Fi Beats (1 saat)',en:'Aetherdrift · Lo-Fi Beats (1 hour)',v:'oEEmESAFOto'},
    {id:'eoe',tr:'Edge of Eternities · Cosmic Synthwave (1 saat)',en:'Edge of Eternities · Cosmic Synthwave (1 hour)',v:'rXxR7j3Q5TA'}
  ];
  const KEY='km-mus-v1';let S={on:true,vol:30,alb:'mix',x:null,y:null,min:true};
  try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
  const en=()=>{try{return (JSON.parse(localStorage.getItem('km-ui-v1')||'{}').lang)==='en'}catch(e){return false}};
  const nm=a=>en()?a.en:a.tr;
  let P=null,ready=false,cur=null,gest=false,apiLoading=false,panel=null;
  const order=()=>S.alb==='mix'?ALB.map(a=>a.id):[S.alb];
  function pickNext(dir){const ids=ALB.map(a=>a.id);if(S.alb!=='mix')return S.alb;const i=cur?ids.indexOf(cur):-1;return ids[(i+(dir||1)+ids.length)%ids.length]}
  function loadApi(){if(window.YT&&YT.Player)return build();if(apiLoading)return;apiLoading=true;const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{prev&&prev();build()};
    const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s)}
  function ui(){if(panel)return panel;panel=document.createElement('div');panel.id='musp';
    panel.innerHTML=`<style>#musp{position:fixed;z-index:60;width:216px;background:rgba(12,16,14,.92);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:6px 8px 8px;box-shadow:0 8px 24px rgba(0,0,0,.5);opacity:.6;transition:opacity .2s;font:12px/1.3 system-ui,sans-serif;color:#dfe7e2}
      #musp:hover{opacity:1}#musp .mh{display:flex;align-items:center;gap:6px;cursor:move;user-select:none;margin-bottom:5px}#musp .mh b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}
      #musp button{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:inherit;border-radius:7px;padding:2px 7px;cursor:pointer;font-size:13px}#musp button:hover{background:rgba(255,255,255,.18)}
      #musp .yt{width:200px;height:200px;border-radius:8px;overflow:hidden;background:#000}#musp.min .yt{height:1px;opacity:0;pointer-events:none}#musp .yt iframe{width:200px;height:200px}#musp .mc{display:flex;gap:4px;margin-top:6px;align-items:center}#musp input[type=range]{flex:1;min-width:0}</style>
      <div class="mh" data-drag><span>🎵</span><b id="musT">…</b><button data-m="v" title="Videoyu göster/gizle">▢</button><button data-m="x" title="Kapat">✕</button></div>
      <div class="yt"><div id="musY"></div></div>
      <div class="mc"><button data-m="prev" title="Önceki albüm">⏮</button><button data-m="pp" id="musPP">⏯</button><button data-m="next" title="Sonraki albüm">⏭</button><input type="range" id="musV" min="0" max="100" value="${S.vol}"></div>`;
    document.body.appendChild(panel);panel.classList.toggle('min',!!S.min);place();
    panel.querySelector('[data-m="v"]').onclick=()=>{S.min=!S.min;save();panel.classList.toggle('min',S.min);place();window.dispatchEvent(new Event('musresize'))};
    panel.querySelector('[data-m="x"]').onclick=()=>MUS.set({on:false});
    panel.querySelector('[data-m="prev"]').onclick=()=>playAlb(pickNext(-1));panel.querySelector('[data-m="next"]').onclick=()=>playAlb(pickNext(1));
    panel.querySelector('[data-m="pp"]').onclick=()=>{if(!P||!ready)return;const st=P.getPlayerState();if(st===1)P.pauseVideo();else P.playVideo()};
    panel.querySelector('#musV').oninput=e=>MUS.set({vol:+e.target.value});
    const h=panel.querySelector('[data-drag]');let d=null;h.onpointerdown=e=>{if(e.target.tagName==='BUTTON')return;d={x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};h.setPointerCapture(e.pointerId)};
    h.onpointermove=e=>{if(!d)return;S.x=Math.max(0,Math.min(innerWidth-220,e.clientX-d.x));S.y=Math.max(0,Math.min(innerHeight-60,e.clientY-d.y));place()};h.onpointerup=()=>{if(d){d=null;save()}};
    addEventListener('resize',place);return panel}
  function place(){if(!panel)return;const hh=S.min?70:290;const x=S.x!=null?Math.min(S.x,innerWidth-220):12,y=S.y!=null?Math.min(S.y,innerHeight-hh+10):innerHeight-hh;panel.style.left=Math.max(0,x)+'px';panel.style.top=Math.max(0,y)+'px'}
  function build(){if(P||!S.on)return;ui();cur=cur||(S.alb==='mix'?ALB[Math.floor(Math.random()*ALB.length)].id:S.alb);const a=ALB.find(x=>x.id===cur)||ALB[0];
    /* YouTube API artık videoId'siz (yalnız playlist) oynatıcıyı "Invalid video id" ile reddediyor: önce geçerli bir videoyla kur, playlist ise hazır olunca yükle */
    const pv={autoplay:0,controls:1,rel:0,modestbranding:1,playsinline:1};const firstV=a.v||ALB.find(x=>x.v).v;
    P=new YT.Player('musY',{host:'https://www.youtube-nocookie.com',width:200,height:200,videoId:firstV,playerVars:pv,
      events:{onReady:()=>{ready=true;P.setVolume(S.vol);title();if(a.list){if(gest)P.loadPlaylist({listType:'playlist',list:a.list,index:0});else P.cuePlaylist({listType:'playlist',list:a.list,index:0})}else if(gest)P.playVideo()},
        onStateChange:e=>{if(e.data===0){const a2=ALB.find(x=>x.id===cur);if(a2&&a2.list){try{const l=P.getPlaylist()||[];if(P.getPlaylistIndex()<l.length-1)return}catch(_){}}playAlb(pickNext(1))}},
        onError:()=>playAlb(pickNext(1))}})}
  function title(){const a=ALB.find(x=>x.id===cur);const t=panel&&panel.querySelector('#musT');if(t&&a)t.textContent=nm(a)}
  function playAlb(id){cur=id;const a=ALB.find(x=>x.id===id);if(!a)return;if(!P||!ready){P=null;return build()}
    if(a.list)P.loadPlaylist({listType:'playlist',list:a.list,index:0});else P.loadVideoById(a.v);P.setVolume(S.vol);title()}
  function start(){if(!S.on)return;gest=true;if(P&&ready){const st=P.getPlayerState();if(st!==1&&st!==3)P.playVideo()}else loadApi()}
  const onGesture=()=>{if(!gest&&S.on)start()};['pointerdown','keydown'].forEach(e=>addEventListener(e,onGesture,{passive:true}));
  window.MUS={ALB,name:nm,get settings(){return Object.assign({},S)},get current(){return cur},
    set(o){const was=S.on;Object.assign(S,o);save();
      if('vol' in o&&P&&ready)P.setVolume(S.vol);if(panel){const v=panel.querySelector('#musV');if(v&&+v.value!==S.vol)v.value=S.vol}
      if('alb' in o&&S.on){if(P&&ready)playAlb(S.alb==='mix'?pickNext(1):S.alb);else cur=S.alb==='mix'?null:S.alb}
      if(o.on===false&&was){if(P){try{P.destroy()}catch(e){}P=null;ready=false}if(panel){panel.remove();panel=null}}
      if(o.on===true&&!was){gest=true;loadApi()}},
    next(){playAlb(pickNext(1))}};
  if(S.on)loadApi();
})();
