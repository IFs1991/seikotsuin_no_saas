# 公開予約料金Snapshot（#188）ローカル実DB検証証跡

Spec: [`spec-public-reservation-price-snapshot-v0.1.md`](../../spec-public-reservation-price-snapshot-v0.1.md)

## 環境と位置づけ

- 基準 `origin/main`: `d52419e35a682feaf9b07dc29690c70a7e9ce68d`（適用済み70 migration）
- 追加 migration: `supabase/migrations/20261202071815_public_reservation_price_snapshot.sql`（`supabase migration new` で採番）
- 実行環境: 隔離ローカル Supabase（固定 CLI `2.109.0` / PostgreSQL 17 / `127.0.0.1:54331`・`54332`）。なお検証用Linux VM環境では `supabase_realtime` コンテナが monotonic clock 逆行で起動終了（exit 134）したため、リポジトリの `supabase/config.toml` は変更せず、一時 workdir 側で `[realtime] enabled = false` かつ `-x studio,edge-runtime,imgproxy` でDB・Auth・PostgRESTを起動して検証した。
- 本ファイル群はローカル実DBでの補助証跡であり、正本の clean replay ゲートは CI `Database Contract`（および本番適用前の事前スナップショット比較）である。**本番DBへの migration 適用は未実施（人間承認待ち）**。

## LINE空き枠の料金境界

2026-12-10のレビューで、LINE空き枠claimの料金境界を再検証した。隔離PostgreSQL 17.6に #204 の71件のmigrationとseedを適用し、`public_reservation_price_snapshot_test.sql` を実行した。修正前の `0f77de05` では、メニュー料金・指名料にそれぞれ `NaN` を設定した2件で予約が成立し、合計が上限を0.01円超える1件では `22003` が返った。修正後は3件とも `P0001 / STAFF_AVAILABILITY_CLAIM_CONFLICT` で拒否し、上限ちょうど・指名なしの正常例を含む32項目が成功した。関数本体のMD5は修正前 `ce66dfd7525eb0b5b5e3eb6c0a8ef707`、修正後 `061f503dc62a58b27117cccb603493e4` だった。

同じデータベースで `supabase/tests/*.sql` 全24スイートを実行し、1,058項目が成功した。

## 同梱ファイル

| ファイル | 内容 |
| --- | --- |
| `catalog-before.txt` | `origin/main` (`d52419e3`) 70 migration 適用直後の catalog スナップショット |
| `catalog-after.txt` | `20261202071815_public_reservation_price_snapshot.sql` 適用後の catalog スナップショット |
| `pgtap-red-base.txt` | 未修正 `origin/main` 上で `supabase/tests/public_reservation_price_snapshot_test.sql`（初版 T01–T20）を先行実行した RED 証跡（20件中9件 FAIL: T05, T07–T14。独立レビュー後に追加した T21–T27 は下記 GREEN で実DB検証済み） |

## `catalog-before.txt` → `catalog-after.txt` の差分（想定差分のみ）

1. `public.create_staff_availability_reservation(uuid,uuid,uuid,text,uuid,uuid,timestamptz,timestamptz,text,text,boolean,jsonb,uuid)`:
   - `prosrc_md5`: `75c311fd7e4dea4d349a9989c9c5c584` → `ce66dfd7525eb0b5b5e3eb6c0a8ef707`
   - 引数型・戻り値型・`prosecdef = f`（`SECURITY INVOKER`）・`proconfig = {"search_path=pg_catalog, public"}`・`owner = postgres`・`execute_grantees = postgres,service_role` は不変
2. `supabase_migrations.schema_migrations`:
   - `20261202071815 | public_reservation_price_snapshot` を1行追加
3. `public.reservations` / `public.menus` / `public.resources` / `public.daily_report_items` / `public.daily_reports` / `public.patient_visit_summary` の列定義・制約・RLS・ポリシー・トリガー・ビュー・権限・インデックスに差分なし。

## ローカル実DBでの確認済み項目

- **RED → GREEN（pgTAP）**:
  - RED（未修正 `origin/main`）: `public_reservation_price_snapshot_test.sql` 初版 T01–T20 で 9/20 FAIL（`price=NULL`・`staff_nomination_fee=0`・来院後の `patient_visit_summary=0.00` vs `daily_report_items=8000.00` を再現）。
  - GREEN（migration適用後・独立レビュー後の T21–T27 追加を含む）: `supabase test db --local` 全24ファイル・1,053テスト PASS（うち `public_reservation_price_snapshot_test.sql` 27/27 PASS）。
- **実DB並行性・排他・PostgREST型検証**:
  - PostgREST 経由の `menus.price`・`resources.nomination_fee` が JS `number` 型で返却されることを確認。
  - 2接続並列の `create_staff_availability_reservation` 競合で 1勝（`price=6500`, `staff_nomination_fee=1500`, `actual_price=null`）・1競合拒否を確認。
  - 予約後のマスター価格変更（`menus.price: 5000→8000`, `resources.nomination_fee: 1500→3000`）→ `status='arrived'` 遷移で `daily_report_items.fee=6500`・`daily_reports.total_revenue=6500`・`patient_visit_summary.total_revenue=6500` の一致を確認。
  - 実DB exclusion constraint (`23P01`) 発生後の自動割当再試行（Staff A2 へ切替）で `price=5000`, `staff_nomination_fee=0`, `is_staff_requested=false` を確認。
  - `npm run daily-reports:verify:races:local` 8/8 PASS、`npm run customers:verify:races:local` 8/8 PASS。
- **Rollback guard 負の検証**:
  - `supabase/rollbacks/20261202071815_public_reservation_price_snapshot_rollback.sql` が `ERROR: OS-188 rollback blocked` で自動 rollback を確実に拒否することを確認。
- **生成型差分**:
  - 固定 CLI `2.109.0` による `scripts/generate-supabase-types.mjs` 実行後、`git diff --exit-code -- src/types/supabase.ts` が差分 0 であることを確認。
- **UI E2E（Chromium + ローカル Supabase）**:
  - `src/__tests__/e2e-playwright/public-booking-price-snapshot.spec.ts` PASS（Step 2 `指名料 +1,500円` → Step 6 `6,500円`・`内訳: メニュー 5,000円 + 指名料 1,500円` → DB保存値 `price=6500`, `staff_nomination_fee=1500`, `actual_price=null` → マスター変更＋来院後の `daily_report_items.fee=6500`・`patient_visit_summary.total_revenue=6500` を実ブラウザ＋実DBで確認）。
