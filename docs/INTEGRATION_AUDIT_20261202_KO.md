# 농토리 통합·아키텍처 개발일지 — 2026-12-02

기록 시각(KST): 2026-12-02T09:47:48.543409+09:00. 이 문서는 실제 실행 기록이며 Notion 게시 대체 완료가 아니다.

## 작업 배경

N-A 기술·통합 책임으로 분산 작업의 custody를 정리하고, #109 의존 기능을 제외한 #113 수확기록 이동을 최신 main에 대해 독립 검증했다. canonical Cloud 프로젝트는 `/workspace/Nongtori_Project` 한 곳을 재사용했다. Windows `C:\Nongtori_Project` 및 `C:\Tori_Common_Project`는 이 실행기에서 연결되지 않아 로컬 동기화/모델 자산 검증이 미확인이다.

정책은 공통 저장소 승인 main `df0331220f6eae2b802bed612ec306ac20893c1a`를 정상 원격으로 확인하고 운영 §26–32, Architecture Blueprint, Migration Map, Credit Guard §13, Transaction Recovery Standard를 읽기 참조했다. 정책 본문을 제품에 복제하지 않았다. N-A가 이 Cloud 프로젝트 변경의 단일 writer이며 N-B/N-C의 모델·가격 경로는 변경하지 않았다.

## 기존 문제

- 제품 폴더는 `work@3547c552b12a17e050bb11160415906eb467fa42`에 있었고 68파일(940303 bytes)의 미커밋/미추적 소스가 있었다. 다른 프로젝트, 데이터, 비밀값을 모아 넣지 않았다. 비밀 패턴 검출 0건은 보안 부재의 완전한 증명이 아니다.
- remote main은 `b00116ae693eb03bd666d09dc6141bfa6d0a6854`으로 발전했다. #109와 #113의 모든 기능을 같은 PR로 main에 합치면 사진 영속 idempotency/대사, 브라우저 수용 등 미해결 gate까지 포함하게 된다.
- 기존 `integration/harvest-log-move-v001`은 로컬·원격에 없었다. 사용자 지정 통합 validation branch 1개로 사용하며 새 clone/worktree/project root는 만들지 않았다.
- main 원본·모델·데이터가 이 Cloud에 전부 있다고 가정할 수 없다. 실원본 서울 ZIP은 이전 Windows 보유 증거만 있으며 여기서 재수집/적재하지 않았다.

## 개선 방향

소스 보존과 main 채택을 분리했다. 먼저 기존 변경을 원래 branch/worktree의 Git 커밋과 local-only tag로 고정했다. clean tree와 ignored/untracked 경로 충돌 0을 확인한 뒤 같은 제품 폴더에 로컬 `main`을 만들어 `origin/main`을 정상 추적하게 했다. 통합 branch는 그 정확한 main에서 출발했다. 보존 commit을 통째로 main에 넣거나 force/reset/stash/clean/prune/삭제로 맞추지 않았다.

## 실제 구현 및 변경사항

### 원격 PR·commit 검증

| 대상 | 실제 상태 | 근거/잔여 |
|---|---|---|
| #114 | MAIN_INTEGRATED | HEAD `2395aadefb4ce171fb873dc7e688929d51aafcdf`, merge `566b90d71f23101a53689f433429d8e6b419a45b`; GitHub Merged+main 조상 |
| #115 | MAIN_INTEGRATED | HEAD `f33f89be7a1b9e85dd6a1fdf5b35abd292eaec72`, merge `9433f04a55983e53b6a3d7ebc7308022034d64d2`; 동일 검증 |
| #116 | MAIN_INTEGRATED | HEAD `49642b5772282b804e9fd961120b4a33fda98fdc`, merge `b00116ae693eb03bd666d09dc6141bfa6d0a6854`; 동일 검증 |
| #109 | Draft/IMPLEMENTED_UNMERGED | `4f14c59ed59f7f4dd171acd32a3cef07a5ccd04a`; 사진 불명 결과·영속 중복 방지·HTTP/BFCache gate 유지 |
| #113 | Draft/STACK_PRESERVED | `e87b0f73553c109209cee144d71f5888f0a44ed1`; #109 위의 구조3커밋. 전체 병합하지 않음 |
| #111 | Draft/PARTIALLY_MAIN_INTEGRATED | `f7085dbc20eb14fab22a379c4b61ce059da19042`; #114~116으로 이미 채택된 파일과 남은 training input guard를 구분. stale branch 전체 tree로 main을 덮지 않음 |

### 수확기록 독립 이동

원래 #113 커밋 `849c887e98ce1c6d6295ea0be9b442e0693ee4db`의 목적만 최신 main에 적용한 구조 commit은 `e71db07a56ba6ca3178f441ca3140df823d9f07b`이다. 대상은 다음 두 논리 파일(세 물리 경로)뿐이다.

- `app/components/HarvestLog.tsx` → `app/features/harvest/presentation/HarvestLog.tsx` (내용100% 동일, SHA256 `c63229d4c721fa09c475e86dbcb72cf55bf7f1948fe31da6cdb65845b7b50f1a`)
- `app/components/FarmerDashboard.tsx`: HarvestLog import 1줄만 feature 소유 경로로 변경

직접 소비자는 FarmerDashboard 한 곳이며 JSX props/key·함수 `HarvestLog`·내부 API/권한/수확 규칙·CSS는 변경하지 않았다. 동적 import/require/glob 참조는 관측되지 않았다. 사진 API/DB/schema/모델/원본/가격 모듈 변경은 없다. 실제 차이는 `git diff --find-renames b00116ae693eb03bd666d09dc6141bfa6d0a6854..e71db07a56ba6ca3178f441ca3140df823d9f07b`로 재현할 수 있다.

### 미완성 작업 보존

| 기존 작업 위치 | 보존 참조 | 상태 |
|---|---|---|
| `/workspace/Nongtori_Project`의 과거 work 변경 | `work@6edd1f7115b180b05586f875ce9c4cb0bd59f312` | 68파일 commit, 기존517파일 byte hash가 Git blob과 동일. 로컬 전용/미통합 |
| `/workspace/scratch/nongtori-postmerge-retry-followup` | `preserve/scouting-status-recovery-20261202` → `5b33901a1bef4070097947f9b76099dd56c94ee0` | 기존11파일 보존, 신규 기능 검증 아님 |
| `/workspace/scratch/nongtori-na-integration-20261125` | `preserve/dashboard-json-read-20261202` → `dee9537fb83cfd63300465af2760fc8cb405ba1a` | 기존3파일 보존. 비정상200 JSON 처리 후보의 이전1/1·52/52는 해당 과거 후보 근거이며 main 성공으로 승계하지 않음 |
| idempotency 구현/기존 publication worktree | `d012be6…` / `6bad1d4…` | main 조상 확인; 작업폴더·ignored 자산 삭제 안 함 |

## 기술적 의사결정

- 기존 Migration Map의 수확 UI RELOCATE_CANDIDATE만 채택했다. `app/components`는 공통 UI, `app/features/harvest/presentation`은 수확 전용 UI 소유권이다. 새 framework·추상 계층·compatibility stub은 만들지 않았다.
- main의 #112 PestRepositoryPort는 ALREADY_DONE이다. #113의 Capture 분리는 main에 없는 `capture-file-rules.ts` 의존 및 `app/api/pest-capture/route.ts` 충돌, Scouting Port는 문서 hunk 충돌이 남아 이번 순수 이동에 섞지 않았다.
- 사진 저장 영수증/새 DB 계약은 별도 검토 범위다. 모호한 D1 결과를 확정 rollback으로 간주하거나 R2 삭제 정책을 조용히 바꾸지 않았다.
- N-B 공개 RGB 형태 전이 V002 branch `df8d69eed68f8d563fbb7e96898950ad292470ba`의 결과는 REJECTED AS IMPROVEMENT/HISTORICAL이다. 삭제하지도 운영 모델로 승격하지도 않았다. 열화상 조기 위험과 RGB 검출 보조를 분리했다.
- 숙도 V010 branch `df677011a9ab7c58d3448df6975ab5957df14b1f`의 ConvNeXt-Tiny 코드는 계획/benchmark 후보다. 기존 epoch/patience, snapshot/holdout과 결과를 유지하고 새 GPU 실험은 하지 않았다. 중량/등급 기존 실험도 그대로 유지한다.
- N-C 실제 최근 결과를 읽어 원작성 경로의 접근 부재와 Draft #111 상태를 확인했다. 현 remote와 main 두 tree 비교에서 남은7경로는 README/config/features/train_catboost/train_tft/test_price_training_features/test_price_revenue_fixture다. active N-C owner의 이 경로는 이번에 수정하지 않았다.
- 가격 main에는 명시 단위/출처 확인, 정산일과 거래일·가용시각, KST strict cutoff를 분리하는 계약이 있다. 이는 실제 데이터 적격성/코드북/원화·중량 단위/출하처·품종/등급 교차표가 승인됐다는 뜻이 아니다. 실제 API 계정·단위·가격 자료를 조회·다운로드·학습하지 않았고, 이미 통합된 가격 합성/모델 테스트를 반복하지 않았다.

## 검증 결과

검증 위치는 `/workspace/Nongtori_Project`의 `integration/harvest-log-move-v001`, base `b00116ae693eb03bd666d09dc6141bfa6d0a6854`, 구조 commit `e71db07a56ba6ca3178f441ca3140df823d9f07b`와 동일한 제품 tree다. 검사에 쓰인 설치된 Node v24.19.0/TS5.9.3/React19.2.6을 재사용했다. 의존성 설치0.

| 실행 명령/근거 | 실제 결과 |
|---|---|
| `npm run test:workflows` | 86/86 PASS, skip0. 기존 권한·업무·idempotency 관련 workflow |
| `node node_modules/typescript/bin/tsc --noEmit --incremental false` | exit0 |
| `npm run lint` | exit0 |
| `npm run build` | exit0, 공식 vinext build complete |
| `python -B -m ml.data_pipeline.cli list` | exit0, 실제 registry18건. #114 상태값 수정은 이미 main이므로 재수정0 |
| 원본517파일 및 다른 detached14파일 Git blob hash 대조 | 보존 확인 |
| 순차 독립 QA | PRECHECK GO / 이동2파일 Scoped GO |
| 실제 브라우저·모바일·계정 E2E | NOT_RUN. 기존 sandbox 차단 재시도/우회 안 함 |
| 실제 D1/R2·공식API·GPU/원자료/학습·새 모델 성능 | NOT_RUN |
| Notion 개발일지 게시 | BLOCKED: 이 세션에 Notion 도구/페이지 쓰기 연결 없음. 이 문서는 게시 대기 한국어 일지이며 Notion 게시로 주장하지 않음 |

로그는 기존 scratch의 `nongtori-convergence-20261202-*.log`, 보존 전후 hash 영수증은 동일 prefix JSON이다. 제품 안에 로그/비밀/전체 원자료를 복제하지 않는다. 브라우저/운영수용, GitHub branch protection/required check/승인 확인 없는 main 병합은 HOLD다.

## 남은 작업

| 최종 기준 | 판정 | 잔여 |
|---|---|---|
| 전체 branch/PR 조사 | PARTIAL | 이 Cloud의 refs·요청 PR·열린 대표 workstream 확인. 다른 Windows/Cloud source는 수신 증거와 구분 |
| 유효 작업 보존 | PASS(현재 접근 범위) | source snapshot3개 보존, 폴더/모델/원자료 삭제0 |
| main 전체 통합 | PARTIAL | #114~116 반영 확인, 수확 이동 local committed. 나머지 Draft/연구 branch는 gate별 보류 |
| canonical Cloud 프로젝트/로컬 main 동기화 | PASS(Cloud) | 같은 root의 main을 origin/main `b00116ae693eb03bd666d09dc6141bfa6d0a6854`에 연결. 현재는 그 base의 integration branch; Windows LOCAL_SYNC_PENDING |
| 폴더·branch 정리 | PARTIAL | 분류만, 영구 삭제/force/prune0. 아래 증거 목록 보존 |
| 아키텍처 | PARTIAL | Port#112 main, 수확 이동 검증 완료/통합 대기, 신규 전체 리팩터링 시작 안 함 |
| 미완료 개발 | PARTIAL | 기존 API/UI/ingestion/가격 코드 보존. 새 기능 완료로 보고하지 않음 |
| 테스트/실행 | PASS(이동 scope) | 86workflow+type/lint/build+registry 정상. 실제 브라우저/운영 범위 제외 |
| Notion | BLOCKED | 기존 프로젝트 페이지의 정상 Notion 쓰기 연결 필요 |
| 병합·출시 | BLOCKED | 정상 protected PR 경로의 필수 체크·독립/인적 승인·해당 수용 gate 필요. direct main push/배포 없음 |

다음 한 행동은 정확한 main base의 수확 이동 commit을 정상 PR 검수 경로에 전달하고, 필수 체크 확인 후 해당 독립 범위만 병합하는 것이다. 그 뒤 N-A 사진 복구/Port와 N-C/N-B의 승인된 잔여 작업을 각각 이어간다. 모든 미병합 workstream·데이터/모델은 그 전까지 보존한다.

### branch·태그 checkpoint (문서 작성 시점)

```text
+ feat/scouting-keyed-mutations-v1      d012be6 (/workspace/scratch/nongtori-idempotency-implementation-20261102) fix(types): preserve DOM and fixture identity narrowing
+ fix/scouting-correction-followup-v001 6bad1d4 (/workspace/scratch/nongtori-publication-20261102) docs(scouting): characterize response-loss replay gap
* integration/harvest-log-move-v001     e71db07 refactor(harvest): integrate standalone HarvestLog relocation
  main                                  b00116a [origin/main] 농토리 등급별 예상 매출 테스트 통합
  work                                  6edd1f7 chore(recovery): preserve local Nongtori work before convergence
  remotes/origin/main                   b00116a 농토리 등급별 예상 매출 테스트 통합
  remotes/origin/pr-105                 df61091 docs: start Thermal-first mite risk V1

local-only custody tags:
preserve/dashboard-json-read-20261202
preserve/scouting-status-recovery-20261202
```

수확 integration은 사용자 요청으로 지정한 validation branch1개다. 원격 기본7개가 아직 남아 있으므로 수를 맞추려고 기존 branch를 삭제하지 않는다. 통합 브랜치의 게시 여부/최종 SHA는 정상 원격 재확인 결과와 구분한다. 이 기록 이후 생기는 문서-only commit의 SHA는 자기 본문 안에 미리 예측하지 않는다.

### 기존 분산 폴더 분류

접근 가능한 관련 폴더 51개. source 재구성본을 실제 Git checkout으로 이름 바꾸지 않는다. 후보의 유효 변경은 보존 commit/기존 PR·manifest에 연결한 뒤 채택 여부를 검수해야 하며 폴더명만으로 DUPLICATE/완료 판정하지 않는다. 모든 아래 폴더는 보존했다.

| 기존 경로 | 관측 종류 | 조치 |
|---|---|---|
| `/workspace/scratch/nongtori-auction-settlement-dates-20261122` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-cli-code-handoff-20261120` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-crop-identity-20261120` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-crop-raw-query-20261121` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-dashboard-data-state-20261027` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-evidence-browser-20261119` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-evidence-retry-20261119` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-frame-inference-20261119` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-grade-crosswalk-20261119` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-idempotency-evidence-20261102-mS2wyL` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-idempotency-implementation-20261102` | Git worktree | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-import-diagnostic-20261120` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-inference-failure-20261119` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-inference-state-20261119` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-integration-audit-latest` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-jinju-unit-reference-20261120` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-local-integration-20261119` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-main-integration-check-ol5J5b` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-market-bulk-20261120` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-market-cli-20261120` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-market-coverage-20261120` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-market-db-preservation-20261120` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-market-input-20261119` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-market-zip-20261120` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-miniflare-proof-20261102-BpC20r` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-na-integration-20261125` | Git worktree | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-namchon-handoff-sample-20261119` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-navigation-history-20261027` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-official-download-capability-20261120` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-photo-result-acceptance-20261119` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-policy-read-QeDmaN` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-postmerge-20261102-fYr4Em` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-postmerge-retry-followup` | Git worktree | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-price-baseline-20261123` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-price-failed-state-20261123` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-price-label-readonly-20261119` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-price-original-prereq-20261119` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-price-source-research-20261119` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-price-target-switch-20261122` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-prior-day-baseline-20261121` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-public-market-baseline-check-20261119` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-publication-20261102` | Git worktree | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-retry-followup-evidence-KQXbXf` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-revenue-cost-status-20261119` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-review-pending-20261119` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-seoul-202601-availability-20261120` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-seoul-202601-semantics-20261120` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-seoul-202601-windows-handoff-20261120` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-sqlite-proof-20261102-Vga5KA` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-ui-qa-20261027` | 검사·연구·인계 evidence | 보존; 삭제/자동 병합 안 함 |
| `/workspace/scratch/nongtori-weight-input-type-20261119` | source 재구성 후보 + evidence | 보존; 삭제/자동 병합 안 함 |

### 자산 경계

현재 제품 root에서 가중치(.pt/.pth/.ckpt/.onnx), 실거래 CSV/Parquet/ZIP 원본은 확인되지 않았다. 이것은 Windows/다른 실행기의 자산 부재를 뜻하지 않는다. Git tracked 브랜드/UI 이미지, 스냅샷 JSON, 결과 문서, ignored build/cache·node_modules를 원본 학습 사진과 혼동하지 않는다. RAW RGB/thermal·라벨·가중치·실험 결과를 이동·삭제·재다운로드하지 않았다.
