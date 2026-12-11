# 通知永続化migration（`20260906003219`）本番照合・単一版適用・復旧Runbook

## 1. 文書情報・状態分離（#186 / 親 #185）

- 対象Issue: [#186](https://github.com/IFs1991/seikotsuin_no_saas/issues/186)（親: [#185](https://github.com/IFs1991/seikotsuin_no_saas/issues/185)、前段読取専用照合: [#145](https://github.com/IFs1991/seikotsuin_no_saas/issues/145)、既存証跡PR: [#162](https://github.com/IFs1991/seikotsuin_no_saas/pull/162)）
- Change risk: **High（production DB・通知永続化・書き込み待機ロック）**（本PRの差分自体は docs/evidence のみ）
- 関連DoD: `DOD-02` / `DOD-04`（migration replay・drift）、`DOD-08` / `DOD-09`（tenant scope・server guard）、`DOD-10` / `DOD-11`（build・Jest）、[Change DoD v1.0](../quality/change-dod-v1.0.md)
- 対象ホストproject ref: `qnanuoqveidwvacvbhqp`（`seikotsuin-management`）
- 本番DB・Auth・Vercel設定・データ補正・実通知送信には **`AGENTS.md` に基づく明示的な人間承認が必須**。本Runbookの存在やPRマージは本番実行承認ではない。

| 管理段階                                              | 現在の状態 | 根拠・完了条件                                                                                                                                                                                                                                     |
| ----------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Stage A**: 照合・単一版適用・復旧手順と隔離実DB検証 | `PREPARED` | 本Runbook、[本番照合証跡](../refactoring/2026-10/evidence/notification-deployment-schema-parity.md)、[2026-12-01隔離実DB差分検証](../refactoring/2026-10/evidence/notification-migration-stage-a-deltas-2026-12-01.json)、独立read-onlyレビュー2件 |
| **Stage B-1**: 2026-12-01以降の本番read-only再照合    | `NOT_RUN`  | 2026-11-26 11:59 JST時点の適用後MATCH記録（[PR #162 comment](https://github.com/IFs1991/seikotsuin_no_saas/pull/162#issuecomment-7181335165)）はあるが、2026-12-01セッションはVercel API・本番DB読取権限を持たないため再確認待ち                   |
| **Stage B-2**: 本番単一版適用（MISMATCH検出時のみ）   | `NOT_RUN`  | Stage B-1が **MATCH なら再適用禁止（`NOT_APPLICABLE`）**。69版MISMATCH（対象1版のみ未適用）の場合のみ、人間承認後に §5 を実施                                                                                                                      |
| **Stage B-3**: 本番患者到達確認・実送信スモーク       | `NOT_RUN`  | 合成宛先を含む送信範囲の明示承認後にのみ実施。未実施の間は `NOT_RUN` を維持し、スキーマMATCHだけで到達確認済みとしない                                                                                                                             |

---

## 2. 対象資産と不変ダイジェスト

既存適用済みmigrationの編集および一括 `supabase db push`（無条件適用）は禁止する。対象は以下の1版のみ。

| 項目                                                              | 値                                                                                                                                                                                 |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 正本migration                                                     | [`supabase/migrations/20260906003219_post_core100_notification_durability.sql`](../../supabase/migrations/20260906003219_post_core100_notification_durability.sql)                 |
| 正本spec                                                          | [`docs/stabilization/spec-post-core100-notification-durability-v0.1.md`](../stabilization/spec-post-core100-notification-durability-v0.1.md)                                       |
| 正本SQLテスト（pgTAP 31件）                                       | [`supabase/tests/20260906003219_post_core100_notification_durability_test.sql`](../../supabase/tests/20260906003219_post_core100_notification_durability_test.sql)                 |
| 正本rollbackガード                                                | [`supabase/rollbacks/20260906003219_post_core100_notification_durability_rollback.sql`](../../supabase/rollbacks/20260906003219_post_core100_notification_durability_rollback.sql) |
| 正本SQLのGit blob hash                                            | `5e348a5aa0dd6dc7acd71704c61db02338a44465`                                                                                                                                         |
| 正本SQLのSHA-256                                                  | `3619f15229ec20f882b460e6d14193b77a791d57e247e4278acb07c0b498ef2a`                                                                                                                 |
| CLI互換 `schema_migrations.statements` 8要素のSHA-256             | `52aba1a77c903a6d76a1753aec3a1ac18a759c24a71f3b86c3e40db29160e7a2`（UTF-8、`chr(31)` 区切り）                                                                                      |
| `persist_reservation_notification_outbox()` 関数定義MD5           | `849fdb0d8b56f711e300e9815aa1e69a`（`md5(pg_get_functiondef(oid))`、PostgreSQL 17.6）                                                                                              |
| `update_email_outbox_updated_at()` 関数定義MD5（適用前69版→70版） | `e4364ef9759954f6399384fd79c344e4` → `b1bd354522806ff80918b5f0752ffa5c`（`md5(pg_get_functiondef(oid))`、PostgreSQL 17.6）                                                         |
| `main@d52419e3`（および `04cd5827`）の未適用69版digest            | `276f4324b7ea095b7621aa9c7c2cd17447cc8879dc5041418b5f91b5b7f067f0`（UTF-8、昇順 `chr(10)` 区切り）                                                                                 |
| `main@d52419e3`（および `04cd5827`）の適用後70版digest            | `34745455b7654a210ea26b69ddcb62b2ef6db4a19fb96d2cd81e719667ff11de`（UTF-8、昇順 `chr(10)` 区切り）                                                                                 |
| 固定Supabase CLI / PostgreSQL                                     | `.supabase-cli-version` = `2.109.0` / PostgreSQL `17.6`                                                                                                                            |

---

## 3. Stage B-1: Read-only 事前照合（秘密値・患者行・本文・宛先の出力禁止）

### 3.1 Production alias → deployment ID / SHA → DB project ref（PowerShell）

秘密値（`SUPABASE_SERVICE_ROLE_KEY`、anon key、Vercel token 等）は一切出力しない。

```powershell
# 1) 公開本番aliasが配信中の静的JSから接続先Supabase host refのみを抽出（秘密値出力なし）
$aliases = @(
  'https://www.tiramisu-app.com',
  'https://seikotsuin-no-saas.vercel.app'
)
foreach ($origin in $aliases) {
  $resp = Invoke-WebRequest -Uri "$origin/invite" -Method Get -UseBasicParsing -TimeoutSec 15
  $chunks = [regex]::Matches($resp.Content, '/_next/static/chunks/app/\(public\)/invite/page-[0-9a-f]+\.js') |
    ForEach-Object { $_.Value } | Sort-Object -Unique
  $hosts = [System.Collections.Generic.HashSet[string]]::new()
  foreach ($m in [regex]::Matches($resp.Content, '[a-z0-9]{15,30}\.supabase\.co')) {
    [void]$hosts.Add($m.Value)
  }
  foreach ($chunk in $chunks) {
    $js = (Invoke-WebRequest -Uri "$origin$chunk" -Method Get -UseBasicParsing -TimeoutSec 15).Content
    foreach ($m in [regex]::Matches($js, '[a-z0-9]{15,30}\.supabase\.co')) {
      [void]$hosts.Add($m.Value)
    }
  }
  [pscustomobject]@{
    Origin       = $origin
    StatusCode   = $resp.StatusCode
    InviteChunks = ($chunks -join ',')
    SupabaseHost = (($hosts | Sort-Object) -join ',')
  }
}

# 2) Vercel CLIまたはREST APIで本番aliasが現在指す deployment ID (dpl_*)・target・git SHA を確認
# （Vercel認証済み環境で実行。トークンや環境変数本体は表示しない）
vercel inspect www.tiramisu-app.com
vercel inspect seikotsuin-no-saas.vercel.app
```

確認項目（UNKNOWNで残っている場合に取得すべき項目と取得元）:

- **取得元1（Vercel project `seikotsuin-no-saas`）**: `www.tiramisu-app.com` と `seikotsuin-no-saas.vercel.app` が同一の `dpl_*`（`target=production`、`readyState=READY`）を指していること、その `gitSource.sha`、および Production 環境変数 `NEXT_PUBLIC_SUPABASE_URL` のホスト部が `qnanuoqveidwvacvbhqp.supabase.co` であること。
- **取得元2（Supabase project `qnanuoqveidwvacvbhqp`）**: §3.2 のカタログ・履歴クエリ結果（メタデータのみ）、および Dashboard > Database > Backups の最新物理バックアップ状態（`COMPLETED` と `inserted_at`）と PITR 有効状態。

> **禁止事項**: `npm run commercial:inventory:db:remote` をこの照合に使わないこと。既定ラベル `before` がコミット済み証跡（`docs/stabilization/evidence/commercial-hardening/*-before.csv`、`migrations-remote.txt`）を上書きし、`relation-preflight` 等が患者系テーブルを集計走査するため。

### 3.2 Migration履歴・実DDL・ロック・旧claim有無のRead-only SQL

`pg_catalog` と `supabase_migrations.schema_migrations`、および `reservation_notifications` の**真偽値/件数メタデータのみ**を読む。個別行・宛先・氏名・payload・実行中クエリ文字列は一切選択しない。

```sql
-- Read-only precheck / postcheck query (safe for SQL Editor or psql -v ON_ERROR_STOP=1 -At)
select jsonb_pretty(jsonb_build_object(
  'observed_at_utc', now() at time zone 'UTC',
  'server_version', current_setting('server_version'),
  'history_count', (select count(*) from supabase_migrations.schema_migrations),
  'has_20260906003219', exists(
    select 1 from supabase_migrations.schema_migrations where version = '20260906003219'
  ),
  'version_digest_sha256', (
    select encode(
      pg_catalog.sha256(convert_to(coalesce(string_agg(version, chr(10) order by version), ''), 'UTF8')),
      'hex'
    )
    from supabase_migrations.schema_migrations
  ),
  'target_statements_sha256', (
    select encode(
      pg_catalog.sha256(convert_to(array_to_string(statements, chr(31)), 'UTF8')),
      'hex'
    )
    from supabase_migrations.schema_migrations
    where version = '20260906003219'
  ),
  'durable_trigger', (
    select jsonb_build_object(
      'enabled', t.tgenabled,
      'definition', pg_get_triggerdef(t.oid, true)
    )
    from pg_trigger t
    where t.tgrelid = 'public.reservation_notifications'::regclass
      and t.tgname = 'reservation_notification_durable_enqueue'
      and not t.tgisinternal
  ),
  'handoff_function', (
    select jsonb_build_object(
      'oid_exists', true,
      'security_definer', p.prosecdef,
      'proconfig', p.proconfig,
      'anon_exec', has_function_privilege('anon', p.oid, 'EXECUTE'),
      'authenticated_exec', has_function_privilege('authenticated', p.oid, 'EXECUTE'),
      'service_role_exec', has_function_privilege('service_role', p.oid, 'EXECUTE'),
      'definition_md5', md5(pg_get_functiondef(p.oid))
    )
    from pg_proc p
    where p.oid = to_regprocedure('app_private.persist_reservation_notification_outbox()')
  ),
  'mail_updated_at_function', (
    select jsonb_build_object(
      'oid_exists', true,
      'security_definer', p.prosecdef,
      'proconfig', p.proconfig,
      'has_monotone_microsecond', position('1 microsecond' in p.prosrc) > 0,
      'anon_exec', has_function_privilege('anon', p.oid, 'EXECUTE'),
      'authenticated_exec', has_function_privilege('authenticated', p.oid, 'EXECUTE'),
      'service_role_exec', has_function_privilege('service_role', p.oid, 'EXECUTE'),
      'definition_md5', md5(pg_get_functiondef(p.oid))
    )
    from pg_proc p
    where p.oid = to_regprocedure('public.update_email_outbox_updated_at()')
  ),
  'lease_index', (
    select jsonb_build_object(
      'ready', i.indisready,
      'valid', i.indisvalid,
      'definition', pg_get_indexdef(i.indexrelid)
    )
    from pg_index i
    where i.indexrelid = to_regclass('public.email_outbox_processing_lease_idx')
  ),
  'table_boundaries', (
    select jsonb_agg(
      jsonb_build_object(
        'table', c.relname,
        'rls_enabled', c.relrowsecurity,
        'rls_forced', c.relforcerowsecurity,
        'acl', c.relacl::text,
        'anon_any_write', (
          has_table_privilege('anon', c.oid, 'INSERT')
          or has_table_privilege('anon', c.oid, 'UPDATE')
          or has_table_privilege('anon', c.oid, 'DELETE')
        ),
        'authenticated_any_write', (
          has_table_privilege('authenticated', c.oid, 'INSERT')
          or has_table_privilege('authenticated', c.oid, 'UPDATE')
          or has_table_privilege('authenticated', c.oid, 'DELETE')
        )
      )
      order by c.relname
    )
    from pg_class c
    where c.oid in (
      'public.email_outbox'::regclass,
      'public.line_message_outbox'::regclass,
      'public.reservation_notifications'::regclass
    )
  ),
  'active_target_locks', (
    select count(*)
    from pg_locks l
    where l.relation in (
      'supabase_migrations.schema_migrations'::regclass,
      'public.email_outbox'::regclass,
      'public.line_message_outbox'::regclass,
      'public.reservation_notifications'::regclass
    )
      and l.pid <> pg_backend_pid()
  ),
  'xact_over_60s', (
    select count(*)
    from pg_stat_activity a
    where a.pid <> pg_backend_pid()
      and a.xact_start is not null
      and now() - a.xact_start > interval '60 seconds'
  ),
  'has_legacy_claimed_enqueue_intent', exists(
    select 1
    from public.reservation_notifications
    where detail ? 'enqueue'
  )
));
```

---

## 4. 判定基準と強制停止条件（Stop Conditions）

### 4.1 `MATCH`（再適用不要・即時完了判定）

以下のすべてを満たす場合は **`MATCH`** と判定し、**いかなるDDL・migration再適用も行わない**（二重適用試行を禁止し、観測JSONと時刻を証跡に記録して完了する）:

1. `has_20260906003219 = true`、`target_statements_sha256 = '52aba1a77c903a6d76a1753aec3a1ac18a759c24a71f3b86c3e40db29160e7a2'`、かつ配信SHAの `supabase/migrations/*.sql` 集合と `schema_migrations` 集合が一致（`main@d52419e3` では `history_count = 70`、`version_digest_sha256 = '34745455b7654a210ea26b69ddcb62b2ef6db4a19fb96d2cd81e719667ff11de'`）。
2. `durable_trigger.enabled = "O"` かつ定義が `CREATE TRIGGER reservation_notification_durable_enqueue AFTER INSERT OR UPDATE OF status, detail ON public.reservation_notifications FOR EACH ROW EXECUTE FUNCTION app_private.persist_reservation_notification_outbox()`。
3. `handoff_function` が `security_definer = false`、`proconfig = ["search_path=\"\""]`、`anon_exec = false`、`authenticated_exec = false`、`service_role_exec = true`、`definition_md5 = "849fdb0d8b56f711e300e9815aa1e69a"`。
4. `mail_updated_at_function` が `security_definer = false`、`proconfig = ["search_path=\"\""]`、`has_monotone_microsecond = true`、`anon_exec = false`、`authenticated_exec = false`、`service_role_exec = true`、`definition_md5 = "b1bd354522806ff80918b5f0752ffa5c"`（適用前69版baselineの `e4364ef9759954f6399384fd79c344e4` から置換済み）。
5. `lease_index` が `ready = true`、`valid = true`。
6. `table_boundaries` 3表すべてで `rls_enabled = true`、`anon_any_write = false`、`authenticated_any_write = false`。

> **注記**: 2026-11-26 11:58 JSTの本番適用記録（[PR #162 comment](https://github.com/IFs1991/seikotsuin_no_saas/pull/162#issuecomment-7181335165)）により、本番 `qnanuoqveidwvacvbhqp` は既にこの `MATCH` 状態へ到達済みと記録されている。Stage B-1 は最新時点での継続一致を read-only で確認する手順である。

### 4.2 適用を直ちに中止する条件（Stop Conditions: `S0`〜`S4`）

Stage B-1 が `MATCH` でない場合でも、次のいずれかに該当したら**適用を実行せず即座に停止してowner判断へ戻す**（ID `S0`〜`S4` は [2026-12-01隔離実DB検証JSON](../refactoring/2026-10/evidence/notification-migration-stage-a-deltas-2026-12-01.json) の `stop_conditions` キーと1対1対応）:

| ID     | 停止条件                                                 | 検知基準                                                                                                                                                                                                                                                                                                                    |
| ------ | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **S0** | 既に `MATCH`                                             | §4.1 の全条件を満たす（`ALREADY_APPLIED_MATCH_DO_NOT_REAPPLY`）。再適用せず read-only 証跡のみ記録する                                                                                                                                                                                                                      |
| **S1** | カタログと履歴の食い違い（手動適用・同等DDL・部分適用）  | `has_20260906003219 = true` なのに §4.1 のいずれかが欠落/無効、または `has_20260906003219 = false` なのに trigger / handoff_function / lease_index が存在、もしくは `mail_updated_at_function` が69版baseline（`definition_md5 = 'e4364ef9759954f6399384fd79c344e4'`）から一部でも改変されている（`CATALOG_HISTORY_DRIFT`） |
| **S2** | 対象1版以外のmigration差分                               | 配信SHAの `supabase/migrations/*.sql` と `schema_migrations` の差集合が `{'20260906003219'}` 単独でない（`main@d52419e3` では `version_digest_sha256 <> '276f4324b7ea095b7621aa9c7c2cd17447cc8879dc5041418b5f91b5b7f067f0'`、`UNEXPECTED_MIGRATION_SET_DRIFT`）                                                             |
| **S3** | 未処分の旧 `enqueue` 一時intent行の存在                  | `has_legacy_claimed_enqueue_intent = true`（`status` を問わず `detail ? 'enqueue'` が1件でも残存）であり、§7 の扱い（再送許容または抑制）について個別のowner承認がない（`UNREVIEWED_LEGACY_CLAIMED_INTENT`）                                                                                                                |
| **S4** | バックアップ未確認・ロック競合・長期トランザクション存在 | 直近の物理バックアップ `COMPLETED` が未確認、`active_target_locks > 0`、`xact_over_60s > 0`、または `LOCK TABLE ... NOWAIT` が `55P03` を返した                                                                                                                                                                             |

---

## 5. ロック特性・バックアップ確認・単一版ガード付き適用手順（承認後のみ）

### 5.1 ロック影響と時間帯選定

1. **ロック順序と待機特性**（[2026-11-26隔離実測](../refactoring/2026-10/evidence/notification-migration-rehearsal-2026-11-26.json) で確認済み）:
   - `CREATE INDEX email_outbox_processing_lease_idx`（非 `CONCURRENTLY`）は `public.email_outbox` に **`ShareLock`** を取得する。SELECTは継続できるが、`email_outbox` への `INSERT/UPDATE/DELETE` は待機する。
   - 続く `CREATE TRIGGER reservation_notification_durable_enqueue` は `public.reservation_notifications` に **`ShareRowExclusiveLock`** を要求する。先行する通知書込トランザクションがあると、`email_outbox` の `ShareLock` を保持したまま待機し、両表の後続書込をブロックする。
2. **所要時間の見積り注意**: 隔離環境の `387 ms` を本番所要時間とみなさない。本番の拘束時間は `email_outbox` の行数・I/O・既存トランザクションに依存する。
3. **許容時間帯とタイムアウト**:
   - 予約作成・変更の少ない夜間〜早朝の低トラフィック時間帯、かつ [`vercel.json`](../../vercel.json) のCron実行境界（`*/2 * * * *` の outbox worker、`*/5 * * * *` の reminder cron）の合間を選ぶ。
   - 先頭で対象4表に `LOCK TABLE ... IN SHARE ROW EXCLUSIVE MODE NOWAIT`（`ShareLock` より強い排他）をかけ、競合があれば待機連鎖を作らず即座に `55P03` で中断する。DDL・検証全体には `SET LOCAL lock_timeout = '3s'`・`SET LOCAL statement_timeout = '15s'` を設定する。
4. **事前バックアップ確認**:
   - Supabase Dashboard > Database > Backups で最新物理バックアップが `COMPLETED` であること、その `inserted_at` 時刻、および PITR の有効/無効を作業記録へ残す（PITR無効プランでは物理バックアップ以降の差分が復元点に含まれないことを承認パッケージに明記する）。

### 5.2 CLI dry-run による単一版確認（PowerShell、無変更確認）

後続版（`20261020170757`、`20261023064851`）が適用済みのため、通常の `db push --dry-run` は終了コード1になる。`--include-all --dry-run` が **`20260906003219_post_core100_notification_durability.sql` の1本だけ**を列挙することを確認する（0本または2本以上なら §4.2 S0/S2 により停止）:

```powershell
npm run supabase:cli:verify
npm run commercial:verify:migrations

# $env:TARGET_DB_URL は承認済み対象環境の接続文字列（コマンド履歴やログへ平文出力しない）
if ([string]::IsNullOrWhiteSpace($env:TARGET_DB_URL)) { throw 'TARGET_DB_URL is required' }
supabase db push --db-url $env:TARGET_DB_URL --include-all --dry-run
```

### 5.3 単一トランザクション・ガード付き適用SQL（承認済みMISMATCH環境専用）

無条件の `supabase db push --include-all --yes` の代わりに、事前カタログ・関数MD5・履歴digest検査、正本SQL一語一句そのままのDDL 6文、CLI互換の `schema_migrations` 1行追加、事後カタログ・関数MD5・ACL・digest検査を**単一トランザクション**で実行する。`psql` で実行する場合は必ず `-v ON_ERROR_STOP=1` を付与すること（途中例外時のロールバックを終了コード非0として確実に検知するため）。

> **digest定数について**: `main@d52419e3`（70版）では未適用69版digestが `276f4324b7ea095b7621aa9c7c2cd17447cc8879dc5041418b5f91b5b7f067f0`、適用後70版digestが `34745455b7654a210ea26b69ddcb62b2ef6db4a19fb96d2cd81e719667ff11de`。将来別migration追加後に別環境へ使う場合は、配信SHAの `supabase/migrations` 集合から事前算出しレビュー記録を更新すること。

```sql
begin;
set local lock_timeout = '3s';
set local statement_timeout = '15s';

lock table
  supabase_migrations.schema_migrations,
  public.email_outbox,
  public.line_message_outbox,
  public.reservation_notifications
in share row exclusive mode nowait;

do $precheck$
declare
  v_has_version boolean;
  v_version_digest text;
  v_statements_digest text;
  v_has_trigger boolean;
  v_trigger_enabled boolean;
  v_has_fn boolean;
  v_handoff_is_match boolean;
  v_has_idx boolean;
  v_idx_is_match boolean;
  v_mail_fn_is_baseline boolean;
  v_mail_fn_is_upgraded boolean;
begin
  select exists (
    select 1 from supabase_migrations.schema_migrations where version = '20260906003219'
  ) into v_has_version;

  select encode(
    pg_catalog.sha256(convert_to(coalesce(string_agg(version, chr(10) order by version), ''), 'UTF8')),
    'hex'
  )
    into v_version_digest
  from supabase_migrations.schema_migrations;

  select encode(
    pg_catalog.sha256(convert_to(array_to_string(statements, chr(31)), 'UTF8')),
    'hex'
  )
    into v_statements_digest
  from supabase_migrations.schema_migrations
  where version = '20260906003219';

  select
    count(*) > 0,
    coalesce(bool_and(t.tgenabled = 'O'), false)
    into v_has_trigger, v_trigger_enabled
  from pg_trigger t
  where t.tgrelid = 'public.reservation_notifications'::regclass
    and t.tgname = 'reservation_notification_durable_enqueue'
    and not t.tgisinternal;

  v_has_fn := to_regprocedure('app_private.persist_reservation_notification_outbox()') is not null;

  select coalesce(
    (not p.prosecdef)
    and p.proconfig = array['search_path=""']
    and md5(pg_get_functiondef(p.oid)) = '849fdb0d8b56f711e300e9815aa1e69a'
    and not has_function_privilege('anon', p.oid, 'EXECUTE')
    and not has_function_privilege('authenticated', p.oid, 'EXECUTE')
    and has_function_privilege('service_role', p.oid, 'EXECUTE'),
    false
  )
    into v_handoff_is_match
  from pg_proc p
  where p.oid = to_regprocedure('app_private.persist_reservation_notification_outbox()');
  v_handoff_is_match := coalesce(v_handoff_is_match, false);

  v_has_idx := to_regclass('public.email_outbox_processing_lease_idx') is not null;

  select coalesce(i.indisvalid and i.indisready, false)
    into v_idx_is_match
  from pg_index i
  where i.indexrelid = to_regclass('public.email_outbox_processing_lease_idx');
  v_idx_is_match := coalesce(v_idx_is_match, false);

  select
    coalesce(
      p.prosecdef
      and p.proconfig = array['search_path=public, auth, extensions']
      and md5(pg_get_functiondef(p.oid)) = 'e4364ef9759954f6399384fd79c344e4',
      false
    ),
    coalesce(
      (not p.prosecdef)
      and p.proconfig = array['search_path=""']
      and md5(pg_get_functiondef(p.oid)) = 'b1bd354522806ff80918b5f0752ffa5c'
      and not has_function_privilege('anon', p.oid, 'EXECUTE')
      and not has_function_privilege('authenticated', p.oid, 'EXECUTE')
      and has_function_privilege('service_role', p.oid, 'EXECUTE'),
      false
    )
    into v_mail_fn_is_baseline, v_mail_fn_is_upgraded
  from pg_proc p
  where p.oid = to_regprocedure('public.update_email_outbox_updated_at()');
  v_mail_fn_is_baseline := coalesce(v_mail_fn_is_baseline, false);
  v_mail_fn_is_upgraded := coalesce(v_mail_fn_is_upgraded, false);

  if v_has_version
     and v_version_digest = '34745455b7654a210ea26b69ddcb62b2ef6db4a19fb96d2cd81e719667ff11de'
     and v_statements_digest = '52aba1a77c903a6d76a1753aec3a1ac18a759c24a71f3b86c3e40db29160e7a2'
     and v_has_trigger and v_trigger_enabled
     and v_handoff_is_match
     and v_idx_is_match
     and v_mail_fn_is_upgraded then
    raise exception 'ALREADY_APPLIED_MATCH_DO_NOT_REAPPLY: version 20260906003219 and all §4.1 invariants already match'
      using errcode = 'P0001';
  end if;

  if v_has_version
     or v_has_trigger
     or v_has_fn
     or v_has_idx
     or (not v_mail_fn_is_baseline) then
    raise exception 'CATALOG_HISTORY_DRIFT: partial/manual DDL or history mismatch detected (version=%, trigger=%, trigger_enabled=%, fn=%, idx=%, mail_baseline=%, mail_upgraded=%)',
      v_has_version, v_has_trigger, v_trigger_enabled, v_has_fn, v_has_idx, v_mail_fn_is_baseline, v_mail_fn_is_upgraded
      using errcode = 'P0001';
  end if;

  if v_version_digest is distinct from '276f4324b7ea095b7621aa9c7c2cd17447cc8879dc5041418b5f91b5b7f067f0' then
    raise exception 'UNEXPECTED_MIGRATION_SET_DRIFT: expected 69-version digest, got %',
      v_version_digest
      using errcode = 'P0001';
  end if;

  if exists (
    select 1
    from public.reservation_notifications
    where detail ? 'enqueue'
  ) then
    raise exception 'UNREVIEWED_LEGACY_CLAIMED_INTENT: pre-existing rows with enqueue intent require explicit operator disposition'
      using errcode = 'P0001';
  end if;
end
$precheck$;

-- === Verbatim canonical DDL from supabase/migrations/20260906003219_post_core100_notification_durability.sql ===
-- メール専用revisionを単調に進め、同一transaction内でも旧workerのCASを拒否する。
-- 他テーブルの共有updated_at関数は変更しない。
create or replace function public.update_email_outbox_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end;
$$;

create index email_outbox_processing_lease_idx
  on public.email_outbox (updated_at, id) where status = 'processing';

-- 通知claimとprepared outboxを同じDB書込で確定する。配送は既存workerが行う。
create function app_private.persist_reservation_notification_outbox()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_intent jsonb := new.detail -> 'enqueue';
  v_customer_id uuid;
  v_outbox_id uuid;
  v_detail jsonb;
begin
  if new.status <> 'claimed' or v_intent is null then
    return null;
  end if;
  if jsonb_typeof(v_intent) is distinct from 'object'
     or v_intent ->> 'version' is distinct from '1'
     or jsonb_typeof(v_intent -> 'payload') is distinct from 'object' then
    raise exception 'Invalid reservation notification intent' using errcode = '23514';
  end if;

  v_customer_id := (v_intent ->> 'customer_id')::uuid;
  if not exists (
    select 1 from public.reservations reservation
    join public.customers customer
      on customer.id = reservation.customer_id and customer.clinic_id = reservation.clinic_id
    where reservation.id = new.reservation_id and reservation.clinic_id = new.clinic_id
      and reservation.customer_id = v_customer_id
  ) then
    raise exception 'Reservation notification customer clinic mismatch' using errcode = '23514';
  end if;

  if new.channel = 'email' then
    if nullif(v_intent ->> 'to_email', '') is null
       or nullif(v_intent ->> 'template_type', '') is null
       or nullif(v_intent ->> 'dedupe_key', '') is null
       or nullif(v_intent ->> 'resend_idempotency_key', '') is null then
      raise exception 'Incomplete reservation email intent' using errcode = '23514';
    end if;

    -- 旧claimの直後に停止した場合、既に存在する同じ通知outboxを再利用する。
    select outbox.id into v_outbox_id from public.email_outbox outbox
    where outbox.clinic_id = new.clinic_id and outbox.reservation_id = new.reservation_id
      and outbox.customer_id = v_customer_id
      and outbox.dedupe_key = v_intent ->> 'dedupe_key'
      and outbox.template_type = v_intent ->> 'template_type'
    order by outbox.created_at, outbox.id limit 1;

    if v_outbox_id is null then
      insert into public.email_outbox (
        clinic_id, reservation_id, customer_id, template_type, dedupe_key,
        resend_idempotency_key, to_email, payload, status
      ) values (
        new.clinic_id, new.reservation_id, v_customer_id, v_intent ->> 'template_type',
        v_intent ->> 'dedupe_key', v_intent ->> 'resend_idempotency_key',
        v_intent ->> 'to_email', v_intent -> 'payload', 'pending'
      ) on conflict (dedupe_key) do nothing returning id into v_outbox_id;
      if v_outbox_id is null then
        select outbox.id into v_outbox_id from public.email_outbox outbox
        where outbox.dedupe_key = v_intent ->> 'dedupe_key'
          and outbox.clinic_id = new.clinic_id and outbox.reservation_id = new.reservation_id
          and outbox.customer_id = v_customer_id
          and outbox.template_type = v_intent ->> 'template_type';
      end if;
    end if;
    if v_outbox_id is null then
      raise exception 'Reservation email dedupe scope mismatch' using errcode = '23514';
    end if;
    v_detail := jsonb_build_object('template_type', v_intent ->> 'template_type');
  elsif new.channel = 'line' then
    if nullif(v_intent ->> 'line_user_id', '') is null
       or nullif(v_intent ->> 'dedupe_timestamp', '') is null then
      raise exception 'Incomplete reservation LINE intent' using errcode = '23514';
    end if;
    select outbox.id into v_outbox_id from public.line_message_outbox outbox
    where outbox.clinic_id = new.clinic_id and outbox.customer_id = v_customer_id
      and outbox.message_type = new.notification_type
      and outbox.payload #>> '{reservation,reservationId}' = new.reservation_id::text
      and outbox.payload #>> '{reservation,updatedAt}' = v_intent ->> 'dedupe_timestamp'
    order by outbox.created_at, outbox.id limit 1;
    if v_outbox_id is null then
      -- revisionのない旧LINEジョブは同じeventと断定できないため、自動再送しない。
      if exists (
        select 1 from public.line_message_outbox outbox
        where outbox.clinic_id = new.clinic_id and outbox.customer_id = v_customer_id
          and outbox.message_type = new.notification_type
          and outbox.payload #>> '{reservation,reservationId}' = new.reservation_id::text
          and outbox.payload #>> '{reservation,updatedAt}' is null
      ) then
        raise exception 'Legacy LINE notification delivery requires review' using errcode = '23514';
      end if;
      insert into public.line_message_outbox (
        clinic_id, customer_id, line_user_id, message_type, payload, status
      ) values (
        new.clinic_id, v_customer_id, v_intent ->> 'line_user_id', new.notification_type,
        (v_intent -> 'payload') || jsonb_build_object(
          'customerId', v_customer_id,
          'reservation', jsonb_build_object('reservationId', new.reservation_id, 'notificationType', new.notification_type,
            'updatedAt', v_intent ->> 'dedupe_timestamp')
        ), 'pending'
      ) returning id into v_outbox_id;
    end if;
    v_detail := jsonb_build_object('line_outbox_id', v_outbox_id, 'message_type', new.notification_type);
  else
    raise exception 'Unsupported reservation notification channel' using errcode = '23514';
  end if;

  -- PHIを含む一時intentは同じtransaction内で消し、既存outboxだけに保持する。
  update public.reservation_notifications
  set status = 'enqueued',
      email_outbox_id = case when new.channel = 'email' then v_outbox_id else null end,
      detail = (new.detail - 'enqueue') || v_detail
  where id = new.id and clinic_id = new.clinic_id and status = 'claimed';
  return null;
end;
$$;

revoke all on function app_private.persist_reservation_notification_outbox()
  from public, anon, authenticated;
grant execute on function app_private.persist_reservation_notification_outbox() to service_role;

create trigger reservation_notification_durable_enqueue
  after insert or update of status, detail on public.reservation_notifications
  for each row execute function app_private.persist_reservation_notification_outbox();

-- CLI-compatible schema_migrations registration (verify via --include-all --dry-run = 0 pending afterward)
insert into supabase_migrations.schema_migrations (version, statements, name)
values (
  '20260906003219',
  array[
    '-- Spec: docs/stabilization/spec-post-core100-notification-durability-v0.1.md' || chr(10) || 'begin',
    $s1$-- メール専用revisionを単調に進め、同一transaction内でも旧workerのCASを拒否する。
-- 他テーブルの共有updated_at関数は変更しない。
create or replace function public.update_email_outbox_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end;
$$$s1$,
    $s2$create index email_outbox_processing_lease_idx
  on public.email_outbox (updated_at, id) where status = 'processing'$s2$,
    $s3$-- 通知claimとprepared outboxを同じDB書込で確定する。配送は既存workerが行う。
create function app_private.persist_reservation_notification_outbox()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_intent jsonb := new.detail -> 'enqueue';
  v_customer_id uuid;
  v_outbox_id uuid;
  v_detail jsonb;
begin
  if new.status <> 'claimed' or v_intent is null then
    return null;
  end if;
  if jsonb_typeof(v_intent) is distinct from 'object'
     or v_intent ->> 'version' is distinct from '1'
     or jsonb_typeof(v_intent -> 'payload') is distinct from 'object' then
    raise exception 'Invalid reservation notification intent' using errcode = '23514';
  end if;

  v_customer_id := (v_intent ->> 'customer_id')::uuid;
  if not exists (
    select 1 from public.reservations reservation
    join public.customers customer
      on customer.id = reservation.customer_id and customer.clinic_id = reservation.clinic_id
    where reservation.id = new.reservation_id and reservation.clinic_id = new.clinic_id
      and reservation.customer_id = v_customer_id
  ) then
    raise exception 'Reservation notification customer clinic mismatch' using errcode = '23514';
  end if;

  if new.channel = 'email' then
    if nullif(v_intent ->> 'to_email', '') is null
       or nullif(v_intent ->> 'template_type', '') is null
       or nullif(v_intent ->> 'dedupe_key', '') is null
       or nullif(v_intent ->> 'resend_idempotency_key', '') is null then
      raise exception 'Incomplete reservation email intent' using errcode = '23514';
    end if;

    -- 旧claimの直後に停止した場合、既に存在する同じ通知outboxを再利用する。
    select outbox.id into v_outbox_id from public.email_outbox outbox
    where outbox.clinic_id = new.clinic_id and outbox.reservation_id = new.reservation_id
      and outbox.customer_id = v_customer_id
      and outbox.dedupe_key = v_intent ->> 'dedupe_key'
      and outbox.template_type = v_intent ->> 'template_type'
    order by outbox.created_at, outbox.id limit 1;

    if v_outbox_id is null then
      insert into public.email_outbox (
        clinic_id, reservation_id, customer_id, template_type, dedupe_key,
        resend_idempotency_key, to_email, payload, status
      ) values (
        new.clinic_id, new.reservation_id, v_customer_id, v_intent ->> 'template_type',
        v_intent ->> 'dedupe_key', v_intent ->> 'resend_idempotency_key',
        v_intent ->> 'to_email', v_intent -> 'payload', 'pending'
      ) on conflict (dedupe_key) do nothing returning id into v_outbox_id;
      if v_outbox_id is null then
        select outbox.id into v_outbox_id from public.email_outbox outbox
        where outbox.dedupe_key = v_intent ->> 'dedupe_key'
          and outbox.clinic_id = new.clinic_id and outbox.reservation_id = new.reservation_id
          and outbox.customer_id = v_customer_id
          and outbox.template_type = v_intent ->> 'template_type';
      end if;
    end if;
    if v_outbox_id is null then
      raise exception 'Reservation email dedupe scope mismatch' using errcode = '23514';
    end if;
    v_detail := jsonb_build_object('template_type', v_intent ->> 'template_type');
  elsif new.channel = 'line' then
    if nullif(v_intent ->> 'line_user_id', '') is null
       or nullif(v_intent ->> 'dedupe_timestamp', '') is null then
      raise exception 'Incomplete reservation LINE intent' using errcode = '23514';
    end if;
    select outbox.id into v_outbox_id from public.line_message_outbox outbox
    where outbox.clinic_id = new.clinic_id and outbox.customer_id = v_customer_id
      and outbox.message_type = new.notification_type
      and outbox.payload #>> '{reservation,reservationId}' = new.reservation_id::text
      and outbox.payload #>> '{reservation,updatedAt}' = v_intent ->> 'dedupe_timestamp'
    order by outbox.created_at, outbox.id limit 1;
    if v_outbox_id is null then
      -- revisionのない旧LINEジョブは同じeventと断定できないため、自動再送しない。
      if exists (
        select 1 from public.line_message_outbox outbox
        where outbox.clinic_id = new.clinic_id and outbox.customer_id = v_customer_id
          and outbox.message_type = new.notification_type
          and outbox.payload #>> '{reservation,reservationId}' = new.reservation_id::text
          and outbox.payload #>> '{reservation,updatedAt}' is null
      ) then
        raise exception 'Legacy LINE notification delivery requires review' using errcode = '23514';
      end if;
      insert into public.line_message_outbox (
        clinic_id, customer_id, line_user_id, message_type, payload, status
      ) values (
        new.clinic_id, v_customer_id, v_intent ->> 'line_user_id', new.notification_type,
        (v_intent -> 'payload') || jsonb_build_object(
          'customerId', v_customer_id,
          'reservation', jsonb_build_object('reservationId', new.reservation_id, 'notificationType', new.notification_type,
            'updatedAt', v_intent ->> 'dedupe_timestamp')
        ), 'pending'
      ) returning id into v_outbox_id;
    end if;
    v_detail := jsonb_build_object('line_outbox_id', v_outbox_id, 'message_type', new.notification_type);
  else
    raise exception 'Unsupported reservation notification channel' using errcode = '23514';
  end if;

  -- PHIを含む一時intentは同じtransaction内で消し、既存outboxだけに保持する。
  update public.reservation_notifications
  set status = 'enqueued',
      email_outbox_id = case when new.channel = 'email' then v_outbox_id else null end,
      detail = (new.detail - 'enqueue') || v_detail
  where id = new.id and clinic_id = new.clinic_id and status = 'claimed';
  return null;
end;
$$$s3$,
    $s4$revoke all on function app_private.persist_reservation_notification_outbox()
  from public, anon, authenticated$s4$,
    $s5$grant execute on function app_private.persist_reservation_notification_outbox() to service_role$s5$,
    $s6$create trigger reservation_notification_durable_enqueue
  after insert or update of status, detail on public.reservation_notifications
  for each row execute function app_private.persist_reservation_notification_outbox()$s6$,
    'commit'
  ]::text[],
  'post_core100_notification_durability'
);

do $postcheck$
declare
  v_handoff_ok boolean;
  v_mail_ok boolean;
  v_idx_ok boolean;
  v_version_digest_after text;
begin
  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.reservation_notifications'::regclass
      and tgname = 'reservation_notification_durable_enqueue'
      and tgenabled = 'O'
      and not tgisinternal
  ) then
    raise exception 'POSTCHECK_FAILED: trigger reservation_notification_durable_enqueue missing or disabled'
      using errcode = 'P0001';
  end if;

  select (
    (not p.prosecdef)
    and p.proconfig = array['search_path=""']
    and md5(pg_get_functiondef(p.oid)) = '849fdb0d8b56f711e300e9815aa1e69a'
    and not has_function_privilege('anon', p.oid, 'EXECUTE')
    and not has_function_privilege('authenticated', p.oid, 'EXECUTE')
    and has_function_privilege('service_role', p.oid, 'EXECUTE')
  )
    into v_handoff_ok
  from pg_proc p
  where p.oid = 'app_private.persist_reservation_notification_outbox()'::regprocedure;

  if v_handoff_ok is distinct from true then
    raise exception 'POSTCHECK_FAILED: persist_reservation_notification_outbox definition, MD5, or ACL mismatch'
      using errcode = 'P0001';
  end if;

  select (
    (not p.prosecdef)
    and p.proconfig = array['search_path=""']
    and position('1 microsecond' in p.prosrc) > 0
    and md5(pg_get_functiondef(p.oid)) = 'b1bd354522806ff80918b5f0752ffa5c'
    and not has_function_privilege('anon', p.oid, 'EXECUTE')
    and not has_function_privilege('authenticated', p.oid, 'EXECUTE')
    and has_function_privilege('service_role', p.oid, 'EXECUTE')
  )
    into v_mail_ok
  from pg_proc p
  where p.oid = 'public.update_email_outbox_updated_at()'::regprocedure;

  if v_mail_ok is distinct from true then
    raise exception 'POSTCHECK_FAILED: update_email_outbox_updated_at definition, MD5, or ACL mismatch'
      using errcode = 'P0001';
  end if;

  select (i.indisvalid and i.indisready)
    into v_idx_ok
  from pg_index i
  where i.indexrelid = 'public.email_outbox_processing_lease_idx'::regclass;

  if v_idx_ok is distinct from true then
    raise exception 'POSTCHECK_FAILED: email_outbox_processing_lease_idx invalid or not ready'
      using errcode = 'P0001';
  end if;

  if (
    select encode(
      pg_catalog.sha256(convert_to(array_to_string(statements, chr(31)), 'UTF8')),
      'hex'
    )
    from supabase_migrations.schema_migrations
    where version = '20260906003219'
  ) is distinct from '52aba1a77c903a6d76a1753aec3a1ac18a759c24a71f3b86c3e40db29160e7a2' then
    raise exception 'POSTCHECK_FAILED: schema_migrations statements digest mismatch'
      using errcode = 'P0001';
  end if;

  select encode(
    pg_catalog.sha256(convert_to(coalesce(string_agg(version, chr(10) order by version), ''), 'UTF8')),
    'hex'
  )
    into v_version_digest_after
  from supabase_migrations.schema_migrations;

  if v_version_digest_after is distinct from '34745455b7654a210ea26b69ddcb62b2ef6db4a19fb96d2cd81e719667ff11de' then
    raise exception 'POSTCHECK_FAILED: expected 70-version digest, got %',
      v_version_digest_after
      using errcode = 'P0001';
  end if;
end
$postcheck$;

commit;
```

適用直後に必ず新接続で §3.2 のRead-only SQLと `supabase db push --db-url $env:TARGET_DB_URL --include-all --dry-run`（未適用0本）を確認する。

---

## 6. 通信断・結果不明時の Commit 確認手順

ネットワーク瞬断やクライアント強制終了でCOMMIT成否が不明な場合は、**結果を確認する前に再実行しない**。なお通信切断直後はサーバー側バックエンドが最大 `statement_timeout = '15s'` まで実行中の可能性があるため、新しいRead-only接続で §3.2 のSQLを実行し、`active_target_locks > 0` の場合は15秒待機して再取得し **`active_target_locks = 0` を確認してから**以下の3分岐で扱う:

1. **`has_20260906003219 = true` かつ §4.1 の全DDL・MD5・ACL条件が一致**:
   - トランザクションは正常にCOMMIT済み。再実行せず **§9 の事後監視項目**へ進む。
2. **`active_target_locks = 0` かつ `has_20260906003219 = false` かつ 4対象DDLがいずれも未変更（69版baselineの `definition_md5 = 'e4364ef9759954f6399384fd79c344e4'` を含め適用前カタログと完全一致）**:
   - トランザクションは原子的にROLLBACK済み（`55P03` / `57014` の隔離試験と同等）。切断・ロック競合の原因を特定し、許容時間帯とバックアップを再確認した上で承認範囲内で1回だけ再試行できる。
3. **履歴と実DDLの片方だけが進んでいる、または関数MD5が69版baselineとも70版期待値とも異なる（部分反映）**:
   - **再実行禁止（S1停止）**。直ちにインシデント記録を開始し（[`PRODUCTION_OPERATIONS-v0.1.md`](./PRODUCTION_OPERATIONS-v0.1.md) 参照）、§8 の reviewed forward-fix で解消する。

---

## 7. Cron / Worker 制御と旧 `claimed` 一時intentの扱い・再送方針

### 7.1 コード上の自動再取得範囲（勝手に再送される範囲と残る範囲の区別）

1. **リマインダーCron（[`vercel.json`](../../vercel.json) `/api/internal/reservation-reminders`、5分毎）**:
   - [`src/lib/notifications/reservation-reminders.ts`](../../src/lib/notifications/reservation-reminders.ts) の `createReminderWindow`（L75, L81-100）は `last_successful_run_at` から最大24時間（`MAX_REMINDER_LOOKBACK_MS`）を遡るが、`fetchReminderReservations`（L232-248）は **`status = 'confirmed'` かつ `start_time >= now()` かつ `start_time <= now() + 48h` の未到来予約だけ**を走査する。
   - `persistNotificationIntent`（[`src/lib/notifications/reservation-notifications.ts`](../../src/lib/notifications/reservation-notifications.ts) L153-169）は、既存行が `status in ('claimed', 'failed')` の場合に `status = 'claimed'` + 新しい `detail.enqueue` で `UPDATE` する。
   - したがって、migration適用時点で **「予約開始時刻 `start_time` が未来（`>= now()`）かつ予定送信時刻 `scheduledFor` が過去24時間以内」の `claimed` / `failed` リマインダー行が存在する場合、次回5分Cronで自動再取得され、trigger経由で `email_outbox` / `line_message_outbox` に投入・配送される**。
2. **自動再取得されない行（一時PHI残存リスク）**:
   - 予約作成時等の即時通知（`received` / `confirmed` / `cancelled`）および既に予約開始時刻を過ぎたリマインダー（`start_time < now()`）は Cron が再走査しない。migration前に生じた `status = 'claimed'` 行（または手動で `failed` へ変更された行）がある場合、`detail.enqueue`（宛先・氏名・日時等の一時PHI intent）が自然消滅せず残る。

### 7.2 適用前集計（承認後Read-only・個人情報非出力）と処置方針

`has_legacy_claimed_enqueue_intent = true` が観測された場合は、患者行・宛先・本文を出さず件数と期間のみを集計してowner判断を仰ぐ:

```sql
-- Read-only aggregate (no patient identifiers, addresses, or message bodies)
select
  rn.notification_type,
  rn.channel,
  rn.status,
  (rn.detail ? 'enqueue') as has_intent,
  (r.start_time >= now()) as reservation_in_future,
  count(*) as row_count,
  min(rn.created_at) as oldest_created_at,
  max(rn.created_at) as newest_created_at
from public.reservation_notifications rn
join public.reservations r
  on r.id = rn.reservation_id and r.clinic_id = rn.clinic_id
where rn.detail ? 'enqueue'
group by 1, 2, 3, 4, 5
order by 1, 2, 3, 5;
```

**処置ルール（無断での再送・データ補正は禁止）**:

- **Worker / Cron 制御**: 未処分の未来予約リマインダーを適用直後の5分Cronで自動送信させたくない場合は、適用前に Vercel Cron の一時停止（または別承認での以下 `skipped` 抑制）を先に完了させる。
- **【重要】送信せず抑制・一時PHI除去する場合の罠と安全なSQL（別承認のデータ補正専用）**:
  - **NG 1**: `status = 'claimed'` のまま `detail` を更新すると、`AFTER INSERT OR UPDATE OF status, detail` trigger が発火して誤送信（outbox投入）される。
  - **NG 2**: `status = 'failed'` に変更すると、その時点ではtriggerを素通りするが、未来予約リマインダーでは次回5分Cronの `.in('status', ['claimed', 'failed'])` に一致して**再取得・送信されてしまう**（[2026-12-01隔離実DB検証](../refactoring/2026-10/evidence/notification-migration-stage-a-deltas-2026-12-01.json) `res44_failed_trap` で実証）。
  - **OK（安全な非送信・PHI intent除去）**: 個別承認を得た対象範囲に限り、`status = 'skipped'` と `detail - 'enqueue'` を**同一UPDATE文**で行う。`new.status <> 'claimed'` かつ `v_intent is null` のため trigger は outbox を作らず、`status = 'skipped'` のため後続Cronも `.in('status', ['claimed', 'failed'])` で除外する（`res45_skipped_safe` で実証）:
    ```sql
    -- Separate explicit human approval required for production data remediation!
    begin;
    set local role service_role;
    set local request.jwt.claims = '{"role":"service_role"}';
    update public.reservation_notifications
       set status = 'skipped',
           detail = (coalesce(detail, '{}'::jsonb) - 'enqueue') || jsonb_build_object(
             'remediation', 'suppressed_pre_migration_claim',
             'remediated_at', clock_timestamp()
           )
     where status in ('claimed', 'failed')
       and detail ? 'enqueue'
       and created_at < '<approved_cutoff_timestamptz>';
    commit;
    ```

---

## 8. コミット後の復旧・Reviewed Forward-Fix 方針（Rollback禁止理由）

1. **単純Rollback禁止**:
   - [`supabase/rollbacks/20260906003219_post_core100_notification_durability_rollback.sql`](../../supabase/rollbacks/20260906003219_post_core100_notification_durability_rollback.sql) は設計上 `P0001`（`PR-D rollback blocked: preserve outbox rows and monotone claim revisions; use a reviewed forward fix`）を送出して停止する。
   - コミット後に trigger や `update_email_outbox_updated_at()` を巻き戻すと、稼働中アプリの通知enqueueが即座に fail-closed（`Durable notification enqueue was not confirmed`）になる上、`email_outbox` の単調増加CASトークン（`+1 µs`）が崩れて古いworkerによる二重更新防止が失われ、さらに `reservation_notifications.detail.enqueue` に一時PHIが残留する。**`email_outbox` / `line_message_outbox` の行削除や全体DB巻き戻しによる復旧は禁止**（[`CORE100_RUNBOOK.md`](./CORE100_RUNBOOK.md)・[`DR-PLAN-v0.1.md`](./DR-PLAN-v0.1.md) 参照）。
2. **緊急封じ込めと Forward-Fix 手順**:
   - **封じ込め（配送異常時）**: DBオブジェクトやoutbox行は保持したまま、Vercel Cron（`/api/internal/process-email-outbox`、`/api/internal/process-line-outbox`、`/api/internal/reservation-reminders`）を一時停止して外部送信だけを止め、`pending` / `processing` 行を保全する。
   - **Forward-Fix**: 新しい timestamp の append-only migration + `docs/stabilization/spec-*.md` + pgTAP SQL test + rollback/forward-fix SQL を作成し、以下をすべて維持した上で独立read-onlyレビュー2件と隔離実DB検証を通してから人間承認で適用する:
     - `email_outbox` / `line_message_outbox` / `reservation_notifications` の既存行・配送所有権・RLS有効状態を維持する。
     - `public.update_email_outbox_updated_at()` の単調増加条件（`greatest(clock_timestamp(), old.updated_at + interval '1 microsecond')`）、`SECURITY INVOKER`、`search_path = ''` を後退させない。
     - `app_private.persist_reservation_notification_outbox()` の `SECURITY INVOKER`、`search_path = ''`、`REVOKE ALL ... FROM public, anon, authenticated`、および `detail - 'enqueue'` による同一トランザクション内PHI除去を維持する。

---

## 9. 人間承認パッケージと事後確認チェックリスト

本番操作（Stage B-1のDB接続照会を含む運用実施、および万一MISMATCHだった場合のStage B-2/B-3）の前に、以下の承認項目を確認する:

- [ ] **承認範囲1（Stage B-1: Read-only 現行照合）**: Vercel project `seikotsuin-no-saas` の本番alias（`www.tiramisu-app.com` / `seikotsuin-no-saas.vercel.app`）の現行 `dpl_*`・SHA確認、および Supabase `qnanuoqveidwvacvbhqp` での §3.2 Read-only SQL 実行。**結果が `MATCH` ならここで操作終了（SQL適用なし）**。
- [ ] **承認範囲2（Stage B-2: MISMATCH時のみの単一版適用）**: §4.2 S0〜S4 に該当しないことを確認した上での許容時間帯・最新 `COMPLETED` 物理バックアップ時刻・PITR有無・§5.3 単一トランザクションSQLの実行承認。
- [ ] **承認範囲3（旧 `claimed` / `failed` 行の処置、該当行がある場合のみ）**: §7.2 の件数・期間集計に基づく、未来リマインダーのCron自動送信許容または `status = 'skipped'` 抑制SQLの個別承認。
- [ ] **承認範囲4（Stage B-3: 合成宛先での到達確認スモーク、実施する場合のみ）**: 実送信を伴うため、使用するテスト院scope・合成または管理用受信先アドレス/LINE ID・Cron起動可否の明示承認。未実施の場合は `NOT_RUN` として記録する。

事後監視項目（適用またはスモーク実施後）:

- 新規接続での §3.2 Read-only SQL 全項目 `MATCH`（`handoff_function.definition_md5 = '849fdb0d8b56f711e300e9815aa1e69a'`・`mail_updated_at_function.definition_md5 = 'b1bd354522806ff80918b5f0752ffa5c'`・`active_target_locks = 0` を含む）、および `supabase db push --include-all --dry-run` 未適用0件。
- 公開導線 `GET /invite` および `/api/health` の HTTP 200。
- Sentry / Vercel Logs における `Durable notification enqueue was not confirmed`、`email_logs` の `enqueue_failed`、および `/api/internal/reservation-reminders`・`/api/internal/process-email-outbox`・`/api/internal/process-line-outbox` の `JOB_FAILED`（500）非発生。
