// AC3 — 有未保存修改时点「重新生成」弹出二次确认（组件测试）
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VisitMinutesPage } from "../src/pages/VisitMinutesPage";
import { mockMinutes } from "../src/data/mockData";
import { setNativeValue } from "./utils";

function baseSummary(): string {
  return mockMinutes.summary;
}

async function renderSuccess() {
  return render(<VisitMinutesPage visitId="v-2026-1201-0001" mockState="success" />);
}

async function waitReady() {
  await waitFor(() => {
    expect(screen.getByTestId("summary-input")).toBeInTheDocument();
  });
}

describe("AC3: regenerate pops a second confirmation with unsaved edits", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = "";
  });

  it("opens the confirm dialog when unsaved edits exist; confirming proceeds", async () => {
    const user = userEvent.setup();
    await renderSuccess();
    await waitReady();

    // 制造未保存修改：在 summary 中输入（fireEvent.change 设值）
    setNativeValue("summary-input", baseSummary() + "（人工补充）");
    expect(screen.getByTestId("dirty-flag")).toHaveTextContent("有未保存修改");

    await user.click(screen.getByTestId("regenerate"));

    // 二次确认弹出
    await waitFor(() => {
      expect(screen.getByTestId("regenerate-confirm")).toBeInTheDocument();
    });
    expect(screen.getByTestId("regenerate-confirm-text")).toHaveTextContent(
      "未保存修改",
    );

    // 确认后继续：对话框关闭（TDesign Dialog 关闭后节点保留在 DOM，断言不可见）
    await user.click(screen.getByTestId("confirm-regenerate"));
    await waitFor(() => {
      expect(screen.getByTestId("regenerate-confirm")).not.toBeVisible();
    });
    // 重新生成后 dirty 清零
    await waitFor(() => {
      expect(screen.queryByTestId("dirty-flag")).toBeNull();
    });
  });

  it("canceling the dialog keeps the edits", async () => {
    const user = userEvent.setup();
    await renderSuccess();
    await waitReady();

    setNativeValue("summary-input", baseSummary() + "（人工补充）");
    await user.click(screen.getByTestId("regenerate"));
    await waitFor(() => {
      expect(screen.getByTestId("regenerate-confirm")).toBeInTheDocument();
    });

    await user.click(screen.getByTestId("cancel-regenerate"));
    await waitFor(() => {
      expect(screen.getByTestId("regenerate-confirm")).not.toBeVisible();
    });
    // 编辑仍在：dirty 标记与输入内容都保留（原生布尔断言，避免 matcher 环境差异）
    expect(screen.getByTestId("dirty-flag")).toHaveTextContent("有未保存修改");
    const ta = screen
      .getByTestId("summary-input")
      .querySelector("textarea") as HTMLTextAreaElement;
    expect(ta.tagName).toBe("TEXTAREA");
    expect(ta.value.includes("（人工补充）")).toBe(true);
  });

  it("regenerates directly when there are no unsaved edits", async () => {
    const user = userEvent.setup();
    await renderSuccess();
    await waitReady();

    await user.click(screen.getByTestId("regenerate"));
    // 无编辑：不弹确认，直接执行（对话框从未打开）
    await waitFor(() => {
      expect(screen.queryByTestId("regenerate-confirm")).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getByTestId("summary-input")).toBeInTheDocument();
    });
  });
});
