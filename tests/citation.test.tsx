// AC1 — 点击纪要条目的引用徽标后左栏滚动到对应分段并高亮
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VisitMinutesPage } from "../src/pages/VisitMinutesPage";
import { mockVisit } from "../src/data/mockData";

async function renderSuccess() {
  return render(
    <VisitMinutesPage visitId="v-2026-1201-0001" mockState="success" />,
  );
}

async function waitReady() {
  await waitFor(() => {
    expect(screen.getByTestId("minutes-form")).toBeInTheDocument();
  });
}

describe("AC1: citation badge scrolls the left column and flashes the segment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = "";
    // beforeEach 里 vi.clearAllMocks 会清掉 setup 的 mock 调用记录——重新挂 scrollIntoView
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("scrolls to the cited segment and applies the flash highlight class", async () => {
    const user = userEvent.setup();
    await renderSuccess();
    await waitReady();

    // 左栏分段已渲染（转写原文列表）
    const segmentRows = await screen.findAllByTestId("segment");
    expect(segmentRows.length).toBe(mockVisit.segments.length);

    const badge = screen.getByTestId("citation-badge-needs-0"); // needs[0] 引用 seg-008
    expect(badge).toHaveAttribute("data-cite-segment", "seg-008");

    await user.click(badge);

    // 断言 scrollIntoView 被调用且目标分段元素存在
    const target = document.getElementById("segment-row-seg-008");
    expect(target).not.toBeNull();
    expect(target).toHaveTextContent("园区招商数据分析的月报");
    const scrollMock = Element.prototype.scrollIntoView as unknown as ReturnType<
      typeof vi.fn
    >;
    expect(scrollMock).toHaveBeenCalled();
    const call = scrollMock.mock.calls.at(-1)?.[0];
    expect(call).toMatchObject({ behavior: "smooth", block: "center" });

    // 闪烁高亮：segment-flash class 被应用
    await waitFor(() => {
      expect(target).toHaveClass("segment-flash");
    });
  });

  it("multi-segment items expose each cited segment badge", async () => {
    const user = userEvent.setup();
    await renderSuccess();
    await waitReady();
    // needs[1] 引用 seg-004 与 seg-005：徽标 ×2 形态
    const badge = screen.getByTestId("citation-badge-needs-1");
    expect(badge).toHaveTextContent("×2");
    await user.click(badge);
    expect(badge).toHaveAttribute("data-cite-segment", "seg-004");
  });
});
