# 稼働アプリと通知永続化migrationの対応照合（#145 / #186）

- Issue: [#145](https://github.com/IFs1991/seikotsuin_no_saas/issues/145)（親: [#134](https://github.com/IFs1991/seikotsuin_no_saas/issues/134)、関連: [#136](https://github.com/IFs1991/seikotsuin_no_saas/issues/136) / [#139](https://github.com/IFs1991/seikotsuin_no_saas/issues/139)）、後続運用引き継ぎ: [#186](https://github.com/IFs1991/seikotsuin_no_saas/issues/186)（親: [#185](https://github.com/IFs1991/seikotsuin_no_saas/issues/185)）
- 運用手順正本（Stage A成果物）: [`docs/operations/NOTIFICATION_DURABILITY_MIGRATION_RUNBOOK.md`](../../../operations/NOTIFICATION_DURABILITY_MIGRATION_RUNBOOK.md)

## 2026-12-01 の再照合と Stage A 差分検証（#186）

- Stage A（手順・停止条件・隔離実DB差分検証・独立レビュー2件）: **`PREPARED`**
- Stage B-1（2026-12-01以降の本番Vercel API / 本番DBカタログ再照合）: **`NOT_RUN`（本sessionはGitHub連携のみでVercel API・本番Supabase読取資格を持たないため `UNKNOWN`）**
- Stage B-2（本番単一版適用）: **`NOT_RUN`（Stage B-1 で `MATCH` 確認時は再適用禁止・`NOT_APPLICABLE`）**
- Stage B-3（本番患者への到達確認・実送信スモーク）: **`NOT_RUN`（実通知・患者行・本文・宛先は未取得）**

### 1. 2026-12-01 11:17 UTC（20:17 JST）のRead-only観測結果

| ID    | 照合項目                                               | 2026-12-01 判定 | 観測結果・UNKNOWNの取得元                                                                                                                                                                                                                                                                                     |
| ----- | ------------------------------------------------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1    | 本番aliasの現行Vercel `dpl_*` と配信SHA                | **UNKNOWN**     | GitHub Deployments（`environment=Production`）の最新は `id=8074635797`・SHA `d52419e35a682feaf9b07dc29690c70a7e9ce68d`（2026-11-26 02:16:40 UTC、`state=success`）。ただしinstant rollback/promoteはGitHub Deploymentsに出ないため、現行 `dpl_*` は Vercel `vercel inspect` で要再確認。                      |
| P2    | 公開本番aliasの稼働応答と静的JS内DBホスト定数          | **MATCH**       | 2026-12-01 11:17:23–24 UTC に `https://www.tiramisu-app.com/invite` と `https://seikotsuin-no-saas.vercel.app/invite` がともに HTTP 200（Vercel）を返し、同一chunk `page-c139438b21088aa9.js`・`webpack-08a69ffe4d4c9d10.js` 内の接続先ホストは `qnanuoqveidwvacvbhqp.supabase.co` で一致（秘密値は非出力）。 |
| P3    | `04cd5827`（11月26日リハーサル基準）と `d52419e3` 差分 | **MATCH**       | `git diff 04cd5827..d52419e3` は本ディレクトリ内の証跡2ファイルのみで、`src/`・`supabase/`・依存関係の変更は0件。対象SQLのGit blobは `5e348a5aa0dd6dc7acd71704c61db02338a44465`（SHA-256 `3619f15229ec20f882b460e6d14193b77a791d57e247e4278acb07c0b498ef2a`）、固定CLIは `2.109.0` で不変。                   |
| P4    | 2026-12-01時点の本番DB migration履歴                   | **UNKNOWN**     | 本sessionから `qnanuoqveidwvacvbhqp` へ接続していないため推測で埋めない。直近の確定記録は次節（2026-11-26 11:59 JST）の70版 `MATCH`。再確認元は [Runbook §3.2](../../../operations/NOTIFICATION_DURABILITY_MIGRATION_RUNBOOK.md#32-migration履歴実ddlロック旧claim有無のread-only-sql)。                      |
| P5–P7 | 2026-12-01時点の本番trigger / function / index / ACL   | **UNKNOWN**     | 同上（直近の確定記録は2026-11-26 11:59 JSTの `MATCH`）。Stage B-1 で Runbook §3.2 を read-only 実行し、`MATCH` なら再適用せず完了記録とする。                                                                                                                                                                 |
| P9    | 本番配信件数・過去の未達件数・患者到達                 | **UNKNOWN**     | 通知行・outbox行・患者行・宛先・本文は未取得（`NOT_RUN`）。                                                                                                                                                                                                                                                   |

### 2. 2026-12-01 の隔離Supabase PostgreSQL 17.6 残余差分検証

11月26日リハーサル（`04cd5827`）と正本SQL・69版/70版構成が同一であるため一致済みのロック計測・CLI中断試験は無理由で繰り返さず、11月26日時点で未検証だった**未適用DBでのRED挙動・単一版ガードSQLの停止条件・適用後のリマインダーCron再取得と安全な非送信抑制**を `public.ecr.aws/supabase/postgres:17.6.1.054`（PostgreSQL `17.6`、loopback隔離コンテナ）で実測した。詳細値は [`notification-migration-stage-a-deltas-2026-12-01.json`](./notification-migration-stage-a-deltas-2026-12-01.json) を参照。

- **未適用69版DBでのRED（fail-closed＋一時PHI残留）**: 69版（digest `276f4324b7ea095b7621aa9c7c2cd17447cc8879dc5041418b5f91b5b7f067f0`）で `service_role` が通知claimを書くと、`email_outbox` は `0` 件のまま `reservation_notifications.status` が `'claimed'` で返り（アプリ側の再SELECT検査 `status !== 'enqueued'` が fail-closed で検知）、`detail.enqueue` に一時PHI intentが残留することを確認した。
- **単一版ガードSQLの停止条件（S0〜S4）**: `S0` 70版 `MATCH` 到達後の再適用拒否（`ALREADY_APPLIED_MATCH_DO_NOT_REAPPLY`）、`S1` 手動index作成・`update_email_outbox_updated_at()` の全面/部分改変・適用後trigger無効化によるカタログ/履歴不整合（`CATALOG_HISTORY_DRIFT`）、`S2` 69版digest不一致（`UNEXPECTED_MIGRATION_SET_DRIFT`）、`S3` `claimed` または `failed` を含む未処分の `detail ? 'enqueue'` 行残存（`UNREVIEWED_LEGACY_CLAIMED_INTENT`）、`S4` 他接続のロック保持中の `LOCK TABLE ... NOWAIT` 即時中断（`55P03`）のすべてを Runbook §5.3 の抽出SQLそのもので実測し、履歴・カタログが無変更に保たれること、および正常適用後に `persist_reservation_notification_outbox()` MD5 `849fdb0d8b56f711e300e9815aa1e69a`・`update_email_outbox_updated_at()` MD5 `b1bd354522806ff80918b5f0752ffa5c` が一致することを確認した。
- **適用後のCron再取得と `failed` 罠 / `skipped` 安全抑制**: 69→70版（digest `34745455b7654a210ea26b69ddcb62b2ef6db4a19fb96d2cd81e719667ff11de`、履歴8文digest `52aba1a77c903a6d76a1753aec3a1ac18a759c24a71f3b86c3e40db29160e7a2`）適用直後は旧 `claimed` 行5件すべてが未処理（`outbox=0`）のまま残る。その後リマインダーCron相当の条件更新（`start_time >= now()` かつ `status in ('claimed', 'failed')`）を実行すると、未来予約の旧 `claimed` 行（`res42`）だけでなく **`status = 'failed'` に変えた行（`res44`）も再取得されて `email_outbox` へ投入される**一方、**`status = 'skipped'` かつ `detail - 'enqueue'` で更新した行（`res45`）はtrigger発火も後続Cron再取得も起きず一時PHIが除去される**こと、また即時通知（`received`）や開始済み予約（`start_time < now()`）はCron対象外のまま残るため同 `skipped` 更新で安全に無害化できることを確認した。あわせて正本pgTAP **31/31 PASS** と正本rollback SQLの `P0001` 拒否を確認した。

## 2026-11-26 11:58 JST の本番適用・事後照合記録（PR #162 マージ後記録の統合）

PR [#162](https://github.com/IFs1991/seikotsuin_no_saas/pull/162) マージ（`2026-11-26 02:14:06 UTC` / `d52419e3`）および本番自動配備（`02:16:40 UTC`）の後、同日 **11:58 JST（`02:58:38–42 UTC`）** に人間承認のもと本番 `qnanuoqveidwvacvbhqp` へ `20260906003219_post_core100_notification_durability` が単一トランザクションで適用され、**11:59:17 JST / 11:59:48 JST の照合で `MATCH` が確認された**（出典: [PR #162 issuecomment-7181335165](https://github.com/IFs1991/seikotsuin_no_saas/pull/162#issuecomment-7181335165)、識別子 `release-145-20260906003219-20261126T025842Z`）。リポジトリ内の本文書にはマージ前の `10:31 JST MISMATCH` までしか反映されていなかったため、当時の確定記録をここに統合する:

- **稼働アプリと接続先**: 両本番alias（`www.tiramisu-app.com` / `seikotsuin-no-saas.vercel.app`）とも `dpl_BGUCyt3ZJhT4Ry2tDVEX2qyK4fxH`（`main@d52419e3`、`READY`）、公開JSのDBホストは `qnanuoqveidwvacvbhqp.supabase.co`。12:01 JSTの `HEAD /invite` は HTTP 200。
- **事前確認（11:58:13 JST）**: 対象表の競合ロックなし、60秒超トランザクションなし、旧 `claimed` の一時intent該当なし（有無のみ照会）。物理バックアップ7件すべて `COMPLETED`（最新 `inserted_at`: 同日 08:00:27 JST）、PITRは無効。
- **適用と事後カタログ（11:58:38–42 JST → 11:59:17 / 11:59:48 JST）**: Supabase CLI `2.109.0`・`NOWAIT`・検証込み上限3秒で実行し終了コード0。適用後は全70版一致（履歴8文のSHA-256 `52aba1a77c903a6d76a1753aec3a1ac18a759c24a71f3b86c3e40db29160e7a2`、再dry-run未適用0件）、`reservation_notification_durable_enqueue` 有効、`app_private.persist_reservation_notification_outbox()` は `SECURITY INVOKER`・空 `search_path`・EXECUTEは `postgres` と `service_role` のみ、`update_email_outbox_updated_at()` の `+1 µs` 単調更新、`email_outbox_processing_lease_idx` の `ready` / `valid`、3表のRLS・ポリシー・ACLおよび既存時刻更新trigger 2件の一致を確認。患者への実到達確認・既存claim補正/再送・リストアは未実施（`UNKNOWN` / `NOT_RUN`）。

## 2026-11-26 の本番照合（09:41–10:31 JST・適用前の記録）

**総合判定 MISMATCH**。2026-11-26 00:41–00:45 UTC に、本番アプリが要求する通知永続化用のtriggerとfunctionが、接続先DBに存在しないことを確認した。

| ID  | 照合項目                                | 判定     | 観測結果                                                                                                                                                                                                                                                                                                       |
| --- | --------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | 本番aliasと配信コード                   | MATCH    | `www.tiramisu-app.com` と `seikotsuin-no-saas.vercel.app` はともに `dpl_5uWXsTszogerYzs3aE5bq6b6UfTm`。Vercelのtargetは `production`、状態は `READY`。作成日時は2026-11-25 23:45:18 UTC。Gitのリポジトリは `IFs1991/seikotsuin_no_saas`、ブランチは `main`、SHAは `04cd5827c9062fbbcd04343f15a63449cbc04a2e`。 |
| P2  | 配信アプリのDB接続先                    | MATCH    | Productionの `NEXT_PUBLIC_SUPABASE_URL` のホストと、本番aliasが配信する公開静的JSのホスト定数は、ともに `qnanuoqveidwvacvbhqp.supabase.co`。確認後もaliasのdeployment IDは同じだった。                                                                                                                         |
| P3  | 監査対象DBの同一性                      | MATCH    | P2のrefと、Supabaseの `seikotsuin-management` のref `qnanuoqveidwvacvbhqp` が一致した。以下のカタログ照会はこのrefに限定した。                                                                                                                                                                                 |
| P4  | migration履歴                           | MISMATCH | 配信SHAのSQLファイル70版と `supabase_migrations.schema_migrations.version` の69版を集合比較。DB側で欠ける版は `20260906003219` の1件、DB側だけの版は0件。                                                                                                                                                      |
| P5  | 通知trigger                             | MISMATCH | `public.reservation_notifications` は存在する。ユーザー定義triggerは有効な `reservation_notifications_updated_at_trigger`（BEFORE UPDATE）のみ。要求されるAFTER trigger `reservation_notification_durable_enqueue` は存在しない。                                                                              |
| P6  | 意図をoutboxに永続化するfunction        | MISMATCH | `to_regprocedure('app_private.persist_reservation_notification_outbox()')` はNULL。                                                                                                                                                                                                                            |
| P7  | メールoutboxのリビジョンとリース用index | MISMATCH | `public.update_email_outbox_updated_at()` は `now()`、SECURITY DEFINER、`search_path=public, auth, extensions`。契約は旧値より最低1µs進めるSECURITY INVOKER、空のsearch_path。`public.email_outbox_processing_lease_idx` も存在しない。                                                                        |

配信SHAの `persistNotificationIntent` は、新規取得または再取得したclaimを同じ院・通知IDで読み直し、`enqueued` を確認できなければ例外を投げる。対象となるclaimが残っていない場合は `duplicate` を返す。期待するmigrationは、claimとoutboxの保存を同一トランザクションで確定する。**配信件数・失敗件数・患者への影響は UNKNOWN**。今回のDB照会はmigration履歴と `pg_catalog` に限定した。実通知、患者行、outbox行、宛先、通知本文は検証対象外とした。 [配信コード](https://github.com/IFs1991/seikotsuin_no_saas/blob/04cd5827c9062fbbcd04343f15a63449cbc04a2e/src/lib/notifications/reservation-notifications.ts#L145)・[期待するSQL](https://github.com/IFs1991/seikotsuin_no_saas/blob/04cd5827c9062fbbcd04343f15a63449cbc04a2e/supabase/migrations/20260906003219_post_core100_notification_durability.sql)・[Vercel deployment](https://vercel.com/toshus-projects-6d4af08c/seikotsuin-no-saas/5uWXsTszogerYzs3aE5bq6b6UfTm)

再照合には、Vercelのalias・deployment・単一の公開URL設定、公開ページ `/invite` が参照する静的ファイル `page-c139438b21088aa9.js` を使用した。サーバー側のセッションクライアントと管理クライアントも同じURL設定を読む。DB側では対象triggerの名前・状態・定義、対象functionの存在・定義・権限属性、indexの存在を比較した。 [サーバー接続の定義](https://github.com/IFs1991/seikotsuin_no_saas/blob/04cd5827c9062fbbcd04343f15a63449cbc04a2e/src/lib/supabase/server.ts#L42)

11月26日 10:31 JST に本番を再照合した。配信SHAは同じで、PostgreSQL 17.6 の履歴は69版、対象版・通知trigger・永続化function・リース用indexはいずれも存在しなかった。本番照会は引き続き読み取り専用で、患者行、通知本文、宛先、配信ログは取得していない。

## 2026-11-26 の隔離Supabase適用リハーサル

**隔離DBでの適用・復旧・通知永続化はPASS。本番は未適用。** 10:44 JST、GitHubの使い捨てRunnerで本番と同じPostgreSQL 17.6、リポジトリ指定のSupabase CLI 2.109.0を使用した。検証専用DBはloopbackに公開し、専用Dockerサブネットから外部・ホストに向かう新規IPv4接続を拒否した。アプリのseed、配送worker、外部プロバイダーは使用していない。 [実行ログ](https://github.com/IFs1991/seikotsuin_no_saas/actions/runs/45737598106)・[実測値と前後のカタログ](notification-migration-rehearsal-2026-11-26.json)・[実行した検証コード](https://github.com/IFs1991/seikotsuin_no_saas/blob/1b199ab2cc7939fc11e00ea89cfcc00ef9bfc041/.github/issue145-rehearsal/verify.py)

取得したartifactの原本 `results.json` のSHA-256は `0a287cdb26cf6aad07e001dcda91c7f8563d852acf6b41ffb77779ed18e536d2`。同梱JSONは全フィールドが原本と一致する。

### 適用手順と判定

1. 配信SHA `04cd5827` の70版から対象の `20260906003219` だけを除いて新規DBを初期化した。後続の `20261020170757` と `20261023064851` を含む69版と履歴が全件一致した。trigger・function・indexの欠落と旧更新時刻関数も確認した。
2. 正本のSQLをそのまま戻した。専用workdirでの `supabase db push --local --dry-run` は後続版が適用済みのため終了コード1。`supabase db push --local --include-all --dry-run` は対象ファイル1本だけを列挙し、履歴は69版のままだった。
3. 次節のロック待ちとCLI中断を別々に発生させた。各試験で接続を解放してから、適用前のカタログ・履歴・旧claimに戻ったことを確認した。
4. `supabase db push --local --include-all --yes` が成功し、履歴は70版の正本と全件一致した。再度のdry-runで未適用ファイルは0件。競合がない状態でのCLI経過時間は**387 ms**だった。fixtureはメールoutbox 10,000件（うちprocessing 1,000件）と旧方式のclaim 1件で、すべて合成データを使用した。

### ロック中の読み書きと失敗時の復旧

別接続のUPDATEトランザクションが `reservation_notifications` の書き込みロックを保持する状態で正本のSQLを開始した。migrationは通常のindex作成で `email_outbox` の **ShareLock** を取得したまま、trigger作成に必要な `reservation_notifications` の **ShareRowExclusiveLock** を待った。`pg_locks` の取得・待機状態と `pg_blocking_pids()` の両方で確認した。 [PostgreSQL 17のテーブルロック](https://www.postgresql.org/docs/17/explicit-locking.html#LOCKING-TABLES)

| 操作                     | 隔離DBでの実測                                                                                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2表を読む別接続          | 27 msで成功。outbox 10,000件、通知台帳1件を読み取れた                                                                                                                                       |
| 後から開始したUPDATE     | outbox・通知台帳の両方がmigrationを待機。1,600 msの `lock_timeout` に対して1,626 ms・1,627 msで `55P03`。通知台帳では行に当たらないUPDATEを使い、テーブルロック待ちを確認した               |
| 正本SQLのタイムアウト    | `lock_timeout` 12秒、経過12,031 msで `55P03`。関数・index・triggerは適用前に戻り、履歴69版、既存claimも同一。試験用UPDATEの反映は0件                                                        |
| 実CLIの中断              | 専用loopback接続で最終triggerの待機を確認し、そのCLI接続のみキャンセル。SQLSTATE `57014`、CLI終了コード1。対象オブジェクト・旧更新時刻関数・69版の履歴・既存claimを再照合し、元の状態を確認 |
| 適用コミット後のrollback | 正本のrollback SQLは設計どおり `P0001` で拒否。70版の履歴、カタログ、コミット済みの通知・outbox件数を保持した。復旧には行と配送所有権を保持するレビュー済みforward-fixが必要                |

経過時間にはクライアントと接続処理が含まれる。本番で書き込みが待つ時間は、既存トランザクションやテーブル規模に左右される。試験の1.6秒・12秒・387 msを本番の所要時間や許容値としては扱えない。

### 適用後の通知永続化

- メールとLINEをservice_roleで同一トランザクションに投入した。コミット前に独立接続から見えたclaim・outboxは両チャネルとも0件。コミット後の新規接続では各チャネルに `enqueued` のclaim 1件とリンクされた `pending` のoutbox 1件があり、台帳の一時intentは消えていた。LINEのcredential世代と予約revisionも一致した。
- 同じ通知を別接続から重ね、最初のメールINSERTが先行トランザクションのコミットを待つことを確認した。後続トランザクションが追加したclaimはメール・LINEとも0件。院外の合成患者IDを指定すると `23514` で拒否され、通知とoutboxの部分保存は0件だった。
- migration前からの `claimed` 行は適用直後も `claimed` で、一時intentが残り、outboxは0件だった。migration自体は既存行を再処理しない。稼働中のリマインダーcronには最大24時間分を再走査する経路があり、適用後のその挙動・実配送は今回の検証範囲外である。 [リマインダーの再走査期間](https://github.com/IFs1991/seikotsuin_no_saas/blob/04cd5827c9062fbbcd04343f15a63449cbc04a2e/src/lib/notifications/reservation-reminders.ts#L75)
- AFTER triggerの発火条件、リース用partial indexのready/valid・列順・述語、更新時刻の単調増加、両対象関数の `SECURITY INVOKER` と空の `search_path` を確認した。永続化関数はanon/authenticatedに実行権限がなく、service_roleにはある。メール・LINEのoutboxと通知台帳の3表では、既存RLS・ポリシー・表ACLが一致した。メールoutboxと通知台帳の既存時刻triggerも同一定義で有効だった。
- 対象のpgTAPは **31/31成功**。院境界、無効intentの原子性、重複、LINEの旧revision、古いworkerのCAS拒否を含む。隔離DBで検証した範囲はoutboxへの引き渡しまで。本番の患者への到達、過去の未達件数、予約コミット直後から引き渡し開始前までの停止は別途の確認事項になる。 [対象pgTAP](https://github.com/IFs1991/seikotsuin_no_saas/blob/04cd5827c9062fbbcd04343f15a63449cbc04a2e/supabase/tests/20260906003219_post_core100_notification_durability_test.sql)・[正本spec](https://github.com/IFs1991/seikotsuin_no_saas/blob/04cd5827c9062fbbcd04343f15a63449cbc04a2e/docs/stabilization/spec-post-core100-notification-durability-v0.1.md)

### 本番への引継ぎ

本番への適用は人間の承認待ち。担当者は適用直前に接続先・配信SHA・履歴・実DDLを再照合し、対象が1版だけであること、バックアップ、書込影響を許容できる時間帯・待機上限を確認する。失敗や通信断でコミット結果が不明なら、履歴と実DDLの両方を確認する。片方だけ進んでいる場合や別の差異があれば再適用を止め、outboxを保全するforward-fixを判断する。既存claimの補正・再送には個別の承認が必要となる。 [正本のrollback方針](https://github.com/IFs1991/seikotsuin_no_saas/blob/04cd5827c9062fbbcd04343f15a63449cbc04a2e/supabase/rollbacks/20260906003219_post_core100_notification_durability_rollback.sql)

## 2026-10-20 の初回調査（当時の記録）

- 種別: INVESTIGATION / read-only / docs-only。初回調査時は production DB・deployment・環境変数・worker・outbox・通知配送を操作していない。本ブランチの push で Vercel の Preview deployment が自動作成された。
- 確認日時: 2026-10-20T17:30Z〜18:00Z（UTC）
- 基準main: `8e7ab4c139d749eadf883eecb6f475bed00dc147`（2026-09-20T21:29:29+09:00 commit。確認時点の `origin/main` と同一）
- 対象migration: `supabase/migrations/20260906003219_post_core100_notification_durability.sql`
- 総合判定: **UNKNOWN**（現在の production alias が指す deployment と、接続DBの migration 履歴・catalog をこのsessionから確認できなかったため）

### 1. 判定一覧

| ID  | 照合項目                                                                                                                                    | 判定        | 根拠                                                                                                                                                                                                          | 判定に必要な確認元                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| P1  | 現在の production alias が指す deployment の ID・作成時刻・commit SHA                                                                       | **UNKNOWN** | GitHub Deployments の Production 記録では最新が `8e7ab4c`（§3.1）。ただし instant rollback・promote・CLI deploy は GitHub Deployments に現れないため、alias が今どれを指すかは確定できない                    | Vercel project `seikotsuin-no-saas` の production alias と現行 deployment（read-only）、または owner の提示 |
| P2  | 稼働アプリが接続するDBの project ref                                                                                                        | **UNKNOWN** | production 環境変数のホスト部を確認する手段がこのsessionになかった（Vercel connector 無効）                                                                                                                   | Vercel production の `NEXT_PUBLIC_SUPABASE_URL` のホスト部のみ（鍵・秘密値は出力しない）                    |
| P3  | P2 の DB が監査時の接続先 `seikotsuin-management`（`qnanuoqveidwvacvbhqp`）と同一か                                                         | **UNKNOWN** | 監査時の接続先は Issue 記載の値。稼働アプリ側の値は未確認                                                                                                                                                     | P2                                                                                                          |
| P4  | 稼働DBの migration 履歴に `20260906003219` があるか                                                                                         | **UNKNOWN** | Supabase connector がこのsessionで無効。Issue 記載の監査観測（2026-10-20）は「repo 68件・履歴67件・当該versionなし」で、本sessionでは未再確認                                                                 | `supabase_migrations.schema_migrations` の version 一覧（read-only）                                        |
| P5  | trigger `reservation_notification_durable_enqueue`（AFTER INSERT OR UPDATE OF status, detail）の存在・有効状態                              | **UNKNOWN** | 同上。Issue 記載の監査観測は「当該triggerなし、updated_at用triggerのみ」で、本sessionでは未再確認                                                                                                             | `pg_trigger`（`tgrelid = public.reservation_notifications`、`tgenabled`）                                   |
| P6  | `app_private.persist_reservation_notification_outbox()` の定義・SECURITY INVOKER・`search_path=''`・EXECUTE は owner 以外 service_role のみ | **UNKNOWN** | 同上                                                                                                                                                                                                          | `pg_proc` / `pg_get_functiondef` / `aclexplode(proacl)`                                                     |
| P7  | `public.update_email_outbox_updated_at()` の単調revision定義、`email_outbox_processing_lease_idx`                                           | **UNKNOWN** | 同上。未適用なら同関数は以前の定義（SECURITY DEFINER、`search_path=public, auth, extensions`。`20260413001000` L92-98、`20260507000200` L422-423）のままで、判別に使える                                      | `pg_get_functiondef`、`pg_indexes`                                                                          |
| P8  | repo 内の整合（migration が clean replay で期待どおりの catalog を作り、既存SQL suiteが通る）                                               | **MATCH**   | 正本: `8e7ab4c` の push で走った [CI 35510763477](https://github.com/IFs1991/seikotsuin_no_saas/actions/runs/35510763477)（Database Contract を含む CI 全体が success）。補助: 隔離ローカルDBでの再生（§3.3） | （production の証拠ではない）                                                                               |

MISMATCH と判定した項目はない。P4/P5 の監査観測は MISMATCH を示唆するが、本sessionで同じ catalog を再確認できていないため UNKNOWN のまま扱い、推測で埋めない。

### 2. 稼働コードの migration 依存（固定SHAのソースで確定）

- 依存コードと migration は同じ commit `8602f6e`（PR-D ブランチ上、2026-09-06）で作られ、main には merge `fcb64ec`（[PR #121](https://github.com/IFs1991/seikotsuin_no_saas/pull/121)、2026-09-06T12:33:50+09:00）で入った。判定は時刻ではなく祖先関係で行う（`git merge-base --is-ancestor 8602f6e <SHA>`）。main の first-parent 上では `fcb64ec` 以降が依存あり、`fcb64ec^1` 以前（`f8dd988`、`d636e71`、`03fc8b6`、`c028573` など）は依存なし。
- GitHub Deployments の Production 記録で最新の `8e7ab4c` は依存を含む（§3.1）。
- [`src/lib/notifications/reservation-notifications.ts:145-182`](https://github.com/IFs1991/seikotsuin_no_saas/blob/8e7ab4c139d749eadf883eecb6f475bed00dc147/src/lib/notifications/reservation-notifications.ts#L145-L182) `persistNotificationIntent` は `reservation_notifications` に `status='claimed'` と `detail.enqueue`（宛先・テンプレート・payload を含む一時intent）を書いた後、同じ行を再SELECTし、`status` が `enqueued` でなければ `Durable notification enqueue was not confirmed` を投げる。通常の enqueue 経路で `enqueued` への遷移と intent の除去を行うのは migration の AFTER trigger である（LINE→email fallback の `line-processor.ts` は別途 `enqueued` を設定する）。
- [`supabase/migrations/20260906003219_post_core100_notification_durability.sql:143-145`](https://github.com/IFs1991/seikotsuin_no_saas/blob/8e7ab4c139d749eadf883eecb6f475bed00dc147/supabase/migrations/20260906003219_post_core100_notification_durability.sql#L143-L145) が当該 trigger を作成する。
- [`docs/stabilization/spec-post-core100-notification-durability-v0.1.md:17-19`](https://github.com/IFs1991/seikotsuin_no_saas/blob/8e7ab4c139d749eadf883eecb6f475bed00dc147/docs/stabilization/spec-post-core100-notification-durability-v0.1.md#L17-L19) は「migration を先に承認・検証し、その後アプリを展開する」順序を定めている。
- repo の結果記録 [`docs/stabilization/post-core100-remediation-result.md`](https://github.com/IFs1991/seikotsuin_no_saas/blob/8e7ab4c139d749eadf883eecb6f475bed00dc147/docs/stabilization/post-core100-remediation-result.md)（2026-09-06 時点の記録）は、L18 の PR-D 行で配備先 migration 適用・実通知・worker 停止復帰を「未実施」、L99・L125 で配備先DB・Notifications を BLOCKED として記録している。

### 3. 本sessionで確認した事実と手段

#### 3.1 deployment metadata

- GitHub commit status（PR #133 head `3c03e3f95489d2f656c8a975beb9e0482c96a267`）: context `Vercel`、`Deployment has completed`、2026-09-20T12:19:40Z。これは PR の **Preview**。
- GitHub Deployments（`environment=Production`、vercel[bot]）: 独立reviewが read-only の GitHub REST（`GET /repos/IFs1991/seikotsuin_no_saas/deployments?environment=Production`、`GET .../deployments/6552792468/statuses`）で取得し、再reviewで再確認した値。作成者sessionの GitHub MCP には deployments 取得手段がなく、自分では再取得していない。
  - 最新の Production 記録は `8e7ab4c` の deployment id `6552792468`、作成 2026-09-20T12:33:37Z。status は 12:33:37Z と 16:04:26Z の2回 success（別の Vercel URL。同一SHAの再deployとみられる）。
  - `fcb64ec`（2026-09-06T03:39:39Z 作成）以降の Production 記録はすべて依存を含む。それ以前の `f8dd988`、`d636e71`、`03fc8b6`、`c028573` は含まない。
  - `fcb64ec` の Production deployment（6288782034）は Vercel Dashboard から取消（inactive）。依存を含む最初の完了 deployment は直後の main merge `1d95419`（[PR #120](https://github.com/IFs1991/seikotsuin_no_saas/pull/120)、6288782054、2026-09-06T03:39:40Z success）。
  - PR #121 の merge からおよそ6分で依存コードが Production へ自動 deploy されていたことになるが、現在のDB状態の証拠ではない。
- Vercel / Supabase connector は org では接続済みだが、このsessionでは無効（`enabledInChat: false`）。有効化はこの作業の許可範囲外の設定変更のため行っていない。

#### 3.2 実施していないこと

production DB・Auth・migration履歴・catalog への接続、環境変数の参照、deployment の promote/rollback、worker/cron の起動、outbox/通知行・患者行・宛先・本文の読取、実通知。いずれも NOT_RUN。

#### 3.3 repo 内整合（P8 補助）の手段と限界

- Docker image の取得が registry/proxy 制限で失敗したため、`supabase start` / `supabase test db` はローカルで使えなかった。代わりに npm 配布の PostgreSQL 17.6 バイナリで使い捨てクラスタを作り、Supabase の role/auth/拡張の最小shimを入れて、`supabase/migrations/*.sql` を0から順に適用し `supabase/seed.sql` を投入した（`supabase db reset` / `db push` / `migration up` は不使用）。
- 観測した catalog（shim 上の値）:
  - `reservation_notification_durable_enqueue`: `AFTER INSERT OR UPDATE OF status, detail ON public.reservation_notifications FOR EACH ROW EXECUTE FUNCTION app_private.persist_reservation_notification_outbox()`、有効（`O`）
  - `reservation_notifications_updated_at_trigger`: BEFORE UPDATE、有効
  - `app_private.persist_reservation_notification_outbox()` / `public.update_email_outbox_updated_at()`: SECURITY INVOKER、`search_path=""`、EXECUTE は owner 以外 service_role のみ
  - `email_outbox_processing_lease_idx`: 存在
  - `supabase_migrations.schema_migrations`: 68 行
- 既存 pgTAP 全21 file / 858 test PASS（`pg_prove`）。shim は Supabase 公式 image と同一ではないため補助証跡に留める。

### 4. 「契約差分」と「実際の患者通知障害」の区別

確定しているのは §2 のコード依存だけである。次は **条件付きの影響** で、実測していない。

- 条件: 稼働SHA が `8602f6e` を祖先に含み（main では `fcb64ec` 以降）、かつ稼働DBに §1 P5/P6 の trigger/function がない。
- 影響（条件が両方成立した場合。経路ごとに異なる）:

| 経路                                                                                                                                                                                                                                                  | 失敗時の挙動（コード上）                                                                                                                                                             | 記録先                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| スタッフ/モバイルの予約作成・変更（[`reservation-enqueue.ts:182-195`](https://github.com/IFs1991/seikotsuin_no_saas/blob/8e7ab4c139d749eadf883eecb6f475bed00dc147/src/lib/notifications/email/reservation-enqueue.ts#L182-L195) 作成、L272-285 変更） | 予約は成功、患者通知の durable enqueue だけ失敗                                                                                                                                      | `email_logs.event_type='enqueue_failed'`、operational capture、server log |
| 公開予約（`src/app/api/public/reservations/route.ts` L572-594）                                                                                                                                                                                       | 予約は成功。患者通知で先に例外になるため、trigger に依存しない院向け `public-reservation-received` メールも送られない（`reservation-notifications.ts` L632-679）                     | server log のみ（`email_logs` 行なし）                                    |
| リマインダー cron（`vercel.json` の `/api/internal/reservation-reminders`、5分毎）                                                                                                                                                                    | 最初の送信対象で例外になり run 全体が中断。`updateSuccessfulReminderRun`（`reservation-reminders.ts` L396）に届かず、毎回 最後の成功run（最大24h前）からの範囲を再走査して再失敗する | route の operational capture のみ                                         |
| 直接 enqueue のテンプレート（`reservation_updated`、公開キャンセルの院向けメール等）                                                                                                                                                                  | trigger に依存しないため影響なし                                                                                                                                                     | —                                                                         |

- いずれの失敗経路でも `reservation_notifications` に `status='claimed'` の行が残り、`detail.enqueue` に宛先と payload（氏名・日時・メニュー・担当）を含む一時intentが除去されずに残る可能性がある（trigger が除去を担うため）。
- 「現在通知が届いていない」とは断定しない。断定には別承認の read-only 集計（§5.1）が必要。

### 5. MISMATCH 確定時の別作業の提案（本Issueでは実施しない）

以下は新しい独立Issue（Risk: **High**、通知・患者データ・production DB）として扱う提案である。

1. **確定のための read-only 集計（承認後）**: 患者行・宛先・本文を読まず、件数と期間だけを取る。
   - 包括的な指標: `select status, channel, notification_type, (detail ? 'enqueue') as has_intent, count(*), min(created_at), max(created_at) from public.reservation_notifications group by 1, 2, 3, 4;`
   - 補助: `select count(*) from public.email_logs where event_type = 'enqueue_failed' and created_at >= '<deploy時刻>';`（公開予約・cron の失敗は含まれないため過少になる）、`internal_job_runs` の `reservation_reminders` の `last_successful_run_at`。
   - 列名は実行前に catalog で確認する。
2. **適用手順**（既存 spec と [commercial release qualification](../../../releases/commercial-release-qualification-v1.0.md) の COMM-OPS-001/002/003/007/008 に従う）: production 承認 → backup → isolated staging での apply rehearsal と lock/影響評価（`email_outbox` への非 concurrent index 作成は作成中の outbox 書込を止める。`reservation_notifications` への trigger 作成）→ 適用前 catalog snapshot → `20260906003219` の適用（`db push` は人間承認が必要）→ 適用後 catalog snapshot と差分確認 → アプリ（既に稼働中なら再確認のみ）→ post-deploy smoke。
   - catalog snapshot は `pg_catalog` / `supabase_migrations.schema_migrations` だけを読む read-only query（`schema_migrations` の version、`pg_trigger`、`pg_proc` 定義・ACL、`pg_indexes`）で取り、scratch へ保存する。
   - `npm run commercial:inventory:db:remote` は使わない。label `before` の既定出力が committed の canonical 証跡（`docs/stabilization/evidence/commercial-hardening/*-before.csv`、`migrations-remote.txt`）を上書きし、`relation-preflight` / `staff-id-semantics` が患者系テーブルの集計スキャンを含むため。使う場合は別Issueの承認範囲で `node scripts/commercial-hardening/export-db-catalog.mjs --linked --label remote-<name> --output-dir <scratch>` とする。
3. **停止条件**: migration履歴と実DDLが食い違う（手動適用・同等DDLの存在）、適用前に `claimed` + intent 行が残っている、他の未適用 migration が見つかる、適用中にエラー。いずれも中断して owner 判断へ戻す。
4. **残存 claim 行と遅延送信（owner 判断）**:
   - `received` は作成時にしか送られず、`(reservation_id, notification_type)` が一意のため、後続処理で再 claim されない。intent（宛先・氏名・日時など）が無期限に残り得る（spec の intent 除去方針と矛盾）。
   - 適用後、リマインダー cron が 24h lookback 内の未送信分をまとめて送る可能性がある。
   - 補正を `status` / `detail` の UPDATE で行うと trigger が発火する。送信しない補正は `enqueue` キーの除去、または `claimed` 以外への status 変更が必要。
   - 自動再送はしない。対象期間・再送可否・intent 除去を owner が決める（データ補正は別承認）。
5. **復旧方針**: 当該 migration の rollback は `supabase/rollbacks/20260906003219_post_core100_notification_durability_rollback.sql` が設計上ブロックしている。問題時は reviewed forward-fix のみ。
6. **完了ゲート**: High のため、既存 SQL suite 相当の実DB検証（email/LINE の atomic enqueue、clinic A/B、途中失敗 rollback、重複/順序逆転、claim 再試行、PHI intent 除去）と、未適用状態で enqueue 確認が fail-closed になる RED、2件の独立 read-only review、spec・rollback/forward-fix runbook、production 承認者の記録を必須とする。read-only 照合（本文書）をこれらの PASS に流用しない。

### 6. 受入条件の状況と再開に必要な情報

| 受入条件（#145）                                                                | 状況                                                                      |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| deployment SHA・DB ref・catalog観測時刻の対応を明示し、UNKNOWN を推測で埋めない | 一部: Production 記録の SHA は §3.1。現 alias・DB ref・catalog は UNKNOWN |
| 適用履歴と実DDLの両方を照合                                                     | 未達: 稼働DBへアクセスできず NOT_RUN                                      |
| 稼働コードの依存を固定SHAのソースで示す                                         | 達成（§2）                                                                |
| 契約差分と患者通知障害を分ける                                                  | 達成（§4）                                                                |
| 将来の修正/適用条件を明記                                                       | 達成（§5）                                                                |
| 患者行・payload・秘密を読まず、worker/cron を起動しない                         | 達成（§3.2）                                                              |

本PRは #145 を close しない。本Issueでは適用しない。完了させるには次が必要:

- Vercel: production alias が現在指す deployment の ID・SHA（GitHub Deployments 記録との一致確認）。connector を read-only で有効化、または owner がダッシュボードから提示。preview と取り違えないこと。
- Vercel production 環境変数 `NEXT_PUBLIC_SUPABASE_URL` のホスト部（project ref のみ）。
- Supabase（P2 の project）: migration 履歴の version 一覧と、§1 P5–P7 の catalog（`pg_trigger` / `pg_proc` 定義・ACL / `pg_indexes`）。いずれもメタデータのみで、行データは読まない。

上記が揃えば、P1–P7 を MATCH / MISMATCH に確定し、本文書を更新する。
