(() => {
  "use strict";
  const endpoint = window.RO_LEAD_CONFIG?.endpoint;
  const sample = {company:"【社内テスト】サンプル株式会社",name:"テスト 太郎",email:"test@example.com",phone:"0000000000"};
  document.querySelectorAll("[data-test-destination]").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    alert("社内テストのため外部へ移動しません。リンク先: " + a.dataset.testDestination);
  }));
  const query = new URLSearchParams(location.search);
  const utm = {
    utm_source: ["meta","google","test"].includes(query.get("utm_source")) ? query.get("utm_source") : "test",
    utm_medium: ["cpc","test"].includes(query.get("utm_medium")) ? query.get("utm_medium") : "test",
    utm_campaign: "lp_test"
  };
  for (const form of document.querySelectorAll(".ro-lead-form")) {
    const submit = form.querySelector(".ro-submit");
    const status = form.querySelector(".ro-status");
    const gate = form.querySelector(".ro-turnstile");
    const say = (text,state="")=>{status.textContent=text;status.dataset.state=state;};
    gate.innerHTML = '<div class="ro-field"><button type="button" class="ro-test-fill">テスト用データを自動入力</button><label>社内テストコード<input name="test_code" type="password" autocomplete="off" maxlength="128" minlength="24" required></label><p class="ro-privacy">個人情報や普段使うパスワードは入力しないでください。</p></div>';
    const code = form.elements.namedItem("test_code");
    const fill = gate.querySelector(".ro-test-fill");
    const enabled = endpoint === "https://rlamhvosytjpdfogbcua.supabase.co/functions/v1/ro-lead-test";
    let pending = false, done = false;
    const sync = ()=>{submit.disabled = !enabled || pending || done || code.value.length < 24;};
    fill.addEventListener("click",()=>{for(const [key,value] of Object.entries(sample))form.elements.namedItem(key).value=value;code.focus();sync();});
    code.addEventListener("input",sync);
    say("テスト用データを自動入力し、社内テストコードを入力してください。");
    sync();
    form.addEventListener("submit",async e=>{
      e.preventDefault();
      if (!enabled || pending || done || !form.reportValidity()) return;
      const data = Object.fromEntries(new FormData(form));
      if (data.website || !Object.entries(sample).every(([k,v])=>data[k]===v)) {
        say("実際の個人情報は送信できません。テスト用データを自動入力してください。","error");return;
      }
      pending=true; sync();say("テストデータを保存しています。");
      const controller = new AbortController();
      const timeout = setTimeout(()=>controller.abort(),15000);
      try {
        const response = await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({source:form.dataset.lp,kind:data.kind,company:data.company,name:data.name,email:data.email,phone:data.phone,test_code:data.test_code,utm}),signal:controller.signal,credentials:"omit",cache:"no-store"});
        const result = await response.json().catch(()=>({}));
        if(!response.ok || result.ok!==true) throw new Error("not saved");
        done=true;form.reset();say("テスト受付完了。Supabaseに保存しました。メールは送信していません。","success");submit.textContent="テスト受付完了";
      }catch{say("保存を確認できませんでした。テストコードとEdge Function設定を確認してください。","error");}
      finally{clearTimeout(timeout);pending=false;code.value="";sync();}
    });
  }
})();
