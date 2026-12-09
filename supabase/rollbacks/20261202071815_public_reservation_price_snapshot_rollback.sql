-- Spec: docs/stabilization/spec-public-reservation-price-snapshot-v0.1.md (§7)
-- 旧 create_staff_availability_reservation（price=NULL・staff_nomination_fee=0既定）へ戻すと、
-- 来院時の患者別売上（patient_visit_summary）と日報明細（daily_report_items）の金額不一致を再発させ、
-- 保存済みsnapshotの削除・再計算は会計整合性を破壊するため自動rollbackを禁止する。
-- 問題時は allowOnlineBooking=false による一時受付停止、または reviewed forward-fix migration で対処する。
begin;
do $$ begin
  raise exception 'OS-188 rollback blocked: do not revert create_staff_availability_reservation to NULL-price writes or rewrite saved snapshots; use online booking disablement or a reviewed forward fix';
end $$;
rollback;
