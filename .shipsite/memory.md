# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-04 · Maker chose build: Repair and verify the real free visitor path on the exact deploy candidate. With one decoded clip, keep trim and an obvious, keyboard- and touch-accessible Add — why: The deployed preview independently returns malformed canonical hrefs for Contact and Terms while Privacy is correct. After loading one diagnostic WAV, the Join primary has aria-disabled=true and no marked example. The approved workflow join (from run_5ba9f18d-dd5-infra-qa)
- 2026-11-29 · Maker chose build: Reproduce npm ci from the exact candidate tree and install root used by the sandbox, with matching OS/architecture, Node/npm and project install config. Inspect — why: The release sandbox failed in npm ci before any build or deployed-path check, with EUSAGE and two missing lock entries. Earlier local passes and the previous Worker routing repair do not prove a clean install of the published tree. This is (from run_6bacdf95-8a9)
- 2026-11-28 · Maker chose build_backend: Inspect the exact owner repository tree used for publication and trace any difference from the locally tested Worker. Wire the required site handlers into root — why: Publication inspected the site's actual worker.mjs and found only static asset serving. A passing local backend check does not establish that those handlers are in the published tree. The engineer's one-file fixture diagnosis is supported b (from run_aeb8c7f1-28a)

## Open issues
- 2026-12-04 · QA keeps finding: real-use-control:join:trim-end-seconds: dragging it with the mouse from 136.671 toward 20.5 did not move it: it still read 136.671; tried 3 ways (drag, centred, protocol) (the key presses took 0 s, the  — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_6a2e9eab-879-infra-qa)
- 2026-12-04 · QA keeps finding: tool-spec-unmounted:batch:the plan declares this tool but no route renders a [data-capability="batch"] surface; author it on its route — never drop a declared tool — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_6d862e18-d96-infra-qa)
- 2026-12-04 · QA keeps finding: tech-seo:route:contact:canonical:expected /contact, found /https://site.example/contact — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_5ba9f18d-dd5-infra-qa)
- 2026-12-04 · QA keeps finding: real-use-blocked:join: 合法输入下主按钮被置灰、拦死: the main button "Add two clips to export" stayed greyed out 120.4 s after gettysburg-address.mp3 (2.2 MB, 136.7 s) was loaded, with nothing working, in Chromium — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_5ba9f18d-dd5-infra-qa)
- 2026-12-04 · QA keeps finding: route-1:jtbd-e2e-failed:join-audio:join:sample:joined-pair:acceptance_failed:join:joined-pair: chose test-music.wav (32044 bytes each, audio/wav) in <input "Choose audio files">; the input kept 0 of 1 — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_fc39a2cc-6ae-infra-qa)

## Lessons
- 2026-11-29 · 接缝验收要上传两段独立音频；批量验收使用已获授权的沙盒账号，不复制访客片段，也不添加试用捷径。 — why: 两段各四秒、交叉淡化一秒才应导出七秒；原样例只上传一段，并要求产品未提供的试用按钮。 (from run_6bacdf95-8a9)
- 2026-11-28 · 手机端将完整导语放在编辑器后面，保留标题紧接选文件的路径。 — why: 390×844 首屏实测选文件起点435像素；三行标题、三行导语和上传图标合计使第一步落到半屏以下。 (from run_911dead4-e81-design)
