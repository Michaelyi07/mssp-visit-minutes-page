// 范围句覆盖 — 左栏搜索/筛选/说话人标记/手写要点 fallback，右栏列表增删改、「匹配联系人」、
// 底部「保存草稿」/「确认并写回 CRM」（差异预览）、顶部固定提示逐字。
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VisitMinutesPage, FIXED_HINT } from "../src/pages/VisitMinutesPage";
import { expectDisabled, expectEnabled, innerInput, setNativeValue } from "./utils";

async function renderSuccess(withRecording = true) {
  return render(
    <VisitMinutesPage
      visitId="v-2026-1201-0001"
      mockState="success"
      withRecording={withRecording}
    />,
  );
}

// VisitMinutesPage 透传受控筛选（测试用）；受控值经 mockVisit.speakers 匹配

async function waitReady() {
  await waitFor(() => {
    expect(screen.getByTestId("summary-input")).toBeInTheDocument();
  });
}

describe("scope coverage: left column interactions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = "";
  });

  it("keyword search filters transcript segments", async () => {
    const user = userEvent.setup();
    await renderSuccess();
    await waitReady();
    await user.type(innerInput("keyword-search"), "金牌档");
    await waitFor(() => {
      expect(screen.getAllByTestId("segment").length).toBe(2);
    });
    // 清空搜索恢复
    await user.clear(innerInput("keyword-search"));
    await waitFor(() => {
      expect(screen.getAllByTestId("segment").length).toBe(8);
    });
  });

  it("keyword search with no hit shows an empty hint", async () => {
    const user = userEvent.setup();
    await renderSuccess();
    await waitReady();
    await user.type(innerInput("keyword-search"), "不存在的关键词xyz");
    expect(screen.getByTestId("segment-empty")).toHaveTextContent("没有匹配的分段");
  });

  it("speaker filter narrows the segment list (controlled value; TDesign popup needs a real browser - see README)", async () => {
    render(
      <VisitMinutesPage
        visitId="v-2026-1201-0001"
        mockState="success"
        speakerFilter="S3"
      />,
    );
    await waitReady();
    await waitFor(() => {
      const rows = screen.getAllByTestId("segment");
      expect(rows.length).toBe(1);
      expect(rows[0]).toHaveTextContent("S3");
    });
  });

  it("speaker marking sets 「我方」/「对方」 verbatim and disables the active side", async () => {
    const user = userEvent.setup();
    await renderSuccess();
    await waitReady();
    const s1 = screen.getByTestId("speaker-mark-S1");
    expect(s1).toHaveTextContent("我方");
    expect(s1).toHaveTextContent("对方");
    const buttons = s1.querySelectorAll("button");
    await user.click(buttons[0]);
    await waitFor(() => {
      expectDisabled(buttons[0]); // 已是「我方」→ 该侧按钮禁用
      expectEnabled(buttons[1]);
    });
  });

  it("cited segments are highlighted as cited in the list", async () => {
    await renderSuccess();
    await waitReady();
    // seg-008 被 needs[0] 引用 → 持久高亮 + 「被纪要引用」标记
    const row = document.getElementById("segment-row-seg-008");
    expect(row).toHaveClass("segment-cited");
    expect(screen.getByTestId("cited-flag-seg-008")).toHaveTextContent("被纪要引用");
  });

  it("a visit without a recording shows the handwritten notes original text in the left column", async () => {
    await renderSuccess(false);
    await waitFor(() => {
      expect(screen.getByTestId("transcript-panel")).toBeInTheDocument();
    });
    expect(screen.getByTestId("handwritten-notes")).toHaveTextContent(
      "手写要点原文",
    );
    expect(screen.queryByTestId("segment")).toBeNull();
    expect(screen.queryByTestId("keyword-search")).toBeNull();
  });
});

describe("scope coverage: right column lists and bottom actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = "";
  });

  it("three lists support add, edit and remove; decision makers carry 「匹配联系人」", async () => {
    const user = userEvent.setup();
    await renderSuccess();
    await waitReady();

    // 新增
    await user.click(screen.getByTestId("add-needs"));
    expect(screen.getByTestId("input-needs-2")).toBeInTheDocument();
    setNativeValue("input-needs-2", "新增的需求条目");
    expect(
      (screen.getByTestId("input-needs-2").querySelector("input") as HTMLInputElement)
        .value.includes("新增的需求条目"),
    ).toBe(true);

    // 删除
    const before = screen.getAllByTestId(/^item-needs-/).length;
    await user.click(screen.getByTestId("remove-needs-2"));
    await waitFor(() => {
      expect(screen.getAllByTestId(/^item-needs-/).length).toBe(before - 1);
    });

    // 编辑（fireEvent.change 设值，绕开逐字输入时序）
    setNativeValue("input-needs-0", "提供园区招商数据分析的月报（已确认）");
    await waitFor(() => {
      const inp = screen
        .getByTestId("input-needs-0")
        .querySelector("input") as HTMLInputElement;
      expect(inp.tagName).toBe("INPUT");
      expect(inp.value.includes("（已确认）")).toBe(true);
    });

    // 决策人「匹配联系人」入口（逐字）
    const matchBtn = screen.getByTestId("match-contact-0");
    expect(matchBtn).toHaveTextContent("匹配联系人");
    await user.click(matchBtn);
    expect(screen.getByTestId("matched-0")).toHaveTextContent("已匹配联系人");
  });

  it("「保存草稿」 produces a human-edited version note; 「确认并写回 CRM」 opens the diff preview with changed rows highlighted", async () => {
    const user = userEvent.setup();
    await renderSuccess();
    await waitReady();

    // 先编辑，保存草稿 → 差异预览中 AI 版本 vs 人工版本应出现差异行
    await user.type(innerInput("summary-input"), "（人工补充）");
    await user.click(screen.getByTestId("save-draft"));
    await waitFor(() => {
      expect(screen.getByTestId("saved-note")).toHaveTextContent("人工编辑版本");
    });

    await user.click(screen.getByTestId("writeback-crm"));
    await waitFor(() => {
      expect(screen.getByTestId("diff-preview")).toBeInTheDocument();
    });
    expect(screen.getByTestId("diff-preview")).toHaveTextContent(
      "AI 生成版本",
    );
    expect(screen.getByTestId("diff-preview")).toHaveTextContent(
      "人工编辑版本",
    );
    // 差异行高亮（编辑后 summary 有差异）
    expect(screen.getByTestId("diff-changed-summary-ai")).toBeInTheDocument();
    expect(screen.getByTestId("diff-changed-summary-human")).toBeInTheDocument();
  });

  it("top of the page always shows the review status and the fixed hint verbatim", async () => {
    await renderSuccess();
    await waitReady();
    expect(screen.getByTestId("fixed-hint")).toHaveTextContent(FIXED_HINT);
    expect(screen.getByTestId("fixed-hint")).toHaveTextContent(
      "纪要仅供内部使用，确认前不会写入 CRM，也不会发给客户",
    );
    expect(screen.getByTestId("review-status")).toHaveTextContent("成功");
  });
});
