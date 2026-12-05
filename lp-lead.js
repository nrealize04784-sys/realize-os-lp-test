(() => {
  'use strict';
  const form = document.querySelector('form[data-lp]');
  if (!form || form.dataset.connected) return;
  form.dataset.connected = 'true';
  const source = form.dataset.lp;
  const previewNote = document.querySelector('.rp02-test-note');
  if (previewNote) previewNote.textContent = '社内テスト版：指定のダミーデータでSupabase保存とMeta計測を確認できます。実在する個人情報は入力できません。メール送信は行いません。';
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
  say('社内テスト専用です。ダミーデータのみ保存し、メールは送信しません。'); sync();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || done || !validSample() || !form.reportValidity()) return;
    const honey = form.elements.namedItem('website') || form.elements.namedItem('_honey'); if (honey?.value) return;
    const inquiryKind = kind();
    const record = records[inquiryKind] ||= { event_id: crypto.randomUUID() }; persist();
    if (record.saved) { done = true; say('このテスト申込は受付済みです。再保存・再計測は行いません。', 'success'); sync(); return; }
    pending = true; sync(); say('Supabaseに保存しています。');
    try {
      const attribution = window.LPTracking.attribution;
      const response = await fetch('https://rlamhvosytjpdfogbcua.supabase.co/functions/v1/lp-lead-test', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(20000),
        body: JSON.stringify({ ...sample, source, kind: inquiryKind, event_id: record.event_id, consent: consent ? consent.checked : true, test_code: code.value, interest: form.elements.namedItem('interest')?.value || '', utm: { source: attribution.utm_source, medium: attribution.utm_medium, campaign: attribution.utm_campaign }, attribution })
      });
      const receipt = await response.json();
      if (!response.ok || receipt.ok !== true || receipt.saved !== true || receipt.event_id !== record.event_id || receipt.source !== source) throw new Error(receipt.reason || 'invalid_receipt');
      window.LPTracking.lead(receipt, inquiryKind);
      record.saved = true; persist(); done = true; code.value = '';
      say('問い合わせのテスト受付が完了しました。Supabase保存を確認し、MetaへLeadイベントを送信しました。メール送信は行っていません。', 'success');
    } catch (error) {
      say(error.message === 'invalid_code' ? '社内テストコードを確認してください。保存・Lead送信は行っていません。' : '保存結果を確認できませんでした。Leadイベントは送信していません。同じ受付番号で再試行できます。', 'error');
    } finally { pending = false; sync(); }
  });
})();
