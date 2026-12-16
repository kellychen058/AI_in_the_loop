# Group 11 poster

[Preview the poster](preview.png) · [Workload cases](evidence/capacity.csv) · [Calendar snapshots](evidence/negotiation.csv)

Open [Group11_poster.html](Group11_poster.html) locally in Chrome or Edge with the adjacent `assets` directory. Connect to the internet to load the web fonts before printing. For offline use, save the PDF while connected. Edit the text inside `<main>`. The screen preview scales to the viewport.

Use the print button to save **Group11_poster.pdf**. Choose A2 portrait (420 × 594 mm), 100% scale, no margins or headers and footers, and enable background graphics. Check for one page and inspect the four names and cropped demo images at 100%.

## Checking the results

The October survey is from Group 11’s CP1. The workload numbers use the [20 synthetic boundary tests](../../tests/workload.test.ts) after [PR #56](https://github.com/kellychen058/AI_in_the_loop/pull/56). The calendar counts come from 18 scripted local runs with three assignees and six paths each. The 51 pre-approval checks are snapshots across those runs. These tests measure software behavior, not time saved by people.

- Run `TZ=Asia/Taipei pnpm exec vitest run tests/workload.test.ts -t "weekly capacity boundaries"` to check the 20 boundary cases. Compare `expectedConflict` and `reportedConflict` in the workload CSV.
- In the calendar CSV each pair of `who` and `path` identifies a run starting with an empty local calendar. Waiting, declining, accepting, accepting a counterproposal, trying a stale version and responding out of turn contribute 2, 3, 2, 3, 4 and 3 pre-approval checks respectively per assignee. All 51 rows with `expectedHours = 0` have zero blocks. The six approved rows have `booked = expectedHours`. The snapshot data does not capture events between steps.
- Codex repeated both simulations on the application code at `c66fc43` and compared the CSVs with the original run. The standalone simulation harness lives outside this poster folder.

## Credits

The team supplied the NYCU logo in the reference poster. The screenshots show the local demo with rule-based extraction. The poster loads [IBM Plex Sans TC](https://font.emtech.cc/css/IBMPlexSansTC) and [JetBrains Mono](https://font.emtech.cc/css/JetBrainsMono) from font.emtech.cc. Codex assisted with layout, copy, screenshot capture and print verification.
