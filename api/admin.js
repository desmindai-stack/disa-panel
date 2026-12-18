// EDHPod yönetici işlemleri. Yalnız site sahibi (Darkt) çağırabilir.
// POST {action:'recovery', email} → {code} : kullanıcının kendi şifresini belirlemesi için tek kullanımlık kod (e-posta göndermez).
const SB_URL='https://zvrwrcwriutjtvifltua.supabase.co';
const SB_PUB='sb_publishable_ep0O1CeeusHBq-p_J9RxEQ_IP4LkaEz';
const ADMINS=['061dc686-8f59-41a5-9be8-b0860832e560'];
const SK=()=>process.env.SUPABASE_SECRET_KEY;
async function who(req){const t=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');if(!t)return null;
  const r=await fetch(SB_URL+'/auth/v1/user',{headers:{apikey:SB_PUB,Authorization:'Bearer '+t}});if(!r.ok)return null;const u=await r.json();return u&&u.id?u:null}
module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  const u=await who(req);if(!u||!ADMINS.includes(u.id))return res.status(403).json({error:'forbidden'});
  if(!SK())return res.status(503).json({error:'nokey'});
  let b=req.body;if(typeof b==='string'){try{b=JSON.parse(b)}catch(e){b={}}}b=b||{};
  if(b.action==='recovery'){const email=String(b.email||'').trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return res.status(400).json({error:'email'});
    const r=await fetch(SB_URL+'/auth/v1/admin/generate_link',{method:'POST',headers:{apikey:SK(),'Content-Type':'application/json'},body:JSON.stringify({type:'recovery',email})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)return res.status(r.status===404||r.status===422?404:502).json({error:/not found|user/i.test(JSON.stringify(j))?'nouser':'gen',detail:j.msg||j.error_description||j.message||''});
    const code=j.email_otp||(j.properties&&j.properties.email_otp);if(!code)return res.status(502).json({error:'nocode'});
    return res.json({code,email})}
  return res.status(400).json({error:'action'})};
