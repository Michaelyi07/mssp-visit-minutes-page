// AC2 — 4 种状态各有截图（scripts/screenshot.mjs 生成，见 screenshots/）；
// 已撤回同意状态下所有编辑与写回按钮禁用（组件测试）。
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VisitMinutesPage } from "../src/pages/VisitMinutesPage";
import { expectDisabled } from "./utils";

async function renderState(state: "generating" | "success" | "validation_failed" | "consent_withdrawn") {
  return render(<VisitMinutesPage visitId="v-2026-1201-0001" mockState={state} />);
}

describe("AC2: four states; consent-withdrawn disables every edit and writeback button", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = "";
  });

  it("renders all four state labels verbatim from the ticket", async () => {
    const cases: Array<[string, string]> = [
      ["generating", "生成中"],
      ["success", "成功"],
      ["validation_failed", "告知校验未通过"],
      ["consent_withdrawn", "已撤回同意"],
    ];
    for (const [state, label] of cases) {
      const { unmount } = await renderState(
        state as "generating" | "success" | "validation_failed" | "consent_withdrawn",
      );
      await waitFor(() => {
        expect(screen.getByTestId("review-status")).toHaveTextContent(
          `复核状态：${label}`,
        );
      });
      unmount();
      document.body.innerHTML = "";
    }
  });

  it("generating state shows the generating block instead of the form", async () => {
    await renderState("generating");
    await waitFor(() => {
      expect(screen.getByTestId("generating-block")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("minutes-form")).toBeNull();
  });

  it("validation-failed state shows the notice with the state label", async () => {
    await renderState("validation_failed");
    await waitFor(() => {
      expect(screen.getByTestId("state-notice")).toHaveTextContent("一致性校验");
    });
    expect(screen.getByTestId("review-status")).toHaveTextContent("告知校验未通过");
  });

  it("consent-withdrawn disables every edit control, the three action buttons and writeback", async () => {
    await renderState("consent_withdrawn");
    await waitFor(() => {
      expect(screen.getByTestId("review-status")).toHaveTextContent("已撤回同意");
    });

    // 编辑控件禁用：summary 输入框（TDesign Textarea 包层内 textarea 带 disabled）
    const summaryEl = screen
      .getByTestId("summary-input")
      .querySelector("textarea") as HTMLElement;
    expectDisabled(summaryEl);
    // 三个列表的新增按钮禁用
    expectDisabled(screen.getByTestId("add-needs"));
    expectDisabled(screen.getByTestId("add-decision_makers"));
    expectDisabled(screen.getByTestId("add-next_steps"));
    // 删除按钮禁用
    expect(screen.getAllByTestId(/^remove-/).length).toBeGreaterThan(0);
    for (const btn of screen.getAllByTestId(/^remove-/)) {
      expectDisabled(btn);
    }
    // 匹配联系人入口禁用
    for (const btn of screen.getAllByTestId(/^match-contact-/)) {
      expectDisabled(btn);
    }
    // 引用徽标禁用
    for (const btn of screen.getAllByTestId(/^citation-badge/)) {
      expectDisabled(btn);
    }
    // 底部三个动作按钮禁用：保存草稿 / 重新生成 / 确认并写回 CRM
    expectDisabled(screen.getByTestId("save-draft"));
    expectDisabled(screen.getByTestId("regenerate"));
    expectDisabled(screen.getByTestId("writeback-crm"));
    // 说话人标记按钮（我方/对方）一并禁用（独立审查 MAJOR 回归）
    for (const sp of ["S1", "S2", "S3"]) {
      const mark = screen.getByTestId(`speaker-mark-${sp}`);
      for (const btn of mark.querySelectorAll("button")) {
        expectDisabled(btn);
      }
    }
    // 逐字锚点：按钮文案
    expect(screen.getByTestId("save-draft")).toHaveTextContent("保存草稿");
    expect(screen.getByTestId("regenerate")).toHaveTextContent("重新生成");
    expect(screen.getByTestId("writeback-crm")).toHaveTextContent("确认并写回 CRM");
  });
});
