// Internal mail delivery test only. Both messages always go to headquarters.
const origin="https://nrealize04784-sys.github.io";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"content-type","Vary":"Origin","Cache-Control":"no-store"};
const reply=(status:number,data:Record<string,unknown>)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8"}});
const recipient="RC@n-realize.co.jp";
const guideObject="lp-guides/realize_os.guide.pdf";
const guideFilename="REALIZE OS_法人導入まるわかりガイド.pdf";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const sources=["ro01_test","ro02_test","ro03_test","ro04_test","rp01_test","rp02_test","rp03_test"];
async function equalSecret(a:string,b:string){const enc=new TextEncoder();const [x,y]=await Promise.all([a,b].map(s=>crypto.subtle.digest("SHA-256",enc.encode(s))));let diff=0;const m=new Uint8Array(x),n=new Uint8Array(y);for(let i=0;i<m.length;i++)diff|=m[i]^n[i];return diff===0;}
Deno.serve(async req=>{
 const o=req.headers.get("origin");if(o&&o!==origin)return reply(403,{ok:false});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply(405,{ok:false});
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply(415,{ok:false});
 const expected=Deno.env.get("LP_TEST_CODE");if(!expected||expected.length<24||expected.length>128)return reply(503,{ok:false,reason:"test_code_not_configured"});
 if(Number(req.headers.get("content-length")||0)>1024)return reply(413,{ok:false});
 let d:any;try{
  if(!req.body)return reply(400,{ok:false});
  const reader=req.body.getReader(),chunks:Uint8Array[]=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){await reader.cancel();return reply(413,{ok:false});}chunks.push(value);}
  const buf=new Uint8Array(size);let pos=0;for(const c of chunks){buf.set(c,pos);pos+=c.length;}d=JSON.parse(new TextDecoder().decode(buf));
 }catch{return reply(400,{ok:false});}
 if(!d||typeof d!=="object"||Array.isArray(d))return reply(400,{ok:false});
 if(typeof d.test_code!=="string"||d.test_code.length<24||d.test_code.length>128||!(await equalSecret(d.test_code,expected)))return reply(403,{ok:false,reason:"invalid_code"});
 const apiKey=Deno.env.get("RESEND_API_KEY"),sender=Deno.env.get("LP_MAIL_FROM");
 if(d.action==="check")return reply(200,{ok:true,configured:!!apiKey&&!!sender});
 if(d.action!=="send"||typeof d.event_id!=="string"||!uuid.test(d.event_id))return reply(400,{ok:false,reason:"invalid_receipt"});
 if(!apiKey||!sender)return reply(200,{ok:true,configured:false,headquarters:"not_configured",customer_reply:"not_configured"});
 let key="";try{key=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||"";}catch{}if(!key)key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
 const url=Deno.env.get("SUPABASE_URL");if(!key||!url)return reply(503,{ok:false,reason:"database_not_configured"});
 const headers:Record<string,string>={"apikey":key,"Content-Type":"application/json"};if(!key.startsWith("sb_secret_"))headers.Authorization="Bearer "+key;
 const table=url+"/rest/v1/lp_inquiries",ledger=url+"/rest/v1/lp_mail_test_deliveries";
 const call=(path:string,init:RequestInit={})=>fetch(path,{...init,headers:{...headers,...(init.headers as Record<string,string>||{})},signal:AbortSignal.timeout(8000)});
 try{
  const res=await call(table+"?id=eq."+d.event_id+"&select=id,lp_source,inquiry_type,company_name,full_name,email,phone,utm_source,utm_medium,utm_campaign,created_at");
  if(!res.ok)return reply(502,{ok:false,reason:"database_read_failed"});
  const rows=await res.json(),row=rows[0];
  if(rows.length!==1||!sources.includes(row.lp_source)||row.company_name!=="【社内テスト】サンプル株式会社"||row.full_name!=="テスト太郎"||row.email!=="test@example.com"||row.phone!=="00000000000"||!["資料請求","お問い合わせ","無料体験申込"].includes(row.inquiry_type))return reply(404,{ok:false,reason:"test_receipt_not_found"});
  const age=Date.now()-Date.parse(row.created_at);if(!Number.isFinite(age)||age< -60000||age>86400000)return reply(400,{ok:false,reason:"receipt_expired"});
  const lp=row.lp_source.slice(0,4).toUpperCase(),brand=lp.startsWith("RO")?"REALIZE OS":"REALIZE PARTNER",type=row.inquiry_type;
  const next=type==="資料請求"?"「REALIZE OS 法人導入まるわかりガイド」を添付いたしました。サービス内容や導入費用などをご確認いただけます。ご質問やデモ・導入診断のご希望は、本メールへご返信ください。":type==="無料体験申込"?"無料体験のご案内について、担当者よりご連絡いたします。":"お問い合わせ内容を確認し、担当者よりご連絡いたします。";
  const clean=(v:unknown)=>typeof v==="string"?v.replace(/[\r\n]/g," ").slice(0,300):"";
  const templates={
   headquarters:{subject:"【社内テスト】"+brand+"｜"+type+"通知 ("+lp+")",text:"本部宛のテスト通知です。実際のお客様からのお問い合わせではありません。\n\n受付番号："+row.id+"\n流入LP："+lp+"\n種別："+type+"\n会社名："+row.company_name+"\n担当者："+row.full_name+"\nメール："+row.email+"\n電話："+row.phone+"\n流入元："+clean(row.utm_source)+" / "+clean(row.utm_medium)+" / "+clean(row.utm_campaign)+"\n\n株式会社REALIZE OS"},
   customer_reply:{subject:"【社内テスト・自動返信見本】"+brand+"｜受付完了 ("+lp+")",text:"※ 本メールはお客様向け自動返信の確認用です。本部にのみ送信しています。\n\n"+row.company_name+"\n"+row.full_name+" 様\n\nこの度は"+brand+"に"+type+"をいただき、誠にありがとうございます。\n受付が完了いたしました。\n"+next+"\n\n受付番号："+row.id+"\n\n株式会社REALIZE OS\nお問い合わせ：RC@n-realize.co.jp"}
  };
  const result:Record<string,string>={};
  for(const kind of ["headquarters","customer_reply"] as const){
   const filter="?inquiry_id=eq."+row.id+"&mail_kind=eq."+kind;
   let attachments:{filename:string,path:string}[]|undefined;
   if(kind==="customer_reply"&&type==="資料請求"){
    // Private Storage: resolve the fixed guide only, never a client-supplied URL.
    // If the PDF is missing, do not send an email claiming it is attached.
    try{
     const prev=await call(ledger+filter+"&select=status");
     if(!prev.ok){result[kind]="database_error";continue;}
     const previous=await prev.json();
     if(previous.length){result[kind]=previous[0]?.status||"unknown";continue;}
     const sign=await fetch(url+"/storage/v1/object/sign/"+guideObject,{method:"POST",headers,body:JSON.stringify({expiresIn:900}),signal:AbortSignal.timeout(8000)});
     if(!sign.ok){result[kind]="attachment_unavailable";continue;}
     const signed=(await sign.json()).signedURL;
     if(typeof signed!=="string"){result[kind]="attachment_unavailable";continue;}
     const target=new URL(signed.startsWith("/object/")?url+"/storage/v1"+signed:signed,url);
     if(target.origin!==new URL(url).origin||target.pathname!=="/storage/v1/object/sign/"+guideObject||!target.searchParams.get("token")){result[kind]="attachment_unavailable";continue;}
     attachments=[{filename:guideFilename,path:target.href}];
    }catch{result[kind]="attachment_unavailable";continue;}
   }
   const claim=await call(ledger+"?on_conflict=inquiry_id,mail_kind",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=representation"},body:JSON.stringify({inquiry_id:row.id,mail_kind:kind,status:"sending"})});
   if(!claim.ok){result[kind]="database_error";continue;}
   const claimed=await claim.json();
   if(!Array.isArray(claimed)){result[kind]="database_error";continue;}
   if(claimed.length!==1){
    const prev=await call(ledger+filter+"&select=status");
    if(!prev.ok){result[kind]="database_error";continue;}
    const previous=await prev.json();result[kind]=previous[0]?.status||"unknown";continue;
   }
   let status="unknown",providerId:string|null=null,providerStatus:number|null=null;
   try{
    const sent=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json","Idempotency-Key":"lp-mail-test/"+row.id+"/"+kind},body:JSON.stringify({from:sender,to:[recipient],reply_to:recipient,...templates[kind],...(attachments?{attachments}:{})}),signal:AbortSignal.timeout(attachments?25000:8000)});
    providerStatus=sent.status;
    if(sent.ok){const data=await sent.json();if(typeof data.id==="string"&&data.id.length<=128){providerId=data.id;status="accepted";}}
    else if(sent.status>=400&&sent.status<500&&sent.status!==409&&sent.status!==429)status="rejected";
   }catch{/* Unknown result; do not automatically retry a possible send. */}
   const save=await call(ledger+filter,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({status,provider_id:providerId,provider_status:providerStatus,updated_at:new Date().toISOString()})});
   result[kind]=save.ok?status:"unknown";
   if(kind==="headquarters"&&save.ok&&(status==="accepted"||status==="rejected")){
    await call(table+"?id=eq."+row.id,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({notification_status:status==="accepted"?"送信済":"送信失敗"})});
   }
  }
  return reply(200,{ok:true,configured:true,event_id:row.id,headquarters:result.headquarters||"unknown",customer_reply:result.customer_reply||"unknown"});
 }catch{return reply(502,{ok:false,reason:"mail_processing_unknown"});}
});