// EDHPod kural yardımcısı: bedel, mana, tap'li girme, ödeme planı, kart etkileri.
// Saf fonksiyonlar; tarayıcıda window.EDHR, Node'da module.exports.
(function(root){
const R={};
const COLORS=['W','U','B','R','G'];
const BASIC={Plains:'W',Island:'U',Swamp:'B',Mountain:'R',Forest:'G'};
const NUMW={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13};
R.num=w=>w==null?1:/^\d+$/.test(w)?+w:(NUMW[String(w).toLowerCase()]||null);
const front=s=>String(s||'').split(' // ')[0];

/* ---- bedel ---- */
R.parseCost=s=>{const c={generic:0,W:0,U:0,B:0,R:0,G:0,C:0,x:0,hyb:[],phy:[]};
  for(const m of front(s).matchAll(/\{([^}]+)\}/g)){const x=m[1].toUpperCase();
    if(/^\d+$/.test(x))c.generic+=+x;else if(x==='X')c.x++;else if(/^[WUBRGC]$/.test(x))c[x]++;else if(x==='S')c.generic++;
    else if(/^[WUBRG]\/P$/.test(x))c.phy.push(x[0]);else if(/^([WUBRG2])\/([WUBRG])(\/P)?$/.test(x)){const [a,b]=x.split('/');c.hyb.push([a,b])}}
  return c};
R.addGeneric=(c,n)=>Object.assign({},c,{hyb:c.hyb.slice(),phy:c.phy.slice(),generic:c.generic+n});
R.costStr=c=>{let s='';if(c.x)s+='X'.repeat(c.x);if(c.generic)s+=c.generic;COLORS.concat('C').forEach(k=>{s+=k.repeat(c[k]||0)});c.hyb.forEach(h=>s+='('+h.join('/')+')');c.phy.forEach(p=>s+='('+p+'/P)');return s||'0'};
R.mv=s=>{const c=R.parseCost(s);return c.generic+COLORS.reduce((a,k)=>a+c[k],0)+c.C+c.hyb.length+c.phy.length};

/* ---- mana kaynakları: [{opts:['G','R'] | ['CC'], extra:'life'}] yalnız {T} bedelli yetenekler ---- */
const LF=(s,o)=>s.lifeOf&&s.lifeOf[o]!=null?s.lifeOf[o]:(s.life||0);const LO=(s,arr)=>arr.length?arr.slice().sort((a,b)=>LF(s,a)-LF(s,b))[0]:null;const LG=s=>{const m=Math.max(...s.opts.map(x=>x.length));return LO(s,s.opts.filter(x=>x.length===m))};
R.manaAbilities=(type,oracle,isCreature)=>{const out=[];type=type||'';oracle=oracle||'';
  const lines=oracle.split('\n');
  for(const l of lines){const m=/^\{T\}(,\s*Pay (\d+) life)?:\s*Add (.+?)\.(?:\s|$)/i.exec(l.trim());if(!m)continue;const body=m[3];let opts=[];
    if(/one mana of any color|mana of any one color/i.test(body))opts=COLORS.slice();
    else if(/one mana of any type/i.test(body))opts=COLORS.concat('C');
    else{const alts=body.split(/\s+or\s+|,\s*(?:or\s+)?/i).map(p=>(p.match(/\{([WUBRGC])\}/g)||[]).map(x=>x[1]).join('')).filter(Boolean);opts=alts}
    const rest=l.slice(m[0].length);const dm=/deals (\d+) damage to you/i.exec(rest);const rq=/Activate only if you control an? (\w+)/i.exec(rest);
    if(opts.length)out.push(Object.assign({opts,life:m[2]?+m[2]:dm?+dm[1]:0},rq?{req:rq[1]}:{}))}
  if(/\bLand\b/.test(type)){const bt=Object.keys(BASIC).filter(k=>new RegExp('\\b'+k+'\\b').test(type)).map(k=>BASIC[k]);
    if(bt.length&&!out.some(a=>bt.every(c=>a.opts.includes(c))))out.unshift({opts:bt,life:0})}
  return out};

/* ---- tap'li girer mi: true | false | 'ask' (shock, reveal) ---- */
R.entersTapped=(name,oracle,ctx)=>{oracle=oracle||'';const nm=(name||'').split(',')[0];ctx=ctx||{};const lands=ctx.lands||[];
  const o=nm?oracle.replace(new RegExp(nm.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'),'~'):oracle;
  if(/you may pay 2 life\. If you don't, (it|~) enters( the battlefield)? tapped/i.test(o))return 'ask';
  if(/you may reveal an? .* card from your hand\. If you don't, (it|~) enters( the battlefield)? tapped/i.test(o))return ctx.revealOk?false:'ask';
  let m;
  if((m=/enters( the battlefield)? tapped unless you control (two|three) or fewer other lands/i.exec(o)))return lands.length>R.num(m[2]);
  if((m=/enters( the battlefield)? tapped unless you control (two|three) or more other lands/i.exec(o)))return lands.length<R.num(m[2]);
  if((m=/enters( the battlefield)? tapped unless you control (two|three) or more basic lands/i.exec(o)))return lands.filter(l=>/Basic/.test(l.t)).length<R.num(m[2]);
  if((m=/enters( the battlefield)? tapped unless you control an? ([A-Z][a-z]+)(?: or an? ([A-Z][a-z]+))?/i.exec(o))){const ts=[m[2],m[3]].filter(Boolean);return !lands.some(l=>ts.some(t=>new RegExp('\\b'+t+'\\b').test(l.t)))}
  if(/enters( the battlefield)? tapped unless you have two or more opponents/i.test(o))return (ctx.opps||1)<2;
  if(/enters( the battlefield)? tapped unless a player has 13 or less life/i.test(o))return !(ctx.lowLife);
  if(/If you control two or more other lands, (it|~) enters( the battlefield)? tapped/i.test(o))return lands.length>=2;
  if(/(~|it|This land) enters( the battlefield)? tapped\./i.test(o)||/enters the battlefield tapped\./i.test(o))return true;
  return false};

/* ---- ödeme planı ----
   cost: parseCost (x çözülmüş, generic'e eklenmiş); pool:{W..C}; srcs:[{u,opts:[...],life}] (tap'siz kaynaklar)
   dönüş: {ok, taps:[{u,prod}], use:{W..C} (havuzdan), left:{W..C} (fazla üretilen → havuza), life, need:'2BG'} */
R.pay=(cost,pool,srcs,dem)=>{dem=dem||{};pool=Object.assign({W:0,U:0,B:0,R:0,G:0,C:0},pool||{});const P=Object.assign({},pool);const use={W:0,U:0,B:0,R:0,G:0,C:0},left={W:0,U:0,B:0,R:0,G:0,C:0};
  const free=srcs.map(x=>Object.assign({},x)).sort((a,b)=>a.opts.length-b.opts.length);const taps=[];let life=0;
  const take=k=>{if(left[k]>0){left[k]--;return true}if(P[k]>0){P[k]--;use[k]++;return true}return false};
  const tapFor=k=>{let best=-1,bs=1e9;free.forEach((s,i)=>{if(s.used)return;const o=LO(s,s.opts.filter(x=>x.includes(k)));if(!o)return;const sc=s.opts.length*10+o.length+(LF(s,o)?50:0)+(s.cre?40:0);if(sc<bs){bs=sc;best=i}});
    if(best<0)return false;const s=free[best];s.used=true;const o=LO(s,s.opts.filter(x=>x.includes(k)));taps.push({u:s.u,prod:o});life+=LF(s,o);
    [...o].forEach(ch=>left[ch]++);left[k]--;return true};
  const scarce=COLORS.concat('C').map(k=>({k,n:cost[k]||0})).filter(x=>x.n).sort((a,b)=>free.filter(s=>s.opts.some(o=>o.includes(a.k))).length-free.filter(s=>s.opts.some(o=>o.includes(b.k))).length);
  for(const {k,n} of scarce)for(let i=0;i<n;i++)if(!take(k)&&!tapFor(k))return {ok:false,need:R.costStr(cost)};
  for(const h of cost.hyb){let done=false;for(const k of h){if(k==='2')continue;if(take(k)||tapFor(k)){done=true;break}}if(!done&&h.includes('2')){if(payGen(2))done=true}if(!done)return {ok:false,need:R.costStr(cost)}}
  for(const k of cost.phy){if(!(take(k)||tapFor(k)))life+=2}
  function anyUnit(){for(const k of ['C',...COLORS]){if(left[k]>0){left[k]--;return true}}for(const k of ['C',...COLORS]){if(P[k]>0){P[k]--;use[k]++;return true}}
    const sup={};free.forEach(s=>{if(s.used)return;new Set(s.opts.join('').split('')).forEach(ch=>sup[ch]=(sup[ch]||0)+1)});
    let best=-1,bs=1e9;free.forEach((s,i)=>{if(s.used)return;const o=LG(s);const cols=[...new Set(s.opts.join('').split(''))].filter(ch=>ch!=='C');
      const scar=cols.reduce((a,ch)=>a+10/(sup[ch]||1)+(dem[ch]||0)*4,0);const sc=(o.includes('C')&&!cols.length?0:5)+scar+s.opts.length*2+(LF(s,o)?50:0)-o.length*3+(s.cre?40:0);if(sc<bs){bs=sc;best=i}});
    if(best<0)return false;const s=free[best];s.used=true;const o=LG(s);taps.push({u:s.u,prod:o});life+=LF(s,o);[...o].forEach(ch=>left[ch]++);
    for(const k of ['C',...COLORS])if(left[k]>0){left[k]--;break}return true}
  function payGen(n){for(let i=0;i<n;i++)if(!anyUnit())return false;return true}
  if(!payGen(cost.generic))return {ok:false,need:R.costStr(cost)};
  return {ok:true,taps,use,left,life,need:R.costStr(cost)}};
/* filtre arazileri: fl=[{u,out:['RG'],inc:'{1}'}] — {1},{T}: Add {R}{G} gibi; önce düz ödeme, olmazsa filtre(ler)le */
R.payF=(cost,pool,srcs,dem,fl)=>{let p=R.pay(cost,pool,srcs,dem);if(p.ok||!fl||!fl.length)return p;
  const base=Object.assign({W:0,U:0,B:0,R:0,G:0,C:0},pool||{});
  for(let k=1;k<=Math.min(fl.length,3);k++){const use=fl.slice(0,k);const combos=use.reduce((acc,f)=>acc.flatMap(c=>f.out.map(o=>c.concat([[f,o]]))),[[]]);
    for(const cb of combos){const P=Object.assign({},base);let c2=cost;const add={W:0,U:0,B:0,R:0,G:0,C:0};
      cb.forEach(([f,o])=>{[...o].forEach(ch=>{P[ch]++;add[ch]++});const ic=R.parseCost(f.inc);c2=Object.assign({},c2,{generic:c2.generic+ic.generic,hyb:c2.hyb.concat(ic.hyb),phy:c2.phy.slice()});COLORS.concat('C').forEach(x=>{if(ic[x])c2=Object.assign({},c2,{[x]:(c2[x]||0)+ic[x]})})});
      const q=R.pay(c2,P,srcs.filter(s=>!cb.some(([f])=>f.u===s.u)),dem);if(q.ok){q.taps=q.taps.concat(cb.map(([f,o])=>({u:f.u,prod:o,filter:1})));q.poolAdd=add;q.need=R.costStr(cost);return q}}}
  return p};
R.potential=(pool,srcs,fl)=>{const base=R.potential0(pool,srcs);return base+Math.min((fl||[]).length,Math.max(0,base))};
R.potential0=(pool,srcs)=>{let n=COLORS.concat('C').reduce((a,k)=>a+((pool||{})[k]||0),0);srcs.forEach(s=>{n+=Math.max(...s.opts.map(o=>o.length))});return n};

/* ---- kart etkileri ---- */
const DEST=s=>/onto the battlefield tapped/i.test(s)?'bft':/onto the battlefield/i.test(s)?'bf':/into your hand/i.test(s)?'hand':/on top of your library|on top of it/i.test(s)?'top':/into your graveyard/i.test(s)?'gy':'hand';
R.searchFilter=desc=>{desc=desc.toLowerCase();const f={types:[],basic:/\bbasic\b/.test(desc),names:[],any:false};
  ['land','creature','artifact','enchantment','instant','sorcery','planeswalker','equipment','aura'].forEach(t=>{if(new RegExp('\\b'+t+'\\b').test(desc))f.types.push(t)});
  Object.keys(BASIC).forEach(b=>{if(desc.includes(b.toLowerCase()))f.names.push(b)});
  if(!f.types.length&&!f.names.length)f.any=true;return f};
R.matches=(f,type)=>{if(!f||f.any)return true;type=type||'';if(f.basic&&!/Basic/.test(type))return false;
  if(f.names.length&&!f.names.some(n=>new RegExp('\\b'+n+'\\b').test(type)))return false;
  if(f.types.length&&!f.types.some(t=>new RegExp('\\b'+t+'\\b','i').test(type)))return false;return true};
/* text: bir etki metni (ETB satırı, çözülme ya da yetenek gövdesi) → sıralı adımlar */
R.effects=(text,name)=>{const t=String(text||'');const out=[];let m;const nm=(name||'').split(',')[0];
  const s=(nm?t.replace(new RegExp(nm.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'),'~'):t).replace(/ ?\([^()]*\)/g,'').replace(/\.\n(?=[A-Z])/g,'. ');
  if(/^Add X mana in any combination of colors, where X is the greatest power among creatures you control/i.test(s)){out.push({k:'addmanaX'});return out}
  const re=/search your library(?: and\/or graveyard)? for (a|an|one|two|three|up to (?:one|two|three|four|X|\d+)|X|any number of)\s+(?:(.+?) )?cards?(?: (?:with|that) [^,.]+)?(?:,| and)(.+?)(?:\.|$)/ig;
  while((m=re.exec(s))){const cnt=/any number/.test(m[1])?99:/up to/.test(m[1])?R.num(m[1].replace('up to ',''))||1:R.num(m[1])||1;
    const rest=m[3]+' '+s.slice(re.lastIndex,re.lastIndex+120);const split=/put one onto the battlefield tapped and the other into your hand/i.test(rest);const splitHG=/Put one into your hand and the other into your graveyard/i.test(s);out.push({k:'search',n:cnt,f:R.searchFilter(m[2]||''),dest:split?'split':splitHG?'splitHG':DEST(rest),reveal:/reveal/i.test(m[3]),desc:m[2]||'card'})}
  if(/shuffle/i.test(s.replace(/[^.]*\b(?:its|that [a-z']+|their) controller may search their library[^.]*\./gi,'').replace(/[^.]*\b(?:That player|Each opponent|that player) may search their library[^.]*\./g,''))&&!out.some(x=>x.k==='search'))out.push({k:'shuffle'});
  if((m=/\bscry (\d+|X)/i.exec(s)))out.push({k:'scry',n:R.num(m[1])||1});
  if((m=/\bsurveil (\d+|X)/i.exec(s)))out.push({k:'surveil',n:R.num(m[1])||1});
  if((m=/(each other player|each opponent|target opponent|target player|each player) discards (a|an|one|two|three|\d+) cards?/i.exec(s)))out.push({k:'oppdisc',n:R.num(m[2])||1,who:m[1].toLowerCase(),drawEach:/draw a card for each card discarded/i.test(s),self:/each player/i.test(m[1])});
  if((m=/(?:^|[.,] |then |and )(?:you )?(?:may )?draws? (a|an|one|two|three|four|five|six|seven|eight|nine|ten|X|\d+) cards?(?! for each card discarded)/i.exec(s))&&!/each (player|opponent) draws/i.test(s)&&!/draw a card for each/i.test(s))out.push({k:'draw',n:R.num(m[1])||1});
  if((m=/(?:^|\. |then |and |you )mill (a|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|X|\d+) cards?/i.exec(s))||(m=/mills? (a|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|X|\d+) cards?/i.exec(s)))out.push(Object.assign({k:'mill',n:R.num(m[1])||1},/each player mills|each opponent mills/i.test(s)?{who:/each opponent/i.test(s)?'eachOpp':'each'}:/target (player|opponent) mills/i.test(s)?{who:'target'}:{}));
  if((m=/you gain (\d+|X) life/i.exec(s))||(m=/you draw a card and gain (\d+) life/i.exec(s)))out.push({k:'gain',n:R.num(m[1])||1});
  if((m=/creates? (a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|X|\d+|that many) (tapped )?(?:(\d+)\/(\d+) )?([^.]*?) (creature )?tokens?/i.exec(s))){const words=m[5].split(' ').filter(w=>/^[A-Z]/.test(w));
    const fe=/tokens? for each ([^.]+)/i.exec(s.slice(m.index,m.index+m[0].length+80));out.push({k:'token',...(fe&&/^(a|an|one)$/i.test(m[1])?{each:fe[1].trim()}:{}),n:/^X$/.test(m[1])?'X':/that many/i.test(m[1])?'AMT':(R.num(m[1])||1),tapped:!!m[2],pt:m[3]?m[3]+'/'+m[4]:'',name:(words.join(' ')||'Token')+(m[3]?' '+m[3]+'/'+m[4]:''),cre:!!m[6],...(m[6]&&/\bartifact\b/i.test(m[5])?{art:true}:{}),...(()=>{const cm=/\b(white|blue|black|red|green)\b/i.exec(m[5]);return cm&&!/ and (white|blue|black|red|green)/i.test(m[5])?{col:{white:'W',blue:'U',black:'B',red:'R',green:'G'}[cm[1].toLowerCase()]}:{}})(),...(()=>{const w=/^ with ([a-z, ]+)/i.exec(s.slice(m.index+m[0].length));if(!w)return {};const k=w[1].split(/,| and /).map(x=>x.trim()).filter(x=>/^(flying|deathtouch|trample|haste|lifelink|menace|vigilance|reach|first strike|double strike|defender|hexproof|indestructible)$/i.test(x)).map(x=>x[0].toUpperCase()+x.slice(1).toLowerCase());return k.length?{kws:k}:{}})()})
    const KWT=/^(flying|deathtouch|trample|haste|lifelink|menace|vigilance|reach|first strike|double strike|defender|hexproof|indestructible)$/i;const rest2=s.slice(m.index+m[0].length);
    const m2=/^(?: with [a-z, ]+?)? and (a|an|one|two|three|\d+) (tapped )?(?:(\d+)\/(\d+) )?([^.]*?) (creature )?tokens?( with ([a-z, ]+))?/i.exec(rest2);
    if(m2){const w2=m2[5].split(' ').filter(w=>/^[A-Z]/.test(w));const k2=(m2[8]||'').split(/,| and /).map(x=>x.trim()).filter(x=>KWT.test(x)).map(x=>x[0].toUpperCase()+x.slice(1).toLowerCase());
      out.push({k:'token',n:R.num(m2[1])||1,tapped:!!m2[2],pt:m2[3]?m2[3]+'/'+m2[4]:'',name:(w2.join(' ')||'Token')+(m2[3]?' '+m2[3]+'/'+m2[4]:''),cre:!!m2[6],...(k2.length?{kws:k2}:{})})}}
  if((m=/(destroy|exile) (?:up to one |another )?target ([a-z]+(?:, [a-z]+)+,? or [a-z ]+?)(?:\.|,| you don't control| an opponent controls| with| and )/i.exec(s)||/(destroy|exile) (?:up to one |another )?target ([a-z ]+?)(?:\.|,| you don't control| an opponent controls| with| and )/i.exec(s))&&!/target (card|spell)/i.test(m[2]))out.push(Object.assign({k:'remove',how:/exile/i.test(m[1])?'ex':'gy',what:m[2].trim()},/and all other permanents with the same name/i.test(s)?{same:true}:{}));
  else if((m=/return (?:up to one )?target ([a-z' ]+?) to its owner's hand/i.exec(s)))out.push({k:'remove',how:'hand',what:m[1].trim()});
  {const rm=out.find(x=>x.k==='remove');if(rm&&/You gain life equal to its toughness/i.test(s))rm.gainT=true}
  const TY='(?:artifacts|creatures|enchantments|planeswalkers|lands|battles)';const lm=new RegExp('(destroy|exile) all ('+TY+'(?:, '+TY+')*,? (?:and|or) '+TY+')','i').exec(s);
  if(lm)out.push({k:'wipe',how:/exile/i.test(lm[1])?'ex':'gy',what:lm[2],notMine:/you don't control/i.test(s)});else if((m=/(destroy|exile) all ((?:non-?[A-Za-z]+,? )*[a-z ]*?(?:creatures|permanents|artifacts|enchantments|planeswalkers|lands|tokens|[a-z ]+?))(?:\.|,| you don't control| with | that )/i.exec(s))){const tp=/ target (player|opponent) controls$/i.exec(m[2].trim());out.push(Object.assign({k:'wipe',how:/exile/i.test(m[1])?'ex':'gy',what:m[2].trim().replace(/ target (player|opponent) controls$/i,''),notMine:/you don't control/i.test(s)},tp?{tp:tp[1].toLowerCase()}:{}))}
  if((m=/deals? (\d+|X) damage to (any target|target creature|target player|target opponent|each opponent|target creature or planeswalker)/i.exec(s)))out.push({k:'dmg',n:R.num(m[1])||1,to:m[2].toLowerCase(),...(/^ (?:an opponent controls|you don't control|defending player controls|that player controls)/i.test(s.slice(m.index+m[0].length))?{opp:true}:{})});
  if((m=/each opponent loses (\d+|X) life/i.exec(s))||(m=/each opponent discards [^.]*? and loses (\d+) life/i.exec(s))){const dv=/where X is your devotion to (white|blue|black|red|green)/i.exec(s);out.push(Object.assign({k:'drain',n:dv?'DEV'+{white:'W',blue:'U',black:'B',red:'R',green:'G'}[dv[1].toLowerCase()]:m[1]==='X'?'X':(R.num(m[1])||1)},/You gain life equal to the life lost this way/i.test(s)?{gainLost:true}:{}))}
  if((m=/(?:^|\. )Add ((?:\{[WUBRGC]\})+)(?: or ((?:\{[WUBRGC]\})+))?\./.exec(s))&&!/^[^.]*\{T\}[^.]*:/.test(s))out.push({k:'addmana',opts:[m[1],m[2]].filter(Boolean).map(x=>x.replace(/[{}]/g,''))});
  else if((m=/(?:^|\. )Add (N|one|two|three|four|five|X|\d+) mana of any one color/i.exec(s))&&!/\{T\}[^.]*:/.test(s))out.push({k:'addmana',any:R.num(m[1])||1});
  if((m=/counter target (noncreature |creature |instant or sorcery |activated or triggered |artifact or enchantment )?(spell|ability)/i.exec(s)))out.push({k:'counter',what:(m[1]||'').trim()+' '+m[2]});
  if(/return a land you control to its owner's hand/i.test(s))out.push({k:'returnland'});
  if((m=/target creature( you control)? gets ([+-]\d+|\+X)\/([+-]\d+|\+X)(?: and gains ([a-z ,]+?))? until end of turn/i.exec(s)))out.push({k:'pump',p:/X/.test(m[2])?'X':+m[2],t:/X/.test(m[3])?'X':+m[3],mine:!!m[1],...(m[4]?{kws:m[4]}:{})});
  if((m=/creatures you control gain ([a-z ,]+?) and get \+X\/\+X until end of turn, where X is the number of creatures you control/i.exec(s)))out.push({k:'teamkw',kws:m[1],p:'NC',t:'NC'});
  else if((m=/creatures you control gain ([a-z ,]+?) and get \+X\/\+X, where X is the greatest power among creatures you control/i.exec(s)))out.push({k:'teamkw',kws:m[1],p:'GP',t:'GP'});
  else if((m=/(?:^|\. )((?!Creatures\b)[A-Z][a-z]+s|Elves|Goblins|Zombies) you control get \+(\d+)\/\+(\d+)(?: and gain ([a-z ,]+?))? until end of turn/.exec(s)))out.push({k:'teamkw',type:m[1]==='Elves'?'Elf':m[1].replace(/s$/,''),kws:m[4]||'',p:+m[2],t:+m[3]});
  else if((m=/(creatures|permanents) you control (?:get \+(\d+)\/\+(\d+) and )?gain ([a-z ,]+?) until end of turn/i.exec(s)))out.push({k:'teamkw',all:m[1]==='permanents',kws:m[4],p:+(m[2]||0),t:+(m[3]||0)});
  else if((m=/creatures you control get \+(\d+)\/\+(\d+) until end of turn/i.exec(s)))out.push({k:'teamkw',kws:'',p:+m[1],t:+m[2]});
  else if((m=/until end of turn, (creatures|permanents) you control (?:get \+(\d+)\/\+(\d+) and )?gain ([a-z ,]+?)\./i.exec(s)))out.push({k:'teamkw',all:m[1]==='permanents',kws:m[4],p:+(m[2]||0),t:+(m[3]||0)});
  if((m=/(?:you|target player) (?:draws? [a-z0-9]+ cards? and )?loses? (\d+|X|one|two|three|four|five) life/i.exec(s))&&!/each opponent loses/i.test(s))out.push({k:'selfloss',n:R.num(m[1])||1});
  if((m=/exile (target player's|each opponent's|all|target opponent's) graveyards?/i.exec(s)))out.push({k:'exilegy',all:/each opponent|all/i.test(m[1]),opp:/each opponent/i.test(m[1])});
  if((m=/put (?:up to one )?target ([A-Za-z -]*?)card from your graveyard on top of your library/i.exec(s)))out.push({k:'regrow',n:1,f:R.searchFilter(m[1]||''),dest:'top',desc:(m[1]||'').trim()||'card'});
  if((m=/Choose two target ([a-z ]*?)cards? in your graveyard\. Sacrifice an? ([a-z]+)\. If you do, return the chosen cards to the battlefield( tapped)?/i.exec(s)))out.push({k:'victimize',f:R.searchFilter(m[1]||''),sac:m[2],tapped:!!m[3]});
  if((m=/put target ([A-Za-z -]*?)card from a graveyard onto the battlefield/i.exec(s)))out.push({k:'regrow',n:1,f:R.searchFilter(m[1]||''),dest:'bf',desc:(m[1]||'').trim()||'card',any:true});
  if((m=/(look at|reveal) the top (one|two|three|four|five|six|seven|eight|nine|ten|X|\d+) cards of your library\.?\s*(?:you may )?(?:reveal |put |choose )?(a|an|one|two|three|up to (?:one|two|three)|any number of) ?([a-z ]*?)cards? (?:from among (?:them|those cards) )?(?:and put (?:it|them|that card|those cards) )?(into your hand|onto the battlefield( tapped)?)[^.]*\.\s*put the rest (on the bottom of your library|into your graveyard)/i.exec(s)))
    out.push({k:'dig',n:R.num(m[2])||1,take:/any number/.test(m[3])?99:R.num(m[3].replace('up to ',''))||1,f:R.searchFilter((m[4]||'').replace(/\b(or|and|a|an)\b/g,' ')),desc:(m[4]||'').trim()||'card',dest:/battlefield/.test(m[5])?(m[6]?'bft':'bf'):'hand',rest:/graveyard/.test(m[7])?'gy':'bottom'});
  if(/^Untap (~|this [a-z]+)\.?$/i.test(s.trim()))out.push({k:'untapself'});
  if(/choose a card at random in your graveyard/i.test(s))out.push({k:'randgy',creBf:/If it's a creature card, put it onto the battlefield/i.test(s)});
  if(/you may put a land card from your hand onto the battlefield/i.test(s))out.push({k:'landfromhand',tapped:/tapped/.test(s)});
  if((m=/return (up to (?:one|two|three) |another )?(?:target |an? |one )([a-z ]*?)card(?:s)? from your graveyard (to|onto) (your hand|the battlefield)( tapped)?/i.exec(s)))out.push({k:'regrow',n:m[1]&&/two|three/.test(m[1])?R.num(m[1].replace(/up to |another /,'').trim()):1,f:R.searchFilter(m[2]||''),dest:/battlefield/.test(m[4])?(m[5]?'bft':'bf'):'hand',desc:(m[2]||'').trim()||'card'});
  if((m=/(you may )?put (a|an|one|two|three|four|five|X|\d+) \+1\/\+1 counters? on (target creature you control|a creature you control|target creature|each creature you control|each other creature you control)/i.exec(s)))out.push({k:'ctr',n:m[2]==='X'?'X':R.num(m[2])||1,opt:!!m[1],to:/each/.test(m[3])?(/other/.test(m[3])?'eachother':'each'):/you control/.test(m[3])?'mine':'any'});
  if((m=/(all other creatures|all creatures|each other creature|each creature|other creatures|creatures your opponents control|each creature your opponents control|creatures target opponent controls) gets? ([+-])(\d+|X)\/([+-])(\d+|X) until end of turn/i.exec(s))){const sg=(a,b)=>b==='X'?'X':(a==='-'?-1:1)*(+b);out.push({k:'massPT',scope:/opponent/.test(m[1])?'opp':/other/.test(m[1])?'others':'all',p:sg(m[2],m[3]),t:sg(m[4],m[5])})}
  if((m=/deals (\d+|X|one|two|three|four|five) damage to each (other )?(creature and each opponent|creature and each player|creature and each planeswalker|creature without flying|creature with flying|creature your opponents control|creature you don't control|player and each creature|creature)/i.exec(s)))out.push({k:'dmgall',n:m[1]==='X'?'X':(R.num(m[1])||+m[1]||1),other:!!m[2],opp:/opponents control|don't control/i.test(m[3]),players:/player/i.test(m[3]),oppP:/each opponent/i.test(m[3]),noFly:/without flying/i.test(m[3]),fly:/with flying/i.test(m[3])&&!/without/i.test(m[3])});
  if((m=/put (a|an|one|two|three|four|X|\d+) -1\/-1 counters? on (up to one target creature|target creature|each creature your opponents control|each other creature|each creature)/i.exec(s)))out.push({k:'mctr',n:m[1]==='X'?'X':(R.num(m[1])||1),to:/opponents/i.test(m[2])?'eachopp':/each other/i.test(m[2])?'eachother':/each/i.test(m[2])?'each':'target',opt:/up to/i.test(m[2])});
  if((m=/(draws?|mills?) cards equal to the sacrificed creature's power/i.exec(s)))out.push({k:/draw/i.test(m[1])?'draw':'mill',n:'SACPOW',who:/target player mills/i.test(s)?'target':'me'});
  if((m=/(target player|target opponent|each opponent|each player) sacrifices? (an?|one|two) (?:nontoken )?(attacking creature|creature or planeswalker|creature|nonland permanent|planeswalker)/i.exec(s))){const ed={k:'edict',who:m[1].toLowerCase(),n:/two/i.test(m[2])?2:1,what:m[3].toLowerCase()};if(/sacrifices? (an?|one|two) nontoken/i.test(s))ed.nontoken=true;if(/with the greatest mana value/i.test(s))ed.great=true;const am=/of their choice, discards (a|two) cards?, and loses (\d+) life/i.exec(s);if(am){ed.disc=R.num(am[1])||1;ed.lose=+am[2]}out.push(ed)}
  if((m=/regenerate (this creature|~|another target ([A-Za-z]+)|target ([a-z ]+))/i.exec(s)))out.push({k:'regen',self:/this creature|~/i.test(m[1]),what:(m[2]||m[3]||'creature').trim()});
  if(/target creature you control deals damage equal to its power to each other creature/i.test(s))out.push({k:'ignite',opp:/and each opponent/i.test(s)});
  if(/each player exiles all creature cards from their graveyard, then sacrifices all creatures they control, then puts all cards they exiled this way onto the battlefield/i.test(s))out.push({k:'livingdeath'});
  if((m=/create (a|one|two|X) tokens? that(?:'s| are) (?:a )?cop(?:y|ies) of (target|another target|up to one target|each)? ?([a-z ]+?)(?: you control)?(?:[.,]| except)/i.exec(s)))out.push({k:'tokcopy',n:/two/i.test(m[1])?2:1,what:/permanent/.test(m[3])?'permanent':/artifact or creature/.test(m[3])?'artifact or creature':/artifact/.test(m[3])?'artifact':'creature',mine:/you control/i.test(m[0])});
  if(/you may cast a creature spell from your graveyard this turn/i.test(s))out.push({k:'gycast',what:'creature'});
  if((m=/^\s*(untap|tap) (target|up to one target|another target) ([a-z ]+?|Forest|Elf|land)\./i.exec(s)))out.push({k:m[1].toLowerCase()==='untap'?'untapT':'tapT',what:m[3].toLowerCase(),opt:/up to/i.test(m[2])});
  if((m=/draw a card for each ([^.]+)/i.exec(s))&&!/discarded/i.test(m[1]))out.push({k:'drawEach',each:m[1].trim()});
  if((m=/each opponent loses life equal to the number of ([^.]+)/i.exec(s)))out.push({k:'drainEach',each:m[1].replace(/s\b/g,'').trim()});
  if((m=/until end of turn, (?:this (?:land|artifact|creature)|~) becomes an? (\d+)\/(\d+) ([^.]*?)creature(?: with ([a-z ,]+?(?: and [a-z]+)?))?(?=[."]| that| until| with ")/i.exec(s)))out.push({k:'animate',pt:m[1]+'/'+m[2],kws:m[4]||''});
  if((m=/put (a|an|one|two|three|four|five|six|seven|X|\d+) \+1\/\+1 counters? on (this creature|~|it|this permanent)(?:[.,]|$| and | for each)/i.exec(s))&&!out.some(x=>x.k==='ctr'))out.push({k:'ctr',n:R.num(m[1])||1,opt:/you may put/i.test(s),to:'self'});
  if(/untap (each|all) other creatures? you control/i.test(s))out.push({k:'untapAll',other:true});else if(/untap (each|all) creatures? you control/i.test(s))out.push({k:'untapAll',other:false});
  if(/reveal cards from the top of your library until you reveal a basic land card\. put that card into your hand and all other cards revealed this way into your graveyard/i.test(s))out.push({k:'hermit'});
  if(/(?:you may )?mill that many cards/i.test(s)&&!out.some(x=>x.k==='mill'))out.push({k:'mill',n:'AMT'});
  if((m=/that creature deals damage equal to its power to (any target|target creature|target player|each opponent)/i.exec(s)))out.push({k:'dmg',n:'CPOW',to:m[1].toLowerCase()});
  if((m=/you may put an? (creature or land|creature|land) card from among them into your hand/i.exec(s))){const mi=out.findIndex(x=>x.k==='mill');if(mi>=0)out[mi]=Object.assign({},out[mi],{pick:m[1].toLowerCase()})}
  if((m=/deals damage equal to that creature's power to (any target|target creature|target player|each opponent)/i.exec(s))&&!out.some(x=>x.k==='dmg'))out.push({k:'dmg',n:'SACPOW',to:m[1].toLowerCase()});
  if(/copy (that|target) (instant or sorcery )?spell/i.test(s)||/Choose target instant or sorcery spell\. Each opponent may copy that spell/i.test(s))out.push({k:'copyspell'});
  if(/target opponent gets an emblem with "Whenever a creature attacks you, it gets \+(\d+)\/\+(\d+)/i.test(s)){const mm=/\+(\d+)\/\+(\d+)/.exec(s);out.push({k:'emblem',p:+mm[1],t:+mm[2]})}
  if(/separate all permanents target player controls into two piles/i.test(s))out.push({k:'piles'});
  if(/for each color among permanents you control, add one mana of that color/i.test(s))out.push({k:'vivid'});
  if((m=/then discard (a|an|one|two|three|\d+) cards?/i.exec(s))&&out.some(x=>x.k==='draw'))out.push({k:'selfdisc',n:R.num(m[1])||1});
  if((m=/exile the top (one|two|three|four|five|\d+) cards? of your library\. (?:Until (?:the )?(?:end of (?:your next turn|turn)|your next end step)|You may play)/i.exec(s)))out.push({k:'impulse',n:R.num(m[1])||1});
  if((m=/put a \+1\/\+1 counter on each ([A-Z][a-z]+) you control/.exec(s)))out.push({k:'ctrEach',type:m[1]});
  if(/^(?:When [^,]+, )?you may exile a ([a-z]+) card from your graveyard\. If you do, /i.test(s)){const gm=/you may exile a ([a-z]+) card from your graveyard/i.exec(s);out.unshift({k:'gate',what:gm[1]})}
  {const rg=out.find(x=>x.k==='regrow'&&x.dest==='bf');if(rg&&/You lose life equal to that card's mana value/i.test(s))rg.lifeMV=true}
  if(/\bproliferate\b/i.test(s))out.push({k:'prolif'});
  if((m=/double the number of \+1\/\+1 counters on (each creature you control|~|this creature|target creature)/i.exec(s)))out.push({k:'dblctr',all:/each creature/i.test(m[1]),self:/~|this creature/i.test(m[1])});
  if(!out.some(x=>x.k==='ctrEach')&&(m=/put (a|two|three|\d+) \+1\/\+1 counters? on each (other )?(?:([A-Z][a-z]+) )?creature you control/i.exec(s)))out.push({k:'ctrEach',type:m[3]||null,other:!!m[2],n:R.num(m[1])||1});
  if((m=/(?:^|\. )Add \{([WUBRGC])\} for each (creature|artifact|land|Elf|Goblin|[A-Z][a-z]+) you control/i.exec(s)))out.push({k:'manaEach',sym:m[1],what:m[2]});
  if(/target creature you control fights (?:up to one )?(?:another )?target creature/i.test(s)||/Target creature fights another target creature/i.test(s))out.push({k:'fight'});
  else if(/target creature you control deals damage equal to its power to (?:another )?(?:up to one )?target (creature|creature or planeswalker)/i.test(s))out.push({k:'bite'});
  if(/Prevent all combat damage that would be dealt this turn/i.test(s))out.push({k:'fog'});
  if(/you become the monarch/i.test(s))out.push({k:'monarch'});
  if(!out.some(x=>x.k==='dig')&&(m=/look at the top (one|two|three|four|five|six|seven|eight|X|\d+) cards of your library\. Put (one|two|three) of them into your hand and the rest (on the bottom of your library|into your graveyard)/i.exec(s)))out.push({k:'dig',n:R.num(m[1])||1,take:R.num(m[2])||1,f:R.searchFilter(''),desc:'card',dest:'hand',rest:/graveyard/.test(m[3])?'gy':'bottom'});
  if(!out.some(x=>x.k==='remove')&&(m=/(destroy|exile) up to (two|three|four) target ([a-z]+(?: and\/or [a-z]+)?)s?\b/i.exec(s)))out.push({k:'remove',how:/exile/i.test(m[1])?'ex':'gy',what:m[3].replace(/s?\s*and\/or\s*/,' or ').replace(/s$/,''),n:R.num(m[2])});
  if(/(?:Its|That (?:creature|permanent)'s) controller creates/i.test(s)){const tt=out.filter(x=>x.k==='token');tt.forEach(x=>{x.toTarget=true;out.splice(out.indexOf(x),1)});out.push(...tt)}
  if(!out.some(x=>x.k==='ctr')&&(m=/put (a|an|one|two|three|\d+) \+1\/\+1 counters? on each of up to (one|two|three|four|\d+) target creatures?/i.exec(s)))out.push({k:'ctr',n:R.num(m[1])||1,to:'target',times:R.num(m[2])||1});
  if(/When ~ dies, (?:if it was a creature, )?return it to the battlefield/i.test(s))out.push({k:'reself'});
  if(/reveal the top card of your library and put that card into your hand\. You lose life equal to its mana value/i.test(s))out.push({k:'bob'});
  if(!out.some(x=>x.k==='impulse')&&/exile the top card of your library\. (?:Until (?:the )?end of (?:your next )?turn|You may (?:play|cast) (?:it|that card))/i.test(s))out.push({k:'impulse',n:1});
  if(!out.some(x=>x.k==='addmana')&&(m=/(?:^|\. |, )add (one|two|three) mana of any (?:one )?color/i.exec(s))&&!/\{T\}[^.]*:/.test(s))out.push({k:'addmana',any:R.num(m[1])||1});
  if((m=/gain control of (?:up to one )?target ([a-z ]+?)(?:\.| for as long| until)/i.exec(s)))out.push({k:'steal',what:m[1].trim(),eot:/until end of turn/i.test(s)});
  if(!out.some(x=>x.k==='dmg')&&(m=/deals (\d+|X) damage divided as you choose among/i.exec(s)))out.push({k:'dmg',n:m[1]==='X'?'X':+m[1],to:'any target'});
  if(/(?:^|\. )Exile ~\.(?:$|\s)/m.test(s))out.push({k:'selfex'});
  if(!out.some(x=>x.k==='search')&&(m=/search your library for (two|three) cards\. Put (?:one|two) (?:of them )?into your hand and the (?:other|rest) into your graveyard/i.exec(s))){const i=out.findIndex(x=>x.k==='shuffle');if(i>=0)out.splice(i,1);out.push({k:'search',n:R.num(m[1]),f:R.searchFilter(''),dest:'splitHG',reveal:false,desc:'card'})}
  if(/Each player discards their hand,? then draws (seven|\d+) cards/i.test(s)){const wm=/draws (seven|\d+) cards/i.exec(s);const i=out.findIndex(x=>x.k==='draw');if(i>=0)out.splice(i,1);out.push({k:'wheel',n:R.num(wm[1])||7})}
  if(!out.some(x=>x.k==='draw')&&(m=/target player draws (a|an|one|two|three|four|\d+) cards?/i.exec(s)))out.unshift({k:'draw',n:R.num(m[1])||1});
  if(/you may draw two additional cards\. If you do, choose two cards in your hand drawn this turn/i.test(s))out.push({k:'sylvan'});
  if(!out.some(x=>x.k==='pump')&&(m=/target (creature|permanent|creature or planeswalker) you control gains ([a-z ,]+?) until end of turn/i.exec(s)))out.push({k:'grant',what:m[1],kws:m[2]});
  if(/Repeat the following process X times\. Each opponent loses (\d+) life unless that player sacrifices a nonland permanent (?:of their choice )?or discards a card/i.test(s)){const i=out.findIndex(x=>x.k==='drain');if(i>=0)out.splice(i,1);out.push({k:'torment',n:+(/loses (\d+) life/.exec(s)[1])})}
  /* ekipman / aura tetik etkileri */
  if((m=/that player discards (a|an|one|two|three|\d+) cards?/i.exec(s))&&!out.some(x=>x.k==='oppdisc'))out.push({k:'oppdisc',n:R.num(m[1])||1,who:'that'});
  if(/untap all lands you control/i.test(s))out.push({k:'untapLands'});
  if(/(?:you )?draws? that many cards/i.test(s)&&!out.some(x=>x.k==='draw'))out.push({k:'draw',n:'AMT'});
  if((m=/(?:put|puts) (a|an|one|two|three|four|\d+) ([a-z]+) counters? on (?:~|this (?:Equipment|artifact|enchantment|Aura))/i.exec(s))&&!/^\+1/.test(m[2]))out.push({k:'selfcts',n:R.num(m[1])||1,kind:m[2].toLowerCase()});
  if(/it deals damage equal to its power to the (?:player|defending player)/i.test(s))out.push({k:'hitThat',n:'EQPOW'});
  if(/that player loses half their life, rounded up/i.test(s))out.push({k:'hitThat',half:1});
  if((m=/put (a|one|two|three|\d+) \+1\/\+1 counters? on (?:equipped|enchanted) creature/i.exec(s)))out.push({k:'ctrEq',n:R.num(m[1])||1});
  if(/untap (?:equipped|enchanted) creature/i.test(s))out.push({k:'untapEq'});
  if(/double its power until end of turn/i.test(s))out.push({k:'dblPowEq'});
  if((m=/^(?:Equipped|Enchanted) creature gets ([+-]\d+)\/([+-]\d+) until end of turn/i.exec(s)))out.push({k:'pumpEq',p:+m[1],t:+m[2]});
  if(/look at the top card of your library\. If it's a land card, (?:you may )?put it onto the battlefield( tapped)?/i.test(s))out.push({k:'topLand',tapped:/onto the battlefield tapped/i.test(s)});
  /* goad / ek savaş */
  if((m=/\bgoad (target creature(?: an opponent controls)?|each creature (?:that player|target player|your opponents|target opponent) controls?|it|that creature|up to one target creature)/i.exec(s)))out.push({k:'goad',what:/^each/i.test(m[1])?'each':/^(it|that creature)$/i.test(m[1])?'it':'target',who:/that player/i.test(m[1])?'that':/target (player|opponent)/i.test(m[1])?'target':'opps'});
  if(/additional combat phase/i.test(s))out.push({k:'xcombat',main:/additional main phase/i.test(s),untap:/untap all creatures (?:that attacked|you control)|untap each (?:attacking creature|creature that attacked)/i.test(s)?'atk':/untap (?:it|that creature|equipped creature)\b/i.test(s)?'it':null,first:/first combat phase/i.test(s)});
  if(/each opponent loses all counters/i.test(s))out.push({k:'oppnoctr'});
  for(let q=out.length-1;q>=0;q--)if(out[q].k==='wipe'&&/graveyards?|cards? (?:from|in)|counters/i.test(out[q].what||''))out.splice(q,1);
  if(/exile all (?:cards (?:from|in) )?all graveyards|exile all cards from all graveyards/i.test(s)&&!out.some(x=>x.k==='exilegy'))out.push({k:'exilegy',all:true,opp:false});
  if((m=/until end of turn, whenever a nontoken creature you control dies, create a number of (\d+)\/(\d+) ([a-z]+ )?([A-Z][a-z]+) creature tokens equal to that creature's power/i.exec(s))){for(let q=out.length-1;q>=0;q--)if(out[q].k==='token')out.splice(q,1);out.push({k:'diesTok',name:m[4],pt:m[1]+'/'+m[2]})}
  return out};
/* ETB satırları ve aktif yetenekler */
/* ---- ek etkiler (r37): R.effects çıktısını tamamlar ---- */
const EF0=R.effects;
R.effects=(text,name)=>{text=String(text||'').replace(/(\+1\/\+1 counters?) on (?:him|her)\b/g,'$1 on it').replace(/Target player gains (\d+) life/g,'You gain $1 life').replace(/target (non-?[a-z]+), (non-?[a-z]+) (creature|permanent)/g,'target $1 $2 $3').replace(/\bThis Vehicle (gets|gains)\b/g,'This creature $1').replace(/on each creature target player controls/g,'on each creature you control').replace(/target attacking or blocking creature/g,'target creature').replace(/(gain control of target creature) you don't control/gi,'$1').replace(/(destroy|exile) up to one other target/gi,'$1 up to one target').replace(/draws? an additional card/gi,'draw a card').replace(/\b(?:he|she) explores\b/gi,'it explores');if(name){const e0=[name,String(name).split(',')[0]].map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');text=text.replace(new RegExp('((?:one or more |an? |two |three |four |five |X |that many )?\\+1/\\+1 counters?) on (?:'+e0+')(?![A-Za-z])','g'),'$1 on it')}text=text.replace(/greatest power among non-Human creatures/g,'greatest power among creatures');const out=EF0(text,name);
  for(const rm of out)if((rm.k==='remove'||rm.k==='wipe')&&typeof rm.what==='string'&&!/ with/.test(rm.what)){const e1=rm.what.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/s$/,'');const q=new RegExp('(?:target|all|each|target attacking) '+e1+"s?(?: (?:an opponent controls|you don't control|your opponents control))?( with(?:out flying| flying| (?:power|toughness|mana value) \\d+ or (?:less|greater)))",'i').exec(text);if(q)rm.what+=q[1]}
  for(const l of text.split('\n')){let q;if(!out.some(x=>/pump|tgkw/.test(x.k))&&(q=/(?:^|[.,•] ?|then )(?:[Uu]p to one )?(another |[Aa]nother )?[Tt]arget ((?:(?:legendary|attacking|artifact) )?(?:creature|[A-Z][a-z]+))( you control| an opponent controls| you don't control)? gains ([a-z ,]+?) until end of turn/.exec(l))&&/flying|haste|trample|lifelink|deathtouch|indestructible|hexproof|menace|vigilance|first strike|double strike|reach|shroud/.test(q[4]))out.push({k:'tgkw',what:q[2],other:!!q[1],mine:/you control/.test(q[3]||''),opp:/opponent|don't/.test(q[3]||''),kws:q[4]});
    if((q=/(?:^|[•,] ?)[Yy]ou may put an? (?:([A-Z][a-z]+) )?(creature|permanent) card from your hand onto the battlefield\.?$/.exec(l))&&!out.some(x=>x.k==='handbf')&&q[1])out.push({k:'handty',ty:q[1]||'',cre:q[2]==='creature'})}const nm=(name||'').split(',')[0];const t=String(text||'');
  const s=(nm?t.replace(new RegExp(nm.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'),'~'):t).replace(/ ?\([^()]*\)/g,'').replace(/\bthis (?:creature|artifact|enchantment|land|permanent|Class|Aura|Equipment|Saga)\b/gi,'~').replace(/"[^"]*"/g,'""');let m;
  const has=k=>out.some(x=>x.k===k);const drop=k=>{const i=out.findIndex(x=>x.k===k);if(i>=0)out.splice(i,1)};const N=x=>/^X$/i.test(x)?'X':R.num(x)||+x||1;
  if((m=/untap up to (one|two|three|four|five|\d+) (lands|target lands|target creatures|target permanents|target artifacts)/i.exec(s)))out.push({k:'untapN',n:N(m[1]),what:m[2].replace('target ','').replace(/s$/,'')});
  if(/untap all nonland permanents you control/i.test(s))out.push({k:'untapNL'});
  if((m=/look at the top (two|three|four|five|\d+) cards of your library, then put them back in any order/i.exec(s)))out.push({k:'reorder',n:N(m[1])});
  if((m=/each player draws (a|an|one|two|three|seven|X|\d+) cards?(, then discards (a|two|\d+) cards?)?/i.exec(s))&&!has('wheel')){drop('draw');out.push({k:'alldraw',n:N(m[1]),disc:m[3]?N(m[3]):0})}
  if(/you and target opponent each draw a card/i.test(s)){drop('draw');out.push({k:'alldraw',n:1,one:1})}
  if(/each player discards their hand, then draws cards equal to the greatest number/i.test(s)){drop('draw');out.push({k:'wheelmax'})}
  if((m=/you get ((?:\{E\})+)/i.exec(s)))out.push({k:'pcount',c:'en',n:m[1].length/3});else if((m=/you get (one|two|three|four|five|six|X|\d+) \{E\}/i.exec(s)))out.push({k:'pcount',c:'en',n:N(m[1])});
  if((m=/you get (an|one|two|three|\d+) experience counters?/i.exec(s)))out.push({k:'pcount',c:'xp',n:N(m[1])});
  if((m=/(?:each opponent|each player|target player) gets (a|an|one|two|three|\d+) rad counters?/i.exec(s)))out.push({k:'note2',t:'rad'});
  if(/the Ring tempts you/i.test(s))out.push({k:'ring'});
  if(/you take the initiative/i.test(s))out.push({k:'initiative'});
  if(/venture into the dungeon/i.test(s))out.push({k:'initiative',dun:1});
  if((m=/\binvestigates?\b(?: (twice|three times))?/i.exec(s)))out.push({k:'token',n:/twice/.test(m[1]||'')?2:/three/.test(m[1]||'')?3:1,tapped:false,pt:'',name:'Clue',cre:false});
  if((m=/(~|target creature you control|it|that creature) explores/i.exec(s)))out.push({k:'explore',to:/target/i.test(m[1])?'target':'self'});
  if((m=/(~|target creature you control|it|that creature) connives?(?: (X|\d+))?/i.exec(s)))out.push({k:'connive',to:/target/i.test(m[1])?'target':'self',n:m[2]?N(m[2]):1});
  if((m=/\bdiscover (X|\d+)/i.exec(s)))out.push({k:'discover',n:N(m[1])});
  if(/\bpopulate\b/i.test(s))out.push({k:'populate'});
  if((m=/\bamass (?:([A-Z][a-z]+) )?(X|\d+)/i.exec(s)))out.push({k:'amass',type:(m[1]||'Zombies').replace(/s$/,''),n:N(m[2])});
  if((m=/^(?:.*?: )?(?:adapt|monstrosity) (X|\d+)/i.exec(s)))out.push({k:'adapt',n:N(m[1])});
  if((m=/exile (up to one |two |another |any number of )?(?:other )?target ([a-z ,\/]*?(?:creature|artifact|permanent|land)s?[a-z ]*?)(?: you control| you own)?, then return (?:that card|it|those cards|them) to the battlefield/i.exec(s))){drop('remove');drop('regrow');out.push({k:'blink',what:/permanent/.test(m[2])?'permanent':/artifact/.test(m[2])&&/creature/.test(m[2])?'artifact or creature':/artifact/.test(m[2])?'artifact':/land/.test(m[2])&&!/creature/.test(m[2])?'land':'creature',n:/two/i.test(m[1]||'')?2:1})}
  if(/~ fights (?:up to one )?(?:another )?(?:other )?target creature/i.test(s)){drop('fight');out.push({k:'fightself'})}
  if((m=/(?:up to one )?target (creature[a-z0-9 ]*?|legendary creature) can't be blocked this turn/i.exec(s)))out.push({k:'unblock',what:'creature'});
  else if(/(?:^|\. |, |and )(?:it|~|that creature) can't be blocked this turn/i.test(s))out.push({k:'unblock',self:1});
  if(/you win the game/i.test(s)&&!/can't win|would win/i.test(s))out.push({k:'win'});
  if(/take an extra turn after this one/i.test(s))out.push({k:'xturn',n:1});else if(/take two extra turns/i.test(s))out.push({k:'xturn',n:2});
  if((m=/(each opponent|each player|target player|target opponent|that player) sacrifices (three|four|five|six|thirteen|X|\d+) (creature|nonland permanent|permanent|land)s?/i.exec(s))&&!has('edict'))out.push({k:'edict',who:/that/i.test(m[1])?'target opponent':m[1].toLowerCase(),n:m[2]==='X'?3:N(m[2])||13,what:m[3].toLowerCase()==='permanent'?'nonland permanent':m[3].toLowerCase()});
  if(/that player sacrifices (?:a|an) creature/i.test(s)&&!has('edict'))out.push({k:'edict',who:'that',n:1,what:'creature'});
  if((m=/(?:^|\. |, |then )sacrifice (a|an|another|two|three|\d+) (creature|land|permanent|artifact|nonland permanent|token)s?(?=[.,]|$)/i.exec(s))&&!/[Yy]ou may sacrifice/.test(s))out.push({k:'selfsac',n:/an?$|another/i.test(m[1])?1:N(m[1]),what:m[2].toLowerCase(),other:/another/i.test(m[1]),orSelf:/If you can't, sacrifice ~/i.test(s)});
  if(/draw cards equal to the greatest power among creatures you control/i.test(s)){drop('draw');out.push({k:'drawX',x:'GP'})}
  else if(/draw cards equal to the number of cards in your hand plus one/i.test(s))out.push({k:'drawX',x:'HAND1'});
  else if((m=/draw cards equal to (?:its|that creature's|~'s) power/i.exec(s))&&!has('draw'))out.push({k:'draw',n:'CPOW'});
  else if((m=/draws? (?:cards )?equal to the number of ([a-z ]+?)(?:\.|$)/i.exec(s))&&!has('draw')&&!has('drawEach'))out.push({k:'drawEach',each:m[1].replace(/s\b/,'').trim()});
  if(/return all attacking creatures to their owner's hand/i.test(s))out.push({k:'bounceAtk'});
  if(/put all creature cards from all graveyards onto the battlefield under your control/i.test(s))out.push({k:'allgy'});
  if((m=/return all ([A-Z][a-z]+) (creature|permanent) cards from your graveyard to the battlefield( tapped)?/.exec(s.replace(/^R/,'r'))))out.push({k:'mygyall',sub:m[1],what:m[2],tapped:!!m[3]});else if((m=/return all (land|creature|artifact|enchantment|permanent)(?: cards)? from your graveyard to the battlefield( tapped)?/i.exec(s))||(m=/return all (land|creature|artifact|enchantment|permanent) cards from your graveyard to (?:the battlefield)( tapped)?/i.exec(s)))out.push({k:'mygyall',what:m[1].toLowerCase(),tapped:!!m[2]});
  if((m=/(?:target opponent|target player|that player|they) loses? (that much|\d+|X) life/i.exec(s))&&!has('hitThat')&&!has('selfloss'))out.push({k:'loseT',n:/that much/i.test(m[1])?'AMT':N(m[1]),that:/that player|they/i.test(m[0])});
  if(/(?:target opponent|they) loses? that much life/i.test(s))drop('selfloss');
  if(/each opponent loses that much life/i.test(s)&&!has('drain'))out.push({k:'drain',n:'AMT'});
  if(/you gain (?:that much life|life equal to (?:that damage|the damage dealt))/i.test(s)&&!has('gain'))out.push({k:'gain',n:'AMT'});
  if((m=/roll a d20\. Draw cards equal to the result/i.exec(s)))out.push({k:'d20draw'});
  if((m=/(any number of|up to (?:one|two)|up to one) target ([a-z ]+?)(?: you control)? phases? out/i.exec(s))||(m=/target ([a-z ]+?)(?: you control)? phases out/i.exec(s))||(m=/all permanents you control phase out/i.exec(s)))out.push({k:'phase',all:/all permanents/i.test(m[0]),n:/any number/i.test(m[0])?99:1,mine:/you control/i.test(m[0])});
  if((m=/(?:^|, |\. )(?:~|it) gets ([+-]\d+)\/([+-]\d+)(?: and gains ([a-z ,]+?))? until end of turn/i.exec(s))&&!has('pump')&&!has('pumpEq'))out.push({k:'pumpit',p:+m[1],t:+m[2],kws:m[3]||'',self:/~ gets/i.test(m[0])});
  else if((m=/(?:^|, |: )(?:~|it) gains ([a-z ,]+?) until end of turn/i.exec(s))&&!has('grant'))out.push({k:'pumpit',p:0,t:0,kws:m[1],self:/~ gains/i.test(m[0])});
  if(/double the power and toughness of each creature you control until end of turn/i.test(s))out.push({k:'dblall'});
  if((m=/each creature you control with power (\d+) or greater gets \+(\d+)\/\+(\d+)(?: and gains ([a-z ,]+?))? until end of turn/i.exec(s)))out.push({k:'teampw',min:+m[1],p:+m[2],t:+m[3],kws:m[4]||''});
  if((m=/another target creature you control gains haste and gets \+X\/\+X until end of turn, where X is that creature's power/i.exec(s)))out.push({k:'xenagos'});
  if((m=/attach (?:it|that Equipment|~) to (?:up to one )?target (legendary )?creature you control/i.exec(s)))out.push({k:'attach',self:!/that Equipment/i.test(m[0])});
  if((m=/put (any number of|up to (?:one|two)|a|an) ([A-Za-z]+(?: or [a-z]+)?)?\s?cards? (?:with [^.]*? )?from your hand onto the battlefield/i.exec(s))&&!has('landfromhand'))out.push({k:'handbf',n:/any/i.test(m[1])?99:/two/i.test(m[1])?2:1,f:R.searchFilter(m[2]||'permanent'),desc:m[2]||'permanent'});
  if((m=/you may play (an|two|three) additional lands? this turn/i.exec(s)))out.push({k:'xland',n:/an/i.test(m[1])?1:N(m[1])});
  if(/creatures? (?:your opponents control )?attacks? this turn if able/i.test(s))out.push({k:'note2',t:'attack'});
  if((m=/you may cast (?:spells|sorcery spells) this turn as though they had flash/i.exec(s)))out.push({k:'flashT'});
  if(/~ (?:can't|cannot) be sacrificed/i.test(s))drop('selfsac');
  if((m=/(?:^|\. |, )untap (it|~|that creature)\.?$/i.exec(s))&&!has('untapself')&&!has('untapEq'))out.push({k:'untapit',self:/~/.test(m[1])});
  if((m=/add an amount of mana of that color equal to your devotion to that color/i.exec(s)))out.push({k:'manaDev'});
  else if((m=/add an amount of mana of that color equal to the number of creatures you control(?: of the chosen type)?/i.exec(s)))out.push({k:'manaCnt',ty:/chosen type/i.test(s)});
  if((m=/add \{([WUBRG])\} for each ([a-z]+) counter on ~/i.exec(s)))out.push({k:'manaCtr',sym:m[1],kind:m[2]});
  if((m=/(?:^|, )add ((?:\{[WUBRGC]\})+)\.?(?:\s|$)/i.exec(s))&&!has('addmana')&&!has('manaCtr')&&!has('manaEach')&&!/\{T\}[^.]*:/.test(s))out.push({k:'addmana',opts:[m[1].replace(/[{}]/g,'')]});
  if((m=/you get an emblem with/i.exec(s)))out.push({k:'myemblem',txt:(/emblem with "([^"]+)"/i.exec(t)||[])[1]||''});
  if((m=/put your commander into your hand from the command zone/i.exec(s)))out.push({k:'cmdhand'});
  if(/put target card from a graveyard on top of its owner's library/i.test(s)&&!has('regrow'))out.push({k:'regrow',n:1,f:R.searchFilter(''),dest:'top',desc:'card'});
  if((m=/exile the top (\d+|twenty|ten) cards of their library|defending player exiles the top (twenty|ten|\d+) cards/i.exec(s)))out.push({k:'oppexlib',n:20});
  if((m=/destroy (?:each|all) (nonland permanent|creature|artifact|enchantment|permanent)s?(?:es)? with mana value (\d+|X) or less/i.exec(s))){drop('wipe');out.push({k:'wipemv',what:m[1].toLowerCase(),n:N(m[2])})}
  {const rm=out.find(x=>x.k==='remove');if(rm&&new RegExp(rm.what.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+"s? (?:an opponent controls|you don't control|your opponents control)",'i').test(s))rm.opp=true}
  if((m=/(destroy|return|exile) each ((?:nonland )?[a-z]+) you don't control/i.exec(s))){drop('wipe');out.push({k:'massopp',how:/exile/i.test(m[1])?'ex':/return/i.test(m[1])?'hand':'gy',what:m[2].toLowerCase()})}
  else if(/^destroy each creature\.? ?/i.test(s)&&!has('wipe'))out.push({k:'wipe',how:'gy',what:'creatures'});
  if((m=/(?:it|~) deals damage equal to its power to (any target|target creature|target player|target opponent|each opponent)/i.exec(s))&&!has('dmg'))out.push({k:'dmg',n:'CPOW',to:m[1].toLowerCase()});
  if((m=/you may gain (\d+) life/i.exec(s))&&!has('gain'))out.push({k:'gain',n:+m[1]});
  if(/each other player sacrifices a creature/i.test(s)&&!has('edict'))out.push({k:'edict',who:'each opponent',n:1,what:'creature'});
  if(/exile that card from your graveyard/i.test(s))out.push({k:'exthat'});
  if((m=/deals (\d+) damage to (?:them|that player)/i.exec(s))&&!has('dmg')&&!has('hitThat'))out.push({k:'loseT',n:+m[1],that:true});
  if((m=/^manifest (?:dread|the top card of your library)/i.exec(s))||/, manifest (?:dread|the top card)/i.test(s))out.push({k:'manifest'});
  return out};
R.modal=(oracle)=>{const lines=String(oracle||'').split('\n');const i=lines.findIndex(l=>/^Choose (one|two|three|one or more|any number|up to (one|two|three))( or both| that hasn't been chosen)?\s*[—-]/i.test(l.trim()));if(i<0)return null;
  const head=lines[i].trim();const m=/^Choose (one or more|any number|up to (one|two|three)|one|two|three)/i.exec(head);const w=m[1].toLowerCase();const n=/one or more|any number/.test(w)?99:/up to/.test(w)?R.num(m[2]):R.num(w);
  const modes=[];for(let j=i+1;j<lines.length;j++){const l=lines[j].trim();if(!l.startsWith('•'))break;modes.push(l.replace(/^•\s*/,''))}if(!modes.length)return null;return {n,exact:!/up to|one or more|any number/.test(w),modes,head}};
R.addCost=(oracle)=>{const m=/As an additional cost to cast this spell, (sacrifice (an?|one|two) ([a-z ]+?)|discard (an?|one|two) ?([a-z ]*?)cards?|pay (\d+|X) life|exile ([a-z ]+? from your graveyard))(,| or|\.)/i.exec(oracle||'');if(!m)return null;
  if(m[2])return {k:'sac',n:R.num(m[2])||1,what:m[3].trim()};if(m[4])return {k:'discard',n:R.num(m[4])||1,what:(m[5]||'').trim()};if(m[6])return {k:'life',n:m[6]==='X'?'X':(R.num(m[6])||0)};return {k:'other',txt:m[1]}};
R.etbText=(oracle,name)=>{const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const nm=esc((name||'').split(',')[0])+'|'+esc((name||'').split(' // ')[0]);return String(oracle||'').split('\n').map(l=>l.trim().replace(/^[A-Z][A-Za-z' -]{2,30} — (?=When)/,'')).filter(l=>new RegExp('^When(ever)? (~|'+nm+'|this [a-z]+) enters','i').test(l)).join('\n')};
R.activated=(oracle,name)=>{const out=[];const LS=String(oracle||'').split('\n');LS.forEach((l,i)=>{l=l.trim();if(l.startsWith('('))return;
  const lm=/^([+−-]\d+|0|[+−-]X):\s*(.+)$/.exec(l);if(lm){out.push({i,cost:lm[1],body:lm[2],loy:parseInt(lm[1].replace('−','-'))||0,tap:false,sac:false,mana:'',life:0,sorcery:true});return}
  const m=/^([^:"]{1,80}):\s*(.+)$/.exec(l);if(!m)return;const cost=m[1],body=m[2];
  if(/^(Equip|Cycling|Flashback|Escape|Unearth|Embalm|Eternalize|Ward|Boast|Ninjutsu|Disturb|Kicker|Buyback|Foretell|Channel)\b/i.test(cost))return;
  if(/^\{T\}(, Pay \d+ life)?$/i.test(cost)&&/^Add /i.test(body))return;
  if(!/\{T\}|\{X\}|\{Q\}|Sacrifice|\{\d+\}|\{[WUBRGC]\}|Pay \d+ life|Discard|Exile|Remove (?:a|an|one|two|three|\d+) [a-z+/1-]+ counters? from/i.test(cost))return;
  out.push({i,cost,body,tap:/\{T\}/.test(cost),sac:new RegExp('Sacrifice (~|'+(name||'').split(',')[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'|this)','i').test(cost),mana:(cost.match(/\{(\d+|X|[WUBRGC]|[WUBRG]\/[WUBRGP])\}/g)||[]).filter(x=>x!=='{T}').join(''),life:(/Pay (\d+) life/i.exec(cost)||[])[1]|0,
    sacOther:(/Sacrifice (another|an?|one|two|three) ([a-zA-Z ]+?)(?:,|$)/i.exec(cost)||[]).slice(1).join('|')||null,sorcery:/Activate only as a sorcery/i.test(body),add:/^Add /i.test(body)?R.addOpts(body):null,rmc:(m2=>m2?{n:R.num(m2[1])||1,kind:m2[2].toLowerCase()}:null)(/Remove (a|an|one|two|three|\d+) ([a-z+/1-]+) counters? from/i.exec(cost)),modes:/Choose one —\s*$/i.test(body)?LS.slice(i+1).filter((x,j,arr)=>arr.slice(0,j+1).every(y=>/^•/.test(y.trim()))).map(x=>x.trim().replace(/^•\s*/,'').replace(/^[^—.]{1,30} — /,'')):null})});return out};
R.addOpts=body=>{const m=/Add (.+?)\./i.exec(body);if(!m)return null;if(/any color/i.test(m[1]))return COLORS.slice();return m[1].split(/\s+or\s+|,\s*(?:or\s+)?/i).map(p=>(p.match(/\{([WUBRGC])\}/g)||[]).map(x=>x[1]).join('')).filter(Boolean)};
R.speed=(type,oracle)=>/\bInstant\b/.test(type||'')||/\bFlash\b/.test((oracle||'').split('\n')[0]||'')?'instant':'sorcery';

/* jetona verilen tırnaklı yetenek ('token with "When this token dies, …"') yaratılırken çalışmaz; jetonun üzerinde saklanır (e.ab) */
{const p0=R.effects;const prev=(s,n)=>{const o=p0(s,n);if(/target player loses \d+ life/i.test(s))o.forEach((e,i)=>{if(e.k==='selfloss')o[i]={k:'loseT',n:e.n,that:false}});return o};R.effects=(text,name)=>{let s=String(text||'').replace(/target ([a-z]+) that player controls/gi,'target $1 an opponent controls');if(!/token/i.test(s)||!/"/.test(s))return prev(s,name);const ab=[];
  s=s.replace(/(tokens?\b[^".]*?),? (?:with|that has|that have) ((?:[a-z ,]+?,? and )?)"([^"]+)"/gi,(m,a,k,q)=>{ab.push(q);return a+(k?' with '+k.replace(/,? and $/,''):'')+(/\.$/.test(q)?'.':'')}).replace(/(?:It|They|That token|Those tokens) (?:has|have) "([^"]+)"\.?/g,(m,q)=>{ab.push(q);return ''});
  const out=prev(s,name);if(ab.length)out.forEach(e=>{if(e.k==='token')e.ab=ab.join('\n')});return out}}

if(typeof module!=='undefined')module.exports=R;else root.EDHR=R;
})(this);
