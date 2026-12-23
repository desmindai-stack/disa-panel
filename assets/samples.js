/* Örnek desteler: destesi olmayan oyuncu tek tıkla resmi bir Commander hazır destesi alır.
   Deste /api/import?precon=<dosya> ile gelir, km-decks-v1'e yazılır; giriş yapılmışsa hesaba (decks tablosu) da kaydedilir.
   Kullanım: EDHSamples.html(lang) → düğme ızgarası ([data-smp]); EDHSamples.make(f) → deste nesnesi. */
(function(){
  const LIST=[
    {f:'ElvenEmpire_KHC',ic:'🧝',tr:'Elfler',en:'Elves',dtr:'Küçük elflerle masayı doldur, hepsini birlikte büyüt.',den:'Flood the board with elves and pump them together.'},
    {f:'DraconicRage_AFC',ic:'🐉',tr:'Ejderhalar',en:'Dragons',dtr:'Mana biriktir, büyük uçan ejderhalar indir.',den:'Ramp up and drop big flying dragons.'},
    {f:'UndeadUnleashed_MIC',ic:'🧟',tr:'Zombiler',en:'Zombies',dtr:'Ölen zombiler geri gelir; kalabalıkla ez.',den:'Zombies keep coming back; win with the horde.'},
    {f:'VampiricBloodline_VOC',ic:'🧛',tr:'Vampirler',en:'Vampires',dtr:'Rakiplerin canını em, vampirlerini güçlendir.',den:'Drain life and grow your vampires.'},
    {f:'CallingAllAngels_FDC',ic:'👼',tr:'Melekler',en:'Angels',dtr:'Uçan büyük melekler ve can kazanma.',den:'Big flying angels and lifegain.'},
    {f:'VelociRampTor_LCC',ic:'🦖',tr:'Dinozorlar',en:'Dinosaurs',dtr:'Dev dinozorlar; her biri girerken bedava kart açar.',den:'Huge dinosaurs that discover free cards.'},
    {f:'ExplorersOfTheDeep_LCC',ic:'🧜',tr:'Merfolk',en:'Merfolk',dtr:'Küçük yaratıkları sayaçlarla büyüt, engellenmeden vur.',den:'Grow small creatures with counters and slip past blockers.'},
    {f:'AhoyMateys_LCC',ic:'🏴‍☠️',tr:'Korsanlar',en:'Pirates',dtr:'Hızlı saldır, her vuruşta hazine ve kart kazan.',den:'Attack fast; every hit brings treasure and cards.'},
    {f:'SquirreledAway_BLC',ic:'🐿️',tr:'Sincaplar',en:'Squirrels',dtr:'Sincap jetonları üret, kurban edip değer kazan.',den:'Make squirrel tokens and sacrifice them for value.'},
    {f:'GraveyardOverdrive_M3C',ic:'🦴',tr:'Mezarlık (Disa)',en:'Graveyard (Disa)',dtr:'Mezarlığı doldur, dev Lhurgoyf’ları geri getir.',den:'Fill the graveyard and bring back giant Lhurgoyfs.'}
  ];
  const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const newId=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)});
  function fixCmd(cmd,cards){cmd=(cmd||[]).slice();cards=(cards||[]).map(x=>({n:x.n,q:x.q||1}));if(cmd.length<=2)return {cmd,cards};const extra=cmd.splice(1);
    extra.forEach(n=>{const e=cards.find(x=>x.n===n);if(e)e.q=(e.q||1)+1;else cards.push({n,q:1})});return {cmd,cards}}
  /* aynı örnek deste zaten varsa onu döndürür; yoksa indirir, yerel listeye ve (giriş varsa) hesaba yazar */
  async function make(f){
    const def=LIST.find(x=>x.f===f);if(!def)throw new Error('sample');
    const A=window.EDHAuth,sb=A&&A.sb,user=A&&A.user;
    const have=LS.get('km-decks-v1',[]).find(d=>d.sample===f&&(!user||!d.owner||d.owner===user.id));
    if(have&&(!user||have.remote))return have;
    let d=have;
    if(!d){const r=await fetch('/api/import?precon='+encodeURIComponent(f));const j=await r.json();
      if(!r.ok||!j||!j.cards||!(j.commanders||[]).length)throw new Error('precon');
      d=Object.assign({id:newId(),created:Date.now(),updated:Date.now(),name:j.name,sample:f},fixCmd(j.commanders,j.cards))}
    if(sb&&user){const up=await sb.from('decks').upsert({id:d.id,name:d.name,commanders:d.cmd,cards:d.cards,is_public:false});
      if(up.error)throw new Error(up.error.message);d.remote=true;d.owner=user.id}
    const a=LS.get('km-decks-v1',[]).filter(x=>x.id!==d.id);a.unshift(d);LS.set('km-decks-v1',a);return d}
  function css(){if(document.getElementById('smpcss'))return;const s=document.createElement('style');s.id='smpcss';
    s.textContent='.smpg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:10px 0 4px}'+
      '.smp{display:flex;flex-direction:column;gap:3px;align-items:flex-start;text-align:left;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:inherit;font:inherit;cursor:pointer;min-height:86px}'+
      '.smp:hover{border-color:rgba(255,190,120,.7);background:rgba(255,190,120,.09)}.smp:focus-visible{outline:2px solid #ffb37a;outline-offset:2px}'+
      '.smp[disabled]{opacity:.55;cursor:progress}.smp b{font-size:15px}.smp small{font-size:12px;line-height:1.3;opacity:.78}';
    document.head.appendChild(s)}
  function html(lang){css();const en=lang==='en';
    return '<div class="smpg">'+LIST.map(d=>'<button type="button" class="smp" data-smp="'+esc(d.f)+'"><b>'+d.ic+' '+esc(en?d.en:d.tr)+'</b><small>'+esc(en?d.den:d.dtr)+'</small></button>').join('')+'</div>'}
  window.EDHSamples={LIST,make,html};
})();
