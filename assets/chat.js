// EDHPod ortak sohbet: genel oda, arkadaş mesajı (dm), masa sohbeti.
// Kullanım: sayfaya ekle. Sağ altta düğme çıkar (window.EDHCHAT_NOFAB=true ile gizlenir).
// Herhangi bir öğeye data-chat="genel" | "masa:<id>" | "dm:<uid>" (data-chat-name ile ad) verilirse tıklayınca o odayı açar.
(function(){
  const A=window.EDHAuth;
  const LSg=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
  const LSs=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const lang=()=>(LSg('km-ui-v1',{})||{}).lang||'tr';
  const L=(a,b)=>lang()==='en'?b:a;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const MAX=500;

  /* ---------- sunucu katmanı (testte sahtesiyle değiştirilir) ---------- */
  function realDb(sb){return {
    async list(room,before){let q=sb.from('chat_messages').select('id,room,sender,sender_name,body,created_at').eq('room',room).order('id',{ascending:false}).limit(50);if(before)q=q.lt('id',before);const r=await q;if(r.error)throw r.error;return (r.data||[]).reverse()},
    async recentDm(){const r=await sb.from('chat_messages').select('id,room,sender,sender_name,body,created_at').like('room','dm:%').order('id',{ascending:false}).limit(200);if(r.error)throw r.error;return r.data||[]},
    async send(room,body){const r=await sb.from('chat_messages').insert({room,body}).select('id,room,sender,sender_name,body,created_at').single();if(r.error)throw r.error;return r.data},
    async del(id){const r=await sb.from('chat_messages').delete().eq('id',id);if(r.error)throw r.error},
    async report(id,reason){const r=await sb.from('chat_reports').insert({message_id:id,reason:reason||''});if(r.error&&!/duplicate|unique/i.test(r.error.message))throw r.error},
    async blocks(){const r=await sb.from('chat_blocks').select('blocked');if(r.error)throw r.error;return (r.data||[]).map(x=>x.blocked)},
    async block(uid){const r=await sb.from('chat_blocks').insert({blocked:uid});if(r.error&&!/duplicate|unique/i.test(r.error.message))throw r.error},
    async unblock(uid){const r=await sb.from('chat_blocks').delete().eq('blocked',uid);if(r.error)throw r.error},
    async isAdmin(uid){const r=await sb.from('chat_admins').select('user_id').eq('user_id',uid).maybeSingle();return !!(r.data)},
    async mute(uid,hours){const r=await sb.from('chat_mutes').upsert({user_id:uid,until:new Date(Date.now()+hours*3600e3).toISOString()});if(r.error)throw r.error},
    async names(ids){const r=await sb.from('profiles').select('id,username').in('id',ids);const o={};(r.data||[]).forEach(x=>o[x.id]=x.username);return o},
    subscribe(uid,onIns,onDel){const ch=sb.channel('chat-'+uid).on('postgres_changes',{event:'INSERT',schema:'public',table:'chat_messages'},p=>onIns(p.new)).on('postgres_changes',{event:'DELETE',schema:'public',table:'chat_messages'},p=>onDel(p.old&&p.old.id)).subscribe();return ()=>sb.removeChannel(ch)}
  }}

  const C={db:null,me:null,myName:'',admin:false,ok:null,open:false,room:'genel',rooms:{},names:{},blocks:new Set(),seen:LSg('km-chat-seen',{}),unsub:null,err:'',busy:false,act:null,ctxRoom:null};
  const R=id=>C.rooms[id]||(C.rooms[id]={id,msgs:[],loaded:false,loading:false,more:true,unread:0});
  const dmRoom=uid=>'dm:'+[C.me,uid].sort().join(':');
  const dmOther=room=>{const p=room.split(':');return p[1]===C.me?p[2]:p[1]};
  function roomName(id){if(id==='genel')return L('Genel','General');if(id.startsWith('masa:'))return L('Masa','Table');const o=dmOther(id);return C.names[o]||'…'}
  function roomIcon(id){return id==='genel'?'🌍':id.startsWith('masa:')?'🎴':'👤'}
  const unreadTotal=()=>Object.values(C.rooms).reduce((a,r)=>a+(r.id==='genel'?0:r.unread),0);
  const errText=e=>{const m=String(e&&e.message||e||'');
    if(/slow/.test(m))return L('Çok hızlı yazıyorsun. Birkaç saniye bekle.','You are sending too fast. Wait a few seconds.');
    if(/muted/.test(m))return L('Sohbette geçici olarak susturuldun.','You are temporarily muted in chat.');
    if(/blocked/.test(m))return L('Bu kişiye mesaj gönderemezsin.','You cannot message this person.');
    if(/notfriend/.test(m))return L('Özel mesaj yalnız arkadaşlara gönderilir. Önce arkadaş ekle.','Direct messages are for friends only. Add them first.');
    if(/row-level|policy|42501/.test(m))return L('Bu odaya yazma iznin yok.','You cannot write in this room.');
    if(/chat_messages|PGRST205|42P01|schema cache/.test(m))return L('Sohbet henüz açılmadı (08_chat SQL’i çalıştırılmamış).','Chat is not set up yet (run the 08_chat SQL).');
    return L('Gönderilemedi: ','Could not send: ')+m};

  /* ---------- görünüm ---------- */
  function css(){if(document.getElementById('ecs'))return;const s=document.createElement('style');s.id='ecs';s.textContent=`
#ecfab{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:900;width:54px;height:54px;border-radius:50%;border:1px solid var(--line,#27332a);background:var(--pan2,#1a231b);color:var(--ink,#ece6d4);font-size:24px;cursor:pointer;box-shadow:0 8px 24px -8px #000c;display:grid;place-items:center}
#ecfab[hidden]{display:none}
#ecfab:hover{border-color:var(--gold,#f1c56c)}
.ecn{position:absolute;top:-4px;right:-4px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--acc,#ec6e33);color:#fff;font:700 12px/20px Inter,system-ui,sans-serif;text-align:center}
.ecn.dot{min-width:12px;width:12px;height:12px;padding:0;top:0;right:0}
[data-chat]{position:relative}
#ecp{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:950;width:380px;max-width:calc(100vw - 24px);height:min(560px,calc(100vh - 32px));display:flex;flex-direction:column;background:var(--pan,#141b15);color:var(--ink,#ece6d4);border:1px solid var(--line,#27332a);border-radius:16px;box-shadow:0 18px 48px -12px #000e;font:15px/1.4 Inter,system-ui,sans-serif;overflow:hidden}
#ecp[hidden]{display:none}
@media(max-width:640px){#ecp{inset:0;width:auto;max-width:none;height:auto;border-radius:0;border:0;padding-bottom:env(safe-area-inset-bottom)}}
.ech{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line,#27332a)}
.ech b{flex:1;font-size:16px}
.ecx{border:1px solid var(--line,#27332a);background:var(--pan2,#1a231b);color:inherit;border-radius:10px;min-width:36px;height:36px;cursor:pointer;font-size:15px}
.ect{display:flex;gap:6px;padding:8px 10px;overflow-x:auto;border-bottom:1px solid var(--line,#27332a);scrollbar-width:none}
.ect::-webkit-scrollbar{display:none}
.ect button{position:relative;flex:none;border:1px solid var(--line,#27332a);background:var(--pan2,#1a231b);color:var(--mut,#9aa08c);border-radius:999px;padding:6px 12px;font:600 13.5px Inter,system-ui,sans-serif;cursor:pointer;max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ect button.on{color:var(--ink,#ece6d4);border-color:var(--gold,#f1c56c)}
.ecl{flex:1;overflow-y:auto;padding:10px 12px;overscroll-behavior:contain}
.ecd{text-align:center;color:var(--mut,#9aa08c);font-size:12px;margin:10px 0 6px}
.ecm{margin:0 0 8px;max-width:88%;cursor:pointer}
.ecm .who{font-size:12.5px;color:var(--gold,#f1c56c);font-weight:700}.ecm .who i{font-style:normal;font-weight:400;color:var(--mut,#9aa08c);margin-left:6px}
.ecm .bd{background:var(--pan2,#1a231b);border:1px solid var(--line,#27332a);border-radius:4px 14px 14px 14px;padding:7px 11px;white-space:pre-wrap;overflow-wrap:anywhere;display:inline-block}
.ecm.me{margin-left:auto;text-align:right}.ecm.me .bd{background:var(--pan3,#212c22);border-radius:14px 4px 14px 14px;text-align:left}
.ecm.sel .bd{border-color:var(--gold,#f1c56c)}
.eca{display:flex;gap:6px;flex-wrap:wrap;margin-top:5px}.ecm.me .eca{justify-content:flex-end}
.eca button{border:1px solid var(--line,#27332a);background:var(--pan,#141b15);color:inherit;border-radius:9px;padding:5px 9px;font:600 12.5px Inter,system-ui,sans-serif;cursor:pointer}
.ece{color:var(--mut,#9aa08c);text-align:center;padding:26px 14px;font-size:14px}
.ecr{color:var(--red,#ff8a73);font-size:13px;padding:0 12px 6px}
.ecf{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line,#27332a);align-items:flex-end}
.ecf textarea{flex:1;resize:none;min-height:42px;max-height:110px;height:42px;border-radius:12px;border:1px solid var(--line,#27332a);background:var(--bg,#0b100c);color:inherit;padding:10px 12px;font:15px/1.35 Inter,system-ui,sans-serif;width:auto}
.ecf button{border:0;background:var(--acc,#ec6e33);color:#fff;border-radius:12px;height:42px;padding:0 16px;font:700 15px Inter,system-ui,sans-serif;cursor:pointer}
.ecf button:disabled{opacity:.5}
.ecmore{display:block;margin:0 auto 10px;border:1px solid var(--line,#27332a);background:none;color:var(--mut,#9aa08c);border-radius:999px;padding:5px 12px;font-size:12.5px;cursor:pointer}
.ecrule{font-size:12px;color:var(--mut,#9aa08c);text-align:center;margin:0 0 10px}`;document.head.appendChild(s)}
  function els(){css();let p=document.getElementById('ecp');if(!p){p=document.createElement('div');p.id='ecp';p.hidden=true;p.setAttribute('role','dialog');p.setAttribute('aria-label',L('Sohbet','Chat'));document.body.appendChild(p)}
    let f=document.getElementById('ecfab');if(!f&&!window.EDHCHAT_NOFAB){f=document.createElement('button');f.id='ecfab';f.type='button';f.setAttribute('data-chat','');f.setAttribute('aria-label',L('Sohbet','Chat'));f.textContent='💬';document.body.appendChild(f)}
    return {p,f}}
  function badges(){const n=unreadTotal();const dot=!n&&R('genel').unread>0;document.querySelectorAll('[data-chat]').forEach(el=>{let b=el.querySelector(':scope > .ecn');const tgt=el.getAttribute('data-chat');let v=n,d=dot;
      if(tgt){const id=resolve(tgt);const r=id&&C.rooms[id];v=r?r.unread:0;d=false}
      if(C.me&&(v||d)){if(!b){b=document.createElement('span');b.className='ecn';el.appendChild(b)}b.className='ecn'+(v?'':' dot');b.textContent=v?(v>99?'99+':v):''}else if(b)b.remove()});
    const f=document.getElementById('ecfab');if(f)f.hidden=!C.me||C.open||C.ok===false}
  function resolve(t){if(!t)return null;if(t==='genel'||t.startsWith('masa:'))return t;if(t.startsWith('dm:')){const u=t.slice(3);return UUID.test(u)&&C.me?dmRoom(u):(/^dm:[0-9a-f-]{36}:[0-9a-f-]{36}$/.test(t)?t:null)}return null}
  const tm=s=>{const d=new Date(s);return d.toLocaleTimeString(lang()==='en'?'en-GB':'tr-TR',{hour:'2-digit',minute:'2-digit'})};
  const dayOf=s=>{const d=new Date(s);return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()};
  const dayLabel=s=>{const d=new Date(s),n=new Date();if(dayOf(s)===dayOf(n))return L('Bugün','Today');const y=new Date(n-864e5);if(dayOf(s)===dayOf(y))return L('Dün','Yesterday');return d.toLocaleDateString(lang()==='en'?'en-GB':'tr-TR',{day:'numeric',month:'long'})};
  function tabs(){const ids=['genel'];if(C.ctxRoom)ids.push(C.ctxRoom);Object.values(C.rooms).filter(r=>r.id.startsWith('dm:')).sort((a,b)=>(b.last||0)-(a.last||0)).forEach(r=>ids.push(r.id));if(!ids.includes(C.room))ids.push(C.room);return [...new Set(ids)]}
  function paint(keep){const {p}=els();badges();if(!C.open){p.hidden=true;return}p.hidden=false;
    const old=p.querySelector('.ecl');const atBottom=!old||old.scrollHeight-old.scrollTop-old.clientHeight<60;const oldH=old?old.scrollHeight:0,oldT=old?old.scrollTop:0;const ta=p.querySelector('textarea');const draft=ta?ta.value:'';const focus=ta&&document.activeElement===ta;
    let body;
    if(!C.me)body=`<div class="ecl"><div class="ece">${L('Sohbet için giriş yap.','Sign in to chat.')}<br><br><a class="btn pri" href="/app/#/giris">${L('Giriş','Sign in')}</a></div></div>`;
    else if(C.ok===false)body=`<div class="ecl"><div class="ece">${esc(C.err||L('Sohbet şu an açılamıyor.','Chat is unavailable right now.'))}</div></div>`;
    else{const r=R(C.room);let last='';const dm=C.room.startsWith('dm:');
      const list=r.msgs.map(m=>{const mine=m.sender===C.me;const d=dayOf(m.created_at)!==last?(last=dayOf(m.created_at),`<div class="ecd">${dayLabel(m.created_at)}</div>`):'';const sel=C.act===m.id;
        return d+`<div class="ecm ${mine?'me':''} ${sel?'sel':''}" data-m="${m.id}"><div class="who">${mine?'':esc(m.sender_name||'?')}<i>${tm(m.created_at)}</i></div><div class="bd">${esc(m.body)}</div>${sel?`<div class="eca">${mine||C.admin?`<button data-ma="del">🗑 ${L('Sil','Delete')}</button>`:''}${mine?'':`<button data-ma="rep">🚩 ${L('Bildir','Report')}</button><button data-ma="blk">🚫 ${L('Engelle','Block')}</button>${C.admin?`<button data-ma="mute">🔇 ${L('24 saat sustur','Mute 24 h')}</button>`:''}`}</div>`:''}</div>`}).join('');
      body=`<div class="ecl">${r.loaded&&r.more&&r.msgs.length>=50?`<button class="ecmore" data-ca="more">${L('Daha eski mesajlar','Older messages')}</button>`:''}${C.room==='genel'?`<p class="ecrule">${L('Herkese açık oda. Saygılı ol; hakaret ve reklam yok. Bir mesaja dokun: bildir ya da engelle.','Public room. Be respectful; no insults or ads. Tap a message to report or block.')}</p>`:''}${!r.loaded?`<div class="ece">${L('Yükleniyor…','Loading…')}</div>`:(list||`<div class="ece">${dm?L('Henüz mesaj yok. İlk mesajı sen yaz.','No messages yet. Say hello.'):C.room.startsWith('masa:')?L('Masa sohbeti: yalnız bu masadaki oyuncular görür.','Table chat: only players at this table see it.'):L('Henüz mesaj yok. İlk mesajı sen yaz.','No messages yet. Be the first.')}</div>`)}</div>
        ${C.err?`<div class="ecr">${esc(C.err)}</div>`:''}<form class="ecf"><textarea maxlength="${MAX}" rows="1" placeholder="${L('Mesaj yaz…','Write a message…')}" aria-label="${L('Mesaj','Message')}"></textarea><button type="submit" ${C.busy?'disabled':''}>${L('Gönder','Send')}</button></form>`}
    p.innerHTML=`<div class="ech"><b>💬 ${L('Sohbet','Chat')}</b><button class="ecx" data-ca="close" aria-label="${L('Kapat','Close')}">✕</button></div>${C.me&&C.ok!==false?`<div class="ect">${tabs().map(id=>{const r=R(id);return `<button data-room="${esc(id)}" class="${id===C.room?'on':''}">${roomIcon(id)} ${esc(roomName(id))}${r.unread&&id!==C.room?`<span class="ecn" style="position:static;display:inline-block;margin-left:6px">${r.unread>99?'99+':r.unread}</span>`:''}</button>`}).join('')}</div>`:''}${body}`;
    const l=p.querySelector('.ecl');if(l){if(keep==='top')l.scrollTop=l.scrollHeight-oldH+oldT;else if(atBottom||keep==='bottom')l.scrollTop=l.scrollHeight;else l.scrollTop=oldT}
    const nt=p.querySelector('textarea');if(nt){nt.value=draft;if(focus)nt.focus()}}
  function markSeen(room){const r=R(room);r.unread=0;const m=r.msgs[r.msgs.length-1];if(m){C.seen[room]=m.id;LSs('km-chat-seen',C.seen)}}

  /* ---------- veri ---------- */
  async function loadRoom(room,older){const r=R(room);if(r.loading)return;r.loading=true;try{const before=older&&r.msgs[0]?r.msgs[0].id:0;const got=(await C.db.list(room,before)).filter(m=>!C.blocks.has(m.sender));
      if(older){r.msgs=got.concat(r.msgs);if(got.length<50)r.more=false}else{r.msgs=got;r.more=got.length>=50}r.loaded=true;C.ok=true;const lm=r.msgs[r.msgs.length-1];if(lm)r.last=Date.parse(lm.created_at);if(C.err&&/SQL|unavailable|açılamıyor/.test(C.err))C.err=''}
    catch(e){const t=errText(e);if(/08_chat/.test(t)){C.ok=false;C.err=t}else{r.loaded=true;C.err=t}}
    r.loading=false;if(C.open&&C.room===room){markSeen(room);paint(older?'top':'bottom')}else badges()}
  async function needNames(ids){ids=[...new Set(ids)].filter(i=>i&&!C.names[i]);if(!ids.length)return;try{Object.assign(C.names,await C.db.names(ids))}catch(e){}}
  function onIns(m){if(!m||!m.room||C.blocks.has(m.sender))return;const r=R(m.room);if(r.msgs.some(x=>x.id===m.id))return;const known=r.loaded;if(known)r.msgs.push(m);r.last=Date.parse(m.created_at)||Date.now();
    if(m.room.startsWith('dm:')&&m.sender!==C.me)needNames([m.sender]).then(()=>{if(C.open)paint()});
    if(C.open&&C.room===m.room&&!document.hidden){if(!known){loadRoom(m.room);return}markSeen(m.room);paint()}else{if(m.sender!==C.me)r.unread++;if(C.open)paint();else badges()}
    try{window.dispatchEvent(new CustomEvent('edhchat',{detail:{unread:unreadTotal()}}))}catch(e){}}
  function onDel(id){if(!id)return;let hit=false;Object.values(C.rooms).forEach(r=>{const n=r.msgs.length;r.msgs=r.msgs.filter(m=>m.id!==id);if(r.msgs.length!==n)hit=true});if(hit&&C.open)paint()}
  async function start(db,me,myName){stop();C.db=db;C.me=me;C.myName=myName||'';C.rooms={};C.ok=null;C.err='';C.admin=false;C.blocks=new Set();if(!me){paint();return}
    try{C.blocks=new Set(await db.blocks())}catch(e){const t=errText(e);if(/08_chat/.test(t)||/chat_blocks/.test(String(e&&e.message))){C.ok=false;C.err=L('Sohbet henüz açılmadı (08_chat SQL’i çalıştırılmamış).','Chat is not set up yet (run the 08_chat SQL).');paint();return}}
    try{C.admin=await db.isAdmin(me)}catch(e){}
    try{const dms=await db.recentDm();const seenRoom={};dms.forEach(m=>{if(C.blocks.has(m.sender))return;const r=R(m.room);if(!seenRoom[m.room]){seenRoom[m.room]=1;r.last=Date.parse(m.created_at)}if(m.sender!==me&&m.id>(C.seen[m.room]||0))r.unread++});await needNames(Object.keys(seenRoom).map(dmOther));C.ok=true}catch(e){}
    C.unsub=db.subscribe(me,onIns,onDel);if(C.ctxRoom)R(C.ctxRoom);paint();if(C.open)loadRoom(C.room)}
  function stop(){if(C.unsub){try{C.unsub()}catch(e){}C.unsub=null}}
  async function send(text){text=String(text||'').trim();if(!text||C.busy)return false;if(text.length>MAX)text=text.slice(0,MAX);C.busy=true;C.err='';const room=C.room;
    try{const m=await C.db.send(room,text);const r=R(room);if(!r.msgs.some(x=>x.id===m.id))r.msgs.push(m);r.last=Date.now();C.busy=false;markSeen(room);paint('bottom');return true}
    catch(e){C.busy=false;C.err=errText(e);paint();return false}}
  function openRoom(t,name){const id=resolve(t)||C.ctxRoom&&!t&&unreadIn(C.ctxRoom)&&C.ctxRoom||firstUnread()||C.room||'genel';if(id.startsWith('dm:')&&name){C.names[dmOther(id)]=name}C.room=id;C.open=true;C.err='';C.act=null;R(id);paint('bottom');if(C.me&&C.ok!==false){if(!R(id).loaded)loadRoom(id);else{markSeen(id);paint('bottom')}if(id.startsWith('dm:'))needNames([dmOther(id)]).then(()=>paint())}
    setTimeout(()=>{const ta=document.querySelector('#ecp textarea');if(ta&&innerWidth>640)ta.focus()},50)}
  const unreadIn=id=>C.rooms[id]&&C.rooms[id].unread>0;
  const firstUnread=()=>{const r=Object.values(C.rooms).filter(x=>x.unread>0&&x.id!=='genel').sort((a,b)=>(b.last||0)-(a.last||0))[0];return r&&r.id};
  function close(){C.open=false;C.act=null;paint()}

  /* ---------- olaylar ---------- */
  document.addEventListener('click',async e=>{const t=e.target;if(!(t instanceof Element))return;
    const inP=t.closest('#ecp');
    if(!inP){const o=t.closest('[data-chat]');if(o){e.preventDefault();openRoom(o.getAttribute('data-chat')||'',o.getAttribute('data-chat-name')||'')}return}
    const ca=t.closest('[data-ca]');if(ca){if(ca.dataset.ca==='close')close();else if(ca.dataset.ca==='more')loadRoom(C.room,true);return}
    const rm=t.closest('[data-room]');if(rm){openRoom(rm.dataset.room);return}
    const ma=t.closest('[data-ma]');const mEl=t.closest('[data-m]');
    if(ma&&mEl){const id=+mEl.dataset.m;const m=R(C.room).msgs.find(x=>x.id===id);if(!m)return;const a=ma.dataset.ma;C.act=null;
      try{if(a==='del'){await C.db.del(id);onDel(id)}
        else if(a==='rep'){await C.db.report(id,'');C.err=L('Bildirildi. Teşekkürler.','Reported. Thank you.')}
        else if(a==='blk'){if(!confirm(L(`${m.sender_name} engellensin mi? Mesajlarını görmezsin, sana özel mesaj atamaz.`,`Block ${m.sender_name}? You will not see their messages and they cannot message you.`))){paint();return}await C.db.block(m.sender);C.blocks.add(m.sender);Object.values(C.rooms).forEach(r=>r.msgs=r.msgs.filter(x=>x.sender!==m.sender))}
        else if(a==='mute'){await C.db.mute(m.sender,24);C.err=L(`${m.sender_name} 24 saat susturuldu.`,`${m.sender_name} muted for 24 hours.`)}}
      catch(err){C.err=errText(err)}paint();return}
    if(mEl){const id=+mEl.dataset.m;C.act=C.act===id?null:id;paint();return}});
  document.addEventListener('submit',e=>{const f=e.target;if(!(f instanceof Element)||!f.closest('#ecp'))return;e.preventDefault();const ta=f.querySelector('textarea');const v=ta.value;ta.value='';send(v).then(ok=>{const n=document.querySelector('#ecp textarea');if(n){if(!ok)n.value=v;n.focus()}})});
  document.addEventListener('keydown',e=>{const t=e.target;if(!(t instanceof Element)||!t.closest('#ecp'))return;if(e.key==='Escape'){close();return}
    if(t.tagName==='TEXTAREA'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&innerWidth>640){e.preventDefault();const f=t.closest('form');if(f)f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))}
    e.stopPropagation()},true);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&C.open&&C.me){markSeen(C.room);paint()}});

  /* ---------- dışa açık ---------- */
  const API={open:openRoom,close,unreadTotal,badges,
    setContext(room){const id=resolve(room);C.ctxRoom=id&&id.startsWith('masa:')?id:null;if(C.ctxRoom){R(C.ctxRoom);if(!C.open)C.room=C.ctxRoom}if(C.open)paint();else badges()},
    blocks:()=>[...C.blocks],unblock:async uid=>{await C.db.unblock(uid);C.blocks.delete(uid)},
    _start:start,_state:C,_onIns:onIns};
  window.EDHChat=API;
  const boot=()=>{els();if(A&&A.sb)A.on(()=>{const id=A.user&&A.user.id||null;if(id===C.me&&C.db)return;start(realDb(A.sb),id,A.name())});else paint()};
  if(window.EDHCHAT_NOFAB)setInterval(badges,2500);
  if(document.body)boot();else document.addEventListener('DOMContentLoaded',boot);
})();
