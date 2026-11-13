# EM follow-up verification — 2026-11-29

Executor: Codex on EM's workstation. No claim of a human shared session.

| Source | Result |
| --- | --- |
| M1 `db9b3b1` | 140 passed / 12 skipped; typecheck/build PASS; real-component A→B→A and frozen/live regressions turn red→green; Chromium cross-tab and held-response regression PASS |
| M2 `08c3e16` | 162 passed / 12 skipped; typecheck/build PASS; Retry clicks, malformed error fields, duration consistency, seven browser faults/recovery PASS |
| Clean clone of M2 `08c3e16` | New checkout and npm ci; 162 passed / 12 skipped, typecheck/build PASS. This includes current main/K2 but is not the final merged main. |
| ZIP checker revision `de96eb5` | `python3 scripts/test-cp2-zip.py`: five test methods PASS with valid wrapper folders, marker/empty evidence folders, nested demo DB, missing report and environment-file fixtures. Rejections happen before extraction. |
| Docs branch with main/K2 integrated | 132 passed / 12 skipped; typecheck/build PASS; product source unchanged in this docs PR |
| WS1 EM `16a2148` | Three new real lifecycle tests fail on uncorrected main `d5054c0`; with Kelly `c173fa0` + Simon `143821d`, three files / 29 tests PASS. Test-only branch for Kelly's shared integration PR, not three separate claims of personal PR contribution. |

All skips are opt-in provider live tests. No provider credentials were used.

Evidence files added with this report:

- `followup-m1-browser.json`: original cross-tab result from fixed M1; held A→B→A success is also recorded by the browser runner.
- `followup-m2-browser.json`: explicit request-identity PASS and seven recovery cases.
- `followup-clean-browser.json`: the same runner against the new clone.
- `followup-clean-build.log`: production build in the new clone.
- `ws1-before.log`, `ws1-after.log`: failing old main and passing multi-branch integration.

Still pending: Kelly's M1 approval, Simon's updated M2/docs review, actual merges,
M2 base update to main and re-verification, the final merged-main fresh clone,
actual participant records and the real Group11_CP2.zip. The repository has
`allow_auto_merge=false`; no automatic merge was enabled or review bypass used.
