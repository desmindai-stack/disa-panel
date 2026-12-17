// EDHPod hesap katmanı: Supabase Auth + profil. Tüm sayfalar kullanır.
(function(){
  const C=window.EDHPOD_CFG||{};
  const sb=(window.supabase&&C.supabaseUrl)?window.supabase.createClient(C.supabaseUrl,C.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'edhpod-auth'}}):null;
  const A={sb,user:null,profile:null,ready:false,subs:[]};
  A.on=f=>{A.subs.push(f);if(A.ready)f(A)};
  const emit=()=>A.subs.forEach(f=>{try{f(A)}catch(e){console.error(e)}});
  A.name=()=>A.profile&&A.profile.username||(A.user&&A.user.email?A.user.email.split('@')[0]:'');
  async function loadProfile(){if(!sb||!A.user){A.profile=null;return}
    const {data}=await sb.from('profiles').select('id,username').eq('id',A.user.id).maybeSingle();
    if(!data){const want=(A.user.user_metadata&&A.user.user_metadata.username)||A.user.email.split('@')[0];
      const ins=await sb.from('profiles').insert({id:A.user.id,username:want}).select().maybeSingle();
      A.profile=ins.data||{id:A.user.id,username:want};
      if(ins.error&&/duplicate|unique/i.test(ins.error.message)){const alt=want+Math.floor(Math.random()*900+100);const r2=await sb.from('profiles').insert({id:A.user.id,username:alt}).select().maybeSingle();A.profile=r2.data||{id:A.user.id,username:alt}}}
    else A.profile=data}
  A.signUp=async(username,email,password)=>{if(!sb)throw new Error('offline');
    username=username.trim();if(!/^[\p{L}\p{N}_.-]{3,20}$/u.test(username))throw new Error('username');
    const ex=await sb.from('profiles').select('id').ilike('username',username).maybeSingle();if(ex.data)throw new Error('taken');
    const r=await sb.auth.signUp({email,password,options:{data:{username},emailRedirectTo:location.origin+'/app/'}});if(r.error)throw r.error;return r.data};
  A.signIn=async(email,password)=>{const r=await sb.auth.signInWithPassword({email,password});if(r.error)throw r.error;return r.data};
  A.reset=async email=>{const r=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/app/#/sifre'});if(r.error)throw r.error};
  A.setPassword=async p=>{const r=await sb.auth.updateUser({password:p});if(r.error)throw r.error};
  A.signOut=async()=>{await sb.auth.signOut();};
  if(sb){sb.auth.onAuthStateChange(async(ev,session)=>{const u=session&&session.user||null;const changed=(u&&u.id)!==(A.user&&A.user.id);A.user=u;if(changed||ev==='USER_UPDATED'){await loadProfile();}A.ready=true;A.event=ev;emit()});}
  else{A.ready=true;setTimeout(emit,0)}
  window.EDHAuth=A;
})();
