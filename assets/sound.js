// EDHPod masa sesleri: kodla üretilen fantastik arka plan müziği + oyun ses efektleri (Web Audio, dosya yok).
// Ayarlar localStorage 'km-snd-v1': {music, sfx, mv, sv}. Tarayıcı kuralı: ses ilk tıklamada başlar.
(function(){
  const KEY='km-snd-v1';let S={music:true,sfx:true,mv:.35,sv:.7,amb:'auto',av:.35};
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
    apply();loadSamples();document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else ctx.resume()})}
  function apply(){if(!ctx)return;ambSync();const t=ctx.currentTime;mus.gain.setTargetAtTime(S.synth?S.mv*.22:0,t,.4);sfx.gain.setTargetAtTime(S.sfx?S.sv*.55:0,t,.05);
    if(S.synth&&!timer){nextBar=ctx.currentTime+.2;timer=setInterval(sched,250)}}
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
  function sched(){if(!ctx||!S.synth)return;if(ctx.state!=='running')return;while(nextBar<ctx.currentTime+1.2){playBar(nextBar);nextBar+=BAR;bar++}}
  function playBar(t){const ch=PROG[bar%PROG.length];
    ch.forEach((m,i)=>{osc('sawtooth',hz(m),t,BAR+1.2,.05,mus,{a:1.6,sus:1,r:1.6,lp:700+180*Math.sin(bar/3),det:i*6-6});osc('triangle',hz(m+12),t,BAR+1.2,.03,mus,{a:2,sus:1,r:1.8})});
    osc('sine',hz(ch[0]-12),t,BAR+.6,.16,mus,{a:.8,sus:1,r:1.2});
    const n=tension>0?6:(Math.random()<.7?2:3);for(let i=0;i<n;i++){if(Math.random()<.35&&tension<=0)continue;const m=SCALE[Math.floor(Math.random()*SCALE.length)];bell(m,t+.6+i*(BAR/n),tension>0?.07:.05,mus,3)}
    if(tension>0){for(let b=0;b<8;b++)drum(t+b*BAR/8,b%4===0?.5:.25,mus);osc('sawtooth',hz(ch[0]-24),t,BAR,.06,mus,{a:.3,sus:1,r:.4,lp:300});tension--}}

  // ---- diyar sesi: beş arazinin kodla üretilen ambiyansı (desteye göre ya da seçilen)
  let AMB=null,deckCI=[];const kinds=()=>S.amb==='off'?[]:S.amb&&S.amb!=='auto'?[S.amb]:deckCI.slice(0,2);
  function loopNoise(type,f,q,g,dest,lf,ld,gd){const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true;const fl=ctx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const gn=ctx.createGain();gn.gain.value=g;s.connect(fl);fl.connect(gn);gn.connect(dest);const nodes=[s];
    if(lf){const o=ctx.createOscillator();o.frequency.value=lf;if(ld){const a=ctx.createGain();a.gain.value=ld;o.connect(a);a.connect(fl.frequency)}if(gd){const a=ctx.createGain();a.gain.value=gd;o.connect(a);a.connect(gn.gain)}o.start();nodes.push(o)}s.start();return nodes}
  function ambBuild(k){const out=ctx.createGain();out.gain.value=0;out.connect(master);const rv=ctx.createGain();rv.gain.value=.35;out.connect(rv);rv.connect(revIn);let N=[];const T=[];const every=(a,b,fn)=>{const go=()=>{T.push(setTimeout(()=>{try{if(ctx.state==='running')fn(ctx.currentTime)}catch(e){}go()},(a+Math.random()*(b-a))*1000))};go()};const r=(a,b)=>a+Math.random()*(b-a);
    if(k==='G'){N=[...loopNoise('bandpass',520,.6,.10,out,.07,220,.05),...loopNoise('highpass',5200,.7,.012,out,.19,0,.008)];every(3,9,t=>{const f=r(2200,3800),n=2+Math.floor(r(0,4));for(let i=0;i<n;i++)osc('sine',f*(1+i*.04),t+i*.13,.09,.035,out,{to:f*r(1.1,1.35),glide:.07})});every(14,30,t=>osc('sine',r(420,520),t,.5,.05,out,{to:r(330,400),glide:.35,a:.06}))}
    if(k==='U'){N=[...loopNoise('lowpass',620,.5,.13,out,.09,260,.10),...loopNoise('highpass',3600,.6,.014,out,.11,0,.013)];every(7,16,t=>osc('sine',r(180,260),t,1.8,.05,out,{to:r(320,420),glide:1.2,a:.5}))}
    if(k==='B'){N=loopNoise('lowpass',240,.8,.13,out,.05,70,.05);[41.2,43.6].forEach(f=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=f;g.gain.value=.11;o.connect(g);g.connect(out);o.start();N.push(o)});every(1.5,5,t=>{const n=1+Math.floor(r(0,3));for(let i=0;i<n;i++){const f=r(150,300);osc('sine',f,t+i*.12,.12,.06,out,{to:f*2.3,glide:.1})}});every(18,36,t=>osc('sawtooth',r(150,190),t,2.4,.018,out,{to:r(105,130),glide:2,a:.7,lp:520}))}
    if(k==='R'){N=[...loopNoise('lowpass',420,.6,.09,out,.13,120,.04)];every(.12,.55,t=>noise(t,.03,r(.03,.10),'bandpass',r(1200,4200),null,out,3));every(24,50,()=>{const b=SMP['cinematic-thunder-big'];if(!b)return;const s1=ctx.createBufferSource();s1.buffer=b;s1.playbackRate.value=.5;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=420;const g=ctx.createGain();g.gain.value=.3;s1.connect(f);f.connect(g);g.connect(out);s1.start()})}
    if(k==='W'){N=loopNoise('bandpass',760,.5,.07,out,.06,260,.04);every(6,15,t=>bell([74,76,79,81,86][Math.floor(r(0,5))],t,.03,out,4))}
    return {k,out,stop(){T.forEach(clearTimeout);T.length=0;every.off=1;out.gain.setTargetAtTime(0,ctx.currentTime,.5);this.dead=1;setTimeout(()=>{T.forEach(clearTimeout);N.forEach(x=>{try{x.stop()}catch(e){}});out.disconnect()},2500)}}}
  function ambSync(){if(!ctx)return;const ks=S.sfx?kinds():[];const cur=AMB||[];const same=cur.length===ks.length&&cur.every((a,i)=>a.k===ks[i]);if(!same){cur.forEach(a=>a.stop());AMB=ks.map(ambBuild)}AMB.forEach(a=>a.out.gain.setTargetAtTime(S.av*(ks.length>1?.62:.9),ctx.currentTime,.8))}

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
    strike(){const t=ctx.currentTime;noise(t,.35,.4,'bandpass',900,3800,null,2)},
    wipe(){const t=ctx.currentTime;drum(t,1.2);noise(t,1.3,.5,'lowpass',2600,90);osc('sine',90,t,1.4,.7,null,{to:28,glide:1})},
    /* büyünün rengine göre katman */
    mana(ks){const t=ctx.currentTime;(ks||['C']).slice(0,2).forEach(k=>{if(k==='R'){noise(t,.7,.28,'lowpass',500,2600);for(let i=0;i<7;i++)noise(t+.1+Math.random()*.6,.03,.16,'bandpass',1500+Math.random()*2500,null,null,3)}
      else if(k==='U'){[0,.09,.19,.3].forEach((d,i)=>osc('sine',320+i*90,t+d,.22,.11,null,{to:900+i*160,glide:.18}))}else if(k==='G'){noise(t,.6,.2,'bandpass',900,2600,null,1.2);osc('triangle',196,t,.7,.13,null,{to:294,glide:.4,a:.05})}
      else if(k==='B'){osc('sawtooth',98,t,1.1,.12,null,{to:52,glide:.9,a:.12,lp:520});noise(t,.9,.16,'lowpass',900,150)}else if(k==='W'){[74,81,86].forEach((m,i)=>bell(m,t+i*.07,.09,null,1.8))}else osc('triangle',440,t,.5,.1,null,{to:660,glide:.2})})},
    opp(){const t=ctx.currentTime;[69,74].forEach((m,i)=>osc('triangle',hz(m),t+i*.07,.5,.08,null));noise(t,.3,.08,'highpass',5000,8000)}
  };
  // ---- kayıtlı sesler (CC0, assets/sfx) — yüklenene kadar sentez yedek
  const SMP={};let smpLoading=false;
  const NAMES=['foley-card-slide','foley-card-touch','foley-paper-touch','money-notes','impact-medium-soft','impact-heavy-firm','impact-heavy-hard','impact-deep-hard','impact-light-hard','boom-hit-soft','boom-drop-medium','bass-sub-drop-short','cinematic-drum-big','cinematic-metal-big','cinematic-slam-big','cinematic-thunder-big','whoosh-medium-medium','whoosh-medium-hard','whoosh-fast-soft','reverse-whoosh-medium-strong','faller-2s-soft','shimmer-medium-bright','shimmer-medium-soft','shimmer-short-sparkle','shimmer-short-soft','shimmer-long-bright','appear-materialise','appear-dissolve','appear-poof','pop-large-in','zip-out-soft','sting-bold-long','sting-bright-long','sting-minimal-long'];
  function loadSamples(){if(smpLoading||!ctx)return;smpLoading=true;NAMES.forEach(n=>fetch('/assets/sfx/'+n+'.mp3?v=1').then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>ctx.decodeAudioData(b,ok,no))).then(buf=>{SMP[n]=buf}).catch(()=>{}))}
  // s(isim, gecikme sn, kazanç, {rate, rev(0-1), lp})
  function s(n,d=0,g=1,o={}){const b=SMP[n];if(!b)return false;const t=ctx.currentTime+d;const src=ctx.createBufferSource();src.buffer=b;
    src.playbackRate.value=(o.rate||1)*(1+(Math.random()-.5)*(o.vary==null?.06:o.vary));const gn=ctx.createGain();gn.gain.value=g;let last=gn;
    if(o.lp){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;gn.connect(f);last=f}
    src.connect(gn);last.connect(sfx);if(o.rev){const r=ctx.createGain();r.gain.value=o.rev;last.connect(r);r.connect(revIn)}src.start(t);return true}
  const SFX={
    draw(){return s('foley-card-slide',0,.9)&&s('whoosh-fast-soft',.02,.25)},
    draws(n){if(!SMP['foley-card-slide'])return false;for(let i=0;i<Math.min(n,7);i++)s('foley-card-slide',i*.09,.75);return true},
    shuffle(){return s('money-notes',0,.8,{rate:1.15})&&s('foley-card-touch',.75,.6)},
    cast(){return s('whoosh-medium-medium',0,.55)&&s('shimmer-medium-bright',.12,.55,{rev:.35})&&s('foley-card-touch',.05,.5)},
    land(){return s('foley-card-touch',0,.8)&&s('impact-medium-soft',.01,.8)&&s('boom-hit-soft',0,.35,{lp:500})},
    creature(p){if(p>=4)return s('foley-card-touch',0,.8)&&s('impact-deep-hard',.01,.75)&&s('cinematic-drum-big',0,.45,{rev:.3});return s('foley-card-touch',0,.8)&&s('impact-heavy-firm',.01,.8)&&s('boom-hit-soft',0,.4)},
    perm(){return s('appear-materialise',0,.55,{rev:.3})&&s('foley-card-touch',.35,.6)},
    cmd(){return s('sting-bold-long',0,.8,{rev:.25,vary:0})&&s('shimmer-long-bright',.5,.35,{rev:.4})},
    die(){return s('appear-dissolve',0,.6)&&s('bass-sub-drop-short',0,.55)},
    exile(){return s('appear-poof',0,.7,{rev:.3})&&s('shimmer-short-soft',.15,.4,{rate:.8})},
    bounce(){return s('zip-out-soft',0,.7)&&s('foley-card-slide',.08,.6)},
    tap(){return s('foley-paper-touch',0,.25,{rate:1.2})},
    token(){return s('pop-large-in',0,.6)&&s('shimmer-short-sparkle',.03,.4,{rev:.3})},
    hit(n){if(n>=10)return s('cinematic-thunder-big',0,.6)&&s('impact-heavy-hard',0,.8);if(n>=5)return s('cinematic-slam-big',0,.6)&&s('impact-heavy-hard',0,.7);return s('impact-heavy-hard',0,.55+n*.05)&&s('whoosh-fast-soft',0,.3)},
    heal(){return s('shimmer-medium-soft',0,.6,{rev:.4})},
    turn(){return s('sting-minimal-long',0,.55,{rev:.2,vary:0})},
    start(){return s('sting-bold-long',0,.85,{rev:.25,vary:0})},
    attack(){tension=3;return s('whoosh-medium-hard',0,.6)&&s('cinematic-drum-big',.12,.65,{rev:.2})&&s('cinematic-metal-big',.35,.3,{lp:3000})},
    alarm(){tension=3;return s('reverse-whoosh-medium-strong',0,.6)&&s('cinematic-drum-big',.8,.65,{rev:.2})},
    win(){return s('sting-bright-long',0,.8,{rev:.25,vary:0})&&s('cinematic-drum-big',0,.5)&&s('shimmer-long-bright',.6,.4,{rev:.4})},
    lose(){return s('boom-drop-medium',0,.7)&&s('faller-2s-soft',0,.45)},
    dice(){if(!SMP['impact-light-hard'])return false;for(let i=0;i<5;i++)s('impact-light-hard',i*.07+Math.random()*.03,.5-i*.07,{rate:.9+Math.random()*.4});return true},
    strike(){return s('whoosh-medium-hard',0,.55)&&s('impact-heavy-firm',.42,.5)},
    wipe(){return s('reverse-whoosh-medium-strong',0,.35,{rate:1.5})&&s('cinematic-slam-big',.12,.75,{rev:.35})&&s('cinematic-thunder-big',.2,.55,{rate:.8,rev:.3})},
    opp(){return s('foley-card-touch',0,.55)&&s('shimmer-short-soft',.05,.3,{rev:.3})}
  };
  function play(k,arg){if(!S.sfx||!ctx||ctx.state!=='running')return;if(!smpLoading)loadSamples();if(thr(k,k==='tap'||k==='token'?90:60))return;
    try{const f=SFX[k];if(f&&f(arg))return;const g=FX[k==='perm'?'cast':k];g&&g(arg)}catch(e){window.SND.err=k+': '+e.message}}

  window.SND={play,deck(ci){const n=(ci||[]).filter(k=>/[WUBRG]/.test(k));if(n.join()===deckCI.join())return;deckCI=n;if(ctx)ambSync()},get ambient(){return (AMB||[]).map(a=>a.k)},err:'',get loaded(){return Object.keys(SMP).length},get state(){return ctx?ctx.state:'none'},get settings(){return Object.assign({},S)},
    set(o){Object.assign(S,o);saveS();if(ctx)apply();else if(o.sfx)unlock()},
    test(){unlock();setTimeout(()=>play('attack'),200)}};

  // ---- görsel efekt çağrılarına bağlan (fx.js'den sonra yüklenir)
  const F=window.EDHFX;if(!F)return;const wrap=(k,fn)=>{const o=F[k];if(typeof o!=='function')return;F[k]=function(...a){try{fn(...a)}catch(e){}return o.apply(this,a)}};
  wrap('drawn',l=>{const n=(l||[]).length;if(n>3)play('shuffle');if(n===1)play('draw');else if(n>1)play('draws',n)});
  wrap('moved',(fs,from,to,o={})=>{if(o.cmd)return play('cmd');if(to==='bf'){if(/Land/.test(o.type||'')||o.land)play('land');else if(o.power>0)play('creature',o.power);else if(o.perm)play('perm');else play('cast')}
    else if(to==='gy'||to==='void'){if(from==='bf'||to==='void')play('die');else if(from==='hand')play('cast');else if(from==='lib')play('draw')}
    else if(to==='ex')play('exile');else if(to==='hand'&&from!=='lib')play('bounce')});
  wrap('rot',(u,a,b)=>{if(b===90&&a===0)play('tap')});
  wrap('token',()=>play('token'));
  wrap('life',(el,d)=>{d=+d||0;if(d<0)play('hit',-d);else if(d>0)play('heal')});
  wrap('oppLife',(p,el,d)=>{d=+d||0;if(d<0)play('hit',Math.min(3,-d));else if(d>0)play('heal')});
  wrap('banner',(a)=>{a=String(a||'');if(/Kazandın|You win|Du gewinnst/.test(a))play('win');else if(/Elendin|You are out|Du bist raus|Oyun bitti|Game over|Spiel vorbei/.test(a))play('lose');else if(/başladı|Game on|Los geht/.test(a))play('start');else if(/Tur|Turn|turun|\bZug\b/.test(a))play('turn');else if(/☠/.test(a))play('die')});
  wrap('dice',()=>play('dice'));
  wrap('oppIn',()=>play('opp'));
})();
