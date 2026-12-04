(() => {
"use strict";
const cfg=window.RO_LEAD_CONFIG||{};
const endpoint="https://rlamhvosytjpdfogbcua.supabase.co/rest/v1/lp_test_inquiries";
const enabled=cfg.endpoint===endpoint && typeof cfg.publishableKey==="string" && cfg.publishableKey.startsWith("sb_publishable_");
const sample={company:"【テスト】株式会社サンプル",name:"テスト太郎",email:"ro-test@example.com",phone:"00000000000"};
document.querySelectorAll("[data-test-destination]").forEach(a=>{if(a.dataset.testDestination==="https://lin.ee/R2ETDv5"){a.href=a.dataset.testDestination;a.rel="noopener noreferrer";}});
for(const form of document.querySelectorAll(".ro-lead-form")){
 const submit=form.querySelector(".ro-submit"),status=form.querySelector(".ro-status"),gate=form.querySelector(".ro-turnstile");
 const say=(message,state="")=>{status.textContent=message;status.dataset.state=state;};
 const fields=Object.keys(sample);
 fields.forEach(name=>{const el=form.elements.namedItem(name);el.readOnly=true;el.autocomplete="off";});
 let pending=false,done=false;
 gate.innerHTML='<button type="button" class="ro-test-fill">テスト用データを自動入力</button><p class="ro-privacy">公開テスト専用。ダミーデータのみ保存し、メールは送信しません。</p>';
 const fill=gate.querySelector(".ro-test-fill");
 const valid=()=>fields.every(name=>form.elements.namedItem(name).value===sample[name]);
 const sync=()=>{submit.disabled=!enabled||pending||done||!valid();fill.disabled=pending||done;submit.textContent=pending?"保存中…":done?"テスト受付完了":"テスト送信 →";};
 fill.addEventListener("click",()=>{if(pending||done)return;fields.forEach(name=>form.elements.namedItem(name).value=sample[name]);say("テスト用データを入力しました。");sync();});
 say(enabled?"テスト用データを自動入力してください。":"接続設定が未完了です。");sync();
 form.addEventListener("submit",async e=>{
  e.preventDefault();if(!enabled||pending||done||!valid()||!form.reportValidity())return;
  const d=Object.fromEntries(new FormData(form)),source=form.dataset.lp;
  if(d.website||!["ro01","ro02","ro03","ro04"].includes(source)||!["guide","contact"].includes(d.kind))return;
  pending=true;sync();say("Supabaseに保存しています。");
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
   const res=await fetch(endpoint,{method:"POST",headers:{"apikey":cfg.publishableKey,"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify({lp_source:source,inquiry_type:d.kind==="guide"?"資料請求":"お問い合わせ",company_name:sample.company,full_name:sample.name,email:sample.email,phone:sample.phone}),signal:controller.signal,credentials:"omit",cache:"no-store"});
   if(res.status!==201)throw Error("save failed");
   done=true;say("Supabaseへのテスト保存が完了しました。実際の資料請求・メール送信は行われていません。","success");
  }catch{say("テスト保存を確認できませんでした。Supabaseの接続状態をご確認ください。","error");}
  finally{clearTimeout(timer);pending=false;sync();}
 });
}
})();
