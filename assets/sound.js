// EDHPod masa sesleri: kodla üretilen fantastik arka plan müziği + oyun ses efektleri (Web Audio, dosya yok).
// Ayarlar localStorage 'km-snd-v1': {music, sfx, mv, sv}. Tarayıcı kuralı: ses ilk tıklamada başlar.
(function(){
  const KEY='km-snd-v1';let S={music:true,sfx:true,mv:.35,sv:.7};
  try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
  const saveS=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
  let ctx=null,master,mus,sfx,rev,revIn,noiseBuf,timer=0,nextBar=0,bar=0,tension=0;
  const AC=window.AudioContext||window.webkitAudioContext;

  function impulse(sec,decay){const n=ctx.sampleRate*sec,b=ctx.createBuffer(2,n,ctx.sampleRate);
    for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,decay)}return b}
  function init(){if(ctx||!AC)return;ctx=new AC();master=ctx.createGain();master.gain.value=1;master.connect(ctx.destination);
    rev=ctx.createConvolver();rev.buffer=impulse(3.2,2.6);const wet=ctx.createGain();wet.gain.value=.55;rev.connect(wet);wet.connect(master);
    revIn=ctx.createGain();revIn.gain.value=1;revIn.connect(rev);
    mus=ctx.createGain();mus.connect(master);mus.connect(revIn);sfx=ctx.createGain();sfx.connect(master);
    const sr=ctx.createGain();sr.gain.value=.25;sfx.connect(sr);sr.connect(revIn);
    noiseBuf=ctx.createBuffer(1,ctx.sampleRate*1.5,ctx.sampleRate);const nd=noiseBuf.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
    apply();document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else ctx.resume()})}
  function apply(){if(!ctx)return;const t=ctx.currentTime;mus.gain.setTargetAtTime(S.music?S.mv*.22:0,t,.4);sfx.gain.setTargetAtTime(S.sfx?S.sv*.55:0,t,.05);
    if(S.music&&!timer){nextBar=ctx.currentTime+.2;timer=setInterval(sched,250)}}
  const unlock=()=>{init();if(ctx&&ctx.state!=='running')ctx.resume();};
  ['pointerdown','keydown','touchstart'].forEach(e=>addEventListener(e,unlock,{passive:true}));

  // ---- yardımcılar
  const hz=m=>440*Math.pow(2,(m-69)/12);
  function osc(type,f,t0,dur,g,dest,o={}){const o1=ctx.createOscillator(),gn=ctx.createGain();o1.type=type;o1.frequency.setValueAtTime(f,t0);
    if(o.to)o1.frequency.exponentialRampToValueAtTime(Math.max(20,o.to),t0+(o.glide||dur));if(o.det)o1.detune.value=o.det;
    const a=o.a||.005;gn.gain.setValueAtTime(0,t0);gn.gain.linearRampToValueAtTime(g,t0+a);
    if(o.sus){gn.gain.setValueAtTime(g,t0+dur-(o.r||.5));gn.gain.linearRampToValueAtTime(0,t0+dur)}else gn.gain.exponentialRampToValueAtTime(.0001,t0+dur);
    let last=gn;if(o.lp){const f2=ctx.createBiquadFilter();f2.type='lowpass';f2.frequency.value=o.lp;f2.Q.value=o.q||.7;gn.connect(f2);last=f2}
    o1.connect(gn);last.connect(dest||sfx);o1.start(t0);o1.stop(t0+dur+.05);return o1}
  function noise(t0,dur,g,type,f0,f1,dest,q){const s=ctx.createBufferSource();s.buffer=noiseBuf;const fl=ctx.createBiquadFilter();fl.type=type||'bandpass';fl.Q.value=q||1;
    fl.frequency.setValueAtTime(f0,t0);if(f1)fl.frequency.exponentialRampToValueAtTime(f1,t0+dur);const gn=ctx.createGain();gn.gain.setValueAtTime(0,t0);gn.gain.linearRampToValueAtTime(g,t0+.008);gn.gain.exponentialRampToValueAtTime(.0001,t0+dur);
    s.connect(fl);fl.connect(gn);gn.connect(dest||sfx);s.start(t0,Math.random()*.5);s.stop(t0+dur+.05)}
  const drum=(t,g=1,dest)=>{osc('sine',140,t,.55,.9*g,dest,{to:42,glide:.35});noise(t,.18,.35*g,'lowpass',900,200,dest)};
  const bell=(m,t,g=.25,dest,len=2.2)=>{[1,2.76,5.4].forEach((p,i)=>osc('sine',hz(m)*p,t,len/(i+1),g/(i*1.8+1),dest))};

  // ---- müzik: Re minör, ağır tempolu, pad + bas + seyrek çan; saldırı sonrası davul katmanı
  const PROG=[[50,53,57],[46,50,53],[53,57,60],[48,52,55],[43,46,50],[46,50,53],[50,53,57],[45,49,52]];
  const SCALE=[62,65,67,69,72,74,77];const BAR=4.8;
  function sched(){if(!ctx||!S.music)return;if(ctx.state!=='running')return;while(nextBar<ctx.currentTime+1.2){playBar(nextBar);nextBar+=BAR;bar++}}
  function playBar(t){const ch=PROG[bar%PROG.length];
    ch.forEach((m,i)=>{osc('sawtooth',hz(m),t,BAR+1.2,.05,mus,{a:1.6,sus:1,r:1.6,lp:700+180*Math.sin(bar/3),det:i*6-6});osc('triangle',hz(m+12),t,BAR+1.2,.03,mus,{a:2,sus:1,r:1.8})});
    osc('sine',hz(ch[0]-12),t,BAR+.6,.16,mus,{a:.8,sus:1,r:1.2});
    const n=tension>0?6:(Math.random()<.7?2:3);for(let i=0;i<n;i++){if(Math.random()<.35&&tension<=0)continue;const m=SCALE[Math.floor(Math.random()*SCALE.length)];bell(m,t+.6+i*(BAR/n),tension>0?.07:.05,mus,3)}
    if(tension>0){for(let b=0;b<8;b++)drum(t+b*BAR/8,b%4===0?.5:.25,mus);osc('sawtooth',hz(ch[0]-24),t,BAR,.06,mus,{a:.3,sus:1,r:.4,lp:300});tension--}}

  // ---- efektler
  const last={};const thr=(k,ms)=>{const n=performance.now();if(last[k]&&n-last[k]<ms)return true;last[k]=n;return false};
  const FX={
    draw(){const t=ctx.currentTime;noise(t,.22,.5,'bandpass',700,4200,null,2.5)},
    draws(n){const t=ctx.currentTime;for(let i=0;i<Math.min(n,7);i++)noise(t+i*.07,.16,.35,'bandpass',900,4000,null,2.5)},
    shuffle(){const t=ctx.currentTime;for(let i=0;i<9;i++)noise(t+i*.045,.05,.3,'highpass',2500,null,null,.7)},
    cast(){const t=ctx.currentTime;[74,77,81,86].forEach((m,i)=>osc('triangle',hz(m),t+i*.06,.6,.12,null));noise(t,.5,.12,'highpass',5000,9000)},
    land(){const t=ctx.currentTime;osc('sine',95,t,.35,.7,null,{to:48,glide:.25});noise(t,.2,.25,'lowpass',500,120)},
    creature(p){const t=ctx.currentTime;const big=p>=4;osc('sine',big?80:110,t,big?.7:.4,big?.9:.6,null,{to:40,glide:.4});noise(t,.25,.3,'lowpass',700,150);
      osc('sawtooth',hz(big?38:45),t+.02,big?1:.6,.12,null,{a:.05,lp:500})},
    cmd(){const t=ctx.currentTime;[50,57,62,66].forEach((m,i)=>osc('sawtooth',hz(m),t+i*.04,2,.07,null,{a:.25,sus:1,r:1,lp:1400}));drum(t,.9);bell(74,t+.3,.15)},
    die(){const t=ctx.currentTime;noise(t,.6,.35,'lowpass',1200,120);osc('sine',220,t,.6,.25,null,{to:60,glide:.55})},
    exile(){const t=ctx.currentTime;noise(t,.7,.3,'highpass',600,6000);osc('sine',300,t,.7,.15,null,{to:1400,glide:.6})},
    bounce(){const t=ctx.currentTime;noise(t,.2,.3,'bandpass',3000,900,null,2)},
    tap(){const t=ctx.currentTime;noise(t,.04,.12,'highpass',3000,null,null,.8)},
    token(){const t=ctx.currentTime;osc('sine',520,t,.18,.3,null,{to:900,glide:.08})},
    hit(n){const t=ctx.currentTime;const g=Math.min(1,.45+n*.08);osc('sine',130,t,.5,g,null,{to:38,glide:.3});noise(t,.25,.45*g,'lowpass',1800,200);if(n>=5)noise(t+.03,.5,.25,'bandpass',2500,600,null,3)},
    heal(){const t=ctx.currentTime;[74,79,83].forEach((m,i)=>osc('sine',hz(m),t+i*.09,.9,.12,null))},
    turn(){const t=ctx.currentTime;bell(69,t,.18);bell(74,t+.22,.18)},
    start(){const t=ctx.currentTime;[50,57,62].forEach((m,i)=>osc('sawtooth',hz(m),t,2.4,.08,null,{a:.4,sus:1,r:1.2,lp:1200}));drum(t,1);drum(t+.45,.7);bell(74,t+.9,.2)},
    attack(){const t=ctx.currentTime;drum(t,1);drum(t+.22,.8);drum(t+.44,1);noise(t+.46,.35,.35,'bandpass',3200,2400,null,6);osc('square',hz(86),t+.46,.25,.04,null);osc('square',hz(93),t+.46,.25,.03,null);tension=3},
    alarm(){const t=ctx.currentTime;[0,.25].forEach(d=>osc('sawtooth',hz(57),t+d,.22,.1,null,{lp:900}));drum(t+.5,1);tension=3},
    win(){const t=ctx.currentTime;[62,66,69,74].forEach((m,i)=>osc('sawtooth',hz(m),t+i*.16,i===3?2.2:.4,.09,null,{a:.02,lp:1800}));[62,66,69].forEach(m=>osc('triangle',hz(m+12),t+.64,2.2,.06,null,{a:.1,sus:1,r:1}));drum(t+.64,1)},
    lose(){const t=ctx.currentTime;[69,65,62,57].forEach((m,i)=>osc('sawtooth',hz(m),t+i*.35,i===3?2.4:.5,.08,null,{a:.05,lp:900}));drum(t+1.05,.9)},
    dice(){const t=ctx.currentTime;for(let i=0;i<6;i++)noise(t+i*.06+Math.random()*.02,.04,.3,'bandpass',1800+Math.random()*1500,null,null,4)},
    opp(){const t=ctx.currentTime;[69,74].forEach((m,i)=>osc('triangle',hz(m),t+i*.07,.5,.08,null));noise(t,.3,.08,'highpass',5000,8000)}
  };
  function play(k,arg){if(!S.sfx||!ctx||ctx.state!=='running')return;const f=FX[k];if(!f)return;if(thr(k,k==='tap'||k==='token'?90:60))return;try{f(arg)}catch(e){window.SND.err=k+': '+e.message}}

  window.SND={play,err:'',get state(){return ctx?ctx.state:'none'},get settings(){return Object.assign({},S)},
    set(o){Object.assign(S,o);saveS();if(ctx)apply();else if(o.music||o.sfx)unlock()},
    test(){unlock();setTimeout(()=>play('cast'),60)}};

  // ---- görsel efekt çağrılarına bağlan (fx.js'den sonra yüklenir)
  const F=window.EDHFX;if(!F)return;const wrap=(k,fn)=>{const o=F[k];if(typeof o!=='function')return;F[k]=function(...a){try{fn(...a)}catch(e){}return o.apply(this,a)}};
  wrap('drawn',l=>{const n=(l||[]).length;if(n>3)play('shuffle');if(n===1)play('draw');else if(n>1)play('draws',n)});
  wrap('moved',(fs,from,to,o={})=>{if(o.cmd)return play('cmd');if(to==='bf'){if(/Land/.test(o.type||'')||o.land)play('land');else if(o.power>0)play('creature',o.power);else play('cast')}
    else if(to==='gy'||to==='void'){if(from==='bf'||to==='void')play('die');else if(from==='hand')play('cast');else if(from==='lib')play('draw')}
    else if(to==='ex')play('exile');else if(to==='hand'&&from!=='lib')play('bounce')});
  wrap('rot',(u,a,b)=>{if(b===90&&a===0)play('tap')});
  wrap('token',()=>play('token'));
  wrap('life',(el,d)=>{d=+d||0;if(d<0)play('hit',-d);else if(d>0)play('heal')});
  wrap('oppLife',(p,el,d)=>{d=+d||0;if(d<0)play('hit',Math.min(3,-d));else if(d>0)play('heal')});
  wrap('banner',(a)=>{a=String(a||'');if(/Kazandın|You win/.test(a))play('win');else if(/Elendin|You are out|Oyun bitti|Game over/.test(a))play('lose');else if(/başladı|Game on/.test(a))play('start');else if(/Tur|Turn|turun/.test(a))play('turn');else if(/☠/.test(a))play('die')});
  wrap('dice',()=>play('dice'));
  wrap('oppIn',()=>play('opp'));
})();
