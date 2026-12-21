const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization","Cache-Control":"no-store"}});
const txt=(v,n=12000)=>typeof v==="string"?v.trim().slice(0,n):"";
const redirect=(url)=>Response.redirect(url,302);
const TOKEN_KEY="tiktok:user-token";
const STATE_PREFIX="tiktok:oauth-state:";
const REDIRECT_DEFAULT="https://mox-ai-api.zhxnando.workers.dev/v1/tiktok/callback";
const scopes="user.info.basic,user.info.stats,video.list";
const randomState=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");
async function tokenRequest(body){const r=await fetch("https://open.tiktokapis.com/v2/oauth/token/",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","Cache-Control":"no-cache"},body:new URLSearchParams(body)});const d=await r.json();if(!r.ok||d.error||d.data?.error_code)throw new Error(d.error_description||d.error?.message||d.data?.description||"TikTok token request failed");return d.data||d}
async function getToken(env){if(!env.TIKTOK_KV)throw new Error("Cloudflare KV binding TIKTOK_KV belum dipasang.");let t=await env.TIKTOK_KV.get(TOKEN_KEY,"json");if(!t?.access_token)throw new Error("Akun TikTok belum dihubungkan.");if(Date.now()>Number(t.expires_at||0)-300000){if(!t.refresh_token)throw new Error("Refresh token tidak tersedia. Hubungkan ulang TikTok.");const n=await tokenRequest({client_key:env.TIKTOK_CLIENT_KEY,client_secret:env.TIKTOK_CLIENT_SECRET,grant_type:"refresh_token",refresh_token:t.refresh_token});t={...t,...n,expires_at:Date.now()+Number(n.expires_in||86400)*1000};await env.TIKTOK_KV.put(TOKEN_KEY,JSON.stringify(t))}return t.access_token}
async function ttGet(path,token){const r=await fetch("https://open.tiktokapis.com"+path,{headers:{Authorization:"Bearer "+token}});const d=await r.json();if(!r.ok||d.error?.code&&d.error.code!=="ok")throw new Error(d.error?.message||"TikTok API error");return d.data||{}}
async function ttPost(path,token,body){const r=await fetch("https://open.tiktokapis.com"+path,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json();if(!r.ok||d.error?.code&&d.error.code!=="ok")throw new Error(d.error?.message||"TikTok API error");return d.data||{}}
export default {async fetch(req,env){
 const u=new URL(req.url);if(req.method==="OPTIONS")return new Response(null,{headers:{"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization"}});
 try{
  if(req.method==="GET"&&u.pathname==="/health")return json({ok:true,service:"MOX AI API",version:"0.2.0",aiConfigured:!!(env.AI_API_URL&&env.AI_API_KEY&&env.AI_MODEL),tiktokConfigured:!!(env.TIKTOK_CLIENT_KEY&&env.TIKTOK_CLIENT_SECRET&&env.TIKTOK_KV)});
  if(req.method==="GET"&&u.pathname==="/v1/tiktok/connect"){
   if(!env.TIKTOK_CLIENT_KEY||!env.TIKTOK_CLIENT_SECRET||!env.TIKTOK_KV)return json({ok:false,error:"Konfigurasi TikTok belum lengkap: isi TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, dan binding KV TIKTOK_KV."},503);
   const state=randomState(),redirectUri=env.TIKTOK_REDIRECT_URI||REDIRECT_DEFAULT;
   await env.TIKTOK_KV.put(STATE_PREFIX+state,"1",{expirationTtl:600});
   const q=new URLSearchParams({client_key:env.TIKTOK_CLIENT_KEY,response_type:"code",scope:scopes,redirect_uri:redirectUri,state,disable_auto_auth:"1"});
   return redirect("https://www.tiktok.com/v2/auth/authorize/?"+q.toString())
  }
  if(req.method==="GET"&&u.pathname==="/v1/tiktok/callback"){
   if(!env.TIKTOK_KV||!env.TIKTOK_CLIENT_KEY||!env.TIKTOK_CLIENT_SECRET)return json({ok:false,error:"TikTok OAuth belum dikonfigurasi."},503);
   const state=u.searchParams.get("state")||"",code=u.searchParams.get("code")||"",oauthError=u.searchParams.get("error_description")||u.searchParams.get("error");
   if(oauthError)return new Response("MOX AI: otorisasi TikTok ditolak atau gagal: "+oauthError,{headers:{"Content-Type":"text/plain; charset=utf-8"}});
   const valid=await env.TIKTOK_KV.get(STATE_PREFIX+state);if(!state||!valid||!code)return json({ok:false,error:"State OAuth tidak valid/kedaluwarsa atau authorization code tidak ada."},400);
   await env.TIKTOK_KV.delete(STATE_PREFIX+state);
   const redirectUri=env.TIKTOK_REDIRECT_URI||REDIRECT_DEFAULT;
   const t=await tokenRequest({client_key:env.TIKTOK_CLIENT_KEY,client_secret:env.TIKTOK_CLIENT_SECRET,code,grant_type:"authorization_code",redirect_uri:redirectUri});
   const saved={...t,expires_at:Date.now()+Number(t.expires_in||86400)*1000};
   await env.TIKTOK_KV.put(TOKEN_KEY,JSON.stringify(saved));
   return new Response("<!doctype html><meta name='viewport' content='width=device-width'><title>MOX AI</title><body style='font:16px system-ui;background:#0b1020;color:white;padding:32px'><h2>✓ TikTok berhasil dihubungkan</h2><p>Akun sudah memberi izin ke MOX AI. Tutup halaman ini lalu kembali ke dashboard MOX AI.</p><a style='color:#b6a9ff' href='https://iwakcupang199.github.io/mox-ai./'>Kembali ke MOX AI</a></body>",{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});
  }
  if(req.method==="GET"&&u.pathname==="/v1/tiktok/status"){
   if(!env.TIKTOK_KV)return json({ok:true,configured:false,connected:false});
   const t=await env.TIKTOK_KV.get(TOKEN_KEY,"json");if(!t?.access_token)return json({ok:true,configured:!!(env.TIKTOK_CLIENT_KEY&&env.TIKTOK_CLIENT_SECRET),connected:false});
   const token=await getToken(env),profile=await ttGet("/v2/user/info/?fields=open_id,display_name,avatar_url,follower_count,following_count,likes_count,video_count",token);
   return json({ok:true,configured:true,connected:true,profile:profile.user||profile})
  }
  if(req.method==="GET"&&u.pathname==="/v1/tiktok/analytics"){
   const token=await getToken(env);
   const profile=await ttGet("/v2/user/info/?fields=open_id,display_name,avatar_url,follower_count,following_count,likes_count,video_count",token);
   const videos=await ttPost("/v2/video/list/?fields=id,title,video_description,create_time,cover_image_url,share_url,view_count,like_count,comment_count,share_count,duration",token,{max_count:20});
   const list=videos.videos||[],totals=list.reduce((a,v)=>({views:a.views+(v.view_count||0),likes:a.likes+(v.like_count||0),comments:a.comments+(v.comment_count||0),shares:a.shares+(v.share_count||0)}),{views:0,likes:0,comments:0,shares:0});
   return json({ok:true,profile:profile.user||profile,videos:list,summary:{videosFetched:list.length,...totals,engagementRate:totals.views?Number(((totals.likes+totals.comments+totals.shares)/totals.views*100).toFixed(2)):0},note:"Data hanya mencakup video publik yang dikembalikan Display API; bukan seluruh metrik internal TikTok Studio."})
  }
  if(req.method==="POST"&&u.pathname==="/v1/text/outline"){let d;try{d=await req.json()}catch{return json({ok:false,error:"Body harus JSON."},400)}const topic=txt(d.topic,300),brief=txt(d.brief,5000);if(!topic&&!brief)return json({ok:false,error:"Isi topic atau brief."},400);return json({ok:true,outline:["Pembuka dan konteks","Masalah atau gagasan utama","Pembahasan: "+(topic||brief.slice(0,90)),"Contoh atau bukti pendukung","Kesimpulan dan langkah berikutnya"],note:"Kerangka template sederhana, bukan hasil model AI."})}
  if(req.method==="POST"&&u.pathname==="/v1/tiktok/metrics"){let d;try{d=await req.json()}catch{return json({ok:false,error:"Body harus JSON."},400)}const v=Number(d.views),l=Number(d.likes),c=Number(d.comments),sh=Number(d.shares);if(![v,l,c,sh].every(n=>Number.isFinite(n)&&n>=0))return json({ok:false,error:"Metrik harus berupa angka tidak negatif."},400);return json({ok:true,views:v,likes:l,comments:c,shares:sh,engagementRate:v?Number(((l+c+sh)/v*100).toFixed(2)):0,note:"Berdasarkan input manual, bukan data TikTok otomatis."})}
  if(req.method==="POST"&&u.pathname==="/v1/ai/chat"){
   if(!env.AI_API_URL||!env.AI_API_KEY||!env.AI_MODEL)return json({ok:false,error:"AI belum dikonfigurasi di Worker secrets/variables."},503);
   let d;try{d=await req.json()}catch{return json({ok:false,error:"Body harus JSON."},400)}const message=txt(d.message);if(!message)return json({ok:false,error:"message wajib diisi."},400);
   const r=await fetch(env.AI_API_URL,{method:"POST",headers:{Authorization:"Bearer "+env.AI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:env.AI_MODEL,messages:[{role:"user",content:message}]})});const raw=await r.text();if(!r.ok)return json({ok:false,error:"Penyedia AI mengembalikan error.",status:r.status,detail:raw.slice(0,500)},502);let x;try{x=JSON.parse(raw)}catch{return json({ok:false,error:"Respons AI bukan JSON valid."},502)}return json({ok:true,answer:x?.choices?.[0]?.message?.content??x?.output_text??"",model:env.AI_MODEL})
  }
  if(req.method==="POST"&&u.pathname==="/v1/tools/calculate"){let d;try{d=await req.json()}catch{return json({ok:false,error:"Body harus JSON."},400)}const a=Number(d.a),b=Number(d.b),op=d.op;if(!Number.isFinite(a)||!Number.isFinite(b)||!["+","-","*","/"].includes(op))return json({ok:false,error:"Input kalkulator tidak valid."},400);if(op==="/"&&b===0)return json({ok:false,error:"Tidak bisa membagi dengan nol."},400);return json({ok:true,value:op==="+"?a+b:op==="-"?a-b:op==="*"?a*b:a/b})}
  return json({ok:false,error:"Route tidak ditemukan."},404)
 }catch(e){return json({ok:false,error:e.message||"Internal error."},500)}
}};