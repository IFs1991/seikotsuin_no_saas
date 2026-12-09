# #200 公開予約の作成と再送

予約の正本は `public.reservations`。受付画面は一操作につきランダムキーを作り、応答喪失時は同じ入力とキーを送る。予約番号を返す時点で顧客、予約、料金、受付状態、受領記録と通知キューが同じトランザクションに永続化される。外部配送は既存workerが担当する。

```mermaid
erDiagram
    clinics ||--o{ reservations : owns
    menus ||--o{ reservations : prices
    resources ||--o{ reservations : serves
    customers ||--o{ reservations : books
    reservations ||--o| public_booking_requests : replay
    reservations ||--o{ reservation_notifications : queues
    resources ||--o{ staff_shifts : covers
    resources ||--o{ blocks : excludes
```

## API と認可

- `POST /api/public/reservations` は従来の成功DTOとHTTP 201を維持する。`Idempotency-Key` は32–128文字の英数字・ハイフン・アンダースコア。旧クライアントは省略できるが、応答喪失後の照合には同じキーが必要。`option_ids` は公開メニューの有効な選択肢、`expected_price` は利用者が確認した合計金額。
- 同一店舗・同一主体・同一内容の成功再送は同じDTO。異なる内容は409、失効したLINE世代は401。フォームの電話や氏名は本人確認に使わない。専用の空席イベントは従来のLINE claim経路を利用する。
- サーバーが受付設定、課金制限、LINE本人性を確認。初回のWeb書込みには既存のTurnstileポリシーが適用される。DBにはドメイン分離したHMACを保存し、生の操作キーやIDトークンは保存しない。HMAC鍵は32バイト以上のサーバー専用値。再送期間中はその鍵を維持する。
- `GET /api/public/availability` はJSTの営業日・例外・受付間隔から候補を列挙し、指定した選択肢の所要時間を含めてRPCで候補を絞る。更新時には同じ候補RPCを用い、店舗単位のロック取得後に再判定する。
- スタッフの対応メニュー・勤務時間・確定した通常シフト・バッファ・予約・ブロックを評価する。複数店兼務、設備割当、同時容量が複数、資格要件、日別上限のある構成は公開受付対象外。これらは店舗間または資源間の占有を別途一意に表現する必要がある。
- 販売停止の繰り返しは、管理画面の `FREQ=WEEKLY;COUNT=n`（1〜52回）をJSTの同じ曜日・時刻に展開し、バッファを含む占有時間と照合する。最終回の終了時刻から予約できる。ほかの形式の有効な繰り返しは、開始時刻以降、その担当者の公開枠を閉じる。単発停止・対応する週次ルールへの変更、または無効化で再評価する。`blocks.resource_id` は必須で、判定は院・担当者単位で行う。
- 料金はサーバーの基本料金・選択肢・指名料の合計。`autoConfirm=true` のときに限り初期状態をconfirmedにする。価格や設定の変更は409で画面に戻す。

## 本番適用と復旧

統合順は #188 の [PR #204](https://github.com/IFs1991/seikotsuin_no_saas/pull/204) → #200。#204 の `20261202071815_public_reservation_price_snapshot.sql` が専用LINE申込時の料金保存を担当する。#200 は同じトランザクションで提示額を照合し、通常公開予約には顧客・予約・受領記録・通知の原子的な作成を追加する。単独差分の基点は #204 の `0f77de05`。#204 の統合時に内容または履歴が変わった場合は、統合後の main 上で #200 だけの差分と検証結果を再確認する。

画面変更は Design.md の EXTEND / P03。利用者が確認した指名料込みの総額を確認画面で一度表示し、価格が変わったら最新の提示額で再確認する。指名なしを既定とし、0円は有効な料金として扱う。対象は公開予約フォームと院の受付設定。監視には価格変更による409と予約完了数を使う。

1. 人間の承認後、対象のmigration履歴、列・複合FK・GiST制約、通知トリガー `reservation_notification_durable_enqueue` の関数と有効状態を照合する。#145・#186 の環境差が残る場合はリリースを保留する。
2. バックアップと復元手段を確認。フラグが未有効の間に追加migrationを適用する。RLS、ロール別EXECUTE、outboxの収容、隔離済み環境での競合と再送を検証する。
3. サーバー専用鍵 `PUBLIC_BOOKING_HMAC_SECRET` を全インスタンスに準備し、同じ鍵を使う新バージョンへの入替完了後、承認を得て `PUBLIC_BOOKING_ATOMIC_V1=true` にする。新バージョンで機能が無効の場合、操作キー付きの通常予約に503を返し、再送が旧経路で別の予約を作ることを防ぐ。409の内訳、ロックタイムアウト、通知キュー滞留を確認する。
4. 障害時は `PUBLIC_BOOKING_ATOMIC_V1=suspended` で新規受付を止める。通常公開予約は現在の受付権限と本人性を照合して成功済みの結果を再送する。専用LINE空き枠は顧客作成・申込処理の前に503を返す。全インスタンスの切替と処理中リクエストの完了後、対応するrollback SQLで通常作成と価格検証付きLINE申込の実行権を停止する。旧書込経路へ即時切替すると既存キーで二重作成し得る。
5. 受領記録・予約・顧客・outboxを保存したまま新規migrationで修正する。隔離環境で権限・再送・重複件数を確認してから承認下で再開する。

DoDは `docs/stabilization/DoD-v0.1.md` の予約整合性、認可・テナント分離、既存フロー回帰に対応。証跡は `supabase/tests/public_booking_atomic_*_test.sql` と `scripts/reservations/verify-public-booking-races.mjs`。

成立後に店舗が勤務を取り消したりブロックを追加したりすると、その変更は以降の空席と新規予約に反映される。成立済み予約と再送結果は保持され、日時変更が必要なら店舗が既存の患者対応手順で調整する。

専用LINE空き枠は、対象者・イベント・特典を既存claimで検証する。新料金経路 `claim_priced_staff_availability_v1` は、同じトランザクションで表示価格を検証して指名料と合計を保存する。専用claimの従来の受付状態と重複拒否を維持する。

## #204 上での単独検証（2026-12-10 JST）

PowerShell 7 で `& ./scripts/reservations/verify-public-booking-atomic.ps1` を実行。PostgreSQL 17.6、GoTrue、PostgREST の隔離環境で72件のmigrationとseedを適用し、全26 SQLスイートの1,105項目が成功した。#204の保存額・指名料の27項目を含む。並行リクエストの再送、通常受付・専用LINE申込の停止と再開、停止中の認可済み再送、5テーブルのデータ保持を実測した。固定CLI 2.109.0で生成した型とコミット対象の型が一致した。[実行結果と適用前後のカタログ](evidence/public-booking-atomic-v1/isolated-pg17.txt)

統合前の実装では、専用LINE受付停止時に503を期待するテストで201を返した。初回INSERTの料金保存、負のメニュー価格、繰り返しブロック、第2週の空席への書込み、認証トークンを消費した後の画面再送にも回帰テストを追加した。現行DoDの対象は DOD-04（スキーマ差分）、DOD-08（院境界・RLS）、DOD-10（ビルド）、DOD-11（Jest）、DOD-12（生成型）。

## #204 統合前の隔離受入記録

以下は #204 との統合前の記録。main `d52419e3` からローカル作業を分離し、2026-12-07 に PostgreSQL 17.6 / PostgREST 14.17 の隔離クラスタに全migrationを順に適用して合成データで確認した。

|検証|結果|
|---|---|
|公開RPC・receiptのRLSと権限|PASS、11項目|
|原子作成・再送・価格・状態・テナント越境|PASS、24項目|
|既存LINE claimと特典、価格変更・指名料保存|PASS、32項目。新規価格テストでREDを確認後に再実行|
|日報・顧客統計・通知永続化|PASS、85・83・31項目|
|実PostgRESTでの同枠・同一キー・指名なしの並行要求、シフト・ブロックの順序|PASS、合成データの予約数・顧客数・outbox数を照合|
|公開予約API・本人照会・空席・予約画面のJest|PASS、5スイート56件|
|DB系・セキュリティ系の独立読み取りレビュー|PASS、各系統の初回指摘を修正後に再レビュー。DB実行は実装担当が別途実施|
|本番E2E・外部配送・共有環境のカタログ一致|NOT_RUN|
