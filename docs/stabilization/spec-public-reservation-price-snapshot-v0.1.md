# 公開予約の料金Snapshot保存・提示額一致仕様（#188）v0.1

- Issue: [#188](https://github.com/IFs1991/seikotsuin_no_saas/issues/188)（親: [#185](https://github.com/IFs1991/seikotsuin_no_saas/issues/185) / 非競合確認: `#151`・open PR `#183` / 関連既存仕様: `#146`・`#147`・[指名料仕様](spec-reservation-staff-nomination-fee-2026-05-07.md)）
- Risk: **High**（予約保存金額・公開API・DB RPC・患者提示価格の透明性）
- 基準 `main`: `d52419e35a682feaf9b07dc29690c70a7e9ce68d`
- Migration: `supabase/migrations/20261202071815_public_reservation_price_snapshot.sql`（`supabase migration new` で採番）
- Rollback / forward-fix: `supabase/rollbacks/20261202071815_public_reservation_price_snapshot_rollback.sql`（自動rollback禁止・安全停止またはforward-fix運用、§7）
- SQL test: `supabase/tests/public_reservation_price_snapshot_test.sql`
- UI E2E: `src/__tests__/e2e-playwright/public-booking-price-snapshot.spec.ts`
- Catalog前後・検証証跡: `docs/stabilization/evidence/public-reservation-price-snapshot/`

---

## 1. 問題（`main` `d52419e3` での再現）

公開予約の作成3経路はいずれもメニュー・担当者を検証していながら、`public.reservations` への `INSERT` ペイロードに `price` と `staff_nomination_fee` を含めていなかった。

1. **通常公開作成**: [`PublicReservationService.createReservation()`](../../src/lib/services/public-reservation-service.ts)（[`POST /api/public/reservations`](../../src/app/api/public/reservations/route.ts) から呼出）が `price`・`staff_nomination_fee` を未指定で `INSERT` するため、`price = NULL`、`staff_nomination_fee = 0`（列既定値）で保存される。
2. **自動割当競合時の再試行作成**: `resource_id = "any"` で初回割当が `SlotConflictError` となった後の再割当 `createReservation()` も同様に `price = NULL`、`staff_nomination_fee = 0` で保存される。
3. **空き枠通知（LINE）からの原子的claim作成**: [`public.create_staff_availability_reservation`](../../supabase/migrations/20260811155532_crm_line_growth_foundation.sql) が `p_is_staff_requested = true` を受け取りながら `INSERT` に `price`・`staff_nomination_fee` を含めず、`price = NULL`、`staff_nomination_fee = 0` で保存される。

### 下流の会計・分析指標で発生する不一致

予約作成後に金額を手動上書きせず `status = 'arrived'`（来院済み）へ遷移させた場合:

- **患者別売上（`public.patient_visit_summary`）**: `coalesce(rv.actual_price, rv.price, 0)` により `coalesce(NULL, NULL, 0) = 0.00` 円になる。
- **日報明細（`public.daily_report_items` / `sync_arrived_reservation_daily_report_item`）**: `coalesce(new.actual_price, new.price, v_menu_price + v_option_delta, 0)` により来院時点の `menus.price` へfallbackする（指名料は欠落し、予約後にメニュー価格が改定されていた場合は予約時点ではなく改定後価格が使われる）。
- **公開予約画面（[`src/app/(public)/booking/[clinic_id]/page.tsx`](../../src/app/(public)/booking/[clinic_id]/page.tsx)）および [`GET /api/public/resources`](../../src/app/api/public/resources/route.ts)**: 公開resourceレスポンスに `nomination_fee` が含まれず、確認画面（Step 6）にも保存される予約総額・指名料内訳が表示されないため、保存額だけを修正すると患者への提示額と保存総額が乖離する（`Design.md` §6 `hidden fee` 禁止に抵触）。

---

## 2. 公開予約の料金Snapshot契約（正本）

### 2.1 価格決定の権威と未設定料金の扱い

- **クライアント非信頼**: `POST /api/public/reservations` の入力スキーマ（[`src/app/api/public/schema.ts`](../../src/app/api/public/schema.ts)）には金額フィールドを持たせず、サーバーまたはDB関数内で `clinic_id` 一致・有効・非削除を確認した `public.menus` と `public.resources` から決定する。
- **メニュー価格（`menuPrice`）**:
  - `public.menus`（`clinic_id = 対象院`, `is_active = true`, `is_public = true`, `is_deleted = false`）の `price` を使用する。
  - 明示的に `0`（`0.00`）が設定されたメニューは有効な `0円` メニューとして扱う。
  - 一方、`price` が `null`・非有限値・負値である異常データ（未設定状態）を勝手に無料（`0円`）とみなさず、作成時は **fail-closed で拒否**（`MenuNotFoundError` / `STAFF_AVAILABILITY_CLAIM_CONFLICT`）し、公開UIでも既存の `'料金未設定'` 表示を維持する。

### 2.2 作成3経路ごとの保存値

LINE空き枠claimでは、DBでメニュー料金と指名料をそれぞれ `0.00` から `99,999,999.99` までの値に限る。指名時のみ指名料を加え、合計が予約列 `numeric(10,2)` の上限を超える場合は、予約を作成する前に `STAFF_AVAILABILITY_CLAIM_CONFLICT` を返す。PostgreSQLの `numeric` が許容する `NaN` も同じ扱いとする。

公開予約にはメニューオプション選択（`selected_options`）が存在しないため、予約時点の予定総額は `price = menuPrice + staffNominationFee` で一意に定まる。

| 公開作成経路 | `is_staff_requested` | `staff_nomination_fee` | `price`（予約時点snapshot） | `actual_price`（確定実績） |
| --- | --- | --- | --- | --- |
| 1. 通常作成（担当者指定 `resource_id = <uuid>`） | `true` | 検証済み担当 `resources.nomination_fee`（`>= 0`） | `menu.price + staff_nomination_fee` | `NULL`（自動補完しない） |
| 2a. 通常作成（指名なし `resource_id = "any"` 初回） | `false` | `0`（割当先スタッフに `nomination_fee > 0` があっても加算しない） | `menu.price` | `NULL`（自動補完しない） |
| 2b. 自動割当競合時の別スタッフ再試行 | `false`（最終割当先の条件で算出） | `0` | `menu.price` | `NULL`（自動補完しない） |
| 3. 空き枠通知claim（`create_staff_availability_reservation`） | 既存契約どおり `p_is_staff_requested`（本番呼出は `true`） | `p_is_staff_requested = true` なら検証済み担当 `resources.nomination_fee`、`false` なら `0` | `menu.price + staff_nomination_fee` | `NULL`（自動補完しない） |

### 2.3 マスター変更・予約更新・確定金額との境界

1. **マスター価格変更への不変性**: 予約作成後に `public.menus.price` や `public.resources.nomination_fee` が変更されても、保存済み `reservations.price`・`reservations.staff_nomination_fee` は書き換えない。その後に `status = 'arrived'` へ遷移した際も、日報明細 `daily_report_items.fee` と `patient_visit_summary.total_revenue` はともに予約時点の `reservations.price` を参照して一致する。
2. **ステータス・メモ更新時の不変性**: `status` や `notes` のみを更新する操作（`PATCH /api/reservations`、`PATCH /api/mobile-uiux/reservations`、マイページ取消等）では `price`・`staff_nomination_fee` を再計算せず、既存の `actual_price` も上書きしない。
3. **確定金額（`actual_price`）の優先**: 会計・施術実績として `reservations.actual_price` が明示設定された場合は、既存契約どおり `coalesce(actual_price, price, ...)` により `actual_price` が優先され、元の予約時点 `price` snapshotも保持される。
4. **異なる会計指標の区別（無条件の同一視をしない）**:
   - `public.patient_visit_summary.total_revenue`: 非削除かつ `status IN ('arrived', 'completed')` の `coalesce(actual_price, price, 0)` 合計。
   - `public.daily_report_items.fee` / 明細連動 `public.daily_reports.total_revenue`: `status = 'arrived'` で同期される明細の `coalesce(actual_price, price, menu.price + option_delta, 0)`。
   - `public.customers.total_revenue`: 非削除かつ `status = 'completed'` のみの合計（[#147 仕様](spec-os-customer-stat-authority-v0.1.md) §2.4。来院定義の扱いは別Issue `#195` の領域であり本PRでは変更しない）。
   - `public.revenue_estimates.estimated_total`: `confirm_daily_report_item_pricing` による請求プロファイル概算（固定額プロファイルが同額の場合は明細 `fee` と一致する）。
5. **過去データへの不干渉**: 過去に `price IS NULL` または `staff_nomination_fee = 0` で保存された既存予約を、現在のマスター価格で一括補完（backfill）しない。過去データの調査・補正は別管理とし、根拠のない金額を生成しない。

---

## 3. DB Migration 仕様（空き枠通知Claim RPCの最小補強）

- 対象関数: `public.create_staff_availability_reservation(uuid, uuid, uuid, text, uuid, uuid, timestamptz, timestamptz, text, text, boolean, jsonb, uuid)`
- **維持する不変条件**:
  - 引数型・順序（13引数）および戻り値 `TABLE(id uuid, start_time timestamptz, end_time timestamptz, status text, updated_at timestamptz)` は一切変更しない（生成型 `src/types/supabase.ts` のRPC型互換・旧新アプリ互換を維持）。
  - `SECURITY INVOKER`、`set search_path = pg_catalog, public`、`REVOKE ALL ... FROM public, anon, authenticated`、`GRANT EXECUTE ... TO service_role` を維持。
  - `staff_availability_events`・`staff_availability_notifications` の `FOR UPDATE` 排他ロック、二重claim拒否（`STAFF_AVAILABILITY_CLAIM_CONFLICT`）、LINE本人確認（`customers.line_user_id` + `clinic_id` + `is_deleted = false`）、開始時刻・`p_channel = 'line'` 検証、`reservation_rewards` 発行を維持。
- **補強する処理**:
  - 同一トランザクション内で `public.resources`（`id = p_staff_id`, `clinic_id = p_clinic_id`, `type = 'staff'`, `is_active = true`, `is_bookable = true`, `is_deleted = false`）から `nomination_fee` を取得し、`public.menus`（`id = p_menu_id`, `clinic_id = p_clinic_id`, `is_active = true`, `is_public = true`, `is_deleted = false`）から `price` を取得する。
  - 未存在・`menu.price IS NULL`・負値・`p_is_staff_requested IS NULL` の場合は fail-closed で `STAFF_AVAILABILITY_CLAIM_CONFLICT` を送出する。
  - `v_staff_nomination_fee := case when p_is_staff_requested then coalesce(v_resource_nomination_fee, 0)::numeric(10,2) else 0::numeric(10,2) end`、`v_price := (v_menu_price + v_staff_nomination_fee)::numeric(10,2)` を算出し、`public.reservations` の `INSERT` に `staff_nomination_fee` と `price` を明示保存する（`actual_price` は指定せず `NULL`）。

---

## 4. 公開API Allowlist と UI 変更仕様（`Design.md` `EXTEND`）

### 4.1 `GET /api/public/resources`

- `PUBLIC_RESOURCE_COLUMNS` を `'id, name, type, max_concurrent, display_order, nomination_fee'` に最小拡張する。
- `clinic_id`・`email`・`phone`・`staff_code`・`working_hours`・`supported_menus`・`created_by` 等の非公開列は引き続き公開しない。

### 4.2 公開予約画面 `src/app/(public)/booking/[clinic_id]/page.tsx`

- **Mode**: `EXTEND`（`Design.md` Section C 準拠。既存Tailwindクラス・`Card` / `Button`・レイアウト構造をそのまま再利用し、グローバルCSS・共有コンポーネント既定値は一切変更しない）。
- **行動UXパターンとEthics Gate（`Design.md` §5 `P03 Transparent Defaults` / §6 / §8.5 / §11）**:
  - `staffSelection === 'optional'` の初期値は引き続き `指名なし`（`any`）とし、有料の担当者指名をプリセレクトしない。
  - Step 2（担当者選択）: 担当者の `nomination_fee > 0` の場合のみ、担当者カード（および空き枠通知ロック表示）に `指名料 +X,XXX円` を明示する。`nomination_fee === 0` の担当者には余分な表示を出さない。
  - Step 6（確認画面 `<dl>`）: 既存の定義リスト行と同一スタイルで `料金` 行を追加し、サーバーが保存する予定総額と一致する金額を表示する。
    - メニュー料金設定済み かつ `staffNominationFee === 0`: `{formatPrice(totalPrice)}`（例: `5,000円`、明示0円なら `0円`）。
    - メニュー料金設定済み かつ `staffNominationFee > 0`: `{formatPrice(totalPrice)}`（例: `6,500円`）＋ `内訳: メニュー 5,000円 + 指名料 1,500円`。
    - メニュー料金が `null`（未設定）の場合: `'料金未設定'` を表示し、`0円` や指名料のみの総額として誤表示しない（`staffNominationFee > 0` の場合は `指名料 +X,XXX円（メニュー料金未設定）` を補足表示）。

---

## 5. Open PR `#183`（`#151`）との非競合境界

- 着手時点（2026-12-01）で PR `#183`（通常・モバイル予約の料金計算共通化 `src/lib/reservations/pricing.ts`）は未統合（`OPEN`）。
- 本PRでは `#183` の差分を無断取り込みせず、また `#183` が変更するコードファイル（`src/lib/reservations/pricing.ts`、`src/app/api/reservations/route.ts`、`src/app/api/mobile-uiux/reservations/route.ts`、`src/app/api/reservations/schema.ts`）に一切触れない。
- 公開予約用のsnapshot算出関数（`buildPublicReservationPricingSnapshot`）は `src/lib/services/public-reservation-service.ts` 内に閉じて実装する。将来 `#183` 統合後に必要であれば共通helperへ寄せることは可能だが、本FIXは単独で完結する。

---

## 6. テスト・検証計画

1. **RED → GREEN 単体・Route・UIテスト（Jest）**:
   - `src/__tests__/lib/public-reservation-service.test.ts`: `verifyMenu`（未設定 `null` 価格拒否を含む）・`verifyResource`（`nomination_fee` 取得）・`createReservation`（指名なし `5000 / 0`、指名あり `6500 / 1500`、`actual_price` 未設定、異常価格拒否）。
   - `src/__tests__/api/public-reservations-route.test.ts`: 通常指名あり・通常指名なし（担当者に `nomination_fee` があっても `0`）・自動割当初回競合→別スタッフ再試行時の最終割当先snapshot保存・空き枠通知claim・LINE認証失敗時の既存web fallback＋Turnstile契約維持・顧客rollback維持。
   - `src/__tests__/api/public-resources-route.test.ts`: `nomination_fee` 返却と非公開列非露出。
   - `src/__tests__/components/public-booking-wizard.test.tsx`: Step 2 の指名料表示、Step 6 確認画面の総額・内訳表示（指名なし `5,000円` / 指名あり `6,500円` / 未設定時 `料金未設定`）。
2. **RED → GREEN 隔離実DB検証（pgTAP `supabase/tests/public_reservation_price_snapshot_test.sql`）**:
   - 空き枠通知claim（指名あり / 指名なし）・通常公開作成相当の `reservations` 行から `arrived` 遷移→`daily_report_items.fee`・`daily_reports.total_revenue`・`patient_visit_summary.total_revenue` の実数一致（`5000.00` / `6500.00`）。
   - 予約後の `menus.price`・`resources.nomination_fee` 変更に対する既存予約snapshotと来院後集計の不変性。
   - `status` / `notes` 更新時の価格不変性、`actual_price` 明示設定時の優先契約、同額fixtureでの `confirm_daily_report_item_pricing` 確定契約と `customers.total_revenue`（`completed` のみ）との指標境界。
   - 別clinicの `menu_id` / `staff_id` / `customer_id` 拒否、削除・非公開・inactive対象拒否、二重claim拒否、`anon` / `authenticated` の `EXECUTE` 拒否（`42501`）と `service_role` 許可。
3. **UI E2E（Playwright `src/__tests__/e2e-playwright/public-booking-price-snapshot.spec.ts`）**:
   - 公開予約画面で担当者指名時に確認画面の提示総額（メニュー価格＋指名料）が表示され、送信後にDBへ保存された `reservations.price`・`reservations.staff_nomination_fee`（および `actual_price IS NULL`）が提示額と一致することを検証。

---

## 7. 適用順・旧新互換性・安全停止 / Forward-Fix Runbook

### 7.1 本番適用順序とローリング互換性

1. **推奨順序**: **① DB migration 適用（人間承認後） → ② Next.js アプリケーションデプロイ**。
2. **旧新互換性**:
   - `public.create_staff_availability_reservation` の引数・戻り値型は不変のため、①適用直後〜②完了までの間も旧アプリからの空き枠通知claimはエラーなく動作し、先行して料金snapshot保存が有効になる。
   - 逆に万一②が先行した場合も、通常公開作成・自動割当再試行（`PublicReservationService`）および `GET /api/public/resources`・公開画面表示は既存カラム（`reservations.price`, `reservations.staff_nomination_fee`, `resources.nomination_fee`）のみを使うためスキーマエラーは起きない（空き枠通知claimのsnapshot保存のみ①適用時点で有効化される）。

### 7.2 戻し方（自動Rollback禁止と安全停止・Forward-Fix）

- 保存済みの `reservations.price`・`reservations.staff_nomination_fee` を削除・`NULL` 化・再計算して戻す操作は、会計・患者売上の整合性を破壊するため**禁止**する。
- `create_staff_availability_reservation` を旧定義（`price = NULL`）へ戻す単純revertも不整合を再発させるため、`supabase/rollbacks/20261202071815_public_reservation_price_snapshot_rollback.sql` は実行時に例外を送出して自動rollbackをブロックする。
- 万一、公開予約の料金算出に不具合が判明した場合の標準対処:
  1. **即時緩和（必要な院のみ）**: 管理画面または `clinic_settings`（`category = 'booking_calendar'`）の `allowOnlineBooking = false` によりオンライン予約受付を一時停止する（既存予約データは保全される）。
  2. **恒久対処**: 新規の append-only forward-fix migration およびアプリ修正PRをレビュー・検証の上で適用する。
