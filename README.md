# Visit Minutes Review Edit Page

Order S5-SAI-028 — workbench page `/workbench/visits/:id/minutes`: the transcript side-by-side with the structured minutes. Left column: transcript segment list (timestamp / speaker / text) with keyword search, speaker filter, cited-segment highlight, 「我方」/「对方」 speaker marking, and a handwritten-notes fallback when the visit has no recording. Right column: structured minutes form (summary + needs / decision_makers / next_steps, each item carrying citation badges that scroll+flash the cited segment, and a 「匹配联系人」 entry on every decision maker). Bottom actions: 「保存草稿」 / 「重新生成」 (second confirmation on unsaved edits) / 「确认并写回 CRM」 (diff preview). Top of the page always shows the review status and the fixed hint 「纪要仅供内部使用，确认前不会写入 CRM，也不会发给客户」.

Stack: React 18 + TypeScript + TDesign (tdesign-react). All four ticket states (生成中 / 成功 / 告知校验未通过 / 已撤回同意) are driven by a mock service layer. All data fictional; no real person, company or phone number; no client name.

## What is inside

| Path | Content |
|---|---|
| `src/pages/VisitMinutesPage.tsx` | The page (two columns, bottom actions, fixed top status/hint, regenerate confirm dialog, diff preview) |
| `src/components/TranscriptPanel.tsx` | Left column: segment list, keyword search, speaker filter, speaker marking, cited highlight, handwritten fallback |
| `src/components/MinutesForm.tsx` | Right column: summary textarea, three add/remove/edit list editors, citation badges, 「匹配联系人」 entries |
| `src/components/CitationBadge.tsx` | Citation badge (click → left column scrolls to the segment and flashes it) |
| `src/components/DiffPreview.tsx` | Diff preview (AI 生成版本 vs 人工编辑版本) before writeback |
| `src/api/mockClient.ts` | Mock service layer (S3-SALES / S2-WB stubs; four states) |
| `src/data/mockData.ts` | Fictional visit transcript, minutes, handwritten notes |
| `tests/` | 18 vitest component/interaction tests (AC1-AC3 + scope coverage) |
| `scripts/screenshot.mjs` | 4 states × 2 resolutions screenshots + handwritten fallback + unsaved-edit regenerate confirmation dialog = 11 png (real browser via playwright-core + local Edge) |
| `scripts/verify_overflow.mjs` | AC4: no-overflow assertions at 1280×800 and 1920×1080 + screenshots |
| `screenshots/` | Generated screenshots (state_*.png, handwritten_fallback_*.png, regenerate_confirm_1280x800.png, overflow_check_*.png) |
| `verify_gates.py` | Per-AC verification gates (wraps npm test/build/screenshots/verify:overflow) |

## How to run

Requires Node 18+ and a local Microsoft Edge (screenshots/overflow use playwright-core driving the installed Edge; no chromium download).

```bash
npm install

# unit/interaction tests (vitest, jsdom)
npm test

# build check
npm run build

# dev server on port 5273 (open /workbench/visits/<visitId>/minutes?state=<key>)
npm run dev

# four-state screenshots + handwritten fallback (needs the dev server running)
npm run dev &       # keep the dev server on port 5273
npm run screenshots

# AC4 overflow assertions + screenshots (needs the dev server running)
npm run verify:overflow

# one-shot gate runner: test → build → screenshots → overflow
npm run verify:gates
```

## Acceptance criteria mapping

| AC | Where | Verified by |
|---|---|---|
| 1. Citation badge scrolls the left column to the segment and highlights it | `VisitMinutesPage.handleCite` → `scrollIntoView({behavior:'smooth',block:'center'})` + `segment-flash` class (1.4s) | `tests/citation.test.tsx` (asserts scrollIntoView called, target content, flash class) |
| 2. Four states with screenshots; consent-withdrawn disables every edit and writeback button | mock state matrix + `readOnly = ctx.state === 'consent_withdrawn'` | `tests/states.test.tsx` (verbatim state labels 生成中/成功/告知校验未通过/已撤回同意; disabled assertions on summary editor, all add/remove/match/citation buttons, 保存草稿/重新生成/确认并写回 CRM) + `screenshots/state_*_{1280x800,1920x1080}.png` |
| 3. 「重新生成」 pops a second confirmation with unsaved edits | `handleRegenerateClick` → TDesign Dialog | `tests/regenerate.test.tsx` (dialog appears on dirty, confirm proceeds, cancel keeps edits, no-edit runs directly) |
| 4. No two-column overflow at 1280×800 and 1920×1080 | `scripts/verify_overflow.mjs` (real Edge rendering, scrollWidth ≤ clientWidth on both columns and the page) | `npm run verify:overflow` output + `screenshots/overflow_check_*.png` |

## 口径说明（implementation choices where the ticket leaves room）

- **AI 生成版本基线**：差异预览对比的是"页面加载时的 AI 原版 vs 当前人工编辑值"；「保存草稿」只生成人工编辑版本（`saved-note`），不改动 AI 基线。
- **many_to_one 不适用本单**；引用徽标在多分段条目上显示 `引用 ×N`，首个分段为主徽标，其余分段逐个出徽标。
- **「匹配联系人」**：匹配端点由 S2-CRM 工单提供（mock 桩返回 `mock-contact-0001` 并打「已匹配联系人」标记）；真实接入点见集成点表。
- **无录音 fallback**：左栏整体替换为手写要点原文（右栏结构化纪要仍正常展示——纪要可由手写要点生成）；此时不提供转写搜索/筛选。
- **说话人标记**：每个说话人有独立的「我方」「对方」两个按钮，已选中一侧按钮禁用（单向选择）；已撤回同意态下标记按钮与其它编辑控件一并禁用；说话人角色标签在分段行内同步显示侧别。
- **按说话人筛选的测试口径**：TDesign Select 下拉的弹出依赖浏览器定位（jsdom 中无法展开），测试以受控值注入断言过滤逻辑（真实下拉交互在 Edge 截图/真机可用）；见 `tests/page_interactions.test.tsx`。
- **引用徽标**：多分段条目首徽标显示「引用 ×N」，其余分段徽标显示「引用 2」「引用 3」（不暴露内部分段 ID）；无录音 fallback 下徽标禁用（转写分段不存在，点击无目标）。
- **写回端点**：`writeBackToCrm` 为 mock 桩（返回 accepted=false + 原因），页面只推进到差异预览与确认动作，真实写回由 S2-CRM 工单接入。

## 集成点（stub 对接点）

| Dependency | Order ref | Stub shape | Swap point |
|---|---|---|---|
| S3-SALES（业务员工作台 v1） | 拜访详情（转写分段/手写要点/说话人） | `fetchVisit(visitId, {withRecording})` → `VisitRecord` | 替换 `src/api/mockClient.ts` 的 `fetchVisit` 为真实 API client；`VisitRecord` 类型不变 |
| S2-WB（工作台前端框架） | 页面路由与登录态 | `src/main.tsx` 内极简路径解析 + `?state=` 查询参数驱动四态 | 接入 S2-WB 路由框架时保留 `VisitMinutesPage` 组件契约（props: visitId / mockState） |
| S2-CRM（纪要写回 / 联系人匹配） | 写回端点、联系人匹配 | `writeBackToCrm` / mock 匹配 | `onMatchContact` 与 `handleWriteBack` 替换为真实端点调用 |
| AI 辅助工具（纪要生成） | 重新生成 | `regenerateMinutes` mock（幂等返回） | 替换为真实生成端点 |

## Test results

见 `evidence/`（真实运行输出）：vitest 组件/交互测试、build、四态+fallback 截图（10 张）、双分辨率溢出断言。
