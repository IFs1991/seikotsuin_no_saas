# `main` ブランチ保護・必須CIゲート設定仕様および運用手順（#187）

## 1. 文書情報・状態分離（#187 / 親 #185）

- 対象Issue: [#187](https://github.com/IFs1991/seikotsuin_no_saas/issues/187)（親: [#185](https://github.com/IFs1991/seikotsuin_no_saas/issues/185)）
- Change risk: **High（repository保護設定）**（本PRの差分自体は docs 1ファイルのみ）
- 関連基準: [Change DoD v1.0](../quality/change-dod-v1.0.md)、[Commercial Release Qualification](../releases/commercial-release-qualification-v1.0.md)（`COMM-OPS-006`）
- 本番DB・Auth設定と同様、**GitHub branch protection / ruleset の変更には `AGENTS.md` に基づく明示的な人間承認が必須**。本文書の存在やCI成功そのものは、保護設定が有効である証拠にはならない。
- **Issue自動クローズ防止**: 準備PR（`PREPARED`）には `Refs #187` を使い（`Closes #187` / `Fixes #187` 禁止）、`SETTINGS_APPLIED` および `ENFORCEMENT_VERIFIED` が完了するまで `#187` をcloseしない。

| 管理段階                   | 現在の状態 | 根拠・完了条件                                                                                                                                          |
| -------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`PREPARED`**             | `PASS`     | 2026-12-01の実在check/提供元/collaborator/保護状態のread-only照合、1人運用をlockoutしない設定JSON・適用/読み戻し/検証/緊急復旧手順、独立レビュー2件PASS |
| **`SETTINGS_APPLIED`**     | `NOT_RUN`  | 人間承認待ち（および owner の `administration: write` 権限での適用待ち）。2026-12-01 16:45 UTC 時点で `protected=false`・`rulesets=[]` を確認           |
| **`ENFORCEMENT_VERIFIED`** | `NOT_RUN`  | `SETTINGS_APPLIED` 後に §5.3 のGET読み戻しおよび §6 の安全な確認用PRで `pending` / `missing` / `failed` 時のmerge拒否を確認して記録する                 |

---

## 2. 2026-12-01 Read-Only 現状観測

観測日時: **2026-12-01 16:43:23–16:45:36 UTC（2026-12-02 01:43–01:45 JST）**、基準 `main`: `d52419e35a682feaf9b07dc29690c70a7e9ce68d`。

### 2.1 リポジトリ・保護状態・レビュアー体制の実測値

| 確認対象                         | Read-only 取得元                                                                         | 観測結果                                                                                                                    | 設定設計への含意                                                                                                                                                                                                                                                                                           |
| -------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| リポジトリ種別・可視性           | `GET /repos/IFs1991/seikotsuin_no_saas`                                                  | `owner.login="IFs1991"`, `owner.type="User"`, `visibility="public"` (`private=false`), `default_branch="main"`              | Public個人リポジトリのため、追加課金なしでClassic Branch Protection・Rulesets双方が利用可能。ただし `owner.type="User"` のため Organization専用項目（`restrictions` オブジェクト、`dismissal_restrictions` 等）を送ると `HTTP 422` になる（将来 `private` へ変更する場合はGitHub Pro以上が必要）。         |
| `main` 保護状態                  | `GET /repos/IFs1991/seikotsuin_no_saas/branches/main` および `/branches/main/protection` | `protected=false`、`/protection` は `HTTP 404 Not Found`（`X-Accepted-Github-Permissions: administration=read` で直接確認） | 現在、失敗・実行中checkがあっても `main` へのマージや直接pushがGitHub側で拒否されない。                                                                                                                                                                                                                    |
| Repository Rulesets              | `GET /repos/IFs1991/seikotsuin_no_saas/rulesets`                                         | `HTTP 200 OK`、`[]`（0件）                                                                                                  | 既存のruleset競合なし。                                                                                                                                                                                                                                                                                    |
| 実在するCollaborators / PR作成者 | `GET /repos/IFs1991/seikotsuin_no_saas/collaborators`・直近PR `#165`〜`#197`             | Collaboratorは **`IFs1991`（`admin`）1名のみ**。直近の全PR作成者も `IFs1991`、GitHub上の人間reviewは `[]`                   | GitHubはPR作成者自身による自己Approveを `HTTP 422 ("Review Can not approve your own pull request")` で拒否する。1人運用中に `required_approving_review_count >= 1` と `enforce_admins = true` を同時設定すると全PRがマージ不能（lockout）になる。AIのread-onlyレビュー記録はGitHubの人間approvalではない。 |

### 2.2 `main` および代表PRで実測した Check-Run / Commit Status 一覧

照合対象:

- `main@d52419e35a682feaf9b07dc29690c70a7e9ce68d`（push [CI run 45741044417](https://github.com/IFs1991/seikotsuin_no_saas/actions/runs/45741044417)）
- 代表docs PR [#197](https://github.com/IFs1991/seikotsuin_no_saas/pull/197)（head `fa19752423d222f6ceb11ab4b3a228f1d3a4816b`、pull_request [CI run 46645470551](https://github.com/IFs1991/seikotsuin_no_saas/actions/runs/46645470551)）
- 代表runtime PR [#183](https://github.com/IFs1991/seikotsuin_no_saas/pull/183)（head `4de65864bfc700c7ddae3df5588e9d3c2d5b39bb`）

#### A. Required Status Checks に設定する8件（すべて必須）

すべて [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)（`name: CI`）で定義され、`push: [main]` および `pull_request: [main]` で `paths` フィルタなし・Draft/Ready不問で毎回起動する。提供元アプリはすべて **GitHub Actions（`app_id: 15368`, `app_slug: "github-actions"`）** で一致している。

| #   | 正確な Check-Run 名（`context`）      | `ci.yml` job ID     | `needs` 依存                   | 提供元 `app_id`          | 役割・常時pending回避の確認                                                                                                                    |
| --- | ------------------------------------- | ------------------- | ------------------------------ | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `Quality Checks`                      | `quality`           | なし                           | `15368` (GitHub Actions) | `lint:ci`・`type-check`・commercial lint/type-check・法務/route/source/mobile資産drift・`scan:secrets`。条件分岐なしで常に実行。               |
| 2   | `Build`                               | `build`             | `[quality]`                    | `15368` (GitHub Actions) | 本番 `next build`・CSPブラウザ検証・法務Production保留検証（Ubuntu 24.04）。`quality` 成功時は常に実行。                                       |
| 3   | `Supabase Types Contract`             | `supabase-contract` | `[quality]`                    | `15368` (GitHub Actions) | `src/types/supabase.ts` 先頭行破損検査（移行互換用補助check。schema/type driftの正本は `Database Contract`。将来廃止時は §7.3 の順序を守る）。 |
| 4   | `Database Contract`                   | `database-contract` | `[quality]`                    | `15368` (GitHub Actions) | 固定CLI検証・migration履歴不変検査・ゼロからのreplay/seed・pgTAP・競合/Auth実DB検証・生成型全体diff。                                          |
| 5   | `Fixture Preflight (Static)`          | `fixture-preflight` | `[quality]`                    | `15368` (GitHub Actions) | E2E fixtureのUUID/email静的整合検査。                                                                                                          |
| 6   | `Full Jest Regression`                | `full-regression`   | `[quality]`                    | `15368` (GitHub Actions) | 非E2E全Jestスイート回帰（意図的RED契約スイート除外）。                                                                                         |
| 7   | `Security Tests`                      | `test-security`     | `[quality]`                    | `15368` (GitHub Actions) | セキュリティ・セッション管理（`security` / `session-management`）回帰テスト。                                                                  |
| 8   | `App E2E (Local Supabase + Chromium)` | `app-e2e`           | `[quality, database-contract]` | `15368` (GitHub Actions) | ローカルSupabase起動・fixture検証・Chromium業務/境界E2Eスモーク（Ubuntu 24.04）。                                                              |

> **上流失敗時の挙動**: `Quality Checks`（または `Database Contract`）が `failure` になると後続jobは `conclusion="skipped"` になるが、どちらも required check であるため `failure` / `skipped` の両面でマージは確実にブロックされる。正常時に `skipped` のまま残る条件付きjobは8件中に存在しない。

#### B. Required Status Checks に含めない Check / Status（除外理由）

| 観測された名前                       | 種別・提供元                               | 定義元                                                                                                    | `main` / PRでの実測状態                                                          | Requiredから除外する理由                                                                                                                                                                                                                                       |
| ------------------------------------ | ------------------------------------------ | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `review`                             | Check-run (`app_id: 15368`)                | [`.github/workflows/claude-review.yml`](../../.github/workflows/claude-review.yml) (`Claude Code Review`) | 非Draft PRで常時 `failure`（PR `#197`・`#183`）、Draft PRでは `skipped`          | Anthropic認証情報が未設定のため失敗している上、`types: [opened, synchronize, reopened]`（`ready_for_review` なし）かつ `draft == false` 条件のためDraft→Ready切替だけでは `skipped` のまま残る。認証・課金判断・トリガ見直しと成功確認が終わるまで追加しない。 |
| `claude`                             | Check-run (`app_id: 15368`)                | [`.github/workflows/claude.yml`](../../.github/workflows/claude.yml) (`Claude Code`)                      | `issue_comment` 等でのみ起動し `@claude` なしでは `skipped`；PR commitでは未起動 | `pull_request` イベントで走らないため、Requiredに入れると全PRで永久に `Expected — Waiting for status to be reported` となりデッドロックする。                                                                                                                  |
| `Vercel` / `Vercel Preview Comments` | Commit status / Check-run (`app_id: 8329`) | Vercel GitHub連携・[`vercel.json`](../../vercel.json)                                                     | 通常は `success`（`vercel.json` の `git.deploymentEnabled` で一部ブランチ無効）  | 外部Preview基盤の一時障害や配備抑止ブランチで緊急修正PRまで詰まるためRequiredに含めない。ビルド・CSP・法務保留は `Build`（`15368`）で検証済み。                                                                                                                |

---

## 3. 確定した `main` 保護設定仕様

Classic Branch Protection（`PUT /repos/IFs1991/seikotsuin_no_saas/branches/main/protection`）を正本とする。これにより `GET /branches/main` の `protected` が直接 `true` になり、`checks[].app_id = 15368` で **GitHub Actions 以外の提供元による同名status偽装を拒否**できる。

### 3.1 各保護ルールの設定値と根拠

1. **対象ブランチ**: `main`
2. **PR必須（直接 `git push origin main` の禁止）**:
   - `required_pull_request_reviews` オブジェクトを有効化することで、`main` への変更をPull Request経由のみに制限する。
3. **承認数・更新時失効・1人運用ロックアウト防止**:
   - **`required_approving_review_count: 0`（現行1人運用時）**: Collaboratorが `IFs1991` 1名のみである現状において、`enforce_admins: true` を維持したまま自己Approve不可によるデッドロックを防ぐ設定。`enforce_admins: false` にして `required_approving_review_count: 1` を置く案は、管理者が失敗CIや直接pushまで常時バイパスできてしまうため採用しない。
   - **`dismiss_stale_reviews: true`**: PRブランチへ新規commitがpushされた際、既存のApproveを自動失効させる（2人目以降のreviewer参加時もそのまま機能する）。
   - **`require_code_owner_reviews: false` / `require_last_push_approval: false`**: `CODEOWNERS` 未運用かつ1人運用でのデッドロック防止のため `false`。
   - **2名以上体制への移行条件と出荷ゲートとの関係**: `GET /repos/IFs1991/seikotsuin_no_saas/collaborators` で書き込み権限以上を持つ人間レビュアーが2名以上になった時点で、`required_approving_review_count` を `1` に引き上げる。それまでの間、AIサブエージェントによる独立read-onlyレビュー2件は [Change DoD v1.0](../quality/change-dod-v1.0.md) のPR証跡として継続するが、[Commercial Release Qualification](../releases/commercial-release-qualification-v1.0.md) `COMM-OPS-006` の「GitHub上の人間review必須」を `0` 承認で達成扱いにはしない。
4. **必須ステータスチェックと提供元固定**:
   - `required_status_checks.strict: true`（マージ前に最新 `main` との統合・最新baseに対するチェック成功を必須化）。
   - `required_status_checks.checks`: §2.2 A の8件すべてを `"app_id": 15368`（GitHub Actions）付きで指定する。
5. **未解決Conversationの解消必須**:
   - `required_conversation_resolution: true`（PR上の未解決レビューコメントスレッドがある間はマージ不可）。
6. **破壊的Git操作の禁止とBypass原則禁止**:
   - `enforce_admins: true`（管理者 `IFs1991` を含め上記保護のバイパスを禁止。未承認のbypass主体は一切追加しない）。
   - `allow_force_pushes: false`（`main` への force-push 禁止）。
   - `allow_deletions: false`（`main` ブランチの削除禁止）。
   - `restrictions: null`（個人所有リポジトリ `owner.type="User"` の必須指定）、`required_linear_history: false`（既存のsquash / merge commit運用を維持）、`block_creations: false`、`lock_branch: false`、`allow_fork_syncing: false`。

### 3.2 適用用リクエストJSON（正本ペイロード）

> **APIスキーマ上の注意**: GitHub REST API `PUT /repos/{owner}/{repo}/branches/{branch}/protection` では、非推奨の `contexts` と `checks` を同時指定すると `HTTP 422 (More than one subschema in "oneOf" matched)` となるため、リクエストには **`checks` のみ**を指定する（GET読み戻し時にはGitHub側で `checks` と `contexts` の両方が返る）。また個人リポジトリのため `dismissal_restrictions`・`bypass_pull_request_allowances` は含めない。

```json
{
  "required_status_checks": {
    "strict": true,
    "checks": [
      { "context": "Quality Checks", "app_id": 15368 },
      { "context": "Build", "app_id": 15368 },
      { "context": "Supabase Types Contract", "app_id": 15368 },
      { "context": "Database Contract", "app_id": 15368 },
      { "context": "Fixture Preflight (Static)", "app_id": 15368 },
      { "context": "Full Jest Regression", "app_id": 15368 },
      { "context": "Security Tests", "app_id": 15368 },
      { "context": "App E2E (Local Supabase + Chromium)", "app_id": 15368 }
    ]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "dismiss_stale_reviews": true,
    "require_code_owner_reviews": false,
    "required_approving_review_count": 0,
    "require_last_push_approval": false
  },
  "restrictions": null,
  "required_linear_history": false,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "block_creations": false,
  "required_conversation_resolution": true,
  "lock_branch": false,
  "allow_fork_syncing": false
}
```

---

## 4. 設定変更の影響範囲

- **既存Open PR（`#183`, `#184`, `#197` 等）への影響**:
  - `strict: true` により、`main` 先頭より古いbaseを持つPRは `mergeStateStatus = "BEHIND"` となり、`main` の最新commitを取り込んで8必須checkが再度 `success` になるまでマージできなくなる（`1 Issue = 1 PR` で1本ずつ統合・再検証する運用と整合）。
  - `Claude Code Review`（`review`）が `failure` でも Required 対象外のため、8必須checkが `success` かつ未解決conversationが0件で最新 `main` と同期していればマージ可能である。
- **ローカル・CIからの直接Push拒否**:
  - `git push origin main` は管理者 `IFs1991` を含め `GH006: Protected branch update failed` で拒否される。すべての変更は作業ブランチ→PR→8必須check成功→マージの経路を通る。

---

## 5. 設定適用・GET読み戻し手順（PowerShell・人間承認後のみ実施）

### 5.1 適用前のRead-only再確認

既に同等の保護が適用済みであれば再変更せず、読み戻し結果のみを記録する。

```powershell
$repo = 'IFs1991/seikotsuin_no_saas'
gh api "repos/$repo/branches/main" --jq '{name, protected, sha: .commit.sha}'
gh api "repos/$repo/rulesets"
gh api "repos/$repo/collaborators" --jq '.[] | {login, role_name}'
gh api --paginate "repos/$repo/commits/main/check-runs?per_page=100" --jq '.check_runs[] | {name, status, conclusion, app_id: .app.id}'
```

### 5.2 設定の適用（Owner承認・`Administration: write` 権限必須）

```powershell
$ErrorActionPreference = 'Stop'
$repo = 'IFs1991/seikotsuin_no_saas'
$payloadPath = Join-Path ([System.IO.Path]::GetTempPath()) 'main-branch-protection-187.json'

$payload = @'
{
  "required_status_checks": {
    "strict": true,
    "checks": [
      { "context": "Quality Checks", "app_id": 15368 },
      { "context": "Build", "app_id": 15368 },
      { "context": "Supabase Types Contract", "app_id": 15368 },
      { "context": "Database Contract", "app_id": 15368 },
      { "context": "Fixture Preflight (Static)", "app_id": 15368 },
      { "context": "Full Jest Regression", "app_id": 15368 },
      { "context": "Security Tests", "app_id": 15368 },
      { "context": "App E2E (Local Supabase + Chromium)", "app_id": 15368 }
    ]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "dismiss_stale_reviews": true,
    "require_code_owner_reviews": false,
    "required_approving_review_count": 0,
    "require_last_push_approval": false
  },
  "restrictions": null,
  "required_linear_history": false,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "block_creations": false,
  "required_conversation_resolution": true,
  "lock_branch": false,
  "allow_fork_syncing": false
}
'@

try {
  [System.IO.File]::WriteAllText($payloadPath, $payload, [System.Text.UTF8Encoding]::new($false))
  gh api -X PUT "repos/$repo/branches/main/protection" `
    -H 'Accept: application/vnd.github+json' `
    -H 'X-GitHub-Api-Version: 2022-11-28' `
    --input $payloadPath | Out-Null
  if ($LASTEXITCODE -ne 0) {
    throw "FAIL: gh api PUT branches/main/protection failed with exit code $LASTEXITCODE"
  }
} finally {
  Remove-Item -LiteralPath $payloadPath -ErrorAction SilentlyContinue
}
```

### 5.3 適用直後の GET 読み戻し検証（`SETTINGS_APPLIED` 証跡採取）

Windows PowerShell 5.1 の標準出力エンコーディング（CP932）で日本語コミット本文の `ConvertFrom-Json` 破損を起こさないよう、`branches/main` は `--jq` でASCIIフィールドのみ射影し、§3.2 正本ペイロードの全項目および大文字小文字一致（`-cnotcontains`）を検査する。

```powershell
$ErrorActionPreference = 'Stop'
$repo = 'IFs1991/seikotsuin_no_saas'

$branchJson = gh api "repos/$repo/branches/main" --jq '{name, protected, sha: .commit.sha}'
if ($LASTEXITCODE -ne 0) { throw "FAIL: gh api branches/main failed ($LASTEXITCODE)" }
$branch = $branchJson | ConvertFrom-Json

$protJson = gh api "repos/$repo/branches/main/protection"
if ($LASTEXITCODE -ne 0) { throw "FAIL: gh api branches/main/protection failed ($LASTEXITCODE)" }
$prot = $protJson | ConvertFrom-Json

$expectedChecks = @(
  'Quality Checks',
  'Build',
  'Supabase Types Contract',
  'Database Contract',
  'Fixture Preflight (Static)',
  'Full Jest Regression',
  'Security Tests',
  'App E2E (Local Supabase + Chromium)'
)
if ($null -eq $prot.required_status_checks -or $null -eq $prot.required_status_checks.checks) {
  throw 'FAIL: required_status_checks.checks is null'
}
$actualChecks = @($prot.required_status_checks.checks | ForEach-Object { "$($_.context):$($_.app_id)" })

if (-not $branch.protected) { throw 'FAIL: branches/main.protected is false' }
if (-not $prot.enforce_admins.enabled) { throw 'FAIL: enforce_admins is false' }
if (-not $prot.required_status_checks.strict) { throw 'FAIL: strict status checks is false' }
if ($actualChecks.Count -ne 8) { throw "FAIL: expected 8 checks, got $($actualChecks.Count)" }
foreach ($c in $expectedChecks) {
  if ($actualChecks -cnotcontains "${c}:15368") { throw "FAIL: missing required check ${c}:15368" }
}
if ($null -eq $prot.required_pull_request_reviews) {
  throw 'FAIL: required_pull_request_reviews is null'
}
if ($prot.required_pull_request_reviews.required_approving_review_count -ne 0) {
  throw 'FAIL: unexpected required_approving_review_count'
}
if (-not $prot.required_pull_request_reviews.dismiss_stale_reviews) {
  throw 'FAIL: dismiss_stale_reviews is false'
}
if ($prot.required_pull_request_reviews.require_code_owner_reviews) {
  throw 'FAIL: require_code_owner_reviews is true'
}
if ($prot.required_pull_request_reviews.require_last_push_approval) {
  throw 'FAIL: require_last_push_approval is true'
}
if ($null -ne $prot.required_pull_request_reviews.bypass_pull_request_allowances) {
  throw 'FAIL: unexpected bypass_pull_request_allowances'
}
if ($null -ne $prot.restrictions) { throw 'FAIL: restrictions must be null' }
if ($prot.required_linear_history.enabled) { throw 'FAIL: required_linear_history is true' }
if ($prot.allow_force_pushes.enabled) { throw 'FAIL: allow_force_pushes is true' }
if ($prot.allow_deletions.enabled) { throw 'FAIL: allow_deletions is true' }
if ($prot.block_creations.enabled) { throw 'FAIL: block_creations is true' }
if (-not $prot.required_conversation_resolution.enabled) {
  throw 'FAIL: required_conversation_resolution is false'
}
if ($prot.lock_branch.enabled) { throw 'FAIL: lock_branch is true' }
if ($prot.allow_fork_syncing.enabled) { throw 'FAIL: allow_fork_syncing is true' }

[pscustomobject]@{
  VerifiedAtUtc       = (Get-Date).ToUniversalTime().ToString('o')
  Protected           = $branch.protected
  EnforceAdmins       = $prot.enforce_admins.enabled
  StrictBase          = $prot.required_status_checks.strict
  ChecksCount         = $actualChecks.Count
  ApprovalCount       = $prot.required_pull_request_reviews.required_approving_review_count
  DismissStale        = $prot.required_pull_request_reviews.dismiss_stale_reviews
  CodeOwnerReviews    = $prot.required_pull_request_reviews.require_code_owner_reviews
  LastPushApproval    = $prot.required_pull_request_reviews.require_last_push_approval
  RestrictionsIsNull  = ($null -eq $prot.restrictions)
  LinearHistory       = $prot.required_linear_history.enabled
  ForcePushes         = $prot.allow_force_pushes.enabled
  Deletions           = $prot.allow_deletions.enabled
  BlockCreations      = $prot.block_creations.enabled
  ResolveThreads      = $prot.required_conversation_resolution.enabled
  LockBranch          = $prot.lock_branch.enabled
  AllowForkSyncing    = $prot.allow_fork_syncing.enabled
}
```

---

## 6. 安全な強制力検証手順（`ENFORCEMENT_VERIFIED` — `main` 汚染・マージなし）

`main` への失敗コード投入や不要なマージを行わず、検証専用の一時PRの `mergeStateStatus`・`viewerCanMergeAsAdmin`・`viewerPermission` をRead-only GraphQLで観測した後にクローズ・ブランチ削除する。

> **重要（Draft PR・非同期mergeable計算の注意点）**:
>
> - GraphQL `MergeStateStatus`（`DIRTY | UNKNOWN | BLOCKED | BEHIND | UNSTABLE | HAS_HOOKS | CLEAN`）において、保護済みブランチ上の Draft PR（`isDraft=true`）はチェック成否と無関係に Draft 状態自体で `mergeStateStatus="BLOCKED"` となる上、[`.github/workflows/claude-review.yml`](../../.github/workflows/claude-review.yml) は `draft == false` でのみ走るためチェック起因の拒否・許可を切り分けられない。必ず **`[DO NOT MERGE]` を明記した非Draft（Ready for review, `isDraft=false`）の一時PR**を使い、確認後ただちに `gh pr close --delete-branch` で閉じること。
> - PR作成や `git push` 直後の数秒間はGitHub側で競合計算中のため `mergeable="UNKNOWN", mergeStateStatus="UNKNOWN"` が返ることがある。数秒待って `mergeable="MERGEABLE"` になった状態で判定する。またマージ済みPR（`state="MERGED"`）も `UNKNOWN` になるため、必ず `state="OPEN"` のPRを対象にする。

```powershell
# 1) Pending / Missing check での merge 不可確認:
# 最新 origin/main から docs コメント1行等の無害な一時ブランチを作成して Ready PR ([DO NOT MERGE]) を開き、
# mergeable="MERGEABLE" かつ CI 8ジョブが queued / in_progress (pending) の間に GraphQL を実行する。
$repo = 'IFs1991/seikotsuin_no_saas'
$prNumber = <確認用PR番号>

gh api graphql -F owner='IFs1991' -F name='seikotsuin_no_saas' -F number=$prNumber -f query='
  query($owner: String!, $name: String!, $number: Int!) {
    viewer {
      login
    }
    repository(owner: $owner, name: $name) {
      viewerPermission
      pullRequest(number: $number) {
        number
        state
        isDraft
        mergeable
        mergeStateStatus
        viewerCanMergeAsAdmin
      }
    }
  }'
# 期待値（CI完了前 pending/missing 時）:
# viewerPermission="ADMIN", state="OPEN", isDraft=false, mergeable="MERGEABLE",
# mergeStateStatus="BLOCKED", viewerCanMergeAsAdmin=false

# 2) 正常系（8必須checkすべて success、非必須 Claude Code Review のみ failure）の確認:
# 上記の一時 Ready PR（または最新 main 同期済みの他 Open Ready PR）で 8必須check がすべて success になった後、
# 同じ GraphQL クエリを実行し、mergeStateStatus が "BLOCKED" ではないこと
# （"CLEAN" または非必須check失敗を示す "UNSTABLE" となりマージ可能状態であること）を確認する（※マージはしない）。

# 3) Failed (+ 後続 Skipped) check での merge 不可確認:
# 同じ一時ブランチの既存 src/**/*.ts ファイル（例: src/lib/api-error-message.ts 末尾）に `debugger;` を1行追加してpushし
# （eslint `no-debugger: error` で確実に失敗させる。未使用変数や src/ 外の一時ファイルでは lint:ci が失敗しない点に注意）、
# Quality Checks が failure（後続7ジョブが skipped）かつ mergeable="MERGEABLE" になった後に同じ GraphQL クエリを実行する。
# 期待値（CI失敗時）:
# viewerPermission="ADMIN", state="OPEN", isDraft=false, mergeable="MERGEABLE",
# mergeStateStatus="BLOCKED", viewerCanMergeAsAdmin=false

# 4) 検証用一時PRの即時クローズ・リモートブランチ削除（マージ絶対禁止）
gh pr close $prNumber -R $repo --comment 'Verified main branch protection enforcement (#187); closing disposable test PR without merge.' --delete-branch
```

記録すべき証跡項目: 実行日時（UTC/JST）、実行者（`viewer.login`・`viewerPermission="ADMIN"`）、§5.3 読み戻し結果、確認用PR番号と各段階のhead SHA、`pending` 時および `failed` 時の `mergeStateStatus="BLOCKED"`・`viewerCanMergeAsAdmin=false`、8必須check `success` 時（`state="OPEN"`）の非 `BLOCKED` 状態、確認用PRのクローズ確認。

---

## 7. 緊急復旧方法・設定変更ガバナンス

### 7.1 GitHub Actions 大規模障害時の緊急Hotfix手順（P0障害限定）

GitHub Actions 基盤障害や外部レジストリ全面停止により8必須checkが完了せず、本番P0障害の緊急修正PRを取り込む必要がある場合:

1. **原則**: 保護ルール全体の削除（`DELETE .../protection`）や無記録での恒久緩和は行わない。必ず [インシデント記録テンプレート](../operations/INCIDENT_RECORD_TEMPLATE.md) を起票し、owner の明示承認・対象PR番号・一時解除時刻・再有効化時刻・読み戻し結果を記録する。
2. **最小限の一時緩和（管理者バイパスのみ一時解放・`try/finally` で即時復元）**:
   - `enforce_admins: true` が有効でも、リポジトリ owner（`IFs1991`）の `Administration: write` 設定変更権限自体は失われない。
   - 対象PRでローカル検証および独立レビューを完了させた上で、以下の `try/finally` ブロックにより `enforce_admins` のみを一時解除し、対象PR 1件だけを `gh pr merge --admin` でマージ後（直接 `git push origin main` は禁止）、**例外発生時を含め直ちに再有効化と `{enabled: true}` の読み戻し確認を行う**:

   ```powershell
   $ErrorActionPreference = 'Stop'
   $repo = 'IFs1991/seikotsuin_no_saas'
   $emergencyPrNumber = <承認された緊急PR番号>

   try {
     # 緊急時のみ（owner承認後）: 管理者強制を一時解除
     gh api -X DELETE "repos/$repo/branches/main/protection/enforce_admins" -H 'X-GitHub-Api-Version: 2022-11-28' | Out-Null
     if ($LASTEXITCODE -ne 0) { throw "FAIL: DELETE enforce_admins failed ($LASTEXITCODE)" }

     # 承認された緊急PR 1件のみを PR 経由でマージ（直接 git push origin main は禁止）
     gh pr merge $emergencyPrNumber -R $repo --admin --merge
     if ($LASTEXITCODE -ne 0) { throw "FAIL: emergency PR merge failed ($LASTEXITCODE)" }
   } finally {
     # 直ちに管理者強制を再有効化し、enabled=true を読み戻す
     gh api -X POST "repos/$repo/branches/main/protection/enforce_admins" -H 'X-GitHub-Api-Version: 2022-11-28' | Out-Null
     gh api "repos/$repo/branches/main/protection/enforce_admins" --jq '{enabled}'
   }
   ```

### 7.2 設定誤適用時の復旧

適用直後の §5.3 読み戻しや §6 検証で意図しないロックアウト・check名不一致が見つかった場合は、owner 権限で §5.2 の正本ペイロードを再PUTして修正する。万一全面切り戻しが必要な緊急時のみ、owner承認のもと `gh api -X DELETE repos/IFs1991/seikotsuin_no_saas/branches/main/protection` で適用前の未保護状態へ戻し、原因修正後に再承認を得て適用する。

### 7.3 将来 Check 名を変更・廃止する際の厳守順序（常時Pending防止）

`Supabase Types Contract` の廃止や `.github/workflows/ci.yml` の `name:` 変更を行う場合は、**必ず ①owner承認のもと先に branch protection の `checks` 配列から旧check名を除外（または新旧移行）→ ②その後に `ci.yml` 変更PRをマージ** の順序を守る。逆に先に `ci.yml` からジョブを消すと、GitHubが旧check名の報告を待ち続けて全PRが永久に `BLOCKED` になる。

---

## 8. 2026-09-06 初回提案時の記録（歴史的経緯）

- 2026-09-06 JST 時点でも `branches/main` は `protected=false`、`rulesets` は `[]` であった。
- Post-Core100 の PR `#117` / `#118` / `#119` / `#120` / `#121`（および [CI 33996399702](https://github.com/IFs1991/seikotsuin_no_saas/actions/runs/33996399702)・[CI 34003531144](https://github.com/IFs1991/seikotsuin_no_saas/actions/runs/34003531144)）で同じ8 check名が成功し、各PRで独立read-only監査2名がPASSした記録は [Post-Core100修正結果](post-core100-remediation-result.md) を参照。
- 当時の暫定記述では「承認1名以上」を一般推奨として挙げていたが、2026-12-01 の `#187` 実態照合（§2.1）により Collaborator が `IFs1991` 1名のみであることを確認したため、1人運用ロックアウトと管理者バイパス常態化の双方を防ぐ §3 の具体的設定へ改定した。
