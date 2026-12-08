(() => {
  'use strict';
  const form = document.querySelector('form[data-lp]');
  if (!form || form.dataset.connected) return;
  form.dataset.connected = 'true';
  const source = form.dataset.lp;
  // Explicit user-initiated LINE contact, separate from the test form and Meta Lead.
  const lineDestination = 'https://lin.ee/R2ETDv5';
  if (['ro01','ro02','ro03','ro04'].includes(source)) {
    document.querySelectorAll('a[data-test-destination]').forEach(link => {
      if (link.dataset.testDestination === lineDestination) {
        link.href = lineDestination;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
    });
  } else if (['rp01','rp02','rp03'].includes(source) && !document.querySelector('[data-lp-line-cta]')) {
    const panel = document.createElement('div');
    panel.setAttribute('data-lp-line-cta', '');
    panel.style.cssText = 'margin:24px 0 0;padding:20px 0 0;border-top:1px solid rgba(128,128,128,.3);text-align:center;';
    const label = document.createElement('p');
    label.textContent = 'LINEからも加盟・サービスについてご相談いただけます。';
    label.style.cssText = 'margin:0 0 12px;font-size:14px;line-height:1.6;';
    const link = document.createElement('a');
    link.href = lineDestination;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'LINEで友だち追加';
    link.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;max-width:100%;min-height:44px;padding:10px 24px;box-sizing:border-box;background:#06C755;color:#06351b;border:1px solid #06C755;border-radius:6px;text-decoration:none;font-size:15px;font-weight:700;line-height:1.4;';
    panel.append(label,link);
    form.insertAdjacentElement('afterend',panel);
  }
  const previewNote = document.querySelector('.rp02-test-note');
  if (previewNote) previewNote.textContent = '社内テスト版：指定のダミーデータでSupabase保存とMeta計測を確認できます。実在する個人情報は入力できません。メールテストは本部宛にのみ送信します。';
  // Keep the existing design and advertising events unchanged.
  const mailNote = 'テストメール（本部通知・自動返信見本）は RC@n-realize.co.jp にのみ送信します。';
  form.querySelectorAll('small, .form-footnote').forEach(el => {
    if (el.textContent.includes('メール送信は行いません。'))
      el.textContent = el.textContent.replace('メール送信は行いません。', mailNote);
  });
  const sample = { company: '【社内テスト】サンプル株式会社', name: 'テスト太郎', email: 'test@example.com', phone: '00000000000' };
  const field = key => form.elements.namedItem(key === 'name' && source === 'rp03' ? 'person' : key);
  const submit = form.querySelector('[type=submit]');
  const status = form.querySelector('[role=status]');
  const fill = form.querySelector('[data-test-fill]');
  const code = form.elements.namedItem('test_code');
  const consent = form.elements.namedItem('consent') || form.elements.namedItem('agree');
  const say = (message, state = '') => { status.hidden = false; status.textContent = message; status.dataset.state = state; };
  for (const key of Object.keys(sample)) { field(key).readOnly = true; field(key).autocomplete = 'off'; }
  for (const key of ['message', 'position']) { const input = form.elements.namedItem(key); if (input) { input.readOnly = true; input.value = ''; } }
  let pending = false, done = false;
  const mailEndpoint = 'https://rlamhvosytjpdfogbcua.supabase.co/functions/v1/lp-mail-test';
  const mailLabels = {accepted:'送信サービス受付済み',not_configured:'認証情報未設定',rejected:'送信拒否',sending:'処理中',unknown:'結果未確認',database_error:'記録確認失敗'};
  async function sendTestMail(eventId, secret) {
    try {
      const response = await fetch(mailEndpoint, {
        method:'POST', headers:{'Content-Type':'application/json'},
        credentials:'omit', cache:'no-store', signal:AbortSignal.timeout(65000),
        body:JSON.stringify({action:'send',event_id:eventId,test_code:secret})
      });
      const mail = await response.json();
      if (!response.ok || mail.ok !== true || (mail.configured && mail.event_id !== eventId)) return 'メール送信結果を確認できませんでした。';
      const h = mailLabels[mail.headquarters] || '結果未確認';
      const c = mailLabels[mail.customer_reply] || '結果未確認';
      return '本部通知：' + h + '／自動返信見本：' + c + '。実際の受信は本部受信箱で確認してください。';
    } catch {
      return 'メール送信結果を確認できませんでした。受付データは保存済みです。重複防止のため新規申込を繰り返さず、送信記録を確認してください。';
    }
  }
  // Keep the same UUID after uncertain network results and across reloads.
  let records = {};
  try { records = JSON.parse(sessionStorage.getItem('lp-receipts:' + source) || '{}'); } catch { /* memory fallback */ }
  const persist = () => { try { sessionStorage.setItem('lp-receipts:' + source, JSON.stringify(records)); } catch { /* memory fallback */ } };
  const kind = () => form.elements.namedItem('kind')?.value || 'trial';
  const validSample = () => Object.entries(sample).every(([key, value]) => field(key).value === value);
  const sync = () => { submit.disabled = pending || done || !validSample() || code.value.length < 24 || !form.checkValidity(); fill.disabled = pending || done; submit.textContent = pending ? '保存中…' : done ? 'テスト受付完了' : 'テスト送信 →'; };
  fill.addEventListener('click', () => {
    for (const [key, value] of Object.entries(sample)) field(key).value = value;
    const interest = form.elements.namedItem('interest'); if (interest && !interest.value) interest.value = 'partner';
    say('ダミーデータを入力しました。社内テストコードを入力し、同意欄がある場合は選択してください。'); sync();
  });
  form.addEventListener('input', sync); form.addEventListener('change', sync);
  say('社内テスト専用です。ダミーデータのみ保存します。' + mailNote); sync();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || done || !validSample() || !form.reportValidity()) return;
    const honey = form.elements.namedItem('website') || form.elements.namedItem('_honey'); if (honey?.value) return;
    const inquiryKind = kind();
    const record = records[inquiryKind] ||= { event_id: crypto.randomUUID() }; persist();
    if (record.saved) { done = true; say('このテスト申込は受付済みです。再保存・再計測は行いません。', 'success'); sync(); return; }
    const testCode = code.value;
    pending = true; sync(); say('Supabaseに保存しています。');
    try {
      const attribution = window.LPTracking.attribution;
      const response = await fetch('https://rlamhvosytjpdfogbcua.supabase.co/functions/v1/lp-lead-test', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(20000),
        body: JSON.stringify({ ...sample, source, kind: inquiryKind, event_id: record.event_id, consent: consent ? consent.checked : true, test_code: testCode, interest: form.elements.namedItem('interest')?.value || '', utm: { source: attribution.utm_source, medium: attribution.utm_medium, campaign: attribution.utm_campaign }, attribution })
      });
      const receipt = await response.json();
      if (!response.ok || receipt.ok !== true || receipt.saved !== true || receipt.event_id !== record.event_id || receipt.source !== source) throw new Error(receipt.reason || 'invalid_receipt');
      record.saved = true; persist(); done = true; code.value = '';
      let leadText = 'Meta Lead送信処理は未確認です。';
      try { if (window.LPTracking.lead(receipt, inquiryKind)) leadText = 'MetaへLeadイベントを送信しました（実際の受信はMeta側で確認）。'; } catch { /* A tracking error must not block mail or undo a saved inquiry. */ }
      const savedText = '問い合わせのテスト受付が完了しました。Supabase保存を確認しました。' + leadText;
      say(savedText + ' メール送信結果を確認しています。', 'success');
      const mailText = await sendTestMail(record.event_id, testCode);
      say(savedText + ' ' + mailText, 'success');
    } catch (error) {
      say(error.message === 'invalid_code' ? '社内テストコードを確認してください。保存・Lead送信は行っていません。' : '保存結果を確認できませんでした。Leadイベントは送信していません。同じ受付番号で再試行できます。', 'error');
    } finally { pending = false; sync(); }
  });
})();
