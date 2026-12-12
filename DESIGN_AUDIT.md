# FalsifyCP · Design review and implementation plan

The acceptance question is whether a setter can explain exactly why a valid input kills a particular candidate, return to that evidence later and reproduce it offline. This review covers public pages and documentation accessible in this session. GitHub's user-generated repositories and both products' private dashboards make an exhaustive crawl impossible. The [Trigger.dev console](https://cloud.trigger.dev/) presented a login screen. No private account, paid workflow or hosted execution was exercised.

## Reference inventory and decision audit

| Area reviewed | Decision for Problem 4 | Risk and acceptance check |
|---|---|---|
| [GitHub](https://github.com/), [platform](https://github.com/features/issues), [public repository](https://github.com/triggerdotdev/trigger.dev), [issues](https://github.com/triggerdotdev/trigger.dev/issues), [pull requests](https://github.com/triggerdotdev/trigger.dev/pulls) | Preserve the problem context, four stable destinations, compact metadata and scoped filters. | Never let filtering the matrix change the denominator or ZIP. Check all four screens after filtering. |
| [Reviewing changes](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/reviewing-proposed-changes-in-a-pull-request) | Number both sides of a unified diff, count additions and deletions, offer a changes-only view. Keep whitespace visible since Python indentation matters. | Compare one changed operator and a replaced program. Skip expensive diff work for collapsed candidates. |
| [Actions](https://github.com/features/actions), [workflow list](https://github.com/triggerdotdev/trigger.dev/actions), [history](https://docs.github.com/en/actions/how-tos/monitor-workflows/view-workflow-run-history), [logs](https://docs.github.com/en/actions/how-tos/monitor-workflows/use-workflow-run-logs) | Keep run identity, duration, status and drill-down local to each problem. | Reload and open a saved result after changing the draft. The saved code and inputs must match the displayed outcome. |
| [Reruns](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs), [artifacts](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts), [releases](https://github.com/triggerdotdev/trigger.dev/releases) | Export files from one completed snapshot. Let setters replay it. No publishing or CI dependency. | Never package aborted, rejected or unverified cases. Verify file pairs and verdict labels. |
| [Trigger.dev](https://trigger.dev/), [docs](https://trigger.dev/docs), [run model](https://trigger.dev/docs/runs), [testing](https://trigger.dev/docs/run-tests) | Validate samples before spending time on stress inputs. Label candidates failing any sample trivial. | A bad reference or validator must stop the audit with an actionable reason. Missing expected answers cannot certify correctness. |
| [Logs](https://trigger.dev/docs/observability/logs), [dashboards](https://trigger.dev/docs/observability/dashboards), [realtime](https://trigger.dev/docs/realtime/overview) | Show measured cell durations, live progress, verdict filters and direct links from coverage to evidence. | A wrong answer is a successful test discovery. Separate execution completion from solution correctness. |
| [Concurrency](https://trigger.dev/docs/concurrency), [bulk actions](https://trigger.dev/docs/bulk-actions), [replay](https://trigger.dev/docs/replaying) | Bound execution to two local workers. Cancel the whole audit and keep partial evidence out of reports. Rerun the recorded specification in the current runtime. | An interrupted worker must settle its promise. Check cancel followed by a clean run. Reruns can differ because of timing or random generators. |
| [Pricing](https://trigger.dev/pricing), [changelog](https://trigger.dev/changelog) | Avoid a hosted task dependency. Keep Cloud and AI optional. | No credentials in the browser bundle. Offline reload must support all demos. |

## Delivery order and gates

1. **Runner and data model.** Track lifecycle, elapsed times, validation failures and multiple samples. Keep draft data separate from historical evidence. Test cancellation, invalid inputs and sample failures.
2. **Studio and Blueprint.** Surface input counts, limits, sample verification, program diffs and the active checker. Editing invalidates current evidence. Preserve manual candidates across analysis.
3. **Lab.** Show progress and cancellation. Filter and inspect individual cells, including both versions of a witness and the first token mismatch. Use the checker verdict for multi-answer output.
4. **Report and history.** Show counts alongside percentages, list survivors, exclude trivial candidates and link findings to the matrix. Persist completed snapshots in IndexedDB. Archive only valid test pairs.
5. **Release.** Build, run reducer tests, test offline Chrome and inspect exported ZIPs. Check desktop and narrow layouts. Record any limits below.

## Trade-offs

Use text and icons alongside colors. Use the lime accent for primary actions and muted dark surfaces for long code review. Prefer one unified diff to two narrow editors. One audit at a time prevents competing stress tests from distorting wall-clock timing. Keep the validator and reference as separate gates. A passing reference sample is a consistency check, never proof of the algorithm. Worker termination bounds elapsed time but does not isolate malicious Python, cap memory or guarantee deterministic timing. Review scripts before running. Account management, billing, repository hosting, CI configuration, scheduling, collaboration, remote C++ judging and public artifact sharing are outside the requested single-workspace workflow.

## Implementation and verification record

The production build passed. Vite flagged a client chunk over 500 kB. The first visit also caches the bundled Pyodide runtime, so allow the initial download to complete. No credentials were supplied for Lovable Cloud or its AI gateway, which remain unverified. Hosted account-specific behavior was assessed from documentation.

| Check | Observed result |
|---|---|
| Six Node tests | Passed count preservation across rows and vectors, variable-length case reduction, sample parsing, pairing errors and the 40-probe limit. |
| Chrome offline reload | A fresh context loaded the app, waited for the service worker, disabled networking, then reloaded. All three audits and ZIP downloads completed. |
| Scheduling | 33% to 100%. The highest-reward counterexample shrank from 300 jobs to 3. |
| Array sum | 0% to 100%. Both the signed overflow and N = 1 paths were detected. |
| Distinct elements | 0% to 100%. The quadratic candidate timed out at 200,000. One run found a smaller timeout at 8,084. The threshold is machine-dependent. |
| Review suite | Verified a mismatched answer, corrected multiple samples, a trivial candidate, changes-only diff, a rejected generator, text filtering, coverage links, history after reload, replay and draft preservation. Checked cancellation, disabled partial exports, recovery, the custom checker switch and a user-added candidate with a minimized runtime error. |
| Artifact integrity | All three ZIP archives passed CRC checks. Each input had a corresponding output. The rejected input in the negative test was absent. Metadata includes verdicts, timings and reduction counts. |
| Interface | Checked the Studio at 1440 and 390 pixels wide and inspected desktop Lab output. The matrix can scroll horizontally. No full accessibility or cross-browser certification was attempted. |

The selected inspector follows active reductions until a manual selection. Completed audits default to the largest reduction among eligible failures. History retention is eight completed runs per problem in the browser. Replay uses saved programs, so a nondeterministic generator may produce a different test. Use the downloaded test pack for byte-exact inputs. Canceling stops the current audit and offers no partial report. The reducer spends its budget on the first failure per eligible candidate. It does not establish global minimality.

## Workbench design and release revision

- Graphite surfaces and a lime action color distinguish navigation and primary actions from execution verdicts. Status cells retain explicit text. Inter and JetBrains Mono are served locally so the interface does not depend on a font CDN.
- The desktop rail collapses into a drawer below 1061 px. The editor and form stack at 850 px. The 390 px browser check covers drawer access and horizontal overflow. Editor font size, density and wrapping persist per browser.
- The sample console keeps the reference output beside the input after verification. Code and spec edits invalidate the previous evidence. Cmd+K or Ctrl+K opens the command menu, with arrow keys, Enter and Escape for keyboard use.
- CI verifies a production container, offline reload and exported data. Delivery promotes the tested image on semantic version tags. Production hosting, public access and registry credentials are separate deployment decisions.
