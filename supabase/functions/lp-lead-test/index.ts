// Internal synthetic LP end-to-end testing only. No real customer data or email.
const origin="https://nrealize04784-sys.github.io";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"content-type","Vary":"Origin","Cache-Control":"no-store"};
const reply=(status:number,data:Record<string,unknown>)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8"}});
const sources=["ro01","ro02","ro03","ro04","rp01","rp02","rp03"];
const kinds:Record<string,string>={guide:"資料請求",contact:"お問い合わせ",trial:"無料体験申込",explanation:"お問い合わせ"};
const sample={company:"【社内テスト】サンプル株式会社",name:"テスト太郎",email:"test@example.com",phone:"00000000000"};
const allowedKinds:Record<string,string[]>={ro01:["guide","contact"],ro02:["guide","contact"],ro03:["guide","contact"],ro04:["guide","contact"],rp01:["explanation","guide","trial","contact"],rp02:["guide","trial","contact"],rp03:["trial","contact"]};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const interests:Record<string,string>={partner:"新しい事業として展開したい",both:"自社で活用し、他社にも届けたい",product:"まず商品と事業の内容を知りたい"};
async function equalSecret(a:string,b:string){const e=new TextEncoder();const [x,y]=await Promise.all([a,b].map(s=>crypto.subtle.digest("SHA-256",e.encode(s))));const m=new Uint8Array(x),n=new Uint8Array(y);let diff=0;for(let i=0;i<m.length;i++)diff|=m[i]^n[i];return diff===0;}
Deno.serve(async req=>{
 const o=req.headers.get("origin");if(o&&o!==origin)return reply(403,{ok:false});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply(405,{ok:false});
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply(415,{ok:false});
 if(Number(req.headers.get("content-length")||0)>4096)return reply(413,{ok:false});
 const expected=Deno.env.get("LP_TEST_CODE");if(!expected||expected.length<24||expected.length>128)return reply(503,{ok:false,reason:"test_code_not_configured"});
 let d:any;
 try{if(!req.body)return reply(400,{ok:false});const reader=req.body.getReader(),chunks:Uint8Array[]=[];let size=0;for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return reply(413,{ok:false});}chunks.push(value);}const buf=new Uint8Array(size);let pos=0;for(const c of chunks){buf.set(c,pos);pos+=c.length;}d=JSON.parse(new TextDecoder().decode(buf));}catch{return reply(400,{ok:false});}
 if(!d||typeof d!=="object"||Array.isArray(d))return reply(400,{ok:false});
 if(typeof d.test_code!=="string"||d.test_code.length<24||d.test_code.length>128||!(await equalSecret(d.test_code,expected)))return reply(403,{ok:false,reason:"invalid_code"});
 if(!sources.includes(d.source)||!allowedKinds[d.source].includes(d.kind)||typeof d.event_id!=="string"||!uuid.test(d.event_id)||d.consent!==true||!Object.entries(sample).every(([k,v])=>d[k]===v))return reply(400,{ok:false,reason:"invalid_sample"});
 let key="";try{key=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||"";}catch{}if(!key)key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
 const url=Deno.env.get("SUPABASE_URL");if(!key||!url)return reply(503,{ok:false,reason:"database_not_configured"});
 const headers:Record<string,string>={"apikey":key,"Content-Type":"application/json"};if(!key.startsWith("sb_secret_"))headers.Authorization="Bearer "+key;
 const table=url+"/rest/v1/lp_inquiries";
 const utmSource=["meta","facebook","instagram","google","test"].includes(d.utm?.source)?d.utm.source:"test";
 const utmMedium=["cpc","paid_social","test"].includes(d.utm?.medium)?d.utm.medium:"test";
 const campaign=typeof d.utm?.campaign==="string"&&/^(?:lp_test(?:_[a-z0-9_-]{1,30})?|[0-9]{5,30})$/i.test(d.utm.campaign)?d.utm.campaign:"lp_test";
 const clean=(value:unknown)=>typeof value==="string"&&/^[a-zA-Z0-9_.~{}:+ /|=-]{1,300}$/.test(value)?value:"";
 const fields=["utm_source","utm_medium","utm_campaign","utm_content","utm_term","campaign_id","adset_id","ad_id","placement","site_source_name","fbclid"];
 const attribution:Record<string,string>={};for(const field of fields){const value=clean(d.attribution?.[field]);if(value)attribution[field]=value;}
 const paths:Record<string,string>={ro01:"01_life_and_work.html",ro02:"02_life_benefits.html",ro03:"03_ceo_voice.html",ro04:"04_retention.html",rp01:"rp/01/",rp02:"rp/02/",rp03:"rp/03/"};
 attribution.landing_path="/realize-os-lp-test/"+paths[d.source];
 const row={attribution,id:d.event_id,lp_source:d.source+"_test",inquiry_type:kinds[d.kind],company_name:sample.company,full_name:sample.name,email:sample.email,phone:sample.phone,status:"未対応",notification_status:"未送信",inquiry_message:"社内E2Eテスト / "+(d.kind==="explanation"?"事業説明 / ":"")+(d.source==="rp01"&&Object.hasOwn(interests,d.interest)?interests[d.interest]:"ダミーデータ"),utm_source:attribution.utm_source||utmSource,utm_medium:attribution.utm_medium||utmMedium,utm_campaign:attribution.utm_campaign||campaign};
 try{
 const saved=await fetch(table+"?on_conflict=id",{method:"POST",headers:{...headers,Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(row),signal:AbortSignal.timeout(10000)});
 if(!saved.ok){console.error("LP synthetic write failed",saved.status);return reply(502,{ok:false,reason:"database_write_failed"});}
 const check=await fetch(table+"?id=eq."+d.event_id+"&select=id,lp_source,inquiry_type,company_name",{headers,signal:AbortSignal.timeout(10000)});
 if(!check.ok)return reply(502,{ok:false,reason:"database_read_failed"});const rows=await check.json();
 if(rows.length!==1||rows[0].lp_source!==row.lp_source||rows[0].inquiry_type!==row.inquiry_type||rows[0].company_name!==sample.company)return reply(409,{ok:false,reason:"receipt_mismatch"});
 return reply(200,{ok:true,saved:true,event_id:d.event_id,source:d.source,mail:"disabled_for_test"});
 }catch{return reply(502,{ok:false,reason:"processing_failed"});}
});
