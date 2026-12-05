# 全7本のLP 社内E2E検証結果

検証日：2026年12月5日（日本時間）
実装コミット：da8e1e39d66debfc9304d90962a5b27fb2038113
GitHub Pagesのビルド・デプロイ：成功（run 47498699257）
共通受付：lp-lead-test version 2

## 公開フォーム・保存・Meta受信

実際の広告は配信せず、Meta広告の流入パラメータを付けた公開URLからダミーデータを送信しました。実広告クリックによる広告レポート上のアトリビューション・広告審査・メール受信は今回の検証に含みません。

全7本で独自フォームの受付完了を確認し、Supabase lp_inquiriesの主キーとMetaイベントマネージャのLeadイベントIDが一致しました。PageViewも各LPで受信しました。

| LP | 公開テストURL | Supabase保存 | Meta PageView / Lead | 一致した受付番号・eventID |
| --- | --- | --- | --- | --- |
| RO① | [開く](https://nrealize04784-sys.github.io/realize-os-lp-test/01_life_and_work.html?utm_source=meta&utm_medium=paid_social&utm_campaign=lp_test_e2e&utm_content=ro01&ad_id=123456789) | 1件 | 両方受信・処理完了 | `780f770a-0958-4271-8794-52f13d195e43` |
| RO② | [開く](https://nrealize04784-sys.github.io/realize-os-lp-test/02_life_benefits.html?utm_source=meta&utm_medium=paid_social&utm_campaign=lp_test_e2e&utm_content=ro02&ad_id=123456789) | 1件 | 両方受信・処理完了 | `dae90434-76f5-48d8-8c08-0447519927e2` |
| RO③ | [開く](https://nrealize04784-sys.github.io/realize-os-lp-test/03_ceo_voice.html?utm_source=meta&utm_medium=paid_social&utm_campaign=lp_test_e2e&utm_content=ro03&ad_id=123456789) | 1件 | 両方受信・処理完了 | `75ef78f8-f0a0-4f66-8927-0b3f8510a80e` |
| RO④ | [開く](https://nrealize04784-sys.github.io/realize-os-lp-test/04_retention.html?utm_source=meta&utm_medium=paid_social&utm_campaign=lp_test_e2e&utm_content=ro04&ad_id=123456789) | 1件 | 両方受信・処理完了 | `b0d88b3e-91df-41a7-9daa-a35966a20811` |
| RP① | [開く](https://nrealize04784-sys.github.io/realize-os-lp-test/rp/01/?utm_source=meta&utm_medium=paid_social&utm_campaign=lp_test_e2e&utm_content=rp01&ad_id=123456789) | 1件 | 両方受信・処理完了 | `40518468-bda8-495c-90d4-ed7e2bd366cd` |
| RP② | [開く](https://nrealize04784-sys.github.io/realize-os-lp-test/rp/02/?utm_source=meta&utm_medium=paid_social&utm_campaign=lp_test_e2e&utm_content=rp02&ad_id=123456789) | 1件 | 両方受信・処理完了 | `ace068f8-8563-455d-84f7-4d42a42348f6` |
| RP③ | [開く](https://nrealize04784-sys.github.io/realize-os-lp-test/rp/03/?utm_source=meta&utm_medium=paid_social&utm_campaign=lp_test_e2e&utm_content=rp03&ad_id=123456789) | 1件 | 両方受信・処理完了 | `4c82d675-9ea5-49a5-a0c4-92ca73a47bf0` |

全7件ともutm_source=meta、utm_medium=paid_social、utm_campaign=lp_test_e2e、ad_id=123456789を保存しました。attribution.utm_contentで7本を区別でき、landing_pathも保存しています。notification_statusは全7件「未送信」です。

## Metaの確認

広告アカウント2066460823703024のRO・RP両広告セットで、選択されているデータセットIDが1431125817444550であることをUIで確認しました。現在の表示名は「賃貸LPピクセル」です。名称変更は行っていません。広告は公開・配信していません。

イベントマネージャでは、テストイベントの各Leadにlp_source（ro01〜rp03）、lp_group（ro/rp）、inquiry_kindが含まれることを確認しました。氏名・メール・電話・テストコードは計測パラメータに含めていません。

## 重複防止・異常系

jsdomで全7本×成功/保存失敗/受付番号不一致の21ケースを検証しました。保存成功前にはLeadが発生せず、連打、二重初期化、再試行、同じセッションでの再読み込みでも重複送信を防ぐことを確認しました。

実際の共通受付でも、同じ受付番号のリプレイ2回は既存行を保持し、別LPとしての同番号再使用は409、誤ったテストコードは403、指定外のメールアドレスは400となることを確認しました。

## 表示の維持

7本すべてのCSS、写真のimgタグ、wbr改行指定が変更前と一致することを機械比較しました。既存フォームを維持し、必要なテストコード欄とダミーデータ入力操作を追加しています。

## セキュリティ確認

lp_inquiriesのRLSは有効です。クライアントから直接保存せず、コード認証を行うEdge Functionのみで処理します。Supabaseのセキュリティ確認にはRLSポリシー未設定のINFOが1件ありますが、テーブルへの直接アクセスを許可しない今回の構成では意図した状態です。

参照：[Supabase RLSポリシー未設定の説明](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy)
