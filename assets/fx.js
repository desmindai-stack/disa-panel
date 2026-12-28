// EDHPod masa efektleri: parçacıklar (canvas) + kart animasyonları (Web Animations API).
// Kapatma: UI ayarı (EDHFX.enabled) ya da işletim sisteminin "hareketi azalt" tercihi.
(function(){
  const COL={W:'#fff1c2',U:'#5fb4ff',B:'#b884ff',R:'#ff6a3d',G:'#74e05c',C:'#d6dde3',gold:'#ffcf5a',ember:'#ff8a3a',smoke:'#2a2230',white:'#ffffff'};
  const FX={enabled:true};
  const on=()=>FX.enabled&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  // ---- canvas
  const cv=document.createElement('canvas');cv.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:70';
  const ctx=cv.getContext('2d');let W=0,H=0,dpr=1;
  function size(){dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}
  const ready=()=>{if(!cv.isConnected){document.body.appendChild(cv);size();addEventListener('resize',size)}};
  const SPR={};function sprite(c){if(SPR[c])return SPR[c];const s=document.createElement('canvas');s.width=s.height=64;const g=s.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,'#ffffff');gr.addColorStop(.18,c);gr.addColorStop(.55,c+'66');gr.addColorStop(1,c+'00');g.fillStyle=gr;g.fillRect(0,0,64,64);return SPR[c]=s}
  const P=[];let raf=0,last=0;
  function loop(t){const dt=Math.min(.05,(t-(last||t))/1000)||1/60;last=t;ctx.clearRect(0,0,W,H);
    for(const mode of ['source-over','lighter']){ctx.globalCompositeOperation=mode;
      for(let i=P.length-1;i>=0;i--){const p=P[i];if((p.mode||'lighter')!==mode)continue;p.t+=dt;if(p.t>=p.life){P.splice(i,1);continue}
        const k=p.t/p.life;p.vx*=Math.pow(p.drag,dt*60);p.vy=p.vy*Math.pow(p.drag,dt*60)+p.g*dt*60;p.x+=p.vx*dt*60;p.y+=p.vy*dt*60;
        const a=p.a*(p.fadeIn&&k<.15?k/.15:1)*(1-Math.pow(k,1.6));
        if(p.shape){const s=p.s*(p.grow?1+k*p.grow:1-k*.45);p.r+=p.vr*dt*60;ctx.globalAlpha=a;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.drawImage(p.shape,-s,-s,s*2,s*2);ctx.restore()}
        else if(p.ring){const r=p.r0+(p.r1-p.r0)*(1-Math.pow(1-k,3));ctx.globalAlpha=a;ctx.strokeStyle=p.c;ctx.lineWidth=Math.max(.5,p.w*(1-k));ctx.shadowColor=p.c;ctx.shadowBlur=18;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0}
        else{const s=p.s*(p.grow?1+k*p.grow:(1-k*.6));ctx.globalAlpha=a;ctx.drawImage(p.mode==='source-over'?smokeSprite():sprite(p.c),p.x-s,p.y-s,s*2,s*2)}}}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(P.length)raf=requestAnimationFrame(loop);else{raf=0;last=0;ctx.clearRect(0,0,W,H)}}
  let SMK=null;function smokeSprite(){if(SMK)return SMK;const s=document.createElement('canvas');s.width=s.height=64;const g=s.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(30,22,36,.55)');gr.addColorStop(1,'rgba(30,22,36,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return SMK=s}
  const kick=()=>{ready();if(!raf)raf=requestAnimationFrame(loop)};
  const rnd=(a,b)=>a+Math.random()*(b-a);
  function sparks(x,y,cols,n,pow){for(let i=0;i<n;i++){const ang=rnd(0,Math.PI*2),sp=rnd(1.5,5.5)*pow;P.push({x,y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp-rnd(0,1.5),g:.06,drag:.93,s:rnd(3,7),a:1,t:0,life:rnd(.5,1.1),c:cols[i%cols.length]})}kick()}
  function ring(x,y,c,r0,r1,life,w){P.push({ring:1,x,y,vx:0,vy:0,g:0,drag:1,r0,r1,w:w||4,a:.95,t:0,life,c});kick()}
  function glow(x,y,c,s,life){P.push({x,y,vx:0,vy:0,g:0,drag:1,s,grow:.6,a:.85,t:0,life,c,fadeIn:1});kick()}
  function embers(r,n){for(let i=0;i<n;i++){P.push({x:rnd(r.left,r.right),y:rnd(r.top,r.bottom),vx:rnd(-.6,.6),vy:rnd(-2.6,-.8),g:-.01,drag:.985,s:rnd(2,5),a:1,t:0,life:rnd(.7,1.5),c:i%3?COL.ember:COL.gold})}kick()}
  function smoke(r,n){for(let i=0;i<n;i++){P.push({mode:'source-over',x:rnd(r.left,r.right),y:rnd(r.top+r.height*.3,r.bottom),vx:rnd(-.5,.5),vy:rnd(-1.2,-.3),g:0,drag:.98,s:rnd(14,26),grow:1.2,a:.9,t:0,life:rnd(.8,1.4),c:'#000'})}kick()}
  function sparkle(r,n,cols){for(let i=0;i<n;i++){P.push({x:rnd(r.left,r.right),y:rnd(r.top,r.bottom),vx:rnd(-.3,.3),vy:rnd(-.8,.2),g:0,drag:.97,s:rnd(2,4.5),a:1,t:-rnd(0,.35),life:rnd(.5,.9),c:cols[i%cols.length],fadeIn:1})}kick()}
  const ctr=r=>[r.left+r.width/2,r.top+r.height/2];
  FX.cols=ci=>{const c=(ci||[]).map(x=>COL[x]).filter(Boolean);return c.length?c:[COL.C]};
  // ---- DOM yardımcıları
  const anim=(el,kf,o)=>el&&el.animate?el.animate(kf,o):null;
  function ghostOf(s){if(!s)return null;const g=s.el.cloneNode(true);g.classList.remove('tapped','sel');g.removeAttribute('data-u');
    const w=s.w,h=s.h;const [cx,cy]=ctr(s.r);g.style.cssText=`position:fixed;left:${cx-w/2}px;top:${cy-h/2}px;width:${w}px;height:${h}px;margin:0;z-index:65;pointer-events:none;animation:none`;document.body.appendChild(g);return g}
  // Hareket öncesi kartın yerini al
  FX.snap=u=>{const el=document.querySelector(`.c[data-u="${u}"]`);if(!el)return null;return {u,el,r:el.getBoundingClientRect(),w:el.offsetWidth,h:el.offsetHeight,tap:el.classList.contains('tapped')}};
  const zoneEl=z=>z==='gy'?document.querySelector('[data-zv="gy"]'):z==='ex'?document.querySelector('[data-zv="ex"]'):z==='lib'?document.querySelector('[data-zv="lib"]'):z==='hand'?document.querySelector('.hand'):z==='cmd'?document.querySelector('.cmdz'):null;
  function bump(el){anim(el,[{transform:'scale(1)'},{transform:'scale(1.08)',filter:'brightness(1.6)'},{transform:'scale(1)'}],{duration:380,easing:'ease-out'})}
  // Kart masaya indi
  function land(el,o){const r=el.getBoundingClientRect();const [x,y]=ctr(r);const cols=o.cols;const big=o.power>=5;
    anim(el,[{transform:'translateY(-26px) scale(1.28)',filter:'brightness(2.2) drop-shadow(0 0 18px '+cols[0]+')',opacity:.2},{transform:'translateY(3px) scale(.97)',filter:'brightness(1.25) drop-shadow(0 0 14px '+cols[0]+')',opacity:1,offset:.55},{transform:'none',filter:'none',opacity:1}],{duration:big?720:560,easing:'cubic-bezier(.2,.9,.25,1)'});
    setTimeout(()=>{ring(x,y,cols[0],r.width*.35,r.width*(big?1.9:1.25),big?.8:.6,big?6:4);if(cols[1])ring(x,y,cols[1],r.width*.3,r.width*1.05,.55,3);sparks(x,y,cols,big?46:24,big?1.4:1);glow(x,y,cols[0],r.width*.55,.5)
      if(big)shake(9);if(o.cmd){ring(x,y,COL.gold,r.width*.4,r.width*2.4,1.1,7);sparks(x,y,[COL.gold,COL.white],40,1.6);banner('👑 '+o.name,o.cmdLabel||'')}},big?380:300)}
  function shake(px){const b=document.querySelector('.board')||document.body;anim(b,[0,1,2,3,4,5].map(i=>({transform:i===5?'none':`translate(${rnd(-px,px)}px,${rnd(-px*.6,px*.6)}px)`})),{duration:380,easing:'ease-out'})}
  // Kart taşındı
  FX.moved=(s,from,to,o)=>{if(!on())return;ready();const el=document.querySelector(`.c[data-u="${s&&s.u}"]`);
    if(to==='bf'&&el){if(s){const r2=el.getBoundingClientRect();const [x1,y1]=ctr(s.r),[x2,y2]=ctr(r2);anim(el,[{transform:`translate(${x1-x2}px,${y1-y2}px) scale(${s.w/el.offsetWidth})`,zIndex:20},{transform:'none'}],{duration:340,easing:'cubic-bezier(.3,.7,.2,1)'});setTimeout(()=>land(el,o),200)}else land(el,o);return}
    if(!s)return;const g=ghostOf(s);if(!g)return;const tz=zoneEl(to);const [x1,y1]=ctr(s.r);
    if(to==='hand'&&el){const r2=el.getBoundingClientRect();const [x2,y2]=ctr(r2);g.remove();anim(el,[{transform:`translate(${x1-x2}px,${y1-y2}px)`},{transform:'none'}],{duration:420,easing:'cubic-bezier(.3,.7,.2,1)'});sparkle(s.r,10,[COL.U,COL.white]);return}
    const tr=tz?tz.getBoundingClientRect():{left:x1,top:H+40,width:0,height:0};const [x2,y2]=ctr(tr);const rot=s.tap?90:0;
    if(to==='void'){anim(g,[{transform:`rotate(${rot}deg) scale(1)`,opacity:1,filter:'brightness(1)'},{transform:`rotate(${rot}deg) scale(1.15)`,opacity:0,filter:'brightness(3) blur(4px)'}],{duration:420,easing:'ease-out'}).onfinish=()=>g.remove();sparkle(s.r,18,[COL.white,COL.C]);return}
    if(to==='ex'){embers(s.r,34);anim(g,[{transform:`rotate(${rot}deg)`,filter:'brightness(1)',opacity:1},{transform:`rotate(${rot}deg) scale(1.04)`,filter:'brightness(1.8) sepia(1) saturate(4) hue-rotate(-20deg)',opacity:1,offset:.35},{transform:`translate(${x2-x1}px,${y2-y1}px) rotate(0) scale(.2)`,filter:'brightness(3) blur(3px)',opacity:0}],{duration:900,easing:'cubic-bezier(.5,0,.6,1)'}).onfinish=()=>{g.remove();if(tz){bump(tz);sparkle(tr,12,[COL.ember,COL.gold])}};return}
    if(to==='gy'){smoke(s.r,10);anim(g,[{transform:`rotate(${rot}deg)`,filter:'grayscale(0) brightness(1)',opacity:1},{transform:`rotate(${rot*.6}deg) translateY(8px)`,filter:'grayscale(1) brightness(.55)',opacity:.95,offset:.3},{transform:`translate(${x2-x1}px,${y2-y1}px) rotate(0) scale(.22)`,filter:'grayscale(1) brightness(.35)',opacity:0}],{duration:820,easing:'cubic-bezier(.55,0,.7,1)'}).onfinish=()=>{g.remove();if(tz){bump(tz);sparkle(tr,10,[COL.B,'#6a4a8a'])}};return}
    anim(g,[{transform:`rotate(${rot}deg)`,opacity:1},{transform:`translate(${x2-x1}px,${y2-y1}px) rotate(0) scale(.3)`,opacity:0}],{duration:600,easing:'cubic-bezier(.5,0,.6,1)'}).onfinish=()=>{g.remove();if(tz)bump(tz)}};
  // Kart çekildi: kütüphaneden ele uçar, döner
  FX.drawn=us=>{if(!on()||!us.length)return;ready();const lib=zoneEl('lib');const lr=lib?lib.getBoundingClientRect():null;
    us.forEach((u,i)=>{const el=document.querySelector(`.hand .c[data-u="${u}"]`);if(!el)return;const r=el.getBoundingClientRect();const [x2,y2]=ctr(r);const [x1,y1]=lr?ctr(lr):[x2,y2+200];
      anim(el,[{transform:`translate(${x1-x2}px,${y1-y2}px) scale(.35) rotateY(90deg)`,opacity:0},{transform:`translate(${(x1-x2)*.3}px,${(y1-y2)*.3-30}px) scale(.9) rotateY(40deg)`,opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:560,delay:i*70,easing:'cubic-bezier(.25,.8,.25,1)',fill:'backwards'})})};
  // Tap / untap: yeniden çizimde kaybolan dönüşü canlandır
  FX.rot=(u,from,to)=>{if(!on())return;const el=document.querySelector(`.c[data-u="${u}"]`);if(!el)return;anim(el,[{transform:`rotate(${from}deg)`},{transform:`rotate(${to}deg)`}],{duration:260,easing:'cubic-bezier(.3,.8,.3,1)'})};
  FX.token=(u,cols)=>{if(!on())return;ready();const el=document.querySelector(`.c[data-u="${u}"]`);if(!el)return;const r=el.getBoundingClientRect();
    anim(el,[{transform:'scale(.4)',opacity:0,filter:'brightness(3)'},{transform:'scale(1.12)',opacity:1,offset:.6},{transform:'none',filter:'none'}],{duration:520,easing:'cubic-bezier(.2,.9,.3,1.2)'});sparkle(r,26,cols||[COL.white,COL.gold,COL.G]);const [x,y]=ctr(r);ring(x,y,COL.white,10,r.width,.5,2)};
  // Sayılar
  FX.float=(el,txt,good)=>{if(!on()||!el)return;const r=el.getBoundingClientRect();const f=document.createElement('div');f.textContent=txt;
    f.style.cssText=`position:fixed;left:${r.left+r.width/2}px;top:${r.top}px;transform:translateX(-50%);font:900 30px/1 Cinzel,serif;color:${good?'#8dff73':'#ff6b5a'};text-shadow:0 0 14px ${good?'#3cff2e':'#ff2e1f'},0 2px 0 #000;z-index:72;pointer-events:none`;document.body.appendChild(f);
    anim(f,[{transform:'translate(-50%,0) scale(.6)',opacity:0},{transform:'translate(-50%,-18px) scale(1.15)',opacity:1,offset:.2},{transform:'translate(-50%,-64px) scale(1)',opacity:0}],{duration:1100,easing:'ease-out'}).onfinish=()=>f.remove()};
  FX.life=(el,d,life)=>{if(!on())return;FX.float(el,(d>0?'+':'−')+Math.abs(d),d>0);ready();const r=el.getBoundingClientRect();const [x,y]=ctr(r);
    if(d>0){sparkle(r,10,['#8dff73',COL.white])}else{sparks(x,y,['#ff5a3a','#ff9a6a'],Math.min(30,6+Math.abs(d)*3),.8)}
    if(d<0&&life<=10)vignette()};
  function vignette(){const v=document.createElement('div');v.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:69;box-shadow:inset 0 0 160px 30px rgba(255,20,10,.55)';document.body.appendChild(v);anim(v,[{opacity:0},{opacity:1,offset:.25},{opacity:0}],{duration:900}).onfinish=()=>v.remove()}
  function banner(t,sub){const b=document.createElement('div');b.innerHTML=`<div style="font:900 clamp(30px,6vw,58px)/1.1 Cinzel,serif;color:#ffe2a8;text-shadow:0 0 30px #ec6e33,0 4px 0 #000">${t}</div>${sub?`<div style="font:700 16px Inter;color:#e8dcc0;margin-top:8px;letter-spacing:.2em;text-transform:uppercase">${sub}</div>`:''}`;
    b.style.cssText='position:fixed;left:0;right:0;top:32%;text-align:center;z-index:72;pointer-events:none;padding:18px 0;background:linear-gradient(90deg,transparent,#0b100ccc 25%,#0b100ccc 75%,transparent)';document.body.appendChild(b);
    anim(b,[{opacity:0,letterSpacing:'.4em',transform:'scaleY(.6)'},{opacity:1,letterSpacing:'.02em',transform:'none',offset:.25},{opacity:1,offset:.75},{opacity:0,transform:'translateY(-14px)'}],{duration:1500,easing:'ease-out'}).onfinish=()=>b.remove()}
  FX.banner=(t,sub)=>{if(on())banner(t,sub)};
  FX.dice=(res,cb)=>{if(!on()){cb&&cb();return}ready();const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:73;display:flex;align-items:center;justify-content:center;flex-direction:column;background:#0008;backdrop-filter:blur(2px)';
    o.innerHTML=`<svg width="150" height="150" viewBox="-60 -60 120 120" style="filter:drop-shadow(0 0 24px #ec6e33)"><polygon points="0,-56 48,-28 48,28 0,56 -48,28 -48,-28" fill="#2a1a10" stroke="#ffb06a" stroke-width="3"/><polygon points="0,-34 30,18 -30,18" fill="#3a2414" stroke="#ffb06a" stroke-width="2"/><text id="dn" x="0" y="12" text-anchor="middle" font-family="Cinzel,serif" font-weight="900" font-size="30" fill="#ffe2c2">20</text></svg><div id="ds" style="font:800 18px Inter;color:#e8dcc0;margin-top:14px;opacity:0">${res.sub||''}</div>`;
    document.body.appendChild(o);const svg=o.querySelector('svg'),dn=o.querySelector('#dn');anim(svg,[{transform:'rotate(0) scale(.4)'},{transform:'rotate(900deg) scale(1.15)',offset:.8},{transform:'rotate(1080deg) scale(1)'}],{duration:1000,easing:'cubic-bezier(.2,.7,.3,1)'});
    let k=0;const it=setInterval(()=>{dn.textContent=1+Math.floor(Math.random()*20);if(++k>14){clearInterval(it);dn.textContent=res.d20;const r=svg.getBoundingClientRect();const [x,y]=ctr(r);sparks(x,y,res.d20===20?[COL.gold,COL.white]:res.d20===1?['#ff4a3a','#888']:[COL.ember,COL.gold],res.d20===20?70:30,res.d20===20?1.8:1);ring(x,y,res.d20===20?COL.gold:COL.ember,30,res.d20===20?220:130,.8,5);anim(o.querySelector('#ds'),[{opacity:0},{opacity:1}],{duration:300,fill:'forwards'})}},65);
    setTimeout(()=>{anim(o,[{opacity:1},{opacity:0}],{duration:300}).onfinish=()=>{o.remove();cb&&cb()}},2300);o.onclick=()=>o.remove()};
  // Rakip panelinde yeni kart / can değişimi
  FX.oppIn=(el,cols)=>{if(!on()||!el)return;ready();const r=el.getBoundingClientRect();anim(el,[{transform:'scale(1.6)',filter:'brightness(2.4)',opacity:0},{transform:'none',filter:'none',opacity:1}],{duration:520,easing:'cubic-bezier(.2,.9,.3,1)'});const [x,y]=ctr(r);ring(x,y,cols[0],6,r.width*1.4,.55,3);sparks(x,y,cols,14,.6)};
  FX.oppLife=(panel,lifeEl,d)=>{if(!on()||!panel)return;FX.float(lifeEl,(d>0?'+':'−')+Math.abs(d),d>0);if(d<0)anim(panel,[{boxShadow:'inset 0 0 0 2px #ff4a3a, 0 0 30px #ff4a3a88'},{boxShadow:'none'}],{duration:700})};
  FX._={P,kick,ring,glow,sparks,shake,smoke,sparkle,embers,anim,ctr,rnd,on,COL,vignette};
  window.EDHFX=FX;
})();
