# REALIZE PARTNER — 移行準備（社内テスト）

このブランチはRP3本の最終ソース受け入れ・比較専用です。mainおよび既存RO4本は変更しません。

| LP | 必要な最終ファイル | 配置予定 |
| --- | --- | --- |
| RP01 支え合うことが、事業になる。 | RP_01_mobile.html と関連画像・CSS・JS | rp/01/index.html |
| RP02 社員を想う気持ちを、事業に。 | RP_02_mobile.html の社長写真差し替え後の最終版と関連素材 | rp/02/index.html |
| RP03 無料体験申込 | RP_03_trial_mobile.html と関連素材 | rp/03/index.html |

## ソース候補（最終版とは未照合）
- RP02: https://github.com/nrealize04784-sys/jinnsei-siennkeiei/tree/678560c100abb60e8ddcfca5d5fb21efdb39cc2f/realize-partner-founding
- RP03: https://github.com/nrealize04784-sys/jinnsei-siennkeiei/tree/678560c100abb60e8ddcfca5d5fb21efdb39cc2f/realize-partner-lp

## 移行条件
- 最新のHTML、画像、CSS、JSを受領し、画像と改行・ブレークポイント・装飾を保存する。未確認の旧版で代替しない。
- 社長写真の差し替えを目視比較する。各画像・フォントの参照を確認する。
- 既存の問い合わせフォームの見た目は維持。送信・トラッキング等の外部通信を社内テスト用に切り替え、実際のお客様への連絡や広告イベント発火を行わない。
- Supabaseは既存LP専用プロジェクトを使う。rp01_test〜rp03_testをROと区別する。社内テストコードによる認証、架空データ限定、データベースのアクセス制御を維持。公開クライアントに秘密鍵やテストコードを置かない。
- 320/375/390/414/768/1440pxで移行前後の比較、画像リンク、フォーム保存、拒否ケースを検証後、mainへ反映する。
- GitHub Pagesは社内テスト用（公開URL自体は第三者からアクセス可能）。広告配信・本番受付・メール通知は対象外。

現状: 最終版の実ファイルは未確保。LP本体はまだ公開していない。
