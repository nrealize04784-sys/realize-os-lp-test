# REALIZE OS / PARTNER — 社内E2Eテスト

7本すべて独自フォームから `lp-lead-test` に接続します。指定のダミーデータのみ受付し、メール送信・広告配信は行いません。

| LP | パス |
| --- | --- |
| RO① | 01_life_and_work.html |
| RO② | 02_life_benefits.html |
| RO③ | 03_ceo_voice.html |
| RO④ | 04_retention.html |
| RP① | rp/01/ |
| RP② | rp/02/ |
| RP③ | rp/03/ |

## テスト手順

1. 対象データセット `1431125817444550` のMetaイベントマネージャで「テストイベント」を開きます。現在の表示名は「賃貸LPピクセル」です。
2. 各公開URLに `?utm_source=meta&utm_medium=paid_social&utm_campaign=lp_test_e2e&utm_content=creative_a&ad_id=123456789` を付けて開きます。広告配信は開始しません。
3. 独自フォームの「テスト用データを自動入力」を押し、Supabase Secretsに設定済みの `LP_TEST_CODE` を入力します。コードはリポジトリ・ブラウザストレージに保存しません。
4. 同意欄があるLPではチェックし、テスト送信します。
5. Supabase `lp_inquiries` で `lp_source=ro01_test` などの行を確認します。`id` がMeta LeadのeventIDです。
6. Meta側でPageViewとLeadを確認します。Leadの `lp_source` で7本を区別できます。

## 計測と二重防止

- `lp-tracking.js` がピクセルを1回初期化し、ページ読み込みごとにPageViewを送ります。自動フォームイベント検出は無効化しています。
- 保存成功レスポンスのsource/event_idを照合した後だけLeadを送信します。氏名・メール・電話・テストコードはイベントに含めません。
- 連打中は送信をロックし、通信失敗後も同じUUIDで再試行します。サーバーはUUID主キーで重複保存を防ぎます。
- 同一タブの同じLP・問い合わせ種別は、再読み込みしても受付・Leadを繰り返しません。別テストを始めるにはタブを閉じ、新しいタブで開きます。PageViewは再読み込み時にも通常どおり発生します。
- UTM・広告/広告セット/キャンペーンID・placement・fbclid・LPパスを `attribution` に保存します。同じLP内の移動でクエリが消えてもセッション内では維持します。
- 広告ブロッカーや通信遮断ではMeta受信を保証できません。送信完了の表示だけでMeta受信済みとは判断せず、イベントマネージャで確認してください。

## 開発検証

`jsdom@26.1.0` を用意し、リポジトリルートで `node tests/lead-flow.cjs` を実行します。別の場所にインストールした場合は `JSDOM_PATH` で指定できます。全7本について成功・保存失敗・受付番号不一致・再試行・連打・再読み込みを検証します。

Edge Functionのソースは `supabase/functions/lp-lead-test/index.ts` です。既存のコード認証・ダミー限定・CORS制限を維持しています。DBには `attribution jsonb not null default '{}'::jsonb` を追加済みです。
