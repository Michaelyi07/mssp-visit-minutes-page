# Verification Log — Visit Minutes Review Edit Page

所有记录为真实运行的命令与原始控制台输出（完整输出见 `evidence/evidence_run.txt`）。

## 1. 组件与交互测试（vitest, jsdom）

- 命令：`npm test`（npx vitest run）
- 结果：`Test Files 4 passed (4)` / `Tests 18 passed (18)`（原始输出在 evidence_run.txt §1）
- 环境：Node v22.23.4 / vitest 2.1.9 / @testing-library/react 16.3.0 / jsdom 25 / Windows Server
- 覆盖：AC1 引用徽标滚动+闪烁（断言 scrollIntoView 调用与 flash class）；AC2 四态逐字标签 + 已撤回同意全按钮禁用；AC3 二次确认（弹窗/确认/取消/无编辑直行）；范围句覆盖（搜索/筛选/说话人标记/手写要点 fallback/三列表增删改/「匹配联系人」/底部动作/固定提示逐字）

## 2. TypeScript 检查 + 生产构建

- 命令：`npm run build`（tsc -b && vite build）
- 结果：`✓ built in 37.57s`（0 类型错误；原始输出在 evidence_run.txt §2）

## 3. 四态截图（AC2）

- 命令：`npm run screenshots`（本地 dev server（端口 5273）+ playwright-core 驱动本机 Edge headless）
- 结果：10 张 PNG（4 状态 × 1280×800 / 1920×1080 + 手写要点 fallback × 2），生成日志在 evidence_run.txt §3
- 逐张人工目检：成功态/已撤回同意态均完整渲染（顶部复核状态与固定提示逐字可见；已撤回同意态按钮呈禁用视觉）

## 4. 双分辨率溢出断言（AC4）

- 命令：`npm run verify:overflow`
- 结果：两分辨率下 transcript-panel / minutes-form / page 的 scrollWidth ≤ clientWidth，`no overflow at 1280x800 and 1920x1080`，截图 overflow_check_*.png

## 5. 门禁汇总 — v1 时点记录（返工轮 1 见 §6：截图闸更新为 11 png）

- 命令：`python verify_gates.py`（自动拉起 dev server → 5 个 vitest/build 子闸 + 截图 10 张 + 溢出断言 → 自动关闭）
- 结果：`ALL GATES: PASS`


## 6. 返工轮 1（2026-12-19，重新交付）

返工点（[major] TDesign 全局样式未引入）修复后全量重验：

1. `src/main.tsx` 引入 `tdesign-react/es/style/index.css`（主题变量 --td-* 恢复）→ `npm run build` 构建成功、样式打包进 dist。
2. 截图全部重拍：4 状态 × 2 分辨率 + 手写要点 fallback × 2 + **新增二次确认框截图**（`screenshots/regenerate_confirm_1280x800.png`：带遮罩的 TDesign Dialog，标题「重新生成确认」、提示文案与「确认重新生成/取消」按钮正常渲染）。逐张人工目检：输入框/按钮/标签均为 TDesign 主题样式，无黑色缺省边框；确认框有遮罩不再叠页。
3. 溢出断言重跑：两分辨率 `no overflow`，overflow_check_*.png 重生成。
4. `npm test` → 18 passed（与客户本地 `npm ci` 后 vitest 结果一致）；`python verify_gates.py` → ALL GATES: PASS（AC2-screenshots 闸更新为 11 png）。
- 完整原始输出：`evidence/evidence_run.txt`（含每步 exit code）。
- 环境：Node v22.23.4 / vitest 2.1.9 / vite 5.4.x / playwright-core 1.49.1（本机 Edge headless）。
