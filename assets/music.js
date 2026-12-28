// EDHPod masa müziği: resmi Magic: The Gathering YouTube kanalındaki albümler (YouTube oynatıcısıyla gömülü çalınır).
// Ayar: localStorage 'km-mus-v1' {on, vol(0-100), alb('mix'|id), x, y}
(function(){
  const ALB=[
    {id:'snc',tr:'Streets of New Capenna · Resmi Soundtrack (caz)',en:'Streets of New Capenna · Official Soundtrack (jazz)',v:'4bqCz5wd_T0'},
    {id:'neo',tr:'Kamigawa: Neon Dynasty · Resmi Soundtrack (15 parça)',en:'Kamigawa: Neon Dynasty · Official Soundtrack (15 tracks)',list:'PL3rP64NRtmbhJrSFVKxb_59X8mgmcbavK'},
    {id:'dft',tr:'Aetherdrift · Lo-Fi Beats (1 saat)',en:'Aetherdrift · Lo-Fi Beats (1 hour)',v:'oEEmESAFOto'},
    {id:'eoe',tr:'Edge of Eternities · Cosmic Synthwave (1 saat)',en:'Edge of Eternities · Cosmic Synthwave (1 hour)',v:'rXxR7j3Q5TA'},
    {id:'khm',tr:'Kaldheim Metal Radio · Viking metal (50 dk)',en:'Kaldheim Metal Radio · Viking metal (50 min)',v:'kh2evLUo-ss'},
    {id:'sncv',tr:'New Capenna Şarkıları · vokalli (10 parça)',en:'New Capenna Songs · with vocals (10 tracks)',vids:['AWblwl-rcH8','Bd3U_truU0A','6pP93HHiV0Y','6zZIxM_Kxxg','1AV3GhYncM8','xTZILb74FV0','nMPfXB-whY8','8_lwWvSv7rE','5_kMe8b_M7I','_qk_ESWyeUw']},
    {id:'trl',tr:'Fragman şarkıları · Lorwyn ve Reality Fracture',en:'Trailer songs · Lorwyn and Reality Fracture',vids:['mCQ5EF69rSQ','oF8ouCqIAiY']}
  ];
  const KEY='km-mus-v1';let S={on:true,vol:30,alb:'mix',x:null,y:null,min:true};
  try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
  const en=()=>{try{return (JSON.parse(localStorage.getItem('km-ui-v1')||'{}').lang)==='en'}catch(e){return false}};
  const nm=a=>en()?a.en:a.tr;
  let P=null,ready=false,cur=null,gest=false,apiLoading=false,panel=null;
  const order=()=>S.alb==='mix'?ALB.map(a=>a.id):[S.alb];
  const multi=a=>!!(a&&(a.list||a.vids));const loadL=(a,play)=>a.vids?(play?P.loadPlaylist(a.vids,0):P.cuePlaylist(a.vids,0)):(play?P.loadPlaylist({listType:'playlist',list:a.list,index:0}):P.cuePlaylist({listType:'playlist',list:a.list,index:0}));
  /* çok parçalı albümde önce parça atlar, bitince sıradaki albüme geçer */
  function step(dir){const a=ALB.find(x=>x.id===cur);if(P&&ready&&multi(a))try{const l=P.getPlaylist()||[],i=P.getPlaylistIndex();if(i+dir>=0&&i+dir<l.length){P.playVideoAt(i+dir);return}}catch(e){}playAlb(pickNext(dir))}
  function pickNext(dir){const ids=ALB.map(a=>a.id);if(S.alb!=='mix')return S.alb;const i=cur?ids.indexOf(cur):-1;return ids[(i+(dir||1)+ids.length)%ids.length]}
  function loadApi(){if(window.YT&&YT.Player)return build();if(apiLoading)return;apiLoading=true;const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{prev&&prev();build()};
    const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s)}
  function ui(){if(panel)return panel;panel=document.createElement('div');panel.id='musp';
    panel.innerHTML=`<style>#musp{position:fixed;z-index:60;width:216px;background:rgba(12,16,14,.92);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:6px 8px 8px;box-shadow:0 8px 24px rgba(0,0,0,.5);opacity:.6;transition:opacity .2s;font:12px/1.3 system-ui,sans-serif;color:#dfe7e2}
      #musp:hover{opacity:1}#musp .mh{display:flex;align-items:center;gap:6px;cursor:move;user-select:none;margin-bottom:5px}#musp .mh b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}
      #musp button{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:inherit;border-radius:7px;padding:2px 7px;cursor:pointer;font-size:13px}#musp button:hover{background:rgba(255,255,255,.18)}
      #musp .yt{width:200px;height:200px;border-radius:8px;overflow:hidden;background:#000}#musp.min .yt{height:1px;opacity:0;pointer-events:none}#musp .yt iframe{width:200px;height:200px}#musp .mc{display:flex;gap:4px;margin-top:6px;align-items:center}#musp input[type=range]{flex:1;min-width:0}#musp select{width:100%;margin-top:6px;background:#1a211d;color:inherit;border:1px solid rgba(255,255,255,.14);border-radius:7px;padding:4px 6px;font:inherit}#musp .mnote{display:none}#musp.tiny{width:44px;height:44px;padding:0;border-radius:50%;overflow:hidden;opacity:.9}#musp.tiny>*:not(style):not(.mnote){position:absolute;opacity:0;pointer-events:none}#musp.tiny .mnote{display:block;width:44px;height:44px;border:0;background:none;font-size:20px;padding:0}</style>
      <button class="mnote" type="button" aria-label="Müzik kutusunu aç">🎵</button>
      <div class="mh" data-drag><span>🎵</span><b id="musT">…</b><button data-m="v" title="Videoyu göster/gizle">▢</button><button data-m="x" title="Kapat">✕</button></div>
      <div class="yt"><div id="musY"></div></div>
      <div class="mc"><button data-m="prev" title="Önceki parça">⏮</button><button data-m="pp" id="musPP">⏯</button><button data-m="next" title="Sonraki parça">⏭</button><input type="range" id="musV" min="0" max="100" value="${S.vol}" aria-label="Müzik sesi"></div><select id="musA" aria-label="Albüm"></select>`;
    document.body.appendChild(panel);panel.classList.toggle('min',!!S.min);panel.classList.toggle('tiny',innerWidth<700);place();
    panel.querySelector('.mnote').onclick=()=>{panel.classList.remove('tiny');place()};document.addEventListener('pointerdown',e=>{if(panel&&innerWidth<700&&!panel.contains(e.target)&&!panel.classList.contains('tiny')){panel.classList.add('tiny');place()}});
    panel.querySelector('[data-m="v"]').onclick=()=>{S.min=!S.min;save();panel.classList.toggle('min',S.min);place();window.dispatchEvent(new Event('musresize'))};
    panel.querySelector('[data-m="x"]').onclick=()=>MUS.set({on:false});
    panel.querySelector('[data-m="prev"]').onclick=()=>step(-1);panel.querySelector('[data-m="next"]').onclick=()=>step(1);
    const sel=panel.querySelector('#musA');sel.innerHTML=ALB.map(a=>`<option value="${a.id}">${nm(a)}</option>`).join('');sel.onchange=()=>{if(S.alb!=='mix'){S.alb=sel.value;save()}gest=true;playAlb(sel.value)};
    panel.querySelector('[data-m="pp"]').onclick=()=>{if(!P||!ready)return;const st=P.getPlayerState();if(st===1)P.pauseVideo();else P.playVideo()};
    panel.querySelector('#musV').oninput=e=>MUS.set({vol:+e.target.value});
    const h=panel.querySelector('[data-drag]');let d=null;h.onpointerdown=e=>{if(e.target.tagName==='BUTTON')return;d={x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};h.setPointerCapture(e.pointerId)};
    h.onpointermove=e=>{if(!d)return;S.x=Math.max(0,Math.min(innerWidth-220,e.clientX-d.x));S.y=Math.max(0,Math.min(innerHeight-60,e.clientY-d.y));place()};h.onpointerup=()=>{if(d){d=null;save()}};
    addEventListener('resize',place);return panel}
  addEventListener('resize',()=>{if(!panel)return;const m=innerWidth<700;if(m!==place.m){place.m=m;panel.classList.toggle('tiny',m)}place()});
  function place(){if(!panel)return;if(innerWidth<700&&panel.classList.contains('tiny')){panel.style.left=(innerWidth-54)+'px';panel.style.top=(innerHeight-196)+'px';return}if(innerWidth>=700)panel.classList.remove('tiny');const hh=S.min?112:332;const col=document.body.classList.contains('feedcol')&&S.x==null;const fw=col?parseFloat(getComputedStyle(document.getElementById('feed')||panel).width)||264:0;panel.style.width=col?fw+'px':'';const x=S.x!=null?Math.min(S.x,innerWidth-220):col?innerWidth-fw-12:12,y=S.y!=null?Math.min(S.y,innerHeight-hh+10):innerHeight-hh;panel.style.left=Math.max(0,x)+'px';panel.style.top=Math.max(0,y)+'px'}
  function build(){if(P||!S.on)return;ui();cur=cur||(S.alb==='mix'?ALB[Math.floor(Math.random()*ALB.length)].id:S.alb);const a=ALB.find(x=>x.id===cur)||ALB[0];
    /* YouTube API artık videoId'siz (yalnız playlist) oynatıcıyı "Invalid video id" ile reddediyor: önce geçerli bir videoyla kur, playlist ise hazır olunca yükle */
    const pv={autoplay:0,controls:1,rel:0,modestbranding:1,playsinline:1};const firstV=a.v||ALB.find(x=>x.v).v;
    P=new YT.Player('musY',{host:'https://www.youtube-nocookie.com',width:200,height:200,videoId:firstV,playerVars:pv,
      events:{onReady:()=>{ready=true;P.setVolume(S.vol);title();if(multi(a))loadL(a,gest);else if(gest)P.playVideo()},
        onStateChange:e=>{if(e.data===1)title();if(e.data===0){const a2=ALB.find(x=>x.id===cur);if(multi(a2)){try{const l=P.getPlaylist()||[];if(P.getPlaylistIndex()<l.length-1)return}catch(_){}}playAlb(pickNext(1))}},
        onError:e=>{MUS.err=[cur,e.data];step(1)}}})}
  function title(){const a=ALB.find(x=>x.id===cur);const t=panel&&panel.querySelector('#musT');if(!t||!a)return;let tk='';if(multi(a))try{tk=((P.getVideoData()||{}).title||'').split(/ [|/]{1,2} /)[0]}catch(e){}t.textContent=tk?tk+' · '+nm(a).split(' · ')[0]:nm(a);t.title=t.textContent;const s=panel.querySelector('#musA');if(s)s.value=cur}
  function playAlb(id){cur=id;const a=ALB.find(x=>x.id===id);if(!a)return;if(!P||!ready){P=null;return build()}
    if(multi(a))loadL(a,true);else P.loadVideoById(a.v);P.setVolume(S.vol);title()}
  function start(){if(!S.on)return;gest=true;if(P&&ready){const st=P.getPlayerState();if(st!==1&&st!==3)P.playVideo()}else loadApi()}
  const onGesture=()=>{if(!gest&&S.on)start()};['pointerdown','keydown'].forEach(e=>addEventListener(e,onGesture,{passive:true}));
  window.MUS={ALB,name:nm,get settings(){return Object.assign({},S)},get current(){return cur},
    set(o){const was=S.on;Object.assign(S,o);save();
      if('vol' in o&&P&&ready)P.setVolume(S.vol);if(panel){const v=panel.querySelector('#musV');if(v&&+v.value!==S.vol)v.value=S.vol}
      if('alb' in o&&S.on){if(P&&ready)playAlb(S.alb==='mix'?pickNext(1):S.alb);else cur=S.alb==='mix'?null:S.alb}
      if(o.on===false&&was){if(P){try{P.destroy()}catch(e){}P=null;ready=false}if(panel){panel.remove();panel=null}}
      if(o.on===true&&!was){gest=true;loadApi()}},
    next(){step(1)},play:id=>{gest=true;playAlb(id)},get track(){try{return [P.getPlayerState(),P.getVideoData().title,P.getVideoData().author,(P.getPlaylist()||[]).length]}catch(e){return null}}};
  if(S.on)loadApi();
})();
