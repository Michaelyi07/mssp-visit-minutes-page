// Mock service layer — S3-SALES / S2-WB dependencies stubbed per the ticket brief.
// Integration points are documented in README (swap mockClient for real API client).
import type { ReviewContext, StructuredMinutes, VisitRecord } from "../types";
import {
  mockHandwrittenVisit,
  mockReviewContexts,
  mockVisit,
} from "../data/mockData";

export type MockStateKey = keyof typeof mockReviewContexts;

/** 模拟接口延迟（可注入，测试里用 0ms）。 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** S3-SALES 桩：拜访详情（转写分段 / 手写要点）。 */
export async function fetchVisit(
  visitId: string,
  opts: { withRecording?: boolean; latencyMs?: number } = {},
): Promise<VisitRecord> {
  await delay(opts.latencyMs ?? 0);
  if (!opts.withRecording) {
    return { ...mockHandwrittenVisit, id: visitId };
  }
  return { ...mockVisit, id: visitId };
}

/** S2-WB / AI 辅助工具桩：按状态返回复核上下文（四态）。 */
export async function fetchReviewContext(
  state: MockStateKey,
  opts: { latencyMs?: number } = {},
): Promise<ReviewContext> {
  await delay(opts.latencyMs ?? 0);
  const ctx = mockReviewContexts[state];
  if (!ctx) throw new Error(`unknown mock state: ${state}`);
  return JSON.parse(JSON.stringify(ctx)) as ReviewContext;
}

/** 保存草稿桩：生成人工编辑版本。 */
export async function saveDraft(
  _minutes: StructuredMinutes,
  opts: { latencyMs?: number } = {},
): Promise<{ savedAt: string; kind: "人工编辑版本" }> {
  await delay(opts.latencyMs ?? 0);
  return { savedAt: new Date().toISOString(), kind: "人工编辑版本" };
}

/** 重新生成桩：返回重新生成的纪要（内容与 mock 相同，模拟幂等）。 */
export async function regenerateMinutes(
  opts: { latencyMs?: number } = {},
): Promise<StructuredMinutes> {
  await delay(opts.latencyMs ?? 0);
  return JSON.parse(JSON.stringify(mockReviewContexts.success.minutes));
}

/** 写回 CRM 桩：真实端点由后续工单提供，本单只到差异预览（不真正写回）。 */
export async function writeBackToCrm(
  _minutes: StructuredMinutes,
  opts: { latencyMs?: number } = {},
): Promise<{ accepted: false; reason: string }> {
  await delay(opts.latencyMs ?? 0);
  return {
    accepted: false,
    reason: "写回端点由 S2-CRM 工单提供（本单为 mock 桩）：差异预览确认后才可调用",
  };
}
