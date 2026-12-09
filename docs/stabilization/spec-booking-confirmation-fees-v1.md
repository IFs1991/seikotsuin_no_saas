# #202 初回確定と成果報酬の試算

予約のINSERT時に新規予約IDを追跡対象に登録する。作成時または変更時に初めてconfirmedになったとき、同じトランザクションでイベントを1件記録する。未確定の受付、取消後の再確定、同じ状態への更新はイベントを増やさない。導入前の予約を追跡対象へバックフィルしない。件数の照合はclinic_idとreservation_idで行う。

運用者の評価処理は予約のコミット後にイベントを読む。初回操作IDにはevent_idを使う。送客証跡がない予約とorganicは対象外。優先提案は500円を基準とし、適格契約なら免除する。月額は0円。仕訳・請求は発生しない。

初期ポリシーは `pilot-undecided-v1`。税区分、取消・no-show、新規・再来、試用・猶予・支払状態の扱い、契約の適用時点は事業承認待ちのため、優先提案は保留する。`fixture-v1` は隔離テストで判定を検証するための仮のルール。実運用での規則変更には新規migration・版・事業承認が必要。

| 確定後に確認できた証跡 | 試算結果 |
| --- | --- |
| 自然流入または送客帰属のない通常予約 | 対象外、0円 |
| 優先提案として記録されたが、受付時の同意を確認できない | 保留、金額未確定 |
| 合意済み優先提案、適用ポリシー未決 | 保留、金額未確定 |
| 合成ポリシーで優先提案が対象、OSまたはWorksに有効な免除証跡あり | 免除、0円 |
| 同じ合成ポリシーで両製品とも有効な非該当証跡あり | 候補、500円 |
| 有効な免除証跡がなく、一方以上の契約が不明 | 保留、金額未確定 |

`BookingContractAuthority.resolve` が店舗と基準時点を受け取り、権威ある側で検証した証跡IDを返す。Worksはorganization/location/connectionの検証済み対応が前提。OS・Worksそれぞれの証跡は店舗、外部店舗識別子、revision、契約状態、免除の判定、有効期間、観測時刻、規則版を保持する。外部照会が失敗した場合は不明として扱う。500円候補とするには両製品の有効な非該当証跡が必要。plan名やactive entitlementだけで免除・入金済みと判断しない。本番用Works契約照会と証跡取り込みは後続。

`evaluateBookingConfirmation` はサーバー側で未評価イベントを1件ずつ評価できる。`evaluate_booking_fee_v1` が初回確定イベントをロックして重複を排除する。初回操作には必ずその予約のevent_idを使う。訂正には直前の評価ID、新しいrequest ID、理由、証跡を渡す。過去の行は変更しない。応答を受け取れなかった操作は同じIDで再試行し、訂正順が競合した場合は最新の評価を読み直す。外部照会も評価も予約トランザクションから独立する。

停止時は評価の呼出を止め、rollback SQLで評価RPCの実行権を停止する。予約、帰属、確定イベント、証跡、未評価 backlog は保持する。再開前に初回イベント数・未評価数・訂正チェーンと合成ケースを照合する。

## 手動評価と再開

以下は承認済み環境で評価担当がpsqlの `clinic_id` 変数を対象店舗に設定して実行する。ロールバック時の実行権停止を手動評価にも適用するため、トランザクションの実行ロールを `service_role` に固定する。初期ポリシーで未評価の最大50件を試算する。失敗したバッチはロールバックされ、同じコマンドで再実行できる。

```sql
begin;
set local role service_role;
select public.evaluate_booking_fee_v1(e.clinic_id,e.reservation_id,e.event_id,'pilot-undecided-v1')
from public.booking_confirmation_events e
where e.clinic_id=:'clinic_id'::uuid and not exists (
  select 1 from public.booking_fee_evaluations v where v.clinic_id=e.clinic_id and v.reservation_id=e.reservation_id
)
order by e.first_confirmed_at,e.event_id limit 50;
commit;
```

停止中も確定イベントの記録は続く。次の読取クエリで、対象店舗のイベント数と未評価件数を停止前・再開前・再実行後に照合する。訂正が複数あっても、初回評価は予約ごとに1件として数える。

```sql
select count(*) as confirmed_events,
       count(*) filter (where initial.id is null) as pending_evaluations
from public.booking_confirmation_events as event
left join public.booking_fee_evaluations as initial
  on initial.clinic_id = event.clinic_id
 and initial.reservation_id = event.reservation_id
 and initial.supersedes_id is null
where event.clinic_id = :'clinic_id'::uuid;
```

訂正時は元の予約ID・clinic_idと最新の評価IDを読み、`p_supersedes` と `p_reason` を指定する。期限外・未来観測・対象店舗不一致・古いrevisionを免除根拠に使わない。論理削除、取消、no-showは初回イベントを保持し、優先提案の料金を保留する。収益・請求額の集計に試算台帳を使わない。

## 検証対象

安定化項目は DOD-08（テナント・RLS）、DOD-09（サーバー側の店舗境界）、DOD-11（Jest回帰）、DOD-12（生成型）に対応する。検証には隔離した店舗・予約・契約証跡を使用する。

- PostgreSQL 17 に74件のマイグレーションとseedを適用し、pgTAPの全28スイート・1,195項目が成功した。#202 専用は47項目。導入前の予約に後から確定操作をしてもイベントが発生しないことと、Supabase CLI 2.109.0の生成型との一致も確認した。[DB検証記録](evidence/booking-confirmation-fees-v1/isolated-pg17.txt)
- 評価RPCを停止した状態で #201 の優先提案経由の予約を確定した。対象店舗の未評価件数は0件から1件になり、復旧後の再試行で0件に戻った。同じ予約には確定イベント1件と保留の初回評価1件が残った。停止・再開時の14表の内容を照合した。
- 実際のTypeScript評価器から隔離PostgRESTへ同じ初回評価を4並列で送り、完了後に再送した。5回とも同じ評価IDを返し、確定イベント1件・初回評価1件だった。通常予約の判定は対象外の0円で、契約照会は0回。請求・通知関連の6表の件数は評価前後で一致した。[評価器の実測](evidence/booking-confirmation-fees-v1/evaluator-postgrest.json)
- 専用Jest 19件では、未決ルールと自然流入での外部照会抑止、店舗・契約提供元の照合、並列再送、ポリシー変更時に訂正が必要になることを検証した。既存の公開予約・管理予約・課金境界の回帰テスト81件も成功した。
