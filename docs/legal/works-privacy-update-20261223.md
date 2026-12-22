# Works の運営基盤・承認通知の記載更新（2026年12月23日 JST）

## 掲載の指示と対象

事業者は、Vercel 移行後の実際のデータ処理に合わせて既存のプライバシーポリシーを修正し、公式サイトに反映するよう指示した。指示の範囲は共通の `/privacy` の Works 欄にある処理先と役割の説明。掲載版は `works-vercel-20261223`、改定日・施行日は 2026年12月23日（日本時間）とする。

旧版の [暫定方針](interim-publication-approval-20261106.md) のうち、利用目的、保存期間、削除、国外移転、契約条件は変更しない。今回の掲載指示は、法的適合性の認定、承認通知の有効化、専用の `/works/privacy` 草稿の公開、OpenAI への申請を含まない。共通の `/terms` と `/legal` の版と日付は維持する。

## 実装との照合

Works の MCP と Studio の本番版 `6262bb10123a713ffa48a1e3de1c568d6bf739a9` を基準とした。

- [運営基盤の移行](https://github.com/IFs1991/TiramisuWorks_setup_module/blob/6262bb10123a713ffa48a1e3de1c568d6bf739a9/docs/runbooks/VERCEL_RETIREMENT_HANDOFF.md) と [定期処理](https://github.com/IFs1991/TiramisuWorks_setup_module/blob/6262bb10123a713ffa48a1e3de1c568d6bf739a9/apps/web/vercel.json) に基づき、Supabase と Vercel の役割を明記した。旧サービスに残る情報の消去については判断しない。
- [通知の仕様](https://github.com/IFs1991/TiramisuWorks_setup_module/blob/6262bb10123a713ffa48a1e3de1c568d6bf739a9/docs/runbooks/OWNER_WORK_NOTIFICATIONS.md) と [送信項目](https://github.com/IFs1991/TiramisuWorks_setup_module/blob/6262bb10123a713ffa48a1e3de1c568d6bf739a9/supabase/migrations/20261220135259_owner_work_notifications.sql#L505-L515) に基づき、通知を有効にした場合に OpenAI へ送る識別情報を記載した。通知の受信や実配信の成功を示す記録ではない。

掲載する文面は `legalDocumentApprovals.privacy` の固定値と照合する。文面や依存情報が変わる場合は再確認と掲載承認が必要。
