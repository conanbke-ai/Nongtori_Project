## N-A 통합·보존 checkpoint — 2026-12-02

- 단일writer N-A, 실제 Cloud canonical `/workspace/Nongtori_Project`. 정책 Tori_Common_Project@df0331220f6eae2b802bed612ec306ac20893c1a 승인main/§26–32·Blueprint·MigrationMap 읽기참조. Windows canonical 미연결/LOCAL_SYNC_PENDING.
- 원격 main `b00116ae693eb03bd666d09dc6141bfa6d0a6854`, #114~116 각HEAD/merge/main조상 및GitHub Merged 확인. #1094f14c59/#113e87b0f7/#111f7085db Draft·미통합범위보존. #114registry교정 재구현0. N-B 모델/열화상/RGB 연구·N-C 가격/공공API 기존결과보존, source데이터/가중치삭제0.
- 기존root68미커밋파일은 `work@6edd1f7115b180b05586f875ce9c4cb0bd59f312`에 로컬전용보존,517파일원본byte동일. detached11파일 `5b33901…`,3파일 `dee9537…`에각commit/local-only preserve tag. 다른worktree/ignored/후보폴더삭제0. 보존은 main채택이나새기능검증과다름.
- clean/ignored충돌0확인후 같은root 로컬main을origin/main에정상연결하고 사용자지정 `integration/harvest-log-move-v001` validation1개에서수확순수이동을분리. 구조commit `e71db07a56ba6ca3178f441ca3140df823d9f07b`: HarvestLog byte동일이동+FarmerDashboard import1줄. #109/113스택전체·사진idempotency·ML/가격변경0.
- 같은제품tree Appworkflow86/86·type/lint/build exit0,actualregistryCLI18건0. 순차독립PRECHECK/최종ScopedGO. 실제브라우저/모바일/계정·운영D1/R2·GPU·학습NOT_RUN. GitHub필수체크/보호/승인미확인시mainmerge HOLD. Notion도구없어게시BLOCKED, 한국어일지는아래문서에게시대기.
- 전체branch/PR/SHA·보존경로·검사명령·ASIS→TOBE·미해결/다음행동은 [통합감사·개발일지](docs/INTEGRATION_AUDIT_20261202_KO.md). 현재구조변경은LOCAL_COMMITTED,게시/PR/main통합상태는최종원격영수증으로구분. 파괴작업/운영배포/설치/비용증가0.

## N-A Integration & Reliability — 2026-11-25 checkpoint

- OWNER_SESSION=/root (실제 thread ID는 UNVERIFIED), 단일 writer. 정책 baseline Tori_Common_Project@df0331220f6eae2b802bed612ec306ac20893c1a §26–32/Credit13/Recovery 실제 읽음. 기본A 개발·검증, B 게시 조건은 별도 gate. 정책 복제0.
- 원격 main917aa934 / #109ceb6c9a9 / #113849c887e 실제 ls-remote 및 fetch 검증. #112 MAIN_INTEGRATED, #109 ancestor #113. 이미 있는 Capture 분리/Scouting Port/HarvestLog 이동은 ALREADY_DONE(PR 단계), 반복0. #113은 Draft→#109 대상, 검증 순서는 main→#109→#113. main 병합·Draft 해제·배포 제외.
- 실제 `/workspace/scratch/nongtori-na-integration-20261125` detached849c887e 결합 worktree. 원래 `/workspace/Nongtori_Project` work3547c552 및517파일/index 보존. 공통 정책은 별도 임시 bare reference에서 읽기, Windows 접근/동기화0. ML/가격 owner 경로 수정0.
- NEW: cached A의 ID 일치로 A→B→A 확인 전 사진 폼이 열리는 반례4FAIL→명시 선택 변경시 readiness 무효화/최신 apply만복구. 두사진영역과 mutation actor에공유. 같은농장 read refresh의 폼key/불명잠금 유지, 기존권한/요청키/저장계약불변. 최종8경쟁+1actor 회귀와 기존사진/403 포함59/59. 구현 위치 FarmerDashboard/test2파일, QA기록과 이기록 포함4파일 범위.
- 실제 Miniflare localD1 예찰 receipt/권한/rollback3/3 PASS. 사진 save ack-loss 및 durable dedup은 별도 Application/Port 대역 진단2FAIL, 실제운영사고로주장하지않음. 사진 재진입 영속중복/불명결과 복구는 BLOCKED_CONTRACT, 기존Draft의schema/새저장 활성화제외 조건 유지. ML_INFERENCE_CONTRACT_V001 원문미확보, 웹DTO연결 BLOCKED_CONTRACT.
- 상세 명령·scope·실패보존·다음조건은 docs/qa/DASHBOARD_STREAMING_403_REGRESSION_KO.md 마지막 N-A 절 및 scratch/nongtori-na-20261125-* 영수증. 실제브라우저/모바일 NOT_RUN(이전sandbox거부반복0,현재공식desktop제어도구없음), HTTP완료BLOCKED/BFCacheHOLD 유지. 현checkpoint는 LOCAL_MODIFIED/LOCAL_ONLY이며 게시·원격CI·main통합은 별도 확인 전 완료로표시하지않음.

## 사진 접수의 농장 snapshot 대기 보호 — 2026-11-12 별도 격리 후보

- 기준은 관리자 확인 #109 `617942eae48cf71fab6ae9afe90a024227d770c5`이며 직접 원격 조회가 아니다. 기존 사진잠금3파일 final 핀의 로컬 복원본에서 분리했다. 게시 대기 사진 사전안내6파일 후보와 CSS·실패 기록은 보존하고 결합하지 않았다.
- 기존 Dashboard의 두 사진 진입점은 farmId/itemId/pestCode key로 폼을 remount하므로 확정 문맥의 이전 uncontrolled 파일/수동 대상은 이미 분리된다. 문제는 새 농장 선택 직후 새 snapshot 전까지 이전 selectedItem이 남아 새 farmId+이전 itemId 폼이 생성되는 대기 구간이었다. 실제 Dashboard callback 회귀에서 수정 전1/1 FAIL로 재현했다. 실제 다른 농장 저장/운영 유출이 입증된 것은 아니다.
- FarmerDashboard의 두 사진 진입점에서 선택 농장과 snapshot 농장이 일치할 때만 기존 사진 폼을 표시하고, 불일치 대기는 기존 다국어 loading 안내를 사용한다. 폼/key·uncertain latch·저장/API/권한·자동 전송 정책을 바꾸지 않았다. 테스트와 관측 기록을 포함한 고유3파일 후보이며 사전안내6파일의 게시 승인에 포함되지 않는다.
- 관련 회귀1/1(예찰/촬영 두 진입점 내부 조건)·타입·대상 lint PASS. 실제 Dashboard→사진 폼의 합성 Chromium1/1·내부13/13 PASS로 농장/작물 A→B→A, B의 명시 접수 문맥, 전송 중 전환과 늦은A 성공이 B선택/안내/재조회를 침범하지 않음을 확인했다. 메모리 mock POST3건, 실제 API/외부요청0. 새 snapshot 뒤 새로 고른 B파일을 A완료가 지우지 않는다.
- 2026-11-12 11:01:13.236~11:01:15.850 UTC 실행·소유그룹 종료 확인. fixture/context/browser/esbuild 종료, 원본/index·의존성·기존 후보/실패 보존. 근거 `/workspace/scratch/nongtori-photo-context-6jo0UT/`. 자체 확인은 독립 검수가 아니며 원격쓰기0/게시 미승인. 실제 선택기·계정/서버/DB·SSR·HTTP 완료/BFCache·불명 결과의 문맥 간 복구 정책은 별도 미검증/범위 밖이다.

## 사진 파일 안내의 서버 범위 정정·DOM 수용 — 2026-11-12 후속 격리 후보

- 동일 게시 기준 #109 `617942eae48cf71fab6ae9afe90a024227d770c5`의 기존 사진 안내6파일 후보에 대한 비작성자 지적을 반영했다. 서버가 이미지 바이트 서명/디코딩/내용 검사를 하는 것은 아니므로 ko/vi/th/zh-CN fileHelp를 ‘파일 정보와 업로드 조건은 서버에서 최종 확인’ 의미로 정정했다. 빈 MIME의 서버 수락을 보장하지 않는다. 아래 과거 ‘내용 확인’ 표현은 당시 잘못된 문구/기록이며 현재 기능 근거가 아니다.
- 제품 실행 경로/상한/서버 검증/권한/응답은 기존 후보와 동일하다. 문구 회귀1/1·대상 lint PASS. 기존8/8·타입·대상 lint는 변경되지 않은 코드 경계에서 제한 재사용했고 전체 workflow/빌드는 반복하지 않았다.
- 과거 대형 setInputFiles4000ms 시간초과(BLOCKED1,2/18 PASS,16 NOT_RUN)는 보존했다. 같은 대형 프로토콜 전송을 반복하지 않고 별도 하네스에서 실제 페이지 File/DataTransfer를 사용해 RGB41943040B·선택 열화상4B·이름/MIME·change1회를 사전 확인했다. 실제 제품 submit 경로·기존18단언·차단규칙은 유지했다.
- 2026-11-12 08:49:37.927~08:49:40.244 UTC 새 합성 Chromium 논리검사1/1·내부18/18 PASS. 형식/합계 사전안내·선택 보존·재선택·sending/uncertain·현재 명시 재접수·늦은 이전 농장 응답 무효화를 확인했다. POST5건은 메모리 mock이며 실제 API/외부요청0. fixture3mount/unmount·context/browser/esbuild·소유그룹 종료, 원본/index·옛 후보·CSS/실패 기록 보존.
- 정확6파일의 새 최종핀/통합patch와 별도 하네스 근거는 `/workspace/scratch/nongtori-photo-file-guidance-v2-gIT3eh/`에 있다. 이번 자체 검토는 독립 검수가 아니며 새 에이전트는 만들지 않았다. 최종 문구/fixture의 비작성자 확인·게시 승인은 대기다. OS 파일 선택기·옛 setInputFiles 완료·실제 이미지 내용/서버/인증/DB/R2·HTTP 완료/BFCache는 입증하지 않는다. 원격쓰기0, 이전 후보 승인 여부 승계 없음.

## 사진 파일 사전 안내 — 2026-11-12 별도 격리 후보·수용 일부 보류

- 기준은 관리자 확인 #109 `617942eae48cf71fab6ae9afe90a024227d770c5`(parent `daae3c6ea1224f58c84dd0eb939b39235b00c9eb`, App CI180 성공)이다. 게시된 사진 입력 잠금3파일의 최종 핀과 로컬 복원본을 대조하며 직접 원격 조회로 표현하지 않는다. 기존 미게시/실패 문구는 당시 기록으로 보존한다.
- 서버의 필수 RGB·선택 열화상·image/ MIME·합계 40×1024×1024바이트 계약에 비해 폼의 접수 전 합계 안내/명확한 오류 점검이 없었다. 기존 용량 상수를 domain/capture-file-rules.ts로 추출해 서버와 폼이 공유하고, 빈 RGB·명확한 비이미지·합계 초과를 전송 전에 안내한다. 빈 MIME/확장자는 새 거부 근거로 삼지 않으며 실제 형식·내용 판단은 서버가 최종 권위다. 서버의 실제 MIME/권한/저장/응답 검사는 변경하지 않는다.
- 기존 지원4언어의 규칙·오류·재선택 안내, 로컬 오류 뒤 파일/대상 유지와 재선택 시 안내 해제를 연결했다. sending 입력 잠금·uncertain 재접수 차단·scope/늦은 응답 보호는 유지한다. 자동 재전송·새 저장정책·영상/CSS 변경은 없다.
- 수정 전 안내 누락 회귀1/1 FAIL 후 관련 검사파일8/8·타입·대상 lint PASS. 기존 test:workflows에 포함된 파일에 보강하므로 package/CI 목록 변경은 없다. 실제 Chromium은 비이미지 사전 안내와 파일/대상 보존·합성POST0 단언2개를 통과했으나 40MB 합성 파일 setInputFiles의4초 완료 미관측으로 논리검사1건 BLOCKED. 합계 초과/이후 DOM은 NOT_RUN이며 재시도/timeout 확대하지 않았다. 파일명 표시만으로 완료나 제품 크기검증 PASS를 주장하지 않는다.
- 근거: `/workspace/scratch/nongtori-photo-file-guidance-RmMHJN/`의 red/formal/UI 영수증·한국어 결과. 브라우저/context/esbuild/소유그룹 종료, 원본/index·기존 후보·두 CSS 보존. 새 독립 검수 NOT_RUN, 원격쓰기0/게시 미승인. HTTP 완료 BLOCKED·BFCache HOLD·실계정/운영 DB/R2·실전송 미검증 유지.

## 사진 접수 전송 중 선택 잠금 — 2026-11-12 격리 후보·브라우저 수용 보류

- 기준은 관리 담당이 게시/CI 성공을 확인한 #109 `daae3c6ea1224f58c84dd0eb939b39235b00c9eb`이다. 기존 언어 연결 4파일의 최종 바이트/해시가 로컬 복원본과 일치함을 확인했다. 직접 원격 조회는 하지 않았으며 아래 과거 미게시 표기는 당시 기록으로 보존한다.
- 사진 전송 중 대상·RGB·열화상 선택이 열려 있으면 새 선택을 이전 성공의 form.reset()이 지울 수 있다. 기존 sending 상태에서 이 세 컨트롤만 비활성화했다. 명시 거부 뒤 입력을 유지하고 다시 선택/직접 재접수할 수 있으며, 결과 불명확 시 기존 재접수 차단·기록 확인 안내는 그대로다. 영상·서버 저장/권한·API·자동 재전송·CSS는 변경하지 않았다.
- 기존 컴포넌트 회귀에 전송 중 잠금·응답 뒤 해제·농장/품목 전환 시 새 scope 미잠금을 추가했다. 수정 전 1/1 FAIL, 수정 후 1/1 PASS와 타입·대상 lint PASS. 기존 테스트의 중복 제출·불명 결과·늦은 scope 응답 조건을 유지했다. 전체 workflow/빌드는 변경과 무관해 반복하지 않았다.
- 실제 Chromium은 시작됐으나 별도 CSS가 없는 폼에 빈 CSS를 addStyleTag로 전달한 하네스 준비 오류로 mount 전 BLOCKED 1건이다. 실제 파일 선택/거부/통신 실패 조작은 NOT_RUN이며 재시도하지 않았다. 브라우저/context/esbuild/소유 그룹 종료, 원본/index·기존 후보 보존 확인. 이는 접근 권한 거부나 제품 검사 실패로 분류하지 않는다.
- 근거: `/workspace/scratch/nongtori-photo-input-lock-q67Ta3/`의 red-result.json, formal-gates-result.json, browser-evidence/result.json. 새 독립 검수·실제 파일 선택 수용은 미완료다. HTTP 완료 BLOCKED·BFCache HOLD·실계정/운영 DB 미검증 유지. 원격 게시 미승인/쓰기0, 두 CSS 후보와 별도다.

## 권한 재확인 화면의 기존 언어 연결 — 격리 제품 후보

- 기준: 부모가 확인한 #109 HEAD `35f4c00457793f27a1a4b67992bcbf298afd5463`, parent `b0080d0c951f4a47f0f27c9510af0e108a44a924`. 게시된 검사/실행기/문서7파일의 로컬 핀을 대조한 복원본이며 실행자가 원격을 직접 조회한 것은 아니다. 아래 오래된 미게시 표기는 당시 기록으로 보존한다.
- 기존 403 차단·대기 비활성화·실패 후 재시도·현재 성공 복귀·늦은 응답 무효화는 이미 구현/검증돼 있어 다시 구현하지 않았다. README의 외국인 현장 작업자 목표와 DESIGN_GUIDE의 해결 행동 중심 오류 안내에 따라, 한국어로 고정돼 있던 복구 패널을 기존 ko/vi/th/zh-CN 언어 선택에 연결했다. 제목·안내·농장 선택 접근성 이름·대기/재시도·오류 안내와 lang 속성만 바꿨다.
- 제품 후보는 FarmerDashboard.tsx/i18n.ts, 기존 dashboard-access-denied 회귀 및 이 상태 hunk의 고유4파일이다. 권한/API/DB·요청 sequence·저장·pending key·기능 flag·CSS는 바꾸지 않았다. 실패 안내는 패널에서만 현 언어의 재시도 행동으로 표시하며 서버 응답/권한 판정 변경이 아니다.
- 신규 회귀는 수정 전 베트남어 선택에서도 한국어 제목이 나오는 FAIL을 재현했고, 수정 후1개 테스트의 기존4언어 조건·타입·대상 lint가 통과했다. 별도 합성 Chromium1/1은 390px 베트남어에서 차단→명시 재확인 대기/중복 억제→503 안내→현재 정상 응답 복귀를 확인했다. 합성 GET7건·쓰기/추가 자동 요청/오류0, mount/context/browser 정리 완료. 검사 준비의 합성 언어설정 PATCH로 쓰기0 단언에 걸린 중간 실패도 보존하고, 허용값을 늘리지 않고 초기 preferredLanguage 입력으로 보정했다.
- 새 전체 workflow/빌드/CSS 검사는 반복하지 않았다. 번역문 원어민 검수·태국어/중국어 실제 브라우저·새 독립 검수는 미완료다. HTTP 완료 BLOCKED·BFCache HOLD·실제 인증/DB 미검증은 유지한다. 원본/index·기존 실패·두 CSS 후보 보존, 새 에이전트/원격 게시/PR 변경/병합/배포/운영 접근0. 근거: `/workspace/scratch/nongtori-recovery-language-ZK3AdW/`의 red/fixture 실패·formal/ui 영수증과 한국어 결과.

## Explicit dashboard 403 private-display guard — isolated, unpublished candidate

- Baseline is parent-confirmed PR #109 HEAD `a3113eda97b13157b494ff4a8ad93d7718193785` / main `3547c552b12a17e050bb11160415906eb467fa42`. The prior approved no-farm 5-file change is now published with successful CI; the earlier "not yet remote" note below is historical. This separate candidate is `/workspace/scratch/nongtori-explicit403-2ll1OS`, no branch/commit/push/PR/main/DB/deploy changes.
- Only explicit dashboard 403 revokes private presentation: the existing main remains mounted under hidden/inert so mutation owners and uncertain request keys are not intentionally discarded. A separate recovery panel permits explicit recheck or staging another farm; failed 403/503 rechecks do not change the retained farm/item/key. A fresh successful snapshot applies the normal existing scope transition. This is not global logout, server authorization, data erasure or cross-farm key persistence.
- Dashboard/operation-history sequences reject superseded completion/error. A monotonically increasing read epoch and commit-time refs invalidate Queue reads/old callbacks without recreating its pending-intent owner. Existing history/original reader cleanup follows removal of revoked read projections. Automatic child refresh callbacks cannot reopen the blocked scope. API/DB/roles/raw response fields/CASE/receipt/pending-intent implementation/feature flags are unchanged; no automatic POST or new mutation key is introduced.
- Actual production callback synthetic-hook regressions 9/9 PASS; final existing workflow command 141/141 PASS (baseline132 + new9, overlapping the target), TypeScript/lint/build exit0 on the reviewed runtime source, 2026-11-06 05:29:25~05:29:42 UTC. Added one test path to the existing workflow command, no trigger/job/install. Initial fixture alias-CSS resolution failure and initial lint state-in-effect failure are preserved separately; neither was hidden with assertions or suppressions. The final lint dependency warning was removed by passing the initial empty farm explicitly instead of capturing the changing selection as a default argument.
- Non-author read-only PRECHECK/final code review limited PASS, no remaining P1/P2 found. Two HOLD findings were fixed: staging recovery selection before fresh success, and asserting the actual Queue ref/pending state/UI instead of only an external client variable. No independent test execution is implied.
- No new browser/server execution in this step. Actual React reconciliation, hidden/inert paint/accessibility, portal behavior and client-shell acceptance of this new guard are NOT_RUN. Existing 403 transport-completion BLOCKED1 and BFCache NOT_RUN2/HOLD remain unchanged; this does not diagnose/fix the response.finished timeout or add BFCache protection. Real identity/operating DB/D1/R2/service worker/deployment remain NOT_RUN.
- Original user six-file hashes/status/index and previous frozen candidates/failure evidence remain preserved; no central lease is claimed. Exact six-file delta, base/final LF hashes/blobs, patch and observed commands/results are in `/workspace/scratch/nongtori-browser-acceptance-bcl7NO/` with prefix `explicit403-`. Posting these six-file hunks and exact-SHA CI needs a separate approval; PR description/main/deployment are excluded.

## Confirmed no-farm snapshot scope cancellation — isolated follow-up

- Base: parent-confirmed PR #109 HEAD `34e768986a9eba8e0f612a937b30c54d00bf22b3`; separate local candidate `/workspace/scratch/nongtori-unlinked-scope-iVcqHl`, no branch/commit/push/PR/main/deploy. Original user checkout/index and previously frozen candidates are preserved. This is not yet in the remote PR or operating application.
- Fixed only successful snapshots with no selected farm: cancel previous farm/item selection and private child scope, clear parent operation-history display state, invalidate previous operation-history requests by sequence. Valid farm with empty items retains its farm permission/context; normal valid item selection, unauthenticated transition and transient-error stale behavior are preserved. API/DB/role/source/asset/model/POST/pending-intent contracts and default-disabled feature flags are unchanged.
- Existing current-head local failure of unlinked 200 retaining history/original was reused as the before evidence; the candidate's actual native client shell seven targeted regressions PASS, including receipt display teardown and an explicitly held old manual operation-history response delivered after clear/relink without replacing CURRENT rows. This is synthetic API evidence, not operating auth/D1/R2 or real upload acceptance.
- Selection/navigation target 6/6, updated existing workflow 132/132 with fail 0/skip 0, explicit TypeScript/lint/build PASS. Added the existing dashboard-data-state test file to the existing workflow command: three tests (two new selection cases plus one pre-existing state case); no CI trigger/job/installation added. Non-author read-only code/evidence review PASS; this final hunk records observed facts only.
- Runtime: native candidate backend 02:10:13.605Z~02:12:59.216Z, local browser 02:10:18.652Z~02:10:29.462Z; owned resources are closed. Evidence/scripts/logs/manifest are in `/workspace/scratch/nongtori-browser-acceptance-bcl7NO/` with prefix `unlinked-`. Browser API is synthetic and native backend API is hard-blocked; no operating service worker was installed.
- This does not resolve the previous 403 BLOCKED condition or BFCache restore observations/HOLD. Do not claim logout implementation, full privacy gate PASS, unknown mutation keys persisting through child teardown, automatic retry, offline recovery, real-account or operating DB validation. Child teardown uses the existing farm-change lifecycle; no mutation-key code/automatic POST was added.

## Existing note relation test correction — isolated follow-up

- Canonical collaboration preserves parent links and author/farm/session rights, not a parent-first flat API array. Existing GET orders created_at,id; RecordNotes UI threads by parent_note_id. Changed only the existing pest-records test and this status hunk, no product/API/UI/ordering/permission code.
- Test now explicitly uses two synthetic UUIDs and identical created_at in its own memory fixture, verifies reply-first UUID tie-break, then parent-null/reply-parent and OWNER/WORKER by returned IDs. Rowcount2 and every existing PATCH/foreign-session/farm/legacy/history-count assertion remain. UUID spy restores immediately after two POSTs and test context also restores on failure. No real data or application clock mutation.
- Frozen first17 deterministic failing diagnostic was reused; after correction records6/6 and the same controlled-time target1/1 PASS. Combined tenant repair+note correction full workflow106/106 PASS, fail0/skip0, TypeScript/lint/build PASS. Non-writer read review PASS; no assertion weakening. Earlier105/106 failure remains historical evidence in the frozen tenant candidate, not rewritten.
- Snapshot `/workspace/scratch/nongtori-note-relation-fix-SgtOqb` preserves frozen tenant3, all prior candidates, user sources/index. Separate note2-file patch follows tenant3-file patch; status is the only overlap. Known main3547c552/current remote unverified. No commit/push/PR/main/delete/operating DB/browser/deploy/paid/GPU action. Raw field minimization and operating D1/identity/browser acceptance remain separate.

## History child tenant filtering — isolated P2 repair

- Scope: locationHistory's6 child SELECTs now bind farm_id AND location_state_id before existing order/limit. SELECT*, response fields/roles/parent-location gate, sort/limit, DTO/schema/state/correction/receipt semantics unchanged. No source-data repair/deletion. Isolated `/workspace/scratch/nongtori-history-tenant-fix-JBTwVt` descends from frozen first17 candidate; original/user/index and all prior candidates preserved.
- Before: same7 synthetic tenant regression cases failed0/7. After:7/7 PASS, covering6 families' foreign-newest exclusion beforelimit2, own-new/old order/full raw row shape and per-family stored-row snapshot preservation, plus active own3roles/anonymous/foreign/inactive/foreignlocation boundaries. Existing hardening test is already CI-connected; package/CI trigger changes unnecessary.
- Final type/lint/build PASS; independent non-writer read review PASS for the narrow repair. Full workflow is NOT PASS:105/106, one unchanged pest-records reply-order assertion failed. Frozen first17 reproduces that same failure with fixed synthetic time and reversed note UUID order; record-notes sorts created_at,id while test assumes parent is rows[0]. No unrelated fix/assertion weakening or rerun-until-green performed. That separate test repair remains outside this scope.
- Known main3547c552; current remote unverified. Prior condition did not prove production tenant mismatch, actual leak or remote exploitation; those remain unverified. Raw field minimization is a separate contract decision, not fixed here. No branch/commit/push/PR/main/deletion/operating DB/deploy/paid/GPU/browser/previous-denial retry.
- Shared-file changes are separate repo/test/status hunks after first17, not whole-file replacements; external patches/manifest record scope and applicability. Next gate is separately scoped diagnosis/repair of the reply-order test and an honest full workflow rerun before publication judgment. This local repair is not published/merged/release accepted.

## Legacy evidence reading provenance — isolated UI candidate

- Added default-collapsed source/derived reading disclosure for already-projected history fieldChecks and successful original lookup only. It shows escaped original code, 'interpreted from existing record', explicit not-new-diagnosis/not-definitive-negative warning and mapper version; unknown remains raw text with no new finding. No new GET/POST/retry/authority, mapper-value or API/storage/state/correction/receipt/schema change.
- Writer=root; snapshot `/workspace/scratch/nongtori-reading-ui-1c8aUI` descends from frozen mapper5, preserving all prior candidates and user source/index. Known main3547c552 parent check2026-11-04 22:10UTC remains historical evidence; no fresh remote claim. No branch/commit/push/PR/merge/deploy/real account/data/DB/browser/external transfer.
- Targeted5 + related domain/history/original regression total31/31 PASS, TypeScript/lint/build PASS. Existing CI list preserved with new target file appended; full115/120 or remote CI not rerun. Domain no-consumer invariant was intentionally narrowed to exactly one allowed read-only presentation consumer; API/Service/Repository consumers remain prohibited. Mapper module changes only its consumer-status comment, not mappings.
- Independent read-only review found no P1/P2. Synthetic callbacks/SSR and CSS checks do not prove actual browser/mobile/focus/screen-reader acceptance. Existing raw history API still exposes its raw row JSON/note/actor; this is not server redaction or a new security guard. See docs/LEGACY_EVIDENCE_READING_UI_CANDIDATE.md.

## Read-only legacy field evidence Domain view — isolated candidate

- Added independent domain/legacy-field-evidence-view.ts plus target tests and one appended CI test entry. No UI/API/service/repository consumer, storage/state/correction/receipt/schema/permission contract change or new model claim. Source code is separated from versioned derived reading; only direct mite confirmation derives SPIDER_MITE, opaque secondary JSON/authority metadata are not read, unknown/invalid input never implies negative evidence.
- Writer=root in `/workspace/scratch/nongtori-legacy-view-RMOALk`, descendant of frozen picker6/combined105/other prior candidates. Original candidates, user source/index remain untouched. Last parent main3547c552 compare2026-11-04 22:10UTC is not a current remote query. No branch/commit/push/PR/merge/deploy/actual DB/account/data/browser/external call.
- Target5/5, type/lint PASS. CI-connected npm script with appended name-filter argument actually ran115/115 (filter not applied by current command path); no further full run. Initial lint test-variable naming rule fixed via module→modulePath; assertions/domain behavior unchanged. Build not rerun because this unused Domain module has no runtime consumer; previous picker build is separate evidence.
- Independent read-only review found no P1/P2; final5-file manifest verifies allowed delta including this status hunk. Existing raw history API still returns raw JSON/note/actor while UI projects; mapper is not an API redaction/security fix. Actual browser/platform/D1/remote CI NOT_RUN. See docs/LEGACY_FIELD_EVIDENCE_VIEW_CANDIDATE.md.

## Field finding upper-level selection — isolated local candidate

- Canonical UI contract §5/§9 requires generic upper-level choice above the legacy mapper. Added four optional observation groups → explicit existing evidence button, with no default or write on group selection. Existing8 codes and submitFieldCheck payload, correction/action/resolve/history and canReview/sending boundaries are unchanged. Species-specific/multiple findings remain outside this API contract and are not claimed complete.
- Writer=root; separate snapshot `/workspace/scratch/nongtori-finding-picker-J8KP1X` descends from combined105 candidate. No original candidate/user/index modification, Git branch/commit/push/PR/merge/deploy, actual DB/account/data, remote service or browser access. Last parent remote evidence main3547c552 identical2026-11-04 22:10UTC, not current remote state. Project50:50 is work allocation, not a product rule.
- Local target5 and related UI19 PASS; actual test:workflows110/110 PASS (previous combined105+new5), TypeScript/lint/build PASS. Initial test-only TS7022 resolved by explicit number annotation without any/ignore or runtime change. Existing CI list preserved with one new test file appended. Synthetic hooks and fresh memory API bindings do not prove browser/platform/operating D1 acceptance. See docs/SCOUTING_FINDING_PICKER_CANDIDATE.md for limits and handoff.
- Independent read-only review found no new P1/P2. Clarified that existing secondaryEvidence JSON is not an implemented typed species/multiple-finding contract, and separate picker callbacks plus API tests are not browser UI→API E2E. Dedicated Advisor unavailable, not performed. Browser/remote CI remain NOT_RUN.

## Original lookup CI connection and patch split — local follow-up

- Parent official compare at2026-11-04 22:10UTC: main3547c552b12a17e050bb11160415906eb467fa42 identical, ahead/behind0, files[]. This resolves base comparison at that timestamp, not later remote status. No fresh remote write/query here.
- Existing App workflow invokes test:workflows; appended the two original-lookup tests without deleting/reordering existing tests. Local npm run test:workflows PASS99/99 (history candidate92+original7), Node24. Remote Node22 CI NOT_RUN. Existing frozen original12/history8/photo5 and user6/index remain untouched; only descendant package.json and these documentation hunks changed. No production code changes.
- Ordered candidates: history8 → original12 delta (shared ACTIVE_WORK, ScoutingHistory, history reader, CSS) → CI3 (package.json, ACTIVE_WORK, original candidate doc). Photo5 is separate; its package.json test-list hunk needs additive reconciliation, not whole-file replacement. Split artifacts and forward/reverse hash rehearsal live outside the source snapshot.
- Independent read-only CI/hunk review found no P1/P2; clarified initial13:48UTC versus follow-up22:10UTC remote evidence in the candidate doc. No additional test run or browser acceptance is implied by that review.

## Out-of-window original field check — isolated local candidate

- Descendant snapshot: `/workspace/scratch/nongtori-original-check-mKGZW7`; frozen history8, photo5 and original6/index are preserved separately. Known main3547c552/tree0581e88a from parent evidence, not a fresh remote lookup. No Git branch/commit/push/PR/merge/deploy.
- Added explicit read-only `GET /api/scouting-original-check` with active membership and existing viewHistory permission, farm/location/check JOIN, no-store, minimal original code/time projection. No bootstrap/DDL/write, schema, permission or mutation activation change. Missing schema fails503; absence404 is not a corrected diagnosis.
- Out-of-window correction offers manual original lookup in current ready history only. No eager request, POST, history-limit increase or original overwrite. Scope/cleanup sequence rejects late success/error; retry clears old details; failed/denied lookup does not imply pest absence. Four-language copy and existing44px button styles reused.
- Local target7/7, affected history/scouting22/22, TypeScript/lint/build PASS. Independent read-only review separate from unavailable Advisor. New test files are directly executed locally, not yet added to the explicit CI test list (shared photo package.json candidate deliberately untouched). No remote CI/full-suite rerun/browser/hosting/realD1 acceptance claimed. See docs/SCOUTING_ORIGINAL_CHECK_CANDIDATE.md.

## Selected-location scouting history — isolated local candidate

- Known main3547c552b12a17e050bb11160415906eb467fa42/tree0581e88a92520e3ede008f867454f2578d6ed034 from parent official evidence; source snapshot `/workspace/scratch/nongtori-scouting-history-xCYgO5` reconstructs that known content. Current newer remote refs/open PR writers cannot be queried here. Existing original dirty/index and photo-guidance4/CI5 candidates preserved; no new branch/commit/remote write.
- PROJECT_SCOPE V1 MUST CASE/history and PEST_SCOUTING_UI_V1_CONTRACT§4 history action were not connected in selected detail. Added explicit recent-history GET panel using existing scoped scouting-history API; observations/checks/corrections/actions/alerts/case events remain separate. No diagnostic inference, forced field input, model/threshold/API/schema/auth change. Limit50 per family is stated, not full archive completeness or pest absence.
- Scoped request sequence/layout invalidation ignores old farm/location/unmount responses; initial error is not empty; explicit auth/target denial clears old records; unknown transport error may retain clearly stale same-scope rows. Safe projection excludes raw notes/actor/JSON. Correction links preserve originals; invalid dates show unknown rather than JavaScript calendar normalization. Existing server bootstrap is unchanged and tested on synthetic memory only.
- Final actual existing test:workflows PASS92/92 (baseline86+new history6), type/full lint/build PASS; target22/22 before final date regressions, all included in final full run. Existing CI lists already cover edited scouting-ui/scouting-hardening files, so package/workflow edits are unnecessary. Independent read review's calendar/accessibility findings fixed and rereview PASS; not Advisor/operational/browser acceptance.
- Candidate8 paths and evidence are in docs/SCOUTING_HISTORY_UI_CANDIDATE.md and external manifest. No path overlap with photo5-file candidate. New implementation remains uncommitted and unpublished. Browser/hosting/actual DB/data NOT_RUN; no previous access denial retried or bypassed. Next gate is exact-diff/current-main review and separate publication approval, not deployment.

---
## 2026-11-24 pest catalog readiness and thermal-first policy alignment

Status: **POLICY_DOCUMENTS_UPDATED / APP_AND_MODEL_RUNTIME_UNCHANGED**.

- `docs/PEST_AND_RECORD_WORKFLOWS.md` policy update commit `2b729276fa8e1fc72ca4b17f621ab638d90393a8`: six record-only pest/disease catalog entries are not inferred as trained/validated inference capabilities. Confirmed public RGB dataset evidence is separated from missing/unknown per-class data readiness; readiness stages and inference/deployment stages are independent future contracts. New pest-specific data is source/license/split audited rather than silently treated as ready.
- `docs/THERMAL_MITE_RISK_V001.md` policy update commit `ab5bc5611aa3eb415f9b230977105ac9f1adf80d`: thermal/env/history mite-risk early scouting remains primary. RGB direct mite detection and ZERO/VFM few-shot are auxiliary and research only. Radiometric units/reference, independently confirmed labels and temporal/farm holdouts are required; no sign-fixed thermal assumption, fabricated species diagnosis, or training before label/split readiness.
- Respect paper-aligned RGB benchmark architecture and epochs/patience; later independent tuning only with validated evidence. Existing public reference datasets and incomplete/unknown local field assets are not silently upgraded to operational field-ready status.
- Pending: inspect current local media & label linkage and runtime; evaluate missing disease/pest datasets separately, implement readiness state UI/model contracts only after design/QA gates and branch lease. No new inference worker, dataset collection, training job, migration, branch, deployment or GPU benchmark was performed in this policy-only update.
- Existing main and open PR workstreams are preserved. No source data, secrets or model weights changed.

---
## 2026-11-20 ML optimization adoption and GPU throughput workstream

Status: **DOCS_INTEGRATED / BENCHMARK_NOT_RUN / LOCAL_RUNTIME_REQUIRED**.
Requested scope: AWSKRUG Superb AI ZERO scratch VFM, zero-shot/few-shot and benchmarks; apply useful techniques to Nongtori; improve historical half-day training time with realistic single RTX 4060 optimization. Target 2027-03, contingency 2027-06.

### Completed in this session (GitHub main, documentation-only)

- `docs/MODEL_IMPROVEMENT_STRATEGY.md`: detailed adoption strategy, gating, priority, acceptance, few-shot/zero-shot distinction; commit `921d9fc862329d9b517e56006009ca84072983a9`.
- `docs/ML_EXECUTION_ENVIRONMENT_POLICY.md`: A0–A5 CPU worker/cache/AMP/batch/prefetch profiling, controlled GPU speed measurement; commit `3de5be909ef6abb65e0f2568d846f7638e3f1f3f`.
- GitHub main static code inventory (not local runtime proof): YOLO11 Large source-reference workers 4 / 100 epochs / 1024 imgsz; mite field PyTorch DataLoader workers 4 and CUDA pin_memory; ripeness v001 workers 2 and pin_memory false; existing validated crop cache reuse. Reuse existing logging and metrics instead of implementing a duplicate system.
- Remote GitHub branch budget was **main + 4 feature branches = 5/5**, open PRs #26, #97, #102, #109. No new branch or PR, no deletion/merge or activation.
- Scope respects existing mite morphology PR #102; model performance baseline and local latest assets/checkpoints remain **UNVERIFIED**.

### First execution gate (next local GPU task)

1. Reconcile `ACTIVE_WORK.md`, current local uncommitted changes, branch/PR #102 and model code; mark ALREADY_DONE/IN_PROGRESS/NEW/BLOCKED. Do not replace/overwrite current work.
2. Locate original half-day run log and identify stage durations; if missing, capture new A0 measured baseline (do not assume 12 hours precisely).
3. Confirm canonical snapshot readiness and freeze checkpoint/config/seed/split, then run a short same-data benchmark with worker 0/2/4/8 followed by cold/warm cache, AMP verification, batch/prefetch as supported.
4. Capture wall-clock vs epoch durations, image throughput, load wait, GPU utilization/VRAM, validation quality; separate warmup and cache build. Use immutable artifacts and SHA.
5. Select A5 full-run candidate only if screening supports speed improvement without metric regression. No fixed test tuning, no paid cloud GPU and no simulated PASS.
6. After baseline, evaluate small-object tiled inference and conditional few-shot experiments only if field label/split readiness meets gates.

### Evidence and pending status

- NOT_RUN: local GPU benchmark, training jobs, dataset re-acquisition, actual model performance comparison, full app tests/browser QA.
- NOT_DONE: new application/model code, new dataset snapshot, inference worker enablement, deployment, main merge of open PRs.
- Follow canonical `docs/MODEL_EXPERIMENT_EVIDENCE_POLICY.md`; real run evidence is required before any claimed metric or portfolio outcome.
- Sources: AWS https://aws.amazon.com/ko/blogs/tech/amazon-sagemaker-hyperpod-superbai-zero-foundation-model/ and user-supplied AWSKRUG 2026-11-26 session agenda.

---
## Manual confirmation publication preparation — no remote writes

- Exact scope remains the11 files inventoried in `LOOKUP_REVIEW.md`; detached local source `d012be6`, parent-confirmed main `7ef6e546a18c6cd9267d8d4986d5439ca39a5476`/tree `8595d1a93f6c9d16222ef8ffb80220506910d684`. Current remote main/heads/open PRs/rules are UNKNOWN: no GitHub connector is callable here and prior denied remote paths were not retried. Cached origin/main57c7e01 and local branch labels are not current remote evidence.
- Prepared repository-external `confirmation-candidate.patch`, containing all11 files including the3 untracked additions; application check against an archived known-main-equivalent baseline and reverse check against current candidate PASS. Baseline8 changed tracked files match local HEAD blobs and3 additions are absent there. No actual patch application/staging/commit/branch/push/PR/main operation. Manifest, handoff and exact pending remote queries are in `PUBLICATION_PREPARATION.md` and `confirmation-candidate-manifest.json` under `/workspace/scratch/nongtori-retry-followup-evidence-KQXbXf`.
- Existing App workflow matches app/tests/package changes and runs workflow tests→lint→build on PR; package scripts include both new test files. It has no push trigger and no explicit TypeScript step. Existing local86/86, TypeScript, lint and build results remain applicable to unchanged product/test hunks; only status documentation changes in this preparation. Data/ML research workflows are not path-triggered by these11 files, so do not manufacture a Data CI PASS or dispatch training. No workflow/config/schema/activation change is proposed.
- Proposed next approval: only these11 files into one scoped commit on one available new branch and a Draft PR targeting latest main, normal push and exact-head App CI verification. Branch name `feat/scouting-result-confirmation-v001` is a proposal, not created or reserved. First verify fresh remote branch budget (main included, cap5), existing writer/PR duplication and latest base diff. Old PR107 branch-count exception does not transfer; no branch deletion/reuse/force push.
- Main integration is a separate approval gate after latest-base comparison, exact candidate CI, required review/rules/conflict checks and deployment/deletion-trigger review. No protection bypass. This change stays default-off; actual browser/hosting/D1/privacy/quota/retention/activation acceptance remains separate. Existing denial is not bypassed. No Render/Sites deploy; external integrations are not proven absent.

## Manual confirmation separate review — local only

- Baseline/source/workspace remain the manual confirmation candidate below. Remote latest main could not be re-read through the already-blocked official paths; no retry/bypass. Parent-confirmed main `7ef6e546a18c6cd9267d8d4986d5439ca39a5476` matches local baseline tree `8595d1a93f6c9d16222ef8ffb80220506910d684`; this does not prove absence of subsequent remote commits.
- QA scope: key/auth/farm/target/hash boundaries, concurrent confirmation, unknown/error/conflict preservation, body limits/cache/privacy, and late response across farm/member/permission/roundtrip/unmount. Independent read review found one P2 in confirmation and explicit same-key retry: old render callbacks could refresh an old farm or apply stale feedback. Reproduced before repair (`review-scope-before.tap`, 5 requests versus expected4); a passive-effect invalidation attempt still failed the commit-before-passive window (`review-passive-window-before.tap`, 4 versus expected3).
- Minimal product repair: `ScoutingQueue.tsx` commit-synchronous context generation via useLayoutEffect, invalidated by farm/member/permission/capability changes and unmount. Confirm/retry ignore stale result/error and do not start stale list reload; after a current result starts load, the generation is checked again before onChanged. No server auth policy, receipt/key semantics, schema or default activation change.
- `tests/scouting-mutation-status.test.ts`: PASS10/10 including one grouped callback regression with60 combinations (2 timings ×2 manual actions ×5 context changes ×3 outcomes); these are not60 separate Node tests or browser tests. Added duplicate busy-lock/failure recovery and invalid key/operation/malformed/oversized body non-disclosure checks. Hook harness executes production callbacks/client with deterministic test hooks, not DOM acceptance. Load-in-progress context change is supported by the post-await guard and independent code review, not directly reproduced by that60-case group.
- Final complete workflow PASS86/86 (`review-workflows.tap`), TypeScript `--noEmit --incremental false`, changed-file ESLint, vinext build (`review-build.log`) and diff check PASS. Independent rereview found no remaining new P1/P2 in this scope. Prior83/83 is pre-review evidence. Original six dirty files match recorded SHA256s and logical staged entries still hash to `33aed31f149dcdd7f307b50de237256ab0b110953bd74e8662da0e99922c9276`; no raw index-byte identity claim.
- Combined local candidate remains11 files; this review changes only ScoutingQueue, lookup regression test and this status section. Exact scope/commands/limits: `/workspace/scratch/nongtori-retry-followup-evidence-KQXbXf/LOOKUP_REVIEW.md`. No commit/push/PR/main/DB/deploy/activation. Browser, real platform identity and operational D1 are NOT_RUN. Existing global feedback surviving a subsequent context switch is a separate baseline UX limitation, not evidence of a new private-data leak. Test React hook replacement is limited to this test process; later component reuse in that same file would require isolation.

## Manual uncertain-save confirmation — local follow-up

- Baseline: parent-confirmed merged main `7ef6e546a18c6cd9267d8d4986d5439ca39a5476`, tree `8595d1a93f6c9d16222ef8ffb80220506910d684`. Local source `d012be6` has that same tree; relevant 29 files were also compared individually (evidence: `/workspace/scratch/nongtori-retry-followup-evidence-KQXbXf/main-file-comparison.json`). This is parent metadata plus local object evidence, not a successful remote fetch in this executor.
- New manual result-only action uses read-only POST `/api/scouting-mutation-status`: original key/operation/body stay out of the URL; current membership, review permission, farm/target ownership and canonical payload hash are checked. No original mutation POST, receipt reservation, quota consumption, bootstrap, schema change or write is performed. Lookup is allowed independently of mutation quota exhaustion, but remains default-off under the existing capability.
- A matching receipt returns its original result; a missing receipt is UNCONFIRMED, never proof of failure or permission to rotate keys. Errors/conflicts keep the in-memory uncertain request. No automatic retry/new key, browser persistence, reload recovery, receipt expiry or activation was introduced. UI defaults remain disabled. Four-language copy distinguishes result lookup from explicit same-key save retry.
- Synthetic handler/client regression: new lookup 7 plus existing pending/lifecycle 12 PASS19/19; complete workflow suite PASS83/83 with an external-fetch denial guard. TypeScript, ESLint and diff checks PASS. Independent read-only review found no new product P1/P2; its test-script omission was corrected in both existing scripts before the complete run.
- Evidence: `/workspace/scratch/nongtori-retry-followup-evidence-KQXbXf/lookup-workflows.tap` and `lookup-build.log`. Direct installed `node node_modules/vinext/dist/cli.js build` PASS (route-classification advisory retained); an initial incorrect CLI path failed before execution and was corrected using the installed package's bin entry. Tests use isolated in-memory SQLite; this is not operational D1 or browser acceptance. Real hosting/identity, browser pixel checks (existing access restriction), operational privacy/rate/quota/retention and rollout remain NOT_RUN/HOLD. Advisor runtime unavailable; independent code review is not an Advisor consultation.
- All follow-up changes remain uncommitted in `/workspace/scratch/nongtori-postmerge-retry-followup`; no GitHub publication, live DB access, activation, main change or Render/Sites deployment. Original checkout and other worktrees are preserved. Older dated sections below are historical evidence, not current publication status.

## Scouting response-loss replay investigation — 2026-10-30

- Base: `39db0b10750e1b3c3b8122a6717a8a480c3f8ec2`. Investigation only; preceding correction-entry repair preserved separately and uncommitted.
- Real handler + in-memory SQLite reproduction: first server write succeeds, client response is discarded, same JSON (including timestamp) is resent. Checks/corrections/actions each append twice; correction audit events also duplicate. Resolve replay returns 400 after the first close, with one RESOLVED event.
- `node --import ./tests/register.mjs --test tests/scouting-response-loss.test.ts`: PASS 1/1 characterization of the gap, NOT an idempotency acceptance pass. No external calls, live DB, schema/API/policy change.
- Existing V2 append-only contract and bootstrap idempotency do not guarantee POST replay safety. UI has no operation key; services generate fresh IDs; DB has no operation-key uniqueness. Durable remediation needs API request identity and storage/atomicity decisions; no implementation attempted in this scope.
- New investigation files: `tests/scouting-response-loss.test.ts`, `docs/SCOUTING_RESPONSE_LOSS_AUDIT.md`, and only this ACTIVE_WORK section. See audit for options, impacted layers and required decisions.
- Approval inventory: correction-entry repair remains its separate four-file unit (`ScoutingQueue.tsx`, `tests/api-authorization.test.ts`, `tests/scouting-correction.fixture.tsx`, its ACTIVE_WORK section); response-loss evidence is the three-file unit above. Shared ACTIVE_WORK must be staged by section. Neither is committed/pushed.
- Next step: review the additive operation-key/atomic receipt design and authorize an API/schema implementation scope before a durable fix. Live TCP loss, concurrent replays, deployed D1, restart/crash, and recurrence-between-retries remain NOT_RUN.
- Design follow-up (documentation only): expanded `docs/SCOUTING_RESPONSE_LOSS_AUDIT.md` with optional keyed-client compatibility, actor/farm/operation scope, canonical payload conflicts, one-table receipt proposal, atomic unique-claim batch and zero-row guard proof, result replay, expiry tombstones/privacy/logging, explicit retry/offline/reload limits, acceptance plan and separate implementation/publication/hosted-test/migration approvals. Advisor transport unavailable (no installed executor skill root); separate independent document review requested. No production code, migration file, test, DB or runtime change in this design step.
- Independent document review completed: no P1; P2 canonical-version replay and resource bounds accepted and incorporated. Proposed UUID/body/response byte limits and mandatory bounded rate/storage budgets documented; quota values remain a rollout decision. Draft acceptable, implementation readiness HOLD until D1 guard/case/retention/quota/reload choices are resolved. Advisor consultation and hosted D1 validation remain unavailable/NOT_RUN; amendment reviewed by root only.

## Post-merge retry lifecycle regression candidate

- Parent reports PR107 merged to main `7ef6e546a18c6cd9267d8d4986d5439ca39a5476`; subsequently supplied tree metadata matches local source `d012be6` and the relevant 29 file comparisons. This is not a direct remote fetch. Original checkout/worktrees are preserved.
- NEW local test-only candidate: tests/scouting-retry-lifecycle.test.ts. Five grouped scenarios cover four real handlers plus memory client through committed response loss, membership403 then restoration/replay with unchanged key; concurrent same-key conflicting payload; nested canonical order/omitted time; aged receipt still counted in synthetic quota; strict opt-in/limit activation checks. Synthetic in-memory fixture only, no actual D1 or product bootstrap.
- Product code, schema, migration, runtime config and activation were not changed. Aged timestamp is a synthetic condition, not an adopted retention duration; no deletion or expiry protocol introduced. UI/request persistence/reload recovery remain outside scope.
- Target command: node --import /workspace/scratch/nongtori-main-integration-check-ol5J5b/no-external-fetch.mjs --import ./tests/register.mjs --test tests/scouting-retry-lifecycle.test.ts tests/scouting-idempotency.test.ts tests/scouting-pending-intent.test.ts. PASS22/22 (5 new +17 existing); final TAP and review are in /workspace/scratch/nongtori-retry-followup-evidence-KQXbXf. No remote requests/deployment/commit/push were initiated.
- The new test is explicitly appended to existing test:scouting-idempotency and test:workflows scripts in package.json; no new workflow or remote CI execution. Independent review tightened lifecycle status/code assertions, with codes checked outside rejected transport promises to avoid swallowed assertion errors. Final new5/5 PASS; prior combined22/22 (new5+existing17) is recorded separately.
- Baseline tree/file comparison gate is closed by the evidence above. This three-file test/script/status unit remains local, alongside the separate manual lookup follow-up. Operating D1, browser, privacy/retention/byte/rate budgets and rollout remain NOT_RUN/HOLD. Existing main merge does not authorize feature activation.

## Isolated keyed scouting V1 candidate — 2026-11-02

- Base: Draft PR106 `6bad1d4359093294149329333f9b7aa789ebac45`; detached `/workspace/scratch/nongtori-idempotency-implementation-20261102`. Candidate only, uncommitted/unpushed. Original checkout's six dirty files/index and published PR106 worktree preserved.
- Approved implementation and schema-file preparation only. Server keyed path defaults off; explicit capability and synthetic-test quota config required. UI opt-in false and stable member scope required. No actual environment value changed, no application consumer enabled.
- Four actual keyed handlers reuse service behavior and collect Repository writes with receipt+named quota guard in one batch. Same scoped key/payload returns original response; conflicts409. No new case/version precondition, role change, historical correction meaning or audit type. Default/no-key path remains legacy and non-idempotent.
- New schema definitions and additive0020 SQL are prepared only; neither db/index.ts nor db/scouting-runtime.ts was modified or executed. Tests seed only a new synthetic binding through fixture SQL. No old development/production DB or bootstrap is used.
- Memory-only pending UI rejects actor/farm/body switches. Sticky uncertainty prevents discarding an old key after a later4xx; no automatic POST/key rotation, persistent sensitive input, reload recovery, receipt expiry or deletion.
- Independent read-only reviewer found fourP2 boundaries (unknown planning error, actor switch, rejection reset on retry, sticky uncertainty). All were addressed with regressions; re-review found no remaining P1/P2 in the isolated scope. This is not Advisor consultation or operational approval. Advisor runtime remains unavailable.
- Current executed checks and exact commands are recorded in `/workspace/scratch/nongtori-idempotency-evidence-20261102-mS2wyL/REPORT.md` and targeted.tap. New handler/client tests plus local D1 integration and selected UI/domain/asset/navigation regressions are used instead of running bootstrap-based legacy suites. Full workflow/real browser/hosted D1 remain NOT_RUN.
- Publication preflight follow-up: baseline/candidate compiler diagnostics exactly match8 including file/position/code/message; all17 changed TS/TSX files are in the strict compiler program with no new diagnostics, but full tsc remains FAIL. Existing40 checks were10 real-handler/SQLite-adapter,7 mock-client,1 actual local-D1 integration and22 selected pure/SSR/source regressions. Local D1 test expanded in-place to3/3 PASS for all four real handlers, response-loss replay after close, authorization/revocation/full-quota replay and remaining operation tail-failure rollback. Existing39 unaffected checks reused, not a fresh42-test run. See `TYPE_AND_BINDING_REVIEW.md` and local-d1-expanded.tap. Bootstrap suites use in-memory fixtures; they are not intrinsically live-DB calls, but were excluded by this step's no-bootstrap/autoDDL boundary, not by a missing test runner.
- Lint/build passed. Optional `tsc --noEmit --incremental false` fails with the same8 diagnostics reproduced on unchanged Draft106 (NotificationBridge and pre-existing api-authorization test types); unrelated errors were not repaired or suppressed. pnpm script invocation encountered environment dependency-check/install-path ENOENT before tests; direct installed Node/tool entrypoints are used, with no successful dependency install.
- Schema, API/runtime activation, retention/privacy, byte/rate budgets, actual D1 proof and rollout remain separate gates. Render/Sites deployment, main merge, commit/push/PR creation, real data/account/config changes are forbidden in this step.

## Correction rejection / explicit VOID contract coverage — 2026-11-01

- Verified base: detached HEAD `f0d5f7f22763791ca44429058be759f96b0ce92e`; remote workstream `feat/thermal-mite-risk-v001` and PR #105 head match. Existing correction-panel and response-loss investigation changes remain uncommitted and preserved. N-14/N-15 publication is complete per parent; the older photo/video sections below describe their pre-publication evidence, not current publication status.
- New scope: one test in `tests/api-authorization.test.ts` plus this section only. No application logic changed. Existing V2 append-only correction contract already handles these cases; this closes missing rejection/VOID evidence rather than claiming a new repair.
- Real correction POST handler through service/repository and isolated SQLite: seven rejected requests (missing/unknown replacement, invalid correction kind, nonexistent original, oversized note, foreign-farm member, own-farm request targeting a foreign original) preserve complete snapshots of original checks, corrections, location projections, cases, case events and alert events. A subsequent explicit valid VOID returns WATCH, retains the original row unchanged, increments state version once and appends exactly one correction and one case event with the expected actor/reason.
- Target: `node --import ./tests/register.mjs --test --test-name-pattern='rejected field-check corrections' tests/api-authorization.test.ts` PASS 1/1. Initial test run failed only because SQLite returns null-prototype rows; normalize the two literal-comparison rows without removing field assertions, then PASS. No production failure reproduced.
- Regression: `pnpm test:workflows` PASS 54/54 on the combined existing dirty tree; targeted ESLint and `git diff --check` PASS. Build not rerun for test/document-only changes. These results are local, not CI for a new SHA.
- NOT_RUN: browser access remains policy-blocked; no retry or alternative access attempted. Hosted DB/R2, real identity, external delivery and full UI-to-handler acceptance remain unverified. A definite validation rejection followed by a corrected request is not a committed-but-response-lost retry; durable idempotency remains HOLD, including D1 atomic guards, recurrence scope, retention, quota and reload decisions.
- Publication ownership: this new test and this section are an additional two-file/hunk unit, distinct from the prior correction-panel four-file unit and response-loss three-file unit. Both shared files must be staged by hunk, not wholesale. No commit, push, main merge, deployment, migration, data/secret/runtime-setting change or GPU work performed. Next gate: approve the exact correction-panel/publication hunks separately from idempotency design or implementation.

## Field-check correction entry after queue removal — 2026-10-30

- Base / PR HEAD: `39db0b10750e1b3c3b8122a6717a8a480c3f8ec2`; local uncommitted repair. Parent confirmed App run `40992686745` and Data Pipeline run `40992686734` success for that base; this local diff has no CI result.
- Contract: `docs/PEST_SCOUTING_OPERATIONS_V2.md` §1 requires immediate correction of the last field input without deleting the original.
- Reproduced UI defect: select a location → record `NO_VISIBLE_EVIDENCE` → refreshed attention list becomes empty → selected detail disappears → nested correction panel disappears. Before repair, real Chromium fixture reported `passed:false`, `correctionAvailable:false` and only the field-check POST (`/tmp/nongtori-scouting-qa-qY2gOK/correction-before.png`).
- Minimal repair: render the existing correction panel outside the selected-detail/list branch; retain its saved fieldCheckId and location label and scope it to its original farm. Existing review permission and sending-disable guards remain. No API/service/domain/schema change.
- Regression evidence:
  - `tests/scouting-correction.fixture.tsx` is a browser-only isolated fixture of the production component: open row → expand field-check inputs → save → empty list → REPLACE or VOID, and a failed correction followed by retry. Checks exact farm/check IDs, correction kind, replacement code, and reason. Final browser results all `passed:true`, no horizontal overflow at 390x844; panel also inspected at 1440x900. Screenshots: `/tmp/nongtori-scouting-qa-qY2gOK/correction-*-final.png`.
  - Browser fixture POST/GET responses are deterministic mocks, not a production DB integration. A separate new scenario in `tests/api-authorization.test.ts` executes real observation/check/list/correction handlers with in-memory SQLite: no-visible check exits attention list; correction by saved ID restores CONFIRMED; raw evidence stays NO_VISIBLE_EVIDENCE.
  - `node --import ./tests/register.mjs --test tests/api-authorization.test.ts`: PASS 17/17; `pnpm test:workflows`: PASS 51/51; `pnpm lint`: PASS; `pnpm build`: PASS; `git diff --check`: PASS.
- Files: `app/features/pests/presentation/ScoutingQueue.tsx`, `tests/api-authorization.test.ts`, `tests/scouting-correction.fixture.tsx`, and this ACTIVE_WORK section. No commit/push/merge/deploy performed.
- NOT_RUN: live hosting/DB/device field acceptance, full browser-to-real-handler integration, and retries where the server committed but the response was lost. The retry fixture fails before saving; it does not prove idempotency under ambiguous delivery.
- Next safe investigation: inspect existing mutation request-ID/idempotency contracts before proposing handling for committed-but-response-lost retries; do not auto-retry writes without that contract.

## Paired video upload failure cleanup — 2026-10-30

- Base: `39db0b10750e1b3c3b8122a6717a8a480c3f8ec2`; local uncommitted/unpushed repair, independent of the photo cleanup and prior correction/audit changes.
- Reproduction: the real video POST handler with isolated FILES Map and SQLite left one late RGB object after thermal failed and catch deleted keys early. Target command `node --import ./tests/register.mjs --test --test-name-pattern='paired video storage failure' tests/api-authorization.test.ts`: before FAIL (0/1), expected 0 objects but observed 1.
- Minimal repair: `app/api/video-upload/route.ts` waits for all put outcomes via Promise.allSettled, then throws a rejected outcome into existing cleanup before any session/video-asset DB batch. Existing upload size/type/location validation, permission, 400/201 response and schema remain unchanged.
- After: target PASS (1/1, both RGB-first-failure and thermal-first-failure permutations). Each failed attempt leaves 0 fixture objects and no session/video-asset row delta. Explicit clean retry returns 201, saves exactly one session and two videos, preserves zone and UPLOADED_AWAITING_FRAME_EXTRACTION, and every stored asset key exists in the fixture Map. `pnpm test:workflows` PASS (53/53), `pnpm lint` PASS, `pnpm build` PASS, `git diff --check` PASS.
- This unit owns `app/api/video-upload/route.ts` upload-await hunk; `tests/api-authorization.test.ts` only the final test named `paired video storage failure cleans up delayed sibling puts and permits a clean retry`; and only this ACTIVE_WORK section.
- Photo unit still separately owns `app/api/pest-capture/route.ts`, the paired-photo test in `tests/pest-records.test.ts`, and its ACTIVE_WORK section. The correction-entry unit owns the separate no-visible-evidence scenario in `tests/api-authorization.test.ts`; staging that entire shared file would mix two units. ACTIVE_WORK must also be staged by section.
- No server, actual R2/DB/source data, external delivery, model, schema/API/permission change, commit/push/deployment. Idempotency design remains HOLD.
- NOT_RUN: real storage transport/late remote commit after a rejected put, delete failures, never-settling put, worker termination and ambiguous DB commit. Fixture completion and successful delete do not establish recovery guarantees for those cases.
- Next gate: review this three-file/hunk unit alongside the independent photo unit; obtain publication approval before commit/push. No additional storage or API redesign is included.

## Paired pest photo upload failure cleanup — 2026-10-30

- Base: `39db0b10750e1b3c3b8122a6717a8a480c3f8ec2`; independent local repair, uncommitted/unpushed. Correction-entry four-file unit and response-loss investigation three-file unit preserved.
- Confirmed gap: `receivePestCapture` used fail-fast Promise.all for RGB/thermal object writes. When thermal rejected before a delayed RGB put completed, catch deleted the scheduled keys too early; RGB later finished and left an orphan despite a failed response. Existing tests covered accepted catalog targets and authorization, not this failure ordering.
- Before fix: `node --import ./tests/register.mjs --test tests/pest-records.test.ts` FAIL (5/6); new deterministic delayed-put fixture found 1 leftover object, expected 0.
- Minimal fix: await all put outcomes with Promise.allSettled, then throw a rejected outcome into existing cleanup. Only after every put has settled may failure cleanup run. Existing 400/201 responses, authorization, catalog and DB schema remain unchanged.
- After fix: same target PASS (6/6). Failed paired upload leaves 0 isolated objects and no new session/assets; explicit retry after the injected storage failure saves exactly 1 session and 2 assets. `pnpm test:workflows` PASS (52/52), `pnpm lint` PASS, `pnpm build` PASS (existing proxy warning), `git diff --check` PASS.
- Owned files/hunk: `app/api/pest-capture/route.ts` upload-await hunk; `tests/pest-records.test.ts` new delayed-sibling cleanup/retry scenario; only this ACTIVE_WORK section. No new API/storage abstraction or migration introduced.
- Evidence uses a separate in-memory object Map and existing SQLite fixture; no server/browser, actual R2/DB, user data, external delivery, model or account action. No real source file was deleted.
- NOT_RUN: hosted R2 transport, never-settling uploads, delete failures, database commit ambiguity, worker termination and full browser upload. This does not solve response-loss idempotency; that design remains HOLD. Cleanup cannot be guaranteed if the worker dies or deletion fails.
- Next safe gate: separately reproduce the analogous fail-fast paired-video path in `app/api/video-upload/route.ts`; do not assume photo evidence proves video behavior. Publication of this three-file unit needs its own approval.

## Notification panel load states — 2026-10-30

- Validation base: `399e1a21282e3bf7786aa5176bd0e89bc0f1c0cf`. N-13 approved; notification implementation is recorded in this separate commit. Publication SHA and CI results are reported separately.
- Fixed initial failure displaying successful empty-inbox copy. Added explicit loading, error/retry, successful empty, and stale-list states. Snapshots are farm-scoped; superseded GET responses cannot replace the current farm snapshot. Authorization, notification delivery, consent, API, and database contracts are unchanged.
- Reproduction: `node --import ./tests/register.mjs --test tests/notification-center.test.ts` initially FAIL (4/5); after implementation PASS (5/5).
- Final gates: `pnpm test:workflows` PASS (50/50), `pnpm lint` PASS, `pnpm build` PASS; `git diff --check` PASS.
- Real Chromium isolated fixture: mobile 390x844 loading/error/empty/retry/stale/farm-switch with delayed old response PASS; desktop 1440x900 error and delayed response PASS. No horizontal overflow. Local screenshots: `/tmp/nongtori-scouting-qa-qY2gOK/notification-*.png`. Fixture empty response used an inconsistent unreadCount=1; empty-copy behavior was checked, but badge consistency is not acceptance evidence.
- NOT_RUN: live hosting/identity, production DB, real delivery, consent changes, complete product browser acceptance. Browser fixture uses only the production presentation component and deterministic mock GET responses.
- Approved commit split (N-11/N-12/N-13; shared document sections are staged separately):
  1. Auth harness: `tests/support/test-identity-provider.ts`, `tests/test-identity-provider.test.ts`, `tests/api-authorization.test.ts`, `package.json` test:auth-harness script, `docs/TEST_AUTHENTICATION_HARNESS.md`, `docs/DEVELOPMENT.md` test-auth section; ACTIVE_WORK only the test-auth section plus N-10 publication/CI synchronization.
  2. Scouting load states: `app/features/pests/presentation/ScoutingQueue.tsx`, `app/features/pests/presentation/scouting.css`, `tests/scouting-ui.test.tsx`; ACTIVE_WORK only the scouting data-trust section.
  3. Notification load states: `app/features/notifications/presentation/NotificationCenter.tsx`, `app/features/notifications/presentation/notification-load-state.ts`, `app/features/notifications/presentation/notification-center.css`, `tests/notification-center.test.ts`; ACTIVE_WORK only this notification section.
- Publication approval: N-11/N-12/N-13 confirmed on 2026-10-30 for the above three separate commits, normal push to existing PR #105 after remote comparison, and CI verification. Main merge/deployment and runtime settings remain excluded.

## Scouting queue data-trust states — 2026-10-30

- Workstream: `feat/thermal-mite-risk-v001` / PR #105.
- Base / current PR HEAD: `399e1a21282e3bf7786aa5176bd0e89bc0f1c0cf`.
- Status: `SCOUTING_LOAD_STATES_VERIFIED` (N-12 approved; implementation recorded in this separate commit; publication SHA and CI reported separately; not merged or deployed).
- Selection reason: pest scouting is a Portfolio V1 MUST workflow, but its initial request failure rendered the successful zero-row all-clear copy at the same time. A farm switch could also retain an older farm snapshot, and a superseded response could overwrite the newer farm load state.
- Scope:
  - a connected farm starts in an explicit loading state rather than briefly appearing empty;
  - an initial load failure renders an error, recovery guidance, and a 44px retry action without claiming that no zones need attention;
  - only a successful zero-row response renders the existing all-clear state;
  - a same-farm refresh failure preserves the last successful rows and labels them as the last loaded list;
  - stored rows are projected only when their farm ID matches the current farm, and a monotonically increasing request ID prevents an older response from overwriting a newer load;
  - normal list/detail/actions, role checks, API payloads, persistence, and scouting domain policy are unchanged.
- Changed product files: `app/features/pests/presentation/ScoutingQueue.tsx`, `app/features/pests/presentation/scouting.css`, and `tests/scouting-ui.test.tsx`.
- Validation:
  - `node --import ./tests/register.mjs --test tests/scouting-ui.test.tsx`: PASS (9/9);
  - `pnpm test:workflows`: PASS (49/49);
  - `pnpm test:overview`: PASS (7/7);
  - `pnpm lint`: PASS;
  - `pnpm build`: PASS (existing proxy-environment warning only);
  - `git diff --check`: PASS;
  - isolated real Chromium fixture: PASS for initial 503, successful empty, retry success, and prior-success refresh failure at desktop `1440x900` and affected mobile `390x844`; no horizontal overflow (`/tmp/nongtori-scouting-qa-qY2gOK/*-final.png`).
- Evidence boundary: browser requests used deterministic in-memory network fixtures and the production presentation component; no live account, production D1/R2, field data, external delivery, deployment, or environment setting was used or changed.
- `NOT_RUN`: live hosted identity/backend behavior, offline service-worker behavior, and production-device field acceptance.
- Next safe unit: apply the same error-versus-empty and retry contract to the notification panel, which currently renders its empty copy beside an initial load error; keep this as a separate reviewable change.

## Test-only fixed identity harness — 2026-10-30

- Workstream: `feat/thermal-mite-risk-v001` / PR #105.
- Base / current PR HEAD: `399e1a21282e3bf7786aa5176bd0e89bc0f1c0cf`.
- Status: `TEST_AUTH_HARNESS_VERIFIED` (N-11 approved; implementation recorded in this separate commit; publication SHA and CI reported separately; not merged or deployed).
- Scope:
  - a `tests/`-only identity provider supplies four fixed fixture subjects (`admin-a`, `owner-a`, `worker-a`, `owner-b`) explicitly per direct handler request;
  - farm and role metadata seed only the isolated `farm_members` table; requests carry no farm, role, permission, or administrator header, so production membership and permission checks remain authoritative;
  - caller-supplied Sites identity headers are removed before the selected fixture subject is applied, and neither query parameters nor hostnames select an identity;
  - the existing authorization suite now uses the provider for member identities while preserving anonymous, cross-farm, insufficient-role, and service-token paths;
  - a source-isolation regression fails if the provider or its fixed identities enter `app/`, or if `tests/register.mjs` starts injecting an identity automatically.
- Usage: `pnpm test:auth-harness`; select an identity with `testIdentityProvider.requestAs(...)` or `authenticate(...)`, and use `null` for anonymous requests.
- Runtime boundary: no application route, middleware, production flag, secret, environment value, authentication setting, server, account, database, or network configuration was added or changed.
- Validation:
  - `pnpm test:auth-harness`: PASS (19/19);
  - `pnpm test:workflows`: PASS (46/46);
  - `pnpm test:overview`: PASS (7/7);
  - `pnpm lint`: PASS;
  - `pnpm build`: PASS (the existing proxy-environment warning was non-blocking);
  - `git diff --check`: PASS.
- `NOT_RUN`: browser role switching, real login/logout, session expiry, hosted Sites identity-header provenance, deployed-host behavior, production D1/R2, and external delivery. No browser/query/header runtime test-auth entry point was introduced because a trusted isolated browser boundary is not present.

## Deployment authentication boundary hardening — 2026-10-29

- Workstream: `feat/thermal-mite-risk-v001` / PR #105.
- Base SHA: `d3f6a1f279ffc4cc658149d13d23af0045d5504b`.
- Implementation / PR HEAD: `399e1a21282e3bf7786aa5176bd0e89bc0f1c0cf`.
- Status: `AUTH_HOSTNAME_BYPASS_REMOVED_AND_PUBLISHED_TO_PR` (N-10 committed and pushed to PR #105; not merged to `main` or deployed).
- Implemented boundary:
  - request hostname, `Host`, and forwarded headers no longer grant farm identity or service access;
  - `requestIdentity` accepts only the Sites identity headers, and `getFarmMember` always requires a matching active membership; first-member selection and the synthetic preview ADMIN were removed;
  - farm listing and the dashboard use the same membership-scoped `getAccessibleFarms` query, including on `localhost` / `127.0.0.1`;
  - forecast, notification, robot-ingest, and vendor routes share a hostname-independent service-token decision helper while preserving their existing `401` / capability-unconfigured `503` response contracts;
  - no boolean local-preview capability was added. Because this application cannot verify the client's network origin, a flag plus loopback hostname would leave shared preview Host spoofing possible.
- Local preview impact:
  - local UI requests now require the Sites local identity to match an active farm membership; automatic first-member/synthetic-ADMIN access is gone;
  - local worker/vendor calls require their normal service tokens;
  - tests use explicit fixture Sites identities and service tokens, not a test-only production authorization bypass.
- Security review:
  - the Advisor transport was unavailable because this executor exposes no installed, verified launcher root; root-owned implementation continued under the skill's unavailable route;
  - an independent read-only review found no established production remote ADMIN exploit, confirmed the external-development/shared-preview Host boundary as conditional P2, and recommended removing the runtime local bypass; that recommendation was accepted;
  - static inspection still shows the installed Cloudflare/vinext production path preserving `request.url`, but the upstream OpenAI hosting edge and live hosting behavior remain `NOT_RUN`.
- Validation:
  - before implementation, `node --import ./tests/register.mjs --test tests/api-authorization.test.ts tests/scouting-hardening.test.ts`: expected FAIL (18/23 passed, 5 failed on hostname-derived access);
  - after implementation, the same targeted command: PASS (23/23);
  - final `node --import ./tests/register.mjs --test tests/api-authorization.test.ts`: PASS (16/16), including loopback missing/wrong/valid token branches through production handlers;
  - `pnpm test:workflows`: PASS (46/46);
  - `pnpm test:overview`: PASS (7/7);
  - `pnpm lint`: PASS;
  - `pnpm build`: PASS;
  - exact N-10 SHA `399e1a21282e3bf7786aa5176bd0e89bc0f1c0cf`: Data Pipeline run `40979626448` SUCCESS and App run `40979626455` SUCCESS (confirmed externally on 2026-10-30).
- Evidence boundary: all writes and object storage are isolated fixtures; no external host probing, live deployment, production DB/R2, token issuance, secret-value read, actual environment mutation, or network-setting change was performed.

## Mutating API authorization matrix — 2026-10-29

- Workstream: `feat/thermal-mite-risk-v001` / PR #105.
- Base SHA: `5e9b73aaa4940a43f50497c00b2eaa1d4de326a4`.
- PR HEAD: `d3f6a1f279ffc4cc658149d13d23af0045d5504b`.
- Status: `API_AUTHORIZATION_MATRIX_VERIFIED` (N-06/N-07/N-08 committed and pushed; not merged to `main`).
- Scope:
  - all 33 exported `POST / PUT / PATCH / DELETE` handlers are classified as `FARM_MEMBER`, `FARM_PERMISSION`, `MEMBER_SELF`, or `SERVICE_TOKEN`;
  - a source-scanning regression fails when a new mutating handler is not assigned to an authorization boundary;
  - an isolated in-memory SQLite/D1 adapter and `FILES` stub prove that unauthenticated users, workers without `manageMembers`, and owners from another farm cannot add a farm member or create an audit row;
  - unauthenticated and cross-farm identities cannot update another farm member's profile;
  - unauthenticated and cross-farm identities are rejected before video `FILES` stub/session writes;
  - wrong forecast, robot-ingest, notification, and vendor tokens are rejected before database mutation or external delivery;
  - representative authorized success paths cover active-member chat ownership, member-self profile updates, `manageMembers`, `uploadMedia`, and all four service-token families;
  - direct isolated success calls also cover scouting observation, field check, append-only correction, action, and resolution state transitions;
  - direct isolated success calls now cover an ADMIN changing and deleting one scoped fixture member, with audit rows and pending-notification cancellation verified;
  - all remaining community chat, forecast result, fruit assessment, harvest run, legacy mite capture, app notification, paired observation, phone-toggle, record-note deletion, and video-session routes execute their production handlers against isolated fixtures;
  - all 33 handlers have a direct successful route call; no handler remains `NOT_RUN`, while untested role combinations remain explicitly outside this claim.
  - Coverage meaning: 33/33 is one authorized success-branch smoke/contract check per handler, not full product acceptance. Phone coverage is notification-disable only, forecast coverage persists supplied fixture predictions without running a model, and file coverage uses only the in-memory `FILES` stub; actual SMS, model integration, R2, production D1, hosting, and every action/role branch remain unverified.
- Validation:
  - `node --import ./tests/register.mjs --test tests/api-authorization.test.ts`: PASS (16/16 with N-09 hostname-independent authorization tests);
  - `pnpm test:workflows`: PASS (46/46);
  - `pnpm test:overview`: PASS (7/7);
  - `pnpm lint`: PASS;
  - `pnpm build`: PASS for the current local application-code diff;
  - exact N-08 SHA `d3f6a1f279ffc4cc658149d13d23af0045d5504b`: Data Pipeline run `40829683506` SUCCESS, App run `40829683340` SUCCESS (confirmed externally at 2026-10-29 06:34:41 UTC); the current local diff has no CI evidence.
- Evidence boundary:
  - no real DB, R2, SMS, worker endpoint, or user field data was used;
  - file writes use the in-memory `FILES` stub; external `fetch` is replaced with a fail-on-call stub and remained at 0 calls;
  - production authorization code removed hostname-derived bypasses and centralized service-token decisions; no actual runtime environment value, secret, or network setting changed;
  - loopback and non-local anonymous denial, proxy-header non-promotion, missing/wrong service-token denial, and valid-token success were unit-tested; no hostname-based development fallback remains;
  - staging and live hosting were not exercised;
  - the matrix records handler-level authorized success coverage and does not claim every action or role combination for every handler.
- Character status correction: the four user-approved character assets were applied at `5e9b73aaa4940a43f50497c00b2eaa1d4de326a4`; existing icon and social-card assets remain intentionally unchanged.

## Mite public source contract pin gate — 2026-10-27

- Workstream: `feat/thermal-mite-risk-v001` / PR #105.
- Base SHA: `b3e8a901f9d686a5ed87788956e34b44330d96f9`.
- Status: `MITE_PUBLIC_SOURCE_CONTRACT_PINS_VERIFIED`.
- Scope:
  - `DATA-PEST-001` remains pinned to Roboflow version 1, the strawberry field-context role, and its four ordered source classes;
  - `DATA-PEST-002` remains pinned to version 210, the separate TSSM morphology/life-stage role, and the ordered `Adult_female / Immature / Viable_egg` class contract;
  - missing registry pins, registry/retrieval revision mismatch, an unapproved version change, role swaps, and class drift now fail the offline source gate;
  - existing output keys and CLI exit semantics remain compatible, with additive version evidence and an explicit `REGISTERED_SOURCE_CONTRACT_PRE_ACQUISITION_ONLY` scope.
- Evidence boundary:
  - `MITE_PUBLIC_SOURCE_GATE_READY` means only that the registered pre-acquisition source contract passed;
  - it does not claim download, dataset audit, snapshot readiness, model training, license approval, or Nongtori field acceptance;
  - both canonical registry records remain `REVIEW_REQUIRED` and no source, snapshot, checkpoint, or split was changed.
- Reproduction before implementation: `python -m unittest tests.test_mite_public_source_audit -v` ran 5 tests with 4 failures and 1 error because the validator accepted missing/mismatched pins, swapped roles, and class drift, and lacked the explicit gate scope.
- Validation after implementation:
  - `python -m unittest tests.test_mite_public_source_audit -v`: PASS (6/6);
  - related mite source/acquisition/snapshot/reference tests: PASS (16/16);
  - `python -m compileall -q ml/data_pipeline ml/detector_baseline tests`: PASS;
  - `python -m unittest discover -s tests -p 'test_*.py'`: PASS (213/213; pre-existing fixture `ResourceWarning` messages remain non-blocking);
  - `python -m ml.data_pipeline.cli list`: PASS (15 registered records);
  - canonical offline source audit: `MITE_PUBLIC_SOURCE_GATE_READY`, 0 blocking reasons, registry statuses preserved as `REVIEW_REQUIRED`;
  - `git diff --check`: PASS.
- Tool note: `python -m pytest` was NOT RUN because this executor does not have `pytest`; the repository CI uses `unittest`, which passed targeted and full-suite checks.
- Character work completed separately at `5e9b73aaa4940a43f50497c00b2eaa1d4de326a4`; it does not change this public-source gate's evidence boundary.
- Next safe gate: independent review and exact-head Data CI. No download, training, test-set reopening, main merge, deployment, DB migration, destructive action, paid resource, or GPU work was performed.

## Dashboard data-trust state repair — 2026-10-27

- Workstream: `feat/thermal-mite-risk-v001` / PR #105.
- Base SHA: `250120b9bae07aaa4c76f055213b79c798d6e73d`.
- Implementation SHA: `b3215c6824d9a9ecf1ae2def28191448b24f93c4`.
- Status: `DASHBOARD_DATA_TRUST_STATES_VERIFIED`.
- Scope:
  - initial loading and initial request failure no longer render default zero metrics or claim that the account has no connected farm;
  - an initial failure reports that operating values are unverified and retains the existing retry action;
  - a successful zero-data response still renders the existing setup/empty state and actual zero values;
  - a failure after a successful response preserves the last successful values and labels them as potentially stale;
  - refresh-in-progress with prior data identifies that the last successful response is still being displayed.
- Preserved contracts: the existing successful-data payload, empty-state meaning, last-successful-data retention, retry behavior, tab history, API, DB, authorization, data, notification, training, and responsive-layout contracts are unchanged.
- Reproduction before implementation: the isolated initial 503 browser fixture rendered the error alert together with setup-required copy and default `0` metrics (`/workspace/scratch/nongtori-ui-qa-20261027/desktop-error-fixture.png`).
- Validation after implementation:
  - `node --import ./tests/register.mjs --test tests/dashboard-data-state.test.ts`: PASS (1/1);
  - `pnpm test:overview`: PASS (7/7);
  - `pnpm test:workflows`: PASS (30/30);
  - `pnpm lint`: PASS;
  - `pnpm build`: PASS;
  - desktop 1440x900 and mobile 390x844 isolated-browser checks for initial loading, initial 503, retry success, actual zero success, prior-success refresh failure, and Back/Forward regression: PASS (`/workspace/scratch/nongtori-dashboard-data-state-20261027/report.json`).
- Evidence limit: request failures were deterministic browser-route fixtures; no live backend outage, DB write, source-data change, or external upload was used.
- Next safe gate: independent review and PR #105 CI. No main merge, deployment, migration, destructive action, or GPU work was performed.

## Dashboard browser-history repair — 2026-10-27

- Workstream: `feat/thermal-mite-risk-v001` / PR #105.
- Base SHA: `d724cc4a90227c5dd5ded4c664d6c5d3ff4837da`.
- Implementation SHA: `b48350866666f111cdb9241cc68cf72d925e02e8`.
- Status: `BROWSER_HISTORY_VERIFIED`.
- Scope:
  - explicit dashboard screen changes now add one browser-history entry;
  - Back/Forward events restore the screen from the URL;
  - repeated clicks on the active screen do not add duplicate entries;
  - direct valid screen URLs and reloads retain their screen;
  - missing or unknown screen values are normalized to `home` with `replaceState`, preserving unrelated query parameters and the hash;
  - Back before the first dashboard visit continues to leave the dashboard normally.
- Preserved contracts: no API, DB, authorization, data, notification, style, responsive-layout, training, or error-state behavior changed.
- Reproduction before implementation: desktop and mobile browser QA both moved from `?screen=capture` to `about:blank` instead of the prior dashboard screen on Back (`/workspace/scratch/nongtori-ui-qa-20261027/report.json`).
- Validation after implementation:
  - `node --import ./tests/register.mjs --test tests/dashboard-navigation.test.ts`: PASS (3/3);
  - `pnpm test:overview`: PASS (6/6);
  - `pnpm test:workflows`: PASS (30/30);
  - `pnpm lint`: PASS;
  - `pnpm build`: PASS;
  - desktop 1440x900 and mobile 390x844 real Chromium Back/Forward, repeated-click, direct URL/reload, fallback normalization, and pre-dashboard Back QA: PASS (`/workspace/scratch/nongtori-navigation-history-20261027/report.json`).
- Remaining separate issue: dashboard-load errors still render empty-data zero counts below the alert; this was intentionally not changed in this workstream.
- Next safe gate: independent review and PR #105 CI. No main merge, deployment, migration, data mutation, external upload, or GPU work was performed.

## Thermal numeric error-contract follow-up — 2026-10-27

- Workstream: `feat/thermal-mite-risk-v001` / PR #105.
- Base SHA: `088335022da23d3b85117d33599ef9457e5595ea`.
- Implementation SHA: `fa9d2e214711fdae6e32ebd75eb5ae2e5a4c139f`.
- Status: `NUMERIC_ERROR_CONTRACT_VERIFIED`.
- Corrected guarantees:
  - `_finite` converts `TypeError`, `ValueError`, and float-conversion `OverflowError` into `ThermalRiskFeatureError`;
  - the helper and public `build_thermal_risk_features` paths both reject a `10**400` input through the same feature-error contract;
  - the derived-finiteness regression now proves branch reachability: saturation pressure for `leaf_temp_c=1e307` is finite, then `leaf_minus_reference_c` alone overflows and is rejected by the derived-feature check.
- Reproduction before implementation: `python3 -m unittest -v tests.test_thermal_mite_risk_v001` ran 9 tests with 2 raw `OverflowError` subtest errors (helper and builder paths).
- Validation after implementation:
  - `python3 -m unittest -v tests.test_thermal_mite_risk_v001`: PASS (9/9);
  - `python3 -m unittest discover -s tests -p 'test_*.py'`: PASS (208/208);
  - `python3 -m compileall -q ml tests`: PASS;
  - `pnpm test:workflows`: PASS (30/30);
  - `pnpm test:overview`: PASS (3/3);
  - `pnpm lint`: PASS;
  - `pnpm build`: PASS.
- Scope remains numeric error normalization and regression coverage only. No production temperature threshold, thermal direction, model meaning, source/data/snapshot, API, or DB contract changed.
- Next gate: independent review and PR #105 CI only. No additional implementation, main merge, deployment, training, migration, or data mutation was started.

## Thermal risk fail-closed gate hardening — 2026-10-27

- Workstream: `feat/thermal-mite-risk-v001` / PR #105.
- Base SHA: `f6c6d535b4be368cdc1d0b1d85016ad583729b63`.
- Implementation SHA: `2d0aeb33e9e7bb3ebe4477d2de9e60dabfe8ab5a`.
- Status: `FAIL_CLOSED_BOUNDARIES_VERIFIED`.
- Scope:
  - `risk_training_allowed` now opens only when both approvals are actual `True` booleans; truthy strings, integers, and containers remain blocked;
  - saturation-vapor-pressure non-finite inputs, the `-237.3` denominator singularity, overflow, and non-finite results consistently raise `ThermalRiskFeatureError`;
  - every derived numeric feature is checked for finiteness before the immutable feature record is returned.
- Preserved contracts:
  - the normal 24/25°C, 60% RH calculation and kPa outputs are unchanged;
  - optional reference/light/RGB inputs still preserve `None`, and RGB evidence `0.0` is retained without conversion to a negative label;
  - the existing True/False training-gate behavior is unchanged;
  - no temperature threshold, thermal risk direction, diagnosis, label, model, data source, or snapshot contract was added or changed.
- Reproduction before implementation: the targeted module ran 8 tests with 12 failing subtests and 2 raw arithmetic errors (`ZeroDivisionError`, `OverflowError`).
- Validation after implementation:
  - `python3 -m unittest -v tests.test_thermal_mite_risk_v001`: PASS (8/8);
  - `python3 -m unittest discover -s tests -p 'test_*.py'`: PASS (207/207);
  - `python3 -m compileall -q ml tests`: PASS;
  - `pnpm test:workflows`: PASS (30/30);
  - `pnpm test:overview`: PASS (3/3);
  - `pnpm lint`: PASS;
  - `pnpm build`: PASS.
- Remaining boundary: finite but agronomically implausible temperatures are not rejected here because field calibration has not established an authoritative physical range. They can only proceed as features; model training remains blocked by the two explicit evidence gates.
- Next safe gate: review PR #105 and its CI for this incremental change. No main merge, deployment, migration, data/snapshot mutation, or GPU work was performed.

## Dyson Python quality gate repair — 2026-10-27

- Workstream: `feat/thermal-mite-risk-v001` / PR #105.
- Base SHA: `df6109164fa703daa23707136c53132ffe57db73`.
- Repair SHA: `368a62e72d0aa0cdc303aca0dd985ddd7d1e2603`.
- Status: `QUALITY_GATE_REPAIRED`.
- Scope: test-only repair in `tests/test_dyson_weight_reference.py`; production audit code, raw data, derived source artifacts, and scientific contracts are unchanged.
- Contract evidence retained:
  - the production freeze still requires exactly four excluded 6-column rows;
  - the synthetic freeze fixture first proves the incomplete 0-row fixture is rejected, then materializes four distinct synthetic exception scenes before freeze;
  - unresolved multi-column schema review remains higher-priority than invalid-value exception status, as required by `docs/DYSON_WEIGHT_REFERENCE_V1.md`.
- Validation:
  - targeted three-test reproduction: PASS (3/3);
  - `python3 -m unittest discover -s tests -p 'test_*.py'`: PASS (203/203);
  - `python3 -m compileall -q ml tests`: PASS;
  - `pnpm test:workflows`: PASS (30/30);
  - `pnpm test:overview`: PASS (3/3);
  - `pnpm lint`: PASS;
  - `pnpm build`: PASS.
- Known non-blocking observation: pre-existing Python `ResourceWarning` messages for unclosed fixture CSV readers remain outside this repair scope.
- Next safe gate: review PR #105 with this quality-gate repair included. No main merge, deployment, migration, data replacement, or GPU work was performed.

## Thermal-first mite risk V1 — 2026-10-16

- Workstream: `feat/thermal-mite-risk-v001`.
- Product priority reset after YOLO11 source-reference completion:
  - Thermal/environment risk = primary signal.
  - RGB mite detection = auxiliary corroboration only.
- Source alignment:
  - `PAPER-PEST-001`: Tetranychus thermal-response mechanism reference; thermal direction is context-dependent.
  - `PAPER-PEST-002`: strawberry/T. urticae physiological early-detection reference; supports time-aware non-destructive sensing but not thermal-threshold transfer.
- Added `configs/thermal-mite-risk-v001.json`.
- Added deterministic feature builder:
  - leaf - ambient temperature
  - leaf - reference temperature
  - ambient VPD
  - leaf VPD
  - leaf-air VPD delta
  - absolute reference thermal deviation
- No warmer-is-riskier or cooler-is-riskier rule is encoded.
- No fixed thermal threshold is allowed before field calibration.
- Existing RGB absence remains non-negative evidence.
- Model fitting gate remains BLOCKED until:
  1. field label policy freeze;
  2. field cohort/split audit.
- Planned first models after the gate: logistic regression baseline, then XGBoost.
- Sequence deep model remains FUTURE / not required for Portfolio V1.

## Mite YOLO11 source-reference V001 public test freeze — 2026-10-16

- Status: SOURCE_REFERENCE_TEST_FROZEN / MORPHOLOGY_RESEARCH_COMPLETE.
- Frozen checkpoint SHA-256:
  - `eb962a8d879674c9d0fa1cc08ba707ca1f2dc1b094e0e9350baf9e2f2c231529`
- Test cohort:
  - 192 images
  - 2,722 instances
- Frozen aggregate test metrics:
  - Precision: 0.908224
  - Recall: 0.859457
  - mAP50: 0.925419
  - mAP50-95: 0.568616
- Per-class test metrics:
  - Adult_female: P 0.835 / R 0.887 / mAP50 0.911 / mAP50-95 0.517
  - Immature: P 0.944 / R 0.765 / mAP50 0.893 / mAP50-95 0.483
  - Viable_egg: P 0.945 / R 0.926 / mAP50 0.972 / mAP50-95 0.705
- Validation → test:
  - mAP50: 0.932762 → 0.925419
  - mAP50-95: 0.581520 → 0.568616
- Source-reference official v210 test reference:
  - mAP50 ~0.883
  - mAP50-95 ~0.601
- Interpretation:
  - Nongtori leakage-safe test mAP50 exceeds the official reported aggregate while mAP50-95 is lower.
  - Split reassignment, hardware/batch differences, synthetic-data differences and Ultralytics version differences prevent direct reproduction-equivalence claims.
  - Test is report-only and selection/tuning from this result is prohibited.
- Field readiness remains NOT_ESTABLISHED.
- Product interpretation:
  - life-stage labels are internal reference diagnostics only;
  - RGB mite detection is auxiliary corroboration evidence;
  - Nongtori pest ML priority now returns to Thermal-first risk prediction.
- No further YOLO morphology architecture search is planned for Portfolio V1.

## Mite YOLO11 source-reference V001 validation freeze — 2026-10-15

- Status: SOURCE_REFERENCE_VALIDATION_FROZEN.
- Model: YOLO11-Large / `yolo11l.pt`.
- Source reference: Gent Lab miteVision / TSSM Detection v2 v210.
- Hardware: RTX 4060 8GB.
- Actual batch: 2 via Ultralytics AutoBatch (source reference used batch 16 on A100 40GB).
- Training completed: 100/100 epochs.
- Runtime: 7,968.6 sec (~2.20 h).
- Snapshot: `MITE-PUBLIC-MORPHOLOGY-V001`.
- Validation cohort: 203 images / 2,511 instances.
- Frozen validation metrics:
  - Precision: 0.930483
  - Recall: 0.850092
  - mAP50: 0.932762
  - mAP50-95: 0.581520
- Per-class validation mAP50-95:
  - Adult_female: 0.612
  - Immature: 0.447
  - Viable_egg: 0.686
- Best checkpoint SHA-256:
  - `eb962a8d879674c9d0fa1cc08ba707ca1f2dc1b094e0e9350baf9e2f2c231529`
- Source-reference comparison:
  - official v210 validation mAP50 ~0.939
  - official v210 validation mAP50-95 ~0.597
  - Nongtori leakage-safe validation is close despite split and hardware/batch deviations.
- Public test remains locked until this validation result is frozen in repository.
- After one-time frozen public test evaluation, stop YOLO morphology research and return to Thermal-first pest-risk modeling.

## Mite YOLO11 source-reference V001 — 2026-10-15

- Workstream: `feat/mite-yolo11-reference-v001`.
- Purpose: correct the TSSM source-method alignment gap without reopening broad architecture search.
- Source reference: Gent Lab `miteVision` / TSSM Detection v2 model v210.
- Source-aligned fixed settings:
  - model: YOLO11-Large / `yolo11l.pt`
  - epochs: 100
  - patience: 25
  - imgsz: 1024
  - seed: 42
  - source batch: 16
  - pretrained: true
- Nongtori snapshot: `MITE-PUBLIC-MORPHOLOGY-V001`, leakage-safe train 854 / validation 203 / test 192, 17,364 boxes.
- The original Roboflow split is deliberately not reused because prior audit found cross-split exact/origin overlap.
- RTX 4060 execution deviation: default batch is Ultralytics auto-batch rather than forcing source batch 16; actual configuration is recorded.
- Role: `SOURCE_REFERENCE_PORTFOLIO_ONLY`; no automatic production/commercial promotion.
- Test remains locked during model selection.
- Commands:
  - `python -m ml.detector_baseline.mite_yolo11_reference_v001 prepare`
  - `python -m ml.detector_baseline.mite_yolo11_reference_v001 train --acknowledge-reference-only`
- After this reference track, stop TSSM architecture search and return effort to product integration/field acceptance unless the result reveals a concrete blocker.

## Source alignment corrective audit — 2026-10-15

- Canonical audit: `docs/SOURCE_ALIGNMENT_AUDIT_V1_20261015.md`.
- Machine-readable decision: `configs/source-alignment-audit-v1.json`.
- TSSM:
  - Faster R-CNN V001/V002 remain valid historical engineering evidence.
  - They are not source-method-aligned to miteVision v210, whose official reference uses YOLO11-Large / 100 epochs / patience 25 / 1024 input / synthetic data.
  - Do not auto-promote Faster R-CNN V002 to canonical architecture.
  - Corrective next gate: one source-reference YOLO11 track only; no broad architecture search.
- Ripeness:
  - Current ResNet18/EfficientNet-B0 line remains a development benchmark.
  - It is not source-method-aligned to KGCV official Faster R-CNN stage detection or DenseNet121 decimal-stage/trait estimation.
  - No further generic ripeness tuning before a source-aligned KGCV reproduction and field-label policy freeze.
- Grade:
  - Existing 12/16/22g rule is confirmed as the Hadong strawberry Nonghyup direct-sales field/business grading policy and remains valid for that operating context.
  - It must stay distinct from the national official size class and official quality grade.
  - Historical benchmark artifacts remain valid; this audit corrects provenance labeling rather than discarding the thresholds.
- Data provenance, immutable snapshots, leakage control, validation-only selection and frozen-test policy remain canonical and are retained.

## Mite field detector V001 test freeze — 2026-10-14

- Frozen checkpoint: epoch 12, selected on validation only.
- Official public test evaluated once; selection from test is prohibited.
- Test cohort: 424 images / 1,423 GT boxes.
- Frozen mite test metrics:
  - mAP50: 0.844664
  - mAP50-95: 0.694272
  - Precision@0.5: 0.766216
  - Recall@0.5: 0.803116
- Macro test metrics across four classes:
  - macro mAP50: 0.865834
  - macro mAP50-95: 0.708821
- Per-class mAP50-95:
  - Tetranychus Urticae: 0.694272
  - dry: 0.495859
  - gray_mold: 0.792435
  - scorch: 0.852720
- Validation-to-test change is retained as generalization evidence; V001 must not be retuned from this test.
- Public test remains development evidence only. Nongtori field readiness remains NOT_ESTABLISHED.
- Next model gate: morphology-transfer successor experiment against this frozen V001 baseline.

## Mite field detector V001 validation freeze — 2026-10-14

- Training completed locally on CUDA / RTX 4060.
- Early stopping triggered at epoch 17 after 5 validation non-improvements.
- Best checkpoint selected at epoch 12 using validation only.
- Frozen validation metrics:
  - Tetranychus Urticae mAP50: 0.8536
  - Tetranychus Urticae mAP50-95: 0.6840
  - Precision@0.5: 0.8021
  - Recall@0.5: 0.7973
  - Macro mAP50-95: 0.7057
- Selection metric remained mite mAP50-95; test remained locked throughout training.
- V001 checkpoint is now frozen. No model/hyperparameter/threshold selection may use the official public test split.
- Next gate: one-time test evaluation of the frozen epoch-12 checkpoint.
- Field readiness remains NOT_ESTABLISHED; public test remains development evidence only.

## Mite field detector baseline V001 — 2026-10-13

- Workstream: `feat/mite-detector-baseline-v001`.
- Baseline purpose: establish a fixed public strawberry-context detection reference before any morphology-transfer experiment.
- Dataset: `MITE-PUBLIC-FIELD-CONTEXT-V001` only.
- Model: torchvision `fasterrcnn_mobilenet_v3_large_fpn`.
- Classes remain explicit instead of collapsing non-mite annotations into unlabeled background:
  - Tetranychus Urticae
  - dry
  - gray_mold
  - scorch
- Primary checkpoint selection metric: Tetranychus Urticae mAP50-95.
- Tie-breakers: mite mAP50, then mite recall@0.5.
- Supporting metric: macro mAP50 / mAP50-95 across all four classes.
- Test split remains locked during training and is evaluated only after the validation-selected checkpoint is frozen.
- `MITE-PUBLIC-MORPHOLOGY-V001` is not mixed into V001. A later successor may test morphology pretraining/transfer against this fixed baseline.
- Public test metrics remain development evidence only and cannot establish Nongtori field readiness.
- Local GPU command: `python -m ml.detector_baseline.mite_field_v001 train`.

## Mite public snapshots V001 freeze — 2026-10-13

- `MITE-PUBLIC-FIELD-CONTEXT-V001`
  - source: DATA-PEST-001
  - 2,844 images
  - 9,179 valid boxes
  - 7 invalid zero-width boxes excluded from copied snapshot labels; source annotations remain untouched
  - source split preserved: train 1,993 / validation 427 / test 424
  - manifest SHA-256: `cd0ad4b7b960d76aad253c1e58033bcd99f6ef349cd495c46114ccb4e484796f`
- `MITE-PUBLIC-MORPHOLOGY-V001`
  - source: DATA-PEST-002 v210
  - 1,249 images / 17,364 boxes
  - official Roboflow split is not reused for Nongtori acceptance because source audit found cross-split exact/origin overlap
  - reassigned by connected origin-key + exact-SHA256 atomic groups using deterministic 70/15/15 policy
  - resulting split: train 854 / validation 203 / test 192
  - manifest SHA-256: `ee85788e80c7874fc0ffd5ac3e0b174990172811b5e8c830d42559abe5013143`
- Public source roles remain separate; they are not merged into one canonical dataset.
- Public snapshots are development/training assets only. Nongtori field acceptance remains `NOT_ESTABLISHED`.
- Next gate: baseline detector training on the frozen public snapshots, with field data reserved for later independent acceptance/calibration.

## Mite public acquisition/audit V001 — 2026-10-13

- Workstream: `feat/mite-public-acquisition-v001`.
- `DATA-PEST-001` is pinned to Roboflow Universe version 1 as the strawberry-context pest candidate.
- `DATA-PEST-002` is pinned to Gent Lab TSSM Detection v2 version 210, matching the official three-class miteVision configuration: Adult_female / Immature / Viable_egg.
- Added Roboflow provider support using `ROBOFLOW_API_KEY` from local `.env.local`.
- New command: `python -m ml.data_pipeline.cli mite-public-acquire-audit`.
- Acquisition format: YOLOv8 export.
- Audit reports exact split image counts, bbox/class counts, missing labels, invalid YOLO rows, exact cross-split SHA-256 duplicates, and Roboflow origin-key cross-split overlap.
- Roboflow-export filename origin keys strip the `.rf.<hash>` suffix so augmented/re-exported derivatives can be detected across splits.
- Public source roles remain separate; no combined training snapshot is frozen until audit results are reviewed.
- No public-source result can establish Nongtori field readiness.

## Mite public data source gate V001 — 2026-10-13

- Workstream: `feat/mite-public-data-audit-v001`.
- Goal: progress the main Nongtori pest-scouting ML workstream without waiting for unfinished field-photo organization.
- Registered two public-source roles instead of collapsing them into one training pool:
  - `DATA-PEST-001`: strawberry field-context pest detection candidate.
  - `DATA-PEST-002`: TSSM morphology/life-stage reference.
- Both are currently registered as CC-BY-4.0 / attribution-required commercial-use candidates, but remain `REVIEW_REQUIRED` until exact downloaded versions are audited.
- Field readiness is explicitly separate: public sources alone cannot establish field-ready mite scouting.
- New command: `python -m ml.data_pipeline.cli mite-public-source-audit`.
- Audit gate verifies license/commercial-use role separation and acquisition requirements before any training snapshot is created.
- Next gate after this PR: automated acquisition + exact split/class/duplicate/augmentation audit for both sources, then freeze a mite-training candidate snapshot.

## Strawberry detector baseline V001 test freeze — 2026-10-13

- Frozen checkpoint: epoch 12 selected on validation only.
- Official test evaluated once; test results are report-only and prohibited from model/threshold/hyperparameter selection.
- Test cohort: 26 images / 104 GT boxes.
- Frozen test metrics:
  - mAP50: 0.713840
  - mAP50-95: 0.435940
  - Precision@0.5: 0.817204
  - Recall@0.5: 0.730769
- Validation → test gap is retained as generalization evidence; no V001 retuning is allowed from this test result.
- V001 role: public-data strawberry localization baseline, not field-ready detector.
- Next detector step requires independent field/external acceptance or a successor dataset/snapshot; do not tune against the frozen test.

## Strawberry detector baseline V001 validation freeze — 2026-10-13

- Local GPU training completed on RTX 4060 with early stopping at epoch 17/20.
- Best checkpoint selected at epoch 12 using validation-only policy.
- Frozen validation metrics:
  - mAP50: 0.8318
  - mAP50-95: 0.5296
  - Precision@0.5: 0.8630
  - Recall@0.5: 0.8400
- Training loss at epoch 12: 0.2346.
- Selection is now frozen for V001. No hyperparameter/model/threshold changes may use official test results.
- Next gate: explicit one-time test evaluation of the frozen epoch-12 checkpoint.

## Strawberry detector baseline V001 — 2026-10-13

- Workstream: `feat/strawberry-detector-baseline-v001`.
- Input gate: Strawberry detector data V001 frozen at 247 images / 1,083 boxes / source split train 172, validation 49, test 26.
- Baseline model: torchvision `fasterrcnn_mobilenet_v3_large_fpn`, single foreground class `strawberry`.
- Selection policy: validation only. Official test remains `LOCKED_NOT_EVALUATED` during training/model selection.
- Metrics: mAP50, mAP50-95, precision@0.5, recall@0.5.
- Training blocks CPU by default when CUDA is unavailable; `--allow-cpu` is explicit override.
- Best checkpoint selection key: validation mAP50-95 → mAP50 → recall@0.5.
- Artifacts: `artifacts/detector/fasterrcnn-v001/best.pt`, `metrics.jsonl`, `run.log`, `summary.json`.
- Test evaluation is a separate explicit command and must not feed back into model selection.
- Local GPU training is required before any performance PASS claim.

## Strawberry detector data gate V001 — 2026-10-12

- New workstream: `feat/strawberry-detector-data-v001`.
- Source candidate: `DATA-RIP-001 / Strawberry-DS` (247 RGB images, YOLO bbox labels, CC-BY-4.0).
- Detector training role is object localization only; the six ripeness classes are preserved for provenance/audit but collapsed to one detector class: `strawberry`.
- New command: `python -m ml.data_pipeline.cli strawberry-detector-prepare`.
- Preparation gate performs exact image↔label pairing, normalized-box validation, duplicate/ambiguous-path detection, and deterministic image-level train/validation/test split.
- Outputs: detector image manifest, detector object manifest, detector-data audit JSON.
- This gate does not train a model yet; baseline training starts only after the real local audit is reviewed.
- Field photos are not required for this gate and remain separate future fine-tuning/acceptance data.

## Pest scouting CI validation gate — 2026-10-12

- Current main pest scouting implementation remains canonical; this workstream changes validation only.
- Existing app workflow already runs `npm run test:workflows` and `npm run lint`.
- Added `npm run build` to the same PR-triggered workflow so application changes must pass workflow regression + lint + production build together.
- This CI gate does not replace actual browser/mobile visual acceptance.
- Final pest scouting PASS still requires rendered desktop/mobile interaction QA and runtime payload verification.

## Dyson external RGB result freeze — 2026-10-12

- External RGB V001 result is frozen as `EXTERNAL_GENERALIZATION_FAILED / DOMAIN_SHIFT_CONFIRMED`.
- Dyson external benchmark: 631 berries / 1,868 views, MAE 7.6294g, RMSE 10.2286g, R² -1.0840, bias -5.9412g, grade accuracy 27.10%.
- Target-support audit: 605/631 berries (95.88%) are inside Dryad train weight support but remain MAE 7.5911g / R² -1.7617 / bias -6.2007g.
- Input-domain audit shows substantial low-level shift, especially saturation, blue-channel mean, luminance, contrast, and framing.
- Source width/height SMD is documented as structural full-image-vs-crop mismatch and is not treated as causal evidence.
- No Dyson retraining/tuning/model selection is allowed for RGB V001.
- Canonical result: `docs/DYSON_EXTERNAL_RGB_V001_RESULT_20261012.md`.
- Portfolio direction after this freeze: prioritize product/API/UI/field acceptance; external robustness becomes successor research scope.

## Dyson RGB input-domain audit — 2026-10-08

- Target-support audit shows 605/631 Dyson berries (95.88%) are inside the frozen Dryad train weight range, yet in-support RGB V001 performance is still MAE 7.5911g / R² -1.7617 / bias -6.2007g.
- Therefore target-range mismatch is not sufficient to explain the external failure.
- New audit compares Dryad test RGB views vs Dyson berry crops under the same RGB V001 geometric eval preprocessing (Resize short edge 256 → CenterCrop 224).
- Metrics: source width/height/aspect, center-crop retained fraction, RGB channel mean/std, luminance mean/std, saturation mean.
- Reports per-cohort distributions plus standardized mean differences and largest low-level input shifts.
- Interpretation-only: no RGB V001 retraining/tuning/model selection is allowed.

## Dyson RGB target-support audit — 2026-10-08

- External RGB benchmark failure is not explained by mean/std shift alone: Dyson mean is -0.7287g vs Dryad test while std differs only +0.1649g.
- Dyson nevertheless extends to 104g, so the next diagnostic separates Dryad-train target support from out-of-support Dyson berries.
- New audit reports Dryad train min/max, Dyson below/in/above-support counts and rates, and RGB V001 error metrics for each support region.
- Interpretation-only: no model/threshold/aggregation retuning is allowed.
- Geometry external benchmark remains deferred until Dyson dimension_1/2/3 semantic axes can be verified from source evidence.

## Dyson RGB domain-shift audit — 2026-10-08

- External RGB benchmark result: 631 berries / 1,868 crop views, MAE 7.6294g, RMSE 10.2286g, R² -1.0840, bias -5.9412g, grade accuracy 27.10%.
- This is treated as a cross-dataset generalization failure, not as a tuning target.
- New audit compares immutable Dryad test target distribution against Dyson actual weights:
  - min/q05/q25/median/q75/q95/max/mean/std
  - fixed 12/16/22g grade counts/proportions
  - grade total-variation distance
  - Dyson error metrics by actual-weight band
- The audit is interpretation-only: no retraining, threshold tuning, aggregation selection, or model selection is allowed.
- Next decision after local audit: quantify whether target-distribution shift materially explains the failure, then decide whether geometry external comparison is informative.

## Dyson external RGB benchmark — 2026-10-08

- Workstream: `feat/dyson-external-rgb-benchmark`.
- Input gate merged: PR #89 crop materialization, with 1,868 successful UNIQUE berry-view crops.
- Benchmark reuses the frozen Dryad RGB V001 EfficientNet-B0 checkpoint only; no Dyson retraining, tuning, threshold selection, or model selection is allowed.
- Eval transform is frozen to RGB V001: Resize 256 → CenterCrop 224 → ImageNet normalization.
- Evaluation unit is physical berry. Available successful crop-view predictions are averaged per berry.
- Every crop hash is reverified before inference.
- Output role is `EXTERNAL_NON_COMMERCIAL_REFERENCE`; Dyson remains `commercial_training_ready=false`.
- Next local gate: run the external RGB benchmark on the existing `artifacts/weight/rgb-v001/best.pt` and review generalization metrics.

## Dyson berry crop materialization — 2026-10-08

- Workstream: `feat/dyson-berry-crop-materialization`.
- Input gate is PR #88 merged: 637 strict berries / 1,900 berry-view observations / 1,868 `UNIQUE_GEOMETRIC_MATCH` rows.
- New command: `python -m ml.data_pipeline.cli dyson-materialize-berry-crops`.
- Only `UNIQUE_GEOMETRIC_MATCH` rows are eligible; ambiguous/no-object/missing-annotation rows are excluded by construction.
- Float absolute-XYXY bbox is converted deterministically with floor(left/top) and ceil(right/bottom).
- Source RGB remains read-only. Out-of-bounds bbox is never clamped and is reported as an exception.
- Crop outputs remain NON_COMMERCIAL_REFERENCE with `commercial_training_ready=false`.
- Crop manifest carries frozen weight/dimension targets, source RGB hash, exact bbox/pixel box, category_id, crop path/hash, and provenance guards.
- Local real-data materialization is still required before claiming the external benchmark input is ready.

## Dyson annotation join audit — 2026-10-08

- Workstream: `feat/dyson-annotation-join-audit`.
- Frozen source remains `DYSON-REFERENCE-V001`: 637 strict berries / 498 scenes / NON_COMMERCIAL_REFERENCE.
- New command: `python -m ml.data_pipeline.cli dyson-annotation-join-audit`.
- Identity rule is provenance-safe and deterministic: exact partition-aware RGB→JSON path mapping plus frozen per-view source center contained in exactly one valid absolute-XYXY bbox.
- Annotation list order is never interpreted as `berry_instance_id`.
- Zero-hit, ambiguous, missing JSON, invalid center, and invalid bbox cases remain explicit; no nearest-neighbor or forced assignment fallback is allowed.
- Exploratory real-data baseline before implementation: 1,900 berry-view observations; 1,868 unique matches; 19 no-object; 5 ambiguous; 8 missing annotation JSON; 631 berries with at least one bbox; 621 berries with all available views joined.
- Final real counts must be regenerated locally with the new command; exploratory counts are not frozen acceptance evidence.
- Schema statistics in the implementation are counted once per unique annotation JSON/object, fixing exploratory repeat-count inflation.
- Crop materialization is intentionally deferred; the next gate may consume only `UNIQUE_GEOMETRIC_MATCH` rows after local audit review.

## Dyson annotation schema gate — 2026-10-08

- `DYSON-REFERENCE-V001` is frozen: 637 strict berries / 498 scenes.
- Next benchmark-preparation gate is official bbox/keypoint/category annotation integration.
- Official GitHub annotation artifact identified: `annotations/dyson_annotations.zip`, Git blob SHA-1 `6f9263b45f9dc7c2456cbab3fbc52930136df105`, 5,222,590 bytes.
- New commands:
  - `python -m ml.data_pipeline.cli dyson-annotations-acquire`
  - `python -m ml.data_pipeline.cli dyson-annotations-audit`
- Acquisition verifies archive identity and extracts JSON safely.
- Schema audit is descriptive only; it does not assume bbox/keypoint/category field names before observing the real JSON.
- Next local gate after merge: run acquire + audit and share the compact schema summary; then implement the exact 637-berry bbox join/crop manifest.

## Dyson immutable reference freeze — 2026-10-08

- Real strict physical-berry manifest verified locally: 637 berries / 498 scenes.
- View coverage: 626 berries visible in all 3 views; 11 berries visible in 2 matched views.
- Four 6-column exception rows remain excluded.
- Next immutable gate implemented: `python -m ml.data_pipeline.cli dyson-freeze-reference`.
- Freeze target: `data/snapshots/DYSON-REFERENCE-V001`.
- Snapshot is NON_COMMERCIAL_REFERENCE only: no train/validation/test split, no commercial/canonical merge.
- Freeze re-hashes every referenced RGB asset and upstream audit artifact and refuses overwrite of an existing snapshot ID.

## Dyson strict physical-berry manifest — 2026-10-08

- Exception review supports keeping the 637 normal 7-column full-label rows as the strict physical-berry cohort.
- 6-column rows remain excluded automatically; two look recoverable but source semantics are not strong enough to mutate/normalize them into strict labels.
- ID-list mismatches are visibility/annotation mismatches, not sufficient reason to discard a berry whose full 7-column row is valid.
- Incomplete 3-view scenes may still contribute a strict berry if a valid full 7-column row exists; manifest records actual matched-view coverage.
- Partition 2 is explicitly classified as `ANNOTATION_ONLY_RGB_JSON` and is excluded from the weight cohort.
- New outputs: `physical-berry-manifest.csv` and `physical-berry-manifest.json`.
- Next local gate: rerun `dyson-audit`, verify strict count/view-coverage distribution, then freeze Dyson as a non-commercial reference cohort only.

## Dyson scene exception audit — 2026-10-08

- Real scene summary: 542 scenes / 535 complete 3-view / 502 full-label scenes.
- Full-label rows 641; candidate 7-column weight rows 637; exactly 4 rows remain in the 6-column exception format.
- Instance-ID comparison: 496 matched scenes / 6 mismatched scenes.
- RGB identity: 1,619 files, 1,619 unique SHA-256, 0 duplicate files.
- Local package exceeds paper reference by +10 scenes and +31 RGB files; the RGB excess is not hash duplication.
- New artifact `scene-schema-exceptions.json` enumerates mismatch scenes, incomplete scenes, missing-full-label scenes, 6-column rows, partition summary, and paper deltas.
- Next gate: run local audit after merge and inspect only this compact exception artifact before freezing any 637-row non-commercial berry cohort.

## Dyson scene/view schema validation — 2026-10-08

- Partition-aware audit completed locally: 1,619 RGB sample IDs, 1,504 label files, 0 duplicate roles, 1,918 label rows.
- Observed repeated structure strongly indicates scene-level multi-view labels:
  - full rows: `(N,7)`, example `[instance_id, 17.5, 37.76, 34.45, 32.06, 293, 179]`
  - companion rows: `(N,3)`, example `[instance_id, x, y]`
  - same scene examples show `_1=(N,7)`, `_2=(N,3)`, `_3=(N,3)`.
- New audit gate computes scene 1/2/3 completeness, instance-ID agreement, full-label row count, 7-column second-field weight candidate statistics, and RGB SHA-256 uniqueness.
- Do not interpret 1,910 paper weight annotations as 1,910 independent physical berries until scene-level identity is verified.
- Dyson remains NON_COMMERCIAL_REFERENCE and is not merged into canonical Weight training.

## Dyson partition/schema audit correction — 2026-10-08

- Real audit after macOS filtering: 1,018 basename stems, 1,619 RGB files, 1,504 label files, 413 singleton RGB+label joins, and 3,571 apparent duplicate roles.
- The apparent duplicates are largely caused by identical basenames occurring in different Dataset #1 archive/subfolder partitions; basename alone is not a valid sample key.
- Label arrays are multi-column matrices with observed shapes such as `(1,3)`, `(1,7)`, `(2,3)`, `(2,7)`; previous `array.size=3,406` must not be interpreted as weight count.
- Audit V2 uses partition-aware sample IDs and schema-neutral label inspection: row/column counts, per-column stats, and representative rows.
- Multi-column labels remain `DYSON_REFERENCE_SCHEMA_REVIEW_REQUIRED` until actual weight-column semantics are verified.
- No Dyson data is merged into canonical/commercial Weight training.

## Dyson macOS metadata audit fix — 2026-10-08

- Real audit reached 2,036 apparent stems but was blocked on `__MACOSX/.../._*_label.npy`.
- Root cause: AppleDouble/macOS metadata files were being classified by suffix as real NumPy labels.
- Fix: ignore `__MACOSX`, `._*`, and `.DS_Store` in both archive materialization and audit.
- Existing extracted metadata files do not need manual deletion; audit ignores them.
- Next local gate: `git pull` → rerun `dyson-audit` and inspect real RGB/weight counts and label shapes.

## ICRA/Dyson weight reference pipeline V1 — 2026-10-07

- Registered source `DATA-WEIGHT-003` from the official ICRA 2022 Intelligent Manipulation Lab repository.
- License is `CC-BY-NC-SA`; dataset role is permanently `NON_COMMERCIAL_REFERENCE` unless separate permission is obtained.
- Added public Google Drive acquisition command:
  - `python -m ml.data_pipeline.cli dyson-acquire`
- Added audit command:
  - `python -m ml.data_pipeline.cli dyson-audit`
- Raw destination: `data/external/icra-dyson/` (Git ignored).
- Audit destination: `data/audit/icra-dyson/`.
- Acquisition uses optional `gdown`; missing dependency fails with an explicit install command.
- Audit derives canonical sample stems from official suffix roles and verifies RGB/weight/depth/point-cloud availability.
- `*_label.npy` is inspected without assuming scalar structure; dtype/shape/ndim/item count/finite/positive ranges are reported.
- Every recognized file gets byte size + SHA-256 in `file-manifest.csv`.
- The pipeline refuses automatic merge into Dryad or canonical commercial Weight training.
- Real acquisition confirmed the public Drive payload is exactly `1.zip`~`4.zip` (~multi-GB total); direct audit before extraction correctly produced 0 recognized sample stems.
- Acquisition V2 now automatically CRC-checks and safely materializes those four archives under `data/external/icra-dyson/extracted/<1~4>/`, reusing verified extracted members on rerun.
- Next local gate: `git pull` → rerun `dyson-acquire` (archives reused, extraction performed) → `dyson-audit`, then review actual `label.npy` shape and annotation counts.
- Canonical design: `docs/DYSON_WEIGHT_REFERENCE_V1.md`.
## WEIGHT RGB V2 training terminology + worker rationale — 2026-10-07

- Clarified log/training hierarchy: Fold > Epoch > Batch.
- Fold = one FRUIT_ID-level CV round, not a mini-batch.
- Epoch = one full pass over all training views in the current fold.
- Batch = 32-view optimizer step.
- Example fold: 293 fruit × 22 views = 6,446 views ≈ 202 batches/epoch.
- Log now prints `[1/6] CV FOLD 1/5`, explicit `EPOCH 01/15`, train/holdout view counts, and batches/epoch.
- DataLoader default `workers=4` documented as a conservative Windows/CUDA baseline, not a proven optimum.
- Worker tuning, if needed, must be benchmarked using epoch time, images/sec, GPU utilization, and stability.
## WEIGHT RGB V2 log UX + GPU guard — 2026-10-07

- User requirement: long-running ML logs must be readable at a glance.
- RGB V2 startup now prints:
  - purpose / model / dataset roles
  - train/validation/test counts
  - fold count and total training stages
  - Python executable
  - PyTorch version / CUDA build
  - cuda_available and selected device
  - output path and selection criteria
- Fold logs now show stage, epoch progress bar, MAE, RMSE, R², grade accuracy, best epoch, early-stop counter, elapsed time.
- OOF aggregation candidates are shown as a compact comparison table before final training.
- Final summary shows selected aggregation, validation metrics, Mean-22 reference, and locked test status.
- Compute-heavy RGB V2 now blocks CPU by default when CUDA is unavailable.
- Intentional CPU execution requires `--allow-cpu`.
## WEIGHT RGB multi-view aggregation V2 — 2026-10-07

- Geometry auxiliary work is frozen/rejected for Portfolio V1; next ML step is RGB multi-view information use.
- RGB architecture remains EfficientNet-B0 V001; V2 isolates only fruit-level aggregation behavior.
- Fixed aggregation candidates:
  - MEAN_22_VIEW
  - MEDIAN_22_VIEW
  - TRIMMED_MEAN_10PCT_EACH_TAIL
  - TRIMMED_MEAN_20PCT_EACH_TAIL
- Development uses official train 367 fruit only with frozen FRUIT_ID 5-fold CV.
- Each fold checkpoint still uses predeclared MEAN_22_VIEW MAE to avoid aggregation candidate leakage into checkpoint selection.
- Aggregation selection uses OOF fruit metrics: grade errors → threshold crossings → MAE → RMSE.
- Final model is retrained on official train only for the median selected fold epoch; official validation 79 is confirmation only.
- Official test 78 remains locked and no test predictions are written.
- Command: `python -m ml.weight_baseline.rgb_multiview_v002`.
- This is compute-heavy: five fold trainings plus one final train-only fit.
## WEIGHT auxiliary compatibility result freeze — 2026-10-07

- Source integrity verified for all 1,047 auxiliary rows; no weight/width/height/metadata value was modified.
- Compatibility audit shows material cohort shift:
  - grade TV 0.1542
  - variety TV 0.7469
  - source-sheet TV 0.9456
  - photo TV 0.9924
- Shared-variety means also differ materially (1975 / 269 / Monterey / San Andreas examples).
- Decision for Portfolio V1:
  - Geometry V2 naive auxiliary concatenation: REJECTED
  - Geometry V3 grade-matched reweighting: NOT RUN / REJECTED FOR V1
  - canonical Geometry benchmark remains strict-cohort Geometry V001
- Auxiliary 1,047 remain research/reference only.
- Result: `docs/WEIGHT_GEOMETRY_AUXILIARY_COMPATIBILITY_RESULT_20261007.md`.
- Next Weight V1 direction: RGB multi-view information use, then leakage-safe disagreement analysis if justified.
## WEIGHT cohort compatibility audit gate — 2026-10-07

- Geometry V3 reweighting is now `HOLD_PENDING_MANUAL_COMPATIBILITY_REVIEW`.
- Reason: auxiliary grade imbalance alone does not prove that reweighting is statistically justified.
- Before V3, compare strict train vs auxiliary using source-preserving diagnostics:
  - variety distribution
  - source-sheet distribution
  - photo YES/NO selection
  - weight / width / height / width×height distributions
  - geometry→weight relation transfer
  - shared-variety cross-cohort residual behavior
- New command: `python -m ml.weight_baseline.geometry_cohort_compatibility_audit_v1`.
- Audit re-reads the canonical Dryad datasheet and verifies auxiliary weight/width/height/metadata are unchanged.
- Official validation 79 and test 78 are excluded from compatibility statistics.
- `geometry_v003` now blocks by default; it requires explicit `--allow-after-compatibility-review` after the audit is reviewed.
## WEIGHT Geometry V3 grade-matched auxiliary weighting — 2026-10-07

- Shift audit confirmed auxiliary fruit are systematically larger/heavier than strict train.
- Auxiliary minus strict means:
  - weight +2.3651g
  - width +1.3844mm
  - height +2.0768mm
- Grade distribution TV distance: 0.1542.
- V3 keeps all 1,047 auxiliary rows but down/up-weights them by grade so their effective grade mass matches each strict fold-train distribution.
- Fixed auxiliary effective-mass candidates: 0.25× / 0.50× / 1.00× strict fold-train mass, plus STRICT_ONLY.
- Selection remains official-train 5-fold OOF only; validation 79 is confirmation only; test 78 remains locked.
- New command: `python -m ml.weight_baseline.geometry_v003`.
## WEIGHT Geometry auxiliary distribution-shift audit — 2026-10-07

- Geometry V2 `STRICT_PLUS_AUXILIARY` was rejected by train-only 5-fold OOF.
- OOF comparison:
  - STRICT_ONLY: MAE 1.3698g, RMSE 1.9282g, grade errors 59, threshold crossings 60, bias +0.0056g
  - STRICT_PLUS_AUXILIARY: MAE 1.3932g, RMSE 1.9367g, grade errors 63, threshold crossings 64, bias +0.1430g
- Therefore additional 1,047 fruit are not adopted by naive concatenation.
- Next diagnostic: audit train-only distribution shift in weight/width/height/grade/variety/source-sheet before any reweighting/resampling experiment.
- New command: `python -m ml.weight_baseline.geometry_auxiliary_shift_audit_v1`.
- Official validation/test remain excluded from shift statistics and successor selection.
## WEIGHT Geometry V2 auxiliary comparison — 2026-10-07

- Real auxiliary audit found 1,047 additional Dryad fruit with valid with-calyx weight + width + height outside the strict 524 RGB cohort.
- Geometry V2 compares:
  - `STRICT_ONLY`: official train 367
  - `STRICT_PLUS_AUXILIARY`: official train 367 + auxiliary 1,047 = 1,414 training fruit
- Regime selection uses official-train 5-fold OOF only.
- Selection priority: grade errors → threshold crossings → MAE → RMSE → simpler regime tie-break.
- Official validation 79 is confirmation only and does not select the regime.
- Official test 78 remains locked and no V2 test prediction file is written.
- New command: `python -m ml.weight_baseline.geometry_v002`.
## WEIGHT existing-data reuse audit — 2026-10-07

- Before new model research, audit unused Dryad geometry+weight supervision outside the strict 524 RGB cohort.
- Source metadata has 1,571 valid with-calyx targets, but only 524 strict exact-22-view RGB-weight fruit.
- New tool: `python -m ml.weight_baseline.geometry_auxiliary_audit_v1`.
- Candidate role is `AUXILIARY_GEOMETRY_TRAIN_ONLY_CANDIDATE` only.
- Official train/validation/test membership is not changed.
- Auxiliary fruit must not be treated as RGB training samples when approved RGB assets are absent.
- Next: run the local audit and use the real candidate count to decide whether Geometry V2 augmentation is worthwhile before disagreement/aggregation/model changes.
## WEIGHT development CV protocol V1 — 2026-10-07

- Official `WEIGHT-DRYAD-V001` split remains immutable: train 367 / validation 79 / test 78 FRUIT_ID.
- Validation 79 is a role-specific holdout, not the total weight dataset size.
- The 22 views per fruit remain one FRUIT_ID atomic unit and never count as 22 independent validation samples.
- V002+ method development should use deterministic train-only 5-fold CV before consuming official validation.
- New tool: `python -m ml.weight_baseline.development_cv_v1`.
- Expected five-fold validation sizes for 367 train fruit: 74 / 74 / 73 / 73 / 73.
- Official validation is excluded from inner CV; official test remains locked from successor tuning.
## WEIGHT selective auto-grade evaluator V1 — 2026-10-07

- Added validation-only evaluator for Fusion V001.
- Candidate policy is based on predicted distance to nearest fixed 12/16/22g threshold.
- Reports observed precision, coverage, fallback rate, error count, severe errors, and Wilson 95% lower bound.
- Default target observed precision: 0.99.
- If no candidate meets target with minimum sample count, status is `SELECTIVE_AUTO_GRADE_TARGET_NOT_MET`; no policy is forced.
- Test split is explicitly locked and excluded from successor policy selection.
- Next local step after merge: run Fusion boundary audit and selective auto-grade evaluator, then decide V1 freeze.
## WEIGHT portfolio ML completion scope — 2026-10-07

- V1 completion target is not whole-dataset 99% grade accuracy.
- Product KPI is selective `AUTO_GRADE precision + coverage + fallback rate`.
- Remaining ML V1 work:
  1. Fusion boundary residual audit
  2. validation-based AUTO_GRADE / RE_MEASURE_REQUIRED policy
  3. measured fallback integration verification
  4. Weight ML V1 freeze
- After freeze, priority moves to API/UI/field UX/QA rather than open-ended model tuning.
- Academic extensions (RGB-D/3D, multi-task/ordinal research, probabilistic/conformal uncertainty, large external field validation) are FUTURE/successor scope.
## WEIGHT fusion V001 result freeze — 2026-10-02

- Fusion V001 real execution completed.
- Validation-selected weights: RGB 0.5 + Geometry 0.5.
- Validation:
  - MAE 1.2242g
  - RMSE 1.7285g
  - R² 0.9116
  - grade accuracy 0.8354
  - grade errors 13
  - threshold crossings 13
  - MaxAE 5.8589g
- Frozen test:
  - MAE 0.9792g
  - RMSE 1.6143g
  - R² 0.9456
  - bias -0.0140g
  - grade accuracy 0.8846
  - grade errors 9
  - threshold crossings 10
  - MaxAE 9.3984g
- Decision: `CURRENT_PREFERRED_WEIGHT_ESTIMATOR_BENCHMARK`.
- Test is now locked for successor tuning. Future multi-task/ordinal loss or uncertainty-band selection must use train/validation only.
- Immediate next gate: run fixed-threshold residual audit on `fusion_predictions.csv` before deciding whether boundary-aware multi-task learning is justified.
- Result freeze doc: `docs/WEIGHT_FUSION_V001_RESULT_20261002.md`.

## WEIGHT fusion V001 — 2026-10-02

- Paired test audit supports a controlled fusion experiment:
  - RGB lower absolute error on 44/78 test fruits; Geometry on 34/78.
  - signed residual Pearson 0.0485; absolute-error Pearson 0.5882.
  - diagnostic oracle lower-bound MAE 0.7574g.
- Test evidence is diagnostic only and is not used to select fusion weights.
- Current workstream: `feat/weight-fusion-v001`.
- V001 fusion family is fixed to convex blend `alpha_rgb * RGB + (1-alpha_rgb) * Geometry`.
- Candidate alpha values are fixed at 0.0~1.0 by 0.1.
- Alpha selection uses validation only with lexicographic priority:
  1. grade error count
  2. threshold crossing count
  3. MAE
  4. RMSE
- Test is report-once and excluded from weight selection.
- Regression test guarantees that changing test predictions cannot change selected alpha.
- Canonical design: `docs/WEIGHT_FUSION_BASELINE_V001.md`.

## WEIGHT RGB V001 real result + paired audit — 2026-10-02

- RGB V001 completed on the frozen `WEIGHT-DRYAD-V001` split.
- Best checkpoint: epoch 7, validation fruit MAE 1.5647g.
- Final test:
  - MAE 1.2401g
  - RMSE 2.3446g
  - R² 0.8852
  - bias -0.4192g
  - max absolute error 12.4082g
  - weight-grade accuracy 0.8333
- Geometry V001 comparison on the same test split:
  - MAE 1.4125g
  - RMSE 2.1850g
  - R² 0.9003
  - grade accuracy 0.8205
- Interpretation: RGB improves average absolute error and grade accuracy, but worsens RMSE/R² and creates a larger max-error tail. Do not declare a global winner from MAE alone.
- Current workstream: `feat/weight-paired-residual-audit-v1`.
- Next gate: paired FRUIT_ID residual / threshold-crossing audit before any RGB+Geometry fusion experiment.
- Test remains report-only; paired test diagnostics must not select fusion weights or thresholds.

## Weight runtime provenance V1 — 2026-10-02

- Runtime append-only `fruit_weight_observations` implemented on `feat/runtime-weight-source-v1`.
- Supported provenance: `SENSOR_MEASURED / MANUAL_MEASURED / VISION_ESTIMATED`.
- Resolver priority: SENSOR > MANUAL > VISION; recency only breaks ties within the same source class.
- Public `/api/fruit-weights` POST records manual measured values only; caller-supplied sensor/model provenance is rejected.
- Internal service exposes explicit sensor/vision append operations for future adapters.
- Fixed provisional weight-grade boundaries remain 12/16/22g.
- History is retained; higher-trust weight does not delete lower-trust observations.
- Actual harvester/load-cell device adapter remains NOT CONNECTED.

## Weight estimation product-role refreeze — 2026-10-02

- Portfolio constraint: target harvesting hardware is not fixed, so load-cell availability cannot be assumed.
- Vision weight estimation remains an active capability experiment; it is **not** positioned as a universal replacement for physical weighing.
- Future runtime source priority is frozen as:
  - `SENSOR_MEASURED`
  - `MANUAL_MEASURED`
  - `VISION_ESTIMATED`
- Trusted measured weight must override a vision estimate.
- Current field `Weight_g` remains ground truth. Runtime weight provenance is implemented via append-only `fruit_weight_observations` and `SENSOR_MEASURED / MANUAL_MEASURED / VISION_ESTIMATED` source resolution.
- Fixed 12/16/22g boundaries remain product rules for weight-grade analysis; validation/test must not tune them.
- Weight-model acceptance must include boundary crossings and grade confusion in addition to MAE/RMSE/R².
- Canonical design doc: `docs/WEIGHT_ESTIMATION_PRODUCT_ROLE_V1.md`.
- Current experiment roadmap remains Geometry V001 → RGB V001 → paired residual comparison → optional fusion/multi-task.

## WEIGHT RGB baseline V001 — 2026-09-28

- WEIGHT-DRYAD-V001 is now frozen locally: 524 fruits / 11,528 RGB views.
- Geometry V001 real baseline completed:
  - test MAE 1.4125g
  - test RMSE 2.1850g
  - test R² 0.9003
  - test grade accuracy 0.8205
- Current workstream: `feat/weight-rgb-baseline-v1`.
- RGB training unit is one view; evaluation unit is one FRUIT_ID.
- Each fruit prediction is the mean of exactly 22 view-level predictions.
- Fixed model: EfficientNet-B0 ImageNet pretrained.
- Checkpoint selection: best validation FRUIT_ID-level MAE only.
- Test set is report-once and excluded from tuning.
- Next after real RGB result: geometry-vs-RGB paired comparison on identical fruit test IDs, then optional combined model.

## WEIGHT threshold residual audit V001 — 2026-09-28

- Geometry baseline V001 is merged on main.
- Current workstream: `feat/weight-threshold-residual-audit-v1`.
- Input: `artifacts/weight/geometry-v001/geometry_predictions.csv`.
- Primary prediction column: `linear_width_height_area_pred_g`.
- Fixed Nongtori weight boundaries remain 12g / 16g / 22g.
- Audit measures threshold crossings, grade errors, distance-to-boundary bands, within-2g boundary error rates, and top absolute errors by split.
- Policy is analysis-only: no threshold tuning from validation/test results.
- Next after real audit result: RGB-only weight regression baseline on the same WEIGHT-DRYAD-V001 split.

## WEIGHT geometry baseline V001 — 2026-09-28

- PR #50 merged: WEIGHT-DRYAD-V001 freeze gate is now on main.
- Current workstream: `feat/weight-geometry-baseline-v1`.
- Baseline unit is one `FRUIT_ID`, not one RGB view; the 22 views are not duplicated as geometry regression samples.
- Fixed models: TRAIN_MEAN, LINEAR_WIDTH_HEIGHT, LINEAR_WIDTH_HEIGHT_AREA.
- Primary model is predeclared as LINEAR_WIDTH_HEIGHT_AREA; no validation-driven model selection in V001.
- Metrics: MAE/RMSE/R²/Bias/MaxAE + 12/16/22g grade accuracy/confusion.
- Test split is report-once and must not be used for tuning.
- Execution blocks until an actual frozen `WEIGHT-DRYAD-V001` exists locally.
- Next after real geometry baseline: threshold residual audit → RGB-only baseline → geometry vs RGB comparison → optional combined model.

## Dryad WEIGHT-DRYAD-V001 freeze gate — 2026-09-28

- Next gate implementation is now in progress on `feat/dryad-weight-snapshot-v1`.
- Freeze command: `python -m ml.data_pipeline.cli dryad-freeze-weight-snapshot`.
- Hard prerequisite: materialization manifest must be `STRICT_CANDIDATE_ASSETS_VERIFIED` with exactly 11,528/11,528 verified image rows.
- Freeze re-verifies every local asset SHA-256, enforces 22 views per fruit, loads with-calyx primary target metadata from the Dryad datasheet, and rejects candidate/materialized identity drift.
- Split boundary is strictly `FRUIT_ID`; all 22 views of a fruit stay in one split.
- Snapshot artifacts: `fruit-splits.csv`, `sample-manifest.csv`, `WEIGHT_SNAPSHOT.json`.
- Snapshot records candidate/materialized/datasheet hashes plus deterministic split and asset-row digests.
- Existing snapshot ID is immutable; rerun against an existing `WEIGHT-DRYAD-V001` directory is rejected.
- This code gate does not claim the real snapshot is frozen until local materialization is complete.

## Dryad archive-cache materialization gate — 2026-09-21

- Member-by-member HTTP Range materialization is retired after repeated Dryad HTTP 429 rate limiting.
- Strict candidate remains frozen: 524 fruit IDs / 11,528 images; candidate row identity is unchanged.
- Canonical materialization mode: `SEQUENTIAL_ARCHIVE_CACHE` (PR #49 workstream).
- Process one `Pictures_*.zip` at a time:
  - resumable `.part` archive download;
  - official exact byte-size + SHA-256 verification;
  - extract strict candidate members only;
  - member size + CRC32 + SHA-256 verification;
  - delete archive after extraction by default;
  - `--keep-archives` is diagnostic/optional only.
- Existing verified extracted members are reused, so interrupted reruns skip finished assets.
- Peak transient archive storage is bounded to one picture ZIP rather than all seven.
- Next gate after 11,528/11,528 verification: FRUIT_ID atomic split → WEIGHT-DRYAD-V001.

## Dryad selective materialization gate — 2026-09-21

- Upstream strict candidate manifest is merged on `main`: 524 fruit IDs / 11,528 images.
- Current workstream: `feat/dryad-selective-materialization`.
- Materialization is selective-only through HTTP Range backed ZIP reads; full picture ZIP download fallback remains forbidden.
- Existing local members are verified by exact size + CRC32 + SHA-256 and reused without member download.
- Missing/corrupt members are re-materialized atomically via `.part` replacement.
- Per-image SHA-256 is persisted to `strict-materialized-assets.json`.
- Checkpoint manifest is written during progress; interrupted runs safely re-adopt already verified local files.
- ZIP member paths are validated against absolute/path-traversal writes.
- Next gate after real local completion: FRUIT_ID-grouped immutable train/valid/test split + WEIGHT-DRYAD-V001 snapshot freeze.

## Dryad strict candidate asset gate — 2026-09-18

- Canonical strict policy: `VALID_WITH_CALYX_WEIGHT_AND_EXACTLY_22_PUBLISHED_VIEWS`.
- Strict candidate: 524 fruit IDs / 11,528 RGB images.
- Current workstream: `feat/dryad-strict-candidate-manifest`.
- Candidate manifest records archive path/digest/file-id, member filename, uncompressed/compressed size, compression method, CRC32 and ZIP local-header offset.
- Candidate manifest cache identity derives from the verified image-join source fingerprint + policy/schema version.
- If candidate manifest fingerprint matches, reuse it with no repeat ZIP central-directory Range requests.
- First manifest build requires one metadata-only central-directory pass because prior audit cache did not persist member filenames/offsets.
- No image bodies are downloaded at manifest stage.
- Materialization stage now uses one verified picture archive at a time because member-level Range requests triggered sustained Dryad 429 limits.
- It skips already-present files after hash verification, resumes interrupted archive downloads via `.part`, extracts only strict candidates, deletes the archive by default, and produces per-image SHA-256 before immutable snapshot freeze.
- Split boundary remains FRUIT_ID.

## Dryad image join gate — 2026-09-18

- Datasheet audit canonical facts:
  - 1,611 fruit IDs.
  - 60 footer rows excluded.
  - 1,571 usable with-calyx primary targets.
  - 40 primary-target missing rows excluded.
- Real remote picture validation:
  - 7/7 picture archive central directories read by HTTP Range.
  - full archive download not performed.
  - 12,062 published image entries observed.
  - filename→fruit-ID matches: 12,062 / 12,062.
  - unmatched: 0; ambiguous: 0.
- Datasheet Photo reconciliation:
  - Photo=NO: 1,062 fruits, all zero published images.
  - Photo=YES: 549 fruits, all have published images.
  - among Photo=YES: 541 exact-22, 7 partial, 1 overcomplete.
- Weight×RGB overlap:
  - primary with-calyx candidates: 1,571 fruits.
  - primary candidates with any published picture: 532.
  - primary candidates with exact 22 published views: 524.
  - strict RGB-weight candidate: 524 fruits / 11,528 images.
  - split boundary remains FRUIT_ID; the 22 views of one fruit must never cross train/validation/test.
- Acceptance status: PUBLISHED_SUBSET_VERIFIED_WITH_VIEW_EXCEPTIONS.
- Strict snapshot policy: VALID_WITH_CALYX_WEIGHT_AND_EXACTLY_22_PUBLISHED_VIEWS.
- Partial/overcomplete photo fruits remain review-only and are excluded from the strict snapshot candidate.
- Cache: schema-v2 source fingerprint stays valid; final acceptance derivation is local-only and does not require another ZIP Range refresh.
- Safety: no full multi-GB picture archive download; raw images/credentials never committed.

# Nongtori Active Work Registry


## Environment contract refreeze — 2026-09-18

- TORI 공통 canonical local env: `.env.example`(Git 추적) + `.env.local`(실제 로컬 값, Git 제외).
- Cloudflare runtime resource binding은 `DB`(D1), `FILES`(R2)로 별도 관리하며 문자열 env로 취급하지 않는다.
- Dryad 로컬 연구 secret은 `DRYAD_CLIENT_ID` + `DRYAD_CLIENT_SECRET`; acquisition helper가 access token을 자동 발급한다. `DRYAD_TOKEN`은 임시 override만 허용.
- legacy `.dev.vars` 기준과 과도한 `.env*` ignore는 제거했다.
- machine-readable contract: `configs/environment-contract.json`; human contract: `docs/ENVIRONMENT_VARIABLES.md`.
- Data Pipeline CI는 credential-flow 변경 기준 PASS.

## Branch cleanup — 2026-09-18

Current remote branch state after cleanup:

- `main`: canonical
- `feat/ripeness-v010-convnext-tiny`: KEEP — PR #26 open draft, experiment result not yet recorded
- `feat/ripeness-v009-ordinal-head`: DELETE — PR #25 closed, rejected result preserved on main
- `fix/dryad-oauth-credential-flow`: DELETE — PR #40 closed/unmerged, superseded by newer main implementation
- `exp/ripeness-v003-patience`: MERGED + AUTO-DELETED — PR #27 squash merged as `6d4837f`

Branch deletion for the two DELETE entries is pending only because the connected GitHub tool does not expose remote branch deletion.

이 파일은 여러 대화창/세션에서 같은 기능을 중복 구현하지 않기 위한 현재 작업 기준표다. 새 작업 전에 반드시 open PR/branch와 함께 확인한다.

## 현재 Budget

- Branch budget: `main` 포함 최대 5개
- Active workstream: 최대 3개
- Validation branch: 최대 1개
- GitHub `delete_branch_on_merge=true`: merged feature branch 자동 삭제

## Canonical 상태

| Workstream | Canonical | 상태 | 다음 단계 |
|---|---|---|---|
| Design Freeze / ingestion / source relation | `main`, PR #1~#12 | MERGED / DESIGN_FROZEN | 정책 유지 |
| KGCV live metadata audit | `main`, PR #13 | MERGED | evidence 유지 |
| KGCV normalized manifest | `main`, PR #14 | MERGED | v001 mapping 유지 |
| KGCV asset SHA-256 + atomic split | `main`, PR #15 | MERGED | snapshot identity 유지 |
| KGCV Ripeness Training Snapshot v001 | `main`, PR #16 | FROZEN | immutable descriptor/checksum 유지 |
| Ripeness Baseline v001~v006 | `main` + historical experiment branches/PRs | EXECUTED / RECORDED | rejected directions 반복 금지 |
| Ripeness V007 + V008 benchmark | `main`, PR #23 | MERGED / BENCHMARK_FROZEN | field/data-label successor snapshot 대기 |
| Pest scouting state/history V1 | `main`, PR #28~#31 + 2026-09-17 refreeze | MERGED / CANONICAL | actual browser/mobile visual acceptance |
| Pest scouting operations V2 | `main`, PR #32 | MERGED / IMPLEMENTED | 실제 현장 데이터로 freshness/종료 정책 calibration |
| Field data readiness v001 | existing workstream | IN_PROGRESS | readiness validator + tests → PR/CI → merge |
| Ripeness further tuning | PR #26 / `feat/ripeness-v010-convnext-tiny` | PAUSED / RESULT_PENDING | field/photo/video + label freeze 후 successor snapshot에서 재개; V009 rejected result는 main에 보존 |
| Dryad Weight Estimation V1 | `main` + strict-manifest workstream | STRICT_524_FRUIT_CANDIDATE_FROZEN / ASSET_MANIFEST_IN_PROGRESS | member manifest → selective resumable materialization → per-image SHA-256 → FRUIT_ID split → WEIGHT-DRYAD-V001 |
| Environment / deployment contract | `main` | CANONICAL / CLOUDFLARE_TARGET | D1/R2 bindings + capability secrets만 유지; 미사용 키 선제 추가 금지 |

## Pest scouting canonical state

Current runtime is stateful and location-history based.

Implemented canonical behavior:

- 동일/최근 확인 패턴은 observation은 저장하고 반복 alert는 억제
- 새 anomaly / 악화 / spatial spread / post-treatment rebound는 재알림 가능
- `NO_VISIBLE_EVIDENCE != MITE_NEGATIVE`
- 현장 점검 원본은 append-only, 잘못 누른 입력은 `REPLACE` / `VOID` correction event로 정정
- `RESOLVED`는 명시적 종료만 허용하며 방제 자체가 자동 종료를 의미하지 않음
- RESOLVED 뒤 새 anomaly는 새 case로 생성하고 이전 case와 recurrence link 유지
- field-check freshness는 versioned policy이며 calibration 전 duration 숫자를 임의 고정하지 않음
- capture session / frame / location scope mismatch observation은 저장 거부
- 사람 입력이 없어도 observation/risk lifecycle은 계속 동작하며 미입력을 normal/negative로 변환하지 않음
- 상태 enum과 실제 병해충 대상은 분리: `CONFIRMED`는 workflow 상태이고 실제 대상은 `primary_issue_code`/finding이 담당
- 응애는 첫 automatic scouting target일 뿐 병해충 관리 domain 전체를 응애 전용으로 만들지 않음
- 위치 목표 계약은 `farm_id + spatial_unit_id`; 기존 house/bed/zone runtime은 compatibility layer로 유지
- 농가 공간구조는 `HOUSE/FACILITY/SECTION/BLOCK/BED/ROW/ZONE/CUSTOM` 가변 SpatialUnit hierarchy를 목표로 함
- destructive spatial migration은 포트폴리오 V1 완료 조건이 아니며 별도 migration으로 수행
- 담당자 수동배정/작업 스케줄 최적화/로봇 waypoint/자동방제는 V1 기본 흐름에서 제외

### 2026-09-17 UI refreeze implementation

Main direct commits (branch budget가 이미 full이라 기존 unrelated branch 재사용/삭제 없이 canonical pest workstream 후속으로 반영):

- `272a6e9` — scouting locations API에 latest humidity/thermal context, active-case observation count, display location projection 추가
- `ab808c0` — `ScoutingQueue`를 목록 summary → 선택 상세 구조로 변경
- `179b06f` — desktop/mobile list-detail responsive CSS
- `f0e5553` — status/issue 분리, summary/detail, concise action wording UI regression test 갱신

UX canonical:

```text
병해충 관리
→ 오늘 확인할 구역 목록
→ 행 클릭
→ 구역/CASE 상세
   - 탐지 후보
   - 습도
   - 잎 온도 차
   - 관측 횟수
   - 최근 변화/이력
→ 필요 시 현장 확인 결과 기록
→ 필요 시 별도 조치 기록
```

목록은 `어디를 먼저 볼지`, 상세는 `왜 확인해야 하는지 + 선택적 기록`을 담당한다.
목록 행마다 현장확인/방제/종료 입력 UI를 펼치지 않는다.

농민용 표현은 모델 내부 용어보다 관측값을 우선한다.
예:

```text
습도 43%
잎 온도 +1.8℃
관측 3회
```

`습도 관리 실패`, `thermal anomaly high` 같은 책임/인과 단정 또는 개발자 용어는 기본 UI에서 사용하지 않는다.

Canonical docs:

- `docs/PEST_SCOUTING_STATE_DESIGN.md`
- `docs/PEST_SCOUTING_DB_SCHEMA_V1.md`
- `docs/PEST_SCOUTING_OPERATIONS_V2.md`
- `docs/PEST_SCOUTING_UI_V1_CONTRACT.md`
- `docs/MULTI_FARM_DATA_MODEL.md`
- `docs/PROJECT_SCOPE.md`

Validation performed for 2026-09-17 refreeze:

- updated TS/TSX files: local TypeScript transpile syntax diagnostics = 0
- new scouting-locations SQL projection: representative SQLite schema에서 query parse/execute 확인
- UI regression test source updated
- GitHub PR-based workflow CI: **NOT RUN** (direct main updates; workflow is pull_request-triggered)
- full repository `npm run test:workflows`: **NOT RUN in this session**
- lint/build: **NOT RUN in this session**
- browser/mobile actual rendering/interaction visual acceptance: **NOT RUN**

따라서 코드 반영은 완료했지만 최종 visual acceptance/PASS를 주장하지 않는다.

Remaining validation / calibration:

- actual browser/mobile visual acceptance
- full workflow tests + lint/build on current main
- latest observation values가 실제 현장 payload에서 의도대로 표시되는지 runtime 검증
- SpatialUnit migration 설계/구현은 별도 scoped workstream에서만 수행
- field-derived freshness calibration
- field-derived case resolution automation criteria (if ever enabled)
- irregular-longitudinal early-warning performance validation

## KGCV-RIPENESS-V001 frozen facts

- Source: `DATA-RIP-002` / Project-AgML KGCV
- Physical images: 1,477 / 1,477 SHA-256 verified
- Unique SHA-256: 1,477
- Byte-identical duplicate groups: 0
- Object rows: 3,997
- Snapshot eligible: 3,162
- Excluded: flower 539, unresolved turning-red 296
- Maturity distribution: M0 1,571 / M1 731 / M4 860
- Split: train 2,243 / valid 486 / test 433
- Manifest SHA-256: `4a99618d7024a960f4f2431b17feaca2088415c2d14149be859df758f8985b9f`
- Eligible assignment SHA-256: `5e2424f7c26d84e4f8d43ca90ba60b46806eb9d7bb361669c8b42ad27f2040ea`
- Snapshot descriptor: `snapshots/KGCV_RIPENESS_V001.json`
- Snapshot documentation: `docs/TRAINING_SNAPSHOT_KGCV_V001.md`

`turning red`는 field calibration 전까지 v001에 편입하지 않는다. 이후 정책 변경은 v001 수정이 아니라 v002+ snapshot으로 생성한다.

## Ripeness benchmark current conclusion

### V007 paired confirmation

EfficientNet-B0 vs ResNet-18, paired seeds `20260911/12/13`:

| Metric | ResNet-18 | EfficientNet-B0 |
|---|---:|---:|
| Macro F1 mean | 0.9614 | **0.9686** |
| Accuracy mean | 0.9643 | **0.9698** |
| Ordinal MAE ↓ | 0.0418 | **0.0322** |
| Weighted Kappa | 0.9734 | **0.9771** |

EfficientNet-B0 won Macro F1 on 2/3 paired seeds and improved all aggregate primary/supporting metrics.

### V008 residual audit

Seed `20260912`, 486 validation samples:

- EfficientNet errors: 12
- ResNet errors: 18
- shared same error: 8
- EfficientNet M0→M1: 10
- EfficientNet M1→M0: 2
- M4 errors: 0

Interpretation: current residual error is highly localized at the M0/M1 boundary.

### Status

```text
Snapshot      : KGCV-RIPENESS-V001
Role          : development benchmark
Preferred net : EfficientNet-B0
Test tuning   : prohibited
Field status  : NOT FIELD VALIDATED
Production    : NOT APPROVED
```

The current experiment line is frozen in `docs/RIPENESS_BENCHMARK_FREEZE_20260915.md`.

## Field data / label status

Canonical Google Sheet: `딸기_프로젝트`

Observed current source structure:
- tabs: `컬럼정보`, `농가_딸기데이터`, `농가_베드길이`
- field columns include `ID`, `Group_ID`, `Original_No`, `Farm`, `Zone`, `Class`, `DataType`, `View_Type`, `Occlusion`, `Maturity`, `Grade`, `Health`, `Final_Name`
- `Maturity` source guide currently describes `0~4 (Green, White, Turning, Mature, Full)`
- this description is **working field metadata guidance**, not yet a frozen visual annotation standard
- existing external-source mapping (`GREEN/WHITE/TURNING/RED_RIPE`) is normalization policy and must not be silently treated as final field-label acceptance criteria

Current field Sheet audit:
- contiguous identified block: ID `0001`~`0110`
- current observed composition: STR `98`, LEF `12`
- rows after `0110` contain WIP/partial records with missing identity/task fields
- formula-generated `Final_Name` may still exist on incomplete rows, so `Final_Name != null` is not an active-row gate
- duplicate/context-reused `Original_No` exists, so `Original_No` alone is not a unique key
- Date vs embedded Original_No timestamp mismatch exists and is warning-only; source is not auto-corrected
- Group_ID groups multiple views and remains a cross-split leakage boundary

Drive source folders confirmed:
- `남자친구농가(M)`
- `응애피해농가(C)` — grouped scope only; canonical stored farm code is never `C`
- `외부플랫폼(U)`

The currently connected Drive listing returned no directly enumerable child media in those grouping folders, so physical field asset materialization/hash audit remains blocked from this session. Do not fabricate file inventory counts.

## Current active work — Field data readiness v001

Current state must be resolved from the actual existing branch/workstream before writing new changes. Do not create a duplicate branch merely from this section.

Canonical draft docs/code:
- `docs/FIELD_DATA_READINESS_POLICY.md`
- `docs/FIELD_DATA_READINESS_AUDIT_20260915.md`
- `ml/data_pipeline/field_readiness.py`
- `scripts/audit_field_sheet_readiness.py`
- `tests/test_field_readiness.py`

Readiness states:

```text
READY_METADATA
PARTIAL
INVALID_FOR_TRAINING
TRAINING_READY   # physical media/hash/label/split/snapshot gates까지 모두 통과한 경우만
```

Current stop condition:
- metadata gate can be implemented/tested now;
- `TRAINING_READY` and successor snapshot cannot be claimed until physical media verification and final label policy are available;
- no next ripeness production claim before successor snapshot freeze.

## 다음 canonical 순서

1. 현재 pest scouting main의 workflow tests/lint/build + browser/mobile visual acceptance.
2. Field readiness current workstream 상태를 actual branch/PR 기준으로 재확인 후 중복 없이 진행.
3. 실제 사진/영상 정리를 계속하고 media listing/materialization이 가능해지면 source↔asset match + SHA-256 audit 수행.
4. 대표 field example이 충분해지면 Maturity 0~4 visual annotation guideline versioning.
5. flower / fruit-set / non-fruit 처리와 ambiguous boundary/adjudication rule 확정.
6. video frame sampling / duplicate / Group_ID·session leakage policy 확정.
7. successor immutable snapshot(v002+) 생성.
8. 새 snapshot에서 clean baseline 재측정 후 historical tuning 재사용 여부 결정.

### 2026-09-18 one-command acquisition/audit

Canonical normal command:

```bash
python -m ml.data_pipeline.cli dryad-weight-audit
```

Normal flow:

```text
resolve Dryad API manifest once
→ save public-manifest.json automatically
→ verify existing datasheet.xlsx against exact size/SHA-256
→ reuse if verified / reacquire automatically if stale or corrupt
→ audit real 20-sheet datasheet
→ exclude 60 footer rows
→ retain 1,571 usable with-calyx primary targets
→ reuse image-join-audit.json when immutable source fingerprint is unchanged
→ otherwise inspect all 7 Pictures_*.zip central directories via guarded HTTP Range
→ verify fruit_id ↔ 22-view join
→ save image-join-audit.json with cache identity
```

Default outputs:

```text
data/raw/dryad/DATA-QUAL-002/datasheet.xlsx
data/audit/dryad/DATA-QUAL-002/public-manifest.json
data/audit/dryad/DATA-QUAL-002/datasheet-audit.json
data/audit/dryad/DATA-QUAL-002/image-join-audit.json
```

Optional diagnostics only:

```bash
python -m ml.data_pipeline.cli dryad-manifest
python -m ml.data_pipeline.cli dryad-image-join-audit
```

Safety:
- local credentials only in `.env.local`
- `DRYAD_CLIENT_ID` + `DRYAD_CLIENT_SECRET`; `DRYAD_TOKEN` is optional one-off override
- picture archive join audit must use HTTP Range and refuse full-body fallback
- no raw Dryad images or credentials are committed

### Published Dryad file inventory

Dryad dataset page 기준 확인:

- `datasheet.xlsx`: 128.08 KB 표시
- `Pictures_01.zip ~ Pictures_07.zip`: 7 archives
- picture archive 표시용량 합계: 39.24 GB
- scan archives: 20
- 전체 게시 데이터셋: 89.98 GB

위 용량은 Dryad 웹페이지의 human-readable 표시값이다. immutable snapshot/file identity에는 사용하지 않는다. exact byte size / digest / download link는 `dryad-manifest`가 API manifest에서 받아 저장한 값만 canonical로 사용한다.

## External weight / Dryad status

Canonical source: `DATA-QUAL-002` / UC Davis Dryad `10.25338/B8V308`.

Frozen facts:
- 1,611 individual strawberries, 22 controlled RGB views per fruit
- width / height / shape + weight with and without calyx
- Nongtori primary GT: `weight_with_calyx`
- `weight_without_calyx`: auxiliary analysis only
- split boundary: `FRUIT_ID`; 22 views of one fruit must never cross train/validation/test
- commercial-use candidate under Dryad CC0 policy; final field acceptance still requires Nongtori Seolhyang data

Acquisition state:
- PR #38 added official Dryad API manifest resolution, token-aware file download, cross-host auth stripping, size verification and SHA-256 verification.
- Anonymous metadata/manifest lookup is available.
- Dryad credentials are local-research secrets, not Nongtori runtime deployment secrets.
- Canonical local files are `.env.example` / `.env.local` across TORI projects.
- `DRYAD_CLIENT_ID` + `DRYAD_CLIENT_SECRET` mint a short-lived token automatically; `DRYAD_TOKEN` is optional override only.
- Real `datasheet.xlsx` audit is complete: 1,611 fruit IDs, 60 footer rows excluded, 1,571 usable with-calyx primary targets, 40 primary-target missing rows excluded.

Next gate:
```text
normal one-command dryad-weight-audit
→ manifest save + datasheet verification/reuse
→ completed 1,611-row audit
→ remote picture archive central-directory inventory
→ fruit ID ↔ 22-view join verification
→ WEIGHT-DRYAD-V001 immutable snapshot candidate
→ geometry / RGB weight baselines
```

## Logging / Observability

- `docs/LOGGING_OBSERVABILITY_STANDARD.md` canonical 적용
- console / run.log: human-readable progress/metric/checkpoint/error 중심
- `events.jsonl`: structured machine-readable detail
- run summary / metrics / checkpoint hash / retry / stack trace 기본 기록
- regression은 R²/MAE/RMSE, classification/ordinal은 task-specific metric을 기본 기록

## 데이터 안전

- Google Sheets/외부 원본/현장 사진·영상은 read-only source
- raw image는 Git에 commit하지 않음
- immutable snapshot은 descriptor + manifest checksum + asset hash + frozen split으로 재현
- test set tuning 금지
- 기존 snapshot은 수정하지 않고 새 version 생성

## Branch hygiene

- feature branch는 실제 독립 workstream에만 생성
- branch budget가 full이면 unrelated branch를 임의 삭제/재사용하지 않는다.
- PR merge 후 자동 삭제
- 기준 상태 보존은 branch보다 immutable snapshot descriptor/tag 우선

## POLICY_ACK — ChatGPT logical orchestration — 2026-09-18

- Common baseline: `conanbke-ai/Tori_Common_Project@943b567e7740d72727c45ba4c03d267e99dc4596`
- tags: `AGENT_ORCHESTRATION,AI_SURFACE,CREDIT,DOCUMENTATION`
- result: `ADOPTED`
- Runtime model: ChatGPT logical roles; no Cursor/plugin installation required.
- Surface rule: Chat/connector first; Codex only for repository-local implementation/build/test; Work only for actual rendered/interactive acceptance; LOCAL_RUNTIME for long GPU workloads where applicable.
- Product-specific contracts in this repository remain authoritative over generic common assumptions.

### ORCHESTRATION_V3_ACK — 2026-09-18
- Common baseline: `conanbke-ai/Tori_Common_Project@943b567e7740d72727c45ba4c03d267e99dc4596`
- Added logical gates: Runtime Reliability / AI Output Evaluation.
- Trigger/regression policy: ADOPTED.
- Product runtime code unchanged by this ACK.

### ROUTING_REGRESSION_ACK — 2026-09-18
- Common baseline: `conanbke-ai/Tori_Common_Project@943b567e7740d72727c45ba4c03d267e99dc4596`
- Result: `ORCHESTRATION_REGRESSION_PASS` — 15/15 representative scenarios.
- No product runtime code changed by this ACK.

### PRODUCT_FLOW_QA_ACK — 2026-09-23
- Common baseline: `conanbke-ai/Tori_Common_Project@943b567e7740d72727c45ba4c03d267e99dc4596`
- Result: `ADOPTED`
- User-facing changes require PRE_IMPLEMENTATION_FLOW_QA and PRE_COMPLETION_FLOW_QA; implementation may be reordered/trimmed when the current journey is unnecessarily difficult or risky.
- Product runtime code unchanged by this ACK.

### PROFESSIONAL_QA_V5_ACK — 2026-09-23
- Common baseline: `conanbke-ai/Tori_Common_Project@943b567e7740d72727c45ba4c03d267e99dc4596`
- Result: `ADOPTED`
- Non-trivial feature lifecycle: QA PRECHECK -> implementation -> Functional/Regression -> selected specialist QA -> Accessibility/Compatibility/Visual as applicable -> regression -> QA exit -> Acceptance.
- User-facing flows keep mandatory Product Flow QA before implementation and completion.
- Product runtime code unchanged by this ACK.

## 2026-12-04 · 기존 작업 인계 및 통합 확인

- **N-A-PHOTO-RECOVERY | DEFERRED_AFTER_ARCHITECTURE** · 담당 N-A(예찰·사진), 원본 PR 작성자 `conanbke-ai`. [#113](https://github.com/conanbke-ai/Nongtori_Project/pull/113), `refactor/scouting-boundaries-v001`, `e87b0f73553c109209cee144d71f5888f0a44ed1`. 사진 접수 경로 `app/api/pest-capture/route.ts`, `app/features/pests/application/pest-capture-service.ts`, `app/features/pests/infrastructure/pest-capture-repository.ts`, `app/features/pests/infrastructure/r2-pest-capture-storage.ts`의 저장·복구 계약이 대상이다. DB가 저장을 확정하고 응답만 유실될 때 참조가 남은 사진이 삭제될 수 있어 이 부분은 제외했다. 농가 기록에서 사진이 열리지 않을 수 있다.
- **반영된 범위는 재개발하지 않음:** 예찰 저장소·영수증 포트 [#118](https://github.com/conanbke-ai/Nongtori_Project/pull/118) `eb0da988e5d08dfd8d996cf064eb6ae2cef9023c`, 수확 기록 UI 이동 [#117](https://github.com/conanbke-ai/Nongtori_Project/pull/117) `dd9e63295ad145364a9aeaf3af507bc3192aa0a0`는 `MAIN_INTEGRATED`.
- **사진 검증·복구:** #113 원본 SHA의 [앱 CI](https://github.com/conanbke-ai/Nongtori_Project/actions/runs/45581956329)와 모의 검증 6건, 별도 응답 유실 결함 재현 1건이 근거다. 원본 PR과 브랜치의 SHA를 확인했다. 운영 D1/R2 및 새 구조 통합 검증은 `NOT_RUN`. 아키텍처 정리 후 확정된 main에서 재개한다. 권한 검사, 저장 확정 여부 재조회, 상태 불명 시 사진 보존 및 자동 재접수 금지, 재시도 후 중복 기록·사진 참조 손실 없음까지 확인해야 완료다.
- **N-C-REVENUE-DISPLAY-LOCAL | MAIN_INTEGRATED** · 담당 N-C. [#120](https://github.com/conanbke-ai/Nongtori_Project/pull/120) `090ef648f60ad3fa98abc7fa6b11e3187a5e1aae`. 비용 미설정과 실제 0원을 화면에서 구분하고 유효한 예측 대상일만 표시한다. 검증 후보 `7e5de1e9106d38f8eac465d3d87eb71caac084e2`의 로컬 화면·대시보드 검사 13건과 [앱 CI](https://github.com/conanbke-ai/Nongtori_Project/actions/runs/47238887431)는 별도 범위다. 모델·데이터·운영 DB는 변경하지 않았다.
- **NONGTORI-DRYAD-CLI-STATUS | MAIN_INTEGRATED** · [#119](https://github.com/conanbke-ai/Nongtori_Project/pull/119) `23525139d1de80f98a6c0b1b27bb97c299dd419f`. 단독·종합 감사의 정상 종료 기준만 일치시켰다. 원본 재다운로드·학습은 `NOT_RUN`. 로컬 작업본 동기화는 별도 확인 대상이다.

### 2026-12-04 · Windows 작업대장 잔여 기록

- **N-C-JINJU-PRICE-TRAINING | DEFERRED_AFTER_ARCHITECTURE** · 담당 N-C, 통합 N-A. 원본 [#111](https://github.com/conanbke-ai/Nongtori_Project/pull/111) `feat/price-incremental-planner@0e8881af9f736a428909f2999e95bbfb0229207a`를 보존한다. aT 수집·보관·기준 예측·합성 매출 검증의 기존 반영 [#114](https://github.com/conanbke-ai/Nongtori_Project/pull/114)·[#115](https://github.com/conanbke-ai/Nongtori_Project/pull/115)·[#116](https://github.com/conanbke-ai/Nongtori_Project/pull/116)과, 문서·설정 위치를 정리한 [#125](https://github.com/conanbke-ai/Nongtori_Project/pull/125) `eafa0b40d863b882c0d7ff49c600af6f9e703fea`를 다시 이관하지 않는다.
  - 재사용: 원본 `ml/price_forecast/features.py`의 입력 SHA-256 및 가용 시각 검사, 시장·산지·시계열 키 보존, 과거 관측만 쓰는 특징과 합성 테스트를 신구 구조에 맞게 검토한다. 모델 학습 CLI/설정·평가 분할은 전체 병합하지 않는다.
  - 미반영 사유: 원본 `split_training_prices`는 전체 입력의 마지막 거래일로부터 홀드아웃 경계를 역산한다. 정확한 원본 소스와 합성 CSV를 실행했을 때 기존 해시는 바뀐 바이트를 정상 거부했지만, 같은 정답 가용 마감에 타 시장의 1월 9일 한 행과 새 해시를 넣으면 대상 시장 가격 8행의 내용이 그대로여도 1월 7일이 최종 시험에서 모델 선택 검증으로 이동했다. 달력상 토요일과 월요일만 있는 합성 시계열은 TFT 연속성 검사에서 거절됐다. 진주 실데이터의 누출·누락 또는 모델 성능을 확인한 것은 아니다.
  - **12/09 가격 판본 경계검증(합성)**: main `eafa0b40d863b882c0d7ff49c600af6f9e703fea`와 #111의 기준선·계획기 파일이 일치함을 확인했다. 대상일 1월 5일 예시에서 3일 기준선은 1월 3일 00:00 KST에 도착한 정정을 제외해 100을, 1일 기준선은 그 정정을 받아 130을 사용했다. 1월 6일 00:00 KST 정답 가용 마감에서는 그 시각에 도착한 175를 포함하고 1분 뒤 정정 190은 제외했다. 철회된 가격은 그 이전 예측의 입력을 바꾸지 않았고 철회 이후 이력이 부족해지면 해당 기준선은 점수를 산출하지 않았다.
  - #111의 학습 입력은 동일 거래일 복수 판본, 다음 날 처음 도착한 단일 판본, 철회 판본을 각각 거절했다. 기존 기준선을 재작성하지 말고, 모델별 학습 입력이 예측 당시 알 수 있던 판본만 읽는 계약과 최종 정답 고정 계약을 분리한다. 원본 시장 데이터 및 실제 학습의 판정은 `NOT_RUN`.
  - 재개·완료 기준: 구조 정리 후 진주 **거래 시장을 먼저 고정**하고 산지는 별도 필드로 보존한다. KST 기준 학습·선택 검증·미사용 최종 시험 날짜, 정답 가용 마감, 입력 판본과 해시를 실행 기록에 명시한다. 무관한 시장 또는 새 거래일 추가로 기존 시험 행이 이동하지 않고, 확인된 휴장과 실제 유실을 구분하며 가격을 임의 보간하지 않아야 한다. 기준선·CatBoost·TFT 비교는 동일한 예측 시작 시각·대상 행에 1/3/7일별로 맞춘다. 실제 수집·학습·운영 적용은 `NOT_RUN`.

- **NONGTORI-BRANCH-DISPOSITION | PARTIAL** · N-A. 기준 main `eb9b8c0f5451f75d8d861983f263d8d9748cc0ea`. #113 사진 복구와 #111 진주 가격의 잔여 범위는 보류한다. 매출 화면과 Dryad CLI의 과거 로컬 전용 상태는 위 실제 병합 기록으로 대체한다.
  - **구조 종료 기준 확정** · 2026-12-24 10:53 KST 사용자 승인. 기준 `main` `d9f53aa19fde47c149e81f59a61db5c3bc82466e`. 전체 종료 대조 원본 22건 중 농토리 원본 6건 분류 완료, 추가 필수 구조 소스 0건. N-A 부재로 담당자 종료 검수는 미확인이다.
  - **기능 재개** · `N-C-JINJU-PRICE-TRAINING`(#111)은 공식 진주 거래 데이터의 출처·가용 시각과 KST 고정 학습·검증·최종시험 분할을 먼저 확인한다. #139는 판본 미확인 요청의 CSV 발행 `HOLD`와 원본 보존을 유지한다. `N-A-PHOTO-RECOVERY`(#113)는 저장 응답 유실 시 파일 보존과 저장 확정 여부 재조회 계약을 검증한 뒤 재개한다.
  - **Windows 보존 | LOCAL_SYNC_PENDING** · 읽기 전용 대조에서 로컬 `main`은 기준의 조상(원격 31커밋 선행, 로컬 고유 main 커밋 0), 신규 원격 추적 경로 충돌 0건. `RevenueForecast.tsx`와 `tests/overview.test.tsx`는 기준 blob과 동일하다. 로컬 `ACTIVE_WORK.md` 원본(blob `cf08da2e621f9371a7ab34621eb2118a7b0a4251`), 자료와 refs는 다음 승인까지 보존한다.
- **#139 판본 미확인 CSV 발행 보류 | HOLD** · 작성 N-C, 통합 N-A. 요청 범위에 공급사 공통 판본이 확인되지 않은 다중 페이지 캡처가 하나라도 있으면 정산 재조정 전에 CSV 전체 발행을 보류하고, 원본 캡처·`inspect`·기존 CSV를 보존한다.
  - **미반영 근거** · 기준 `main` `63cbe45d15ed8ea3647b393281f90008f57c6ea4`의 `auction_archive.py::_export`는 판본 확인 없이 재조정으로 진행한다. 후보 두 파일은 [Draft #139](https://github.com/conanbke-ai/Nongtori_Project/pull/139)의 `fix/auction-csv-edition-hold@4205464a78ae0164449e5916d5f1e653e11608c1`에 보존한다.
  - **보존 증거와 미확인 범위** · 검수 패치 SHA-256 `7188bcd195266f94e6b9673c0746a4ece5e4b37c05e24491d8868ba3334d26fb`는 PR 기록값이다. 해당 HEAD의 [App CI](https://github.com/conanbke-ai/Nongtori_Project/actions/runs/49473561088)와 [Data Pipeline CI](https://github.com/conanbke-ai/Nongtori_Project/actions/runs/49473561066)는 통과했다. 실제 공급사 판본과 운영 보관본은 `UNVERIFIED`다.
  - **재개·완료 조건** · N-A가 재개 시점의 `main`에서 발행 경계와 후보 diff를 대조한다. 요청 전체 발행 보류, 부분 CSV·과거 가격 재발행 방지, 원본·`inspect`·기존 CSV 보존, 완결 단일 페이지와 기존 전체 이력 검사 유지를 확인한 뒤 통합 여부를 판단한다. 후속 단일 페이지가 추가돼도 기존 미확인 판본이 남아 있으면 보류한다.
- **사진 복구 보존 근거:** #113 전체 Git 번들 `nongtori-pr113-e87b0f73-full.bundle`의 SHA-256 `1b1de47fa126425949d3bb89eaec103649944967d880d7379cb6dd0979fa7e48`을 대조했다. 동일 커밋·트리 독립 복원은 과거 로컬 검증 기록이며 이번에는 해시만 재확인했다. 재복원과 원본 데이터 검증은 `NOT_RUN`.
- **검증 인프라 보류:** [#97](https://github.com/conanbke-ai/Nongtori_Project/pull/97)의 기존 파일럿 `6e01008adbba2558de6b9595811aab73074d53f2`는 PR마다 실행되고 `qa/evidence/*.json`이 없으면 실패한다. 그대로 활성화하지 않고 구조 정리 후 공통 검증기와 대상 SHA별 증거 계약을 대조한다. 실행은 `NOT_RUN`.
- **연구 결과 해석:** 응애 형태 전이 [#102](https://github.com/conanbke-ai/Nongtori_Project/pull/102)의 `df8d69eed68f8d563fbb7e96898950ad292470ba` 결과는 개선 효과를 기각한 과거 실험 근거다. 제품 성능 개선으로 승계하지 않는다. #26의 연구 보류는 기존 항목을 유지한다. 원본·가중치 이동과 연구 재실행은 `NOT_RUN`.
- **NONGTORI-DRYAD-LEGACY-DISPOSITION | PARTIAL / 전체 재적용 제외:** 로컬 구형 무게 감사 두 브랜치는 `7715a8bec04aa145b55901a7ac59e5a9549458c7`, 이미지 감사 브랜치는 `6f065c1a48fe0e0b037ec79ccbf371e5e3bb160b`를 가리킨다. 기존 대조에서 실측 시트 감사, 사진-과실 ID 연결, 이미지 수·캐시 입력 지문 검사는 main에 있었다. 전체 과실 수 일치와 메타데이터 감사 상태는 별도다. 고유 규칙 및 복구 가능성을 확인하기 전에는 브랜치를 정리하지 않는다.
