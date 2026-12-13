// Mock data — all fictional; no real person, company or phone number.
import type { ReviewContext, StructuredMinutes, VisitRecord } from "../types";

export const VISIT_ID = "v-2026-1201-0001";

export const mockVisit: VisitRecord = {
  id: VISIT_ID,
  siteId: "a1111111-1111-4111-8111-1111111111a1",
  orgId: "33333333-3333-4333-8333-33333333d333",
  customerAlias: "示例会员企业 A（虚构）",
  hasRecording: true,
  speakers: ["S1", "S2", "S3"],
  segments: [
    {
      id: "seg-001",
      startMs: 0,
      timestamp: "00:00:04",
      speaker: "S1",
      text: "您好，我是会员空间平台的招商业务员，这次主要想跟您聊聊明年的会员权益升级方案。",
    },
    {
      id: "seg-002",
      startMs: 26000,
      timestamp: "00:00:26",
      speaker: "S2",
      text: "好的。我们场地运营这边今年客流恢复得不错，但产业资源的对接一直缺抓手。",
    },
    {
      id: "seg-003",
      startMs: 52000,
      timestamp: "00:00:52",
      speaker: "S1",
      text: "明白。平台会把您这里的园区资源接入产业资源连接模块，帮您对接上下游会员企业。",
    },
    {
      id: "seg-004",
      startMs: 79000,
      timestamp: "00:01:19",
      speaker: "S2",
      text: "我最关心的是报价。会员等级升级到金牌档，季度费用是多少？",
    },
    {
      id: "seg-005",
      startMs: 102000,
      timestamp: "00:01:42",
      speaker: "S1",
      text: "金牌档季度费用是 15800 元，按平台约定以「分」记账存储，合同会写清结算口径。",
    },
    {
      id: "seg-006",
      startMs: 130000,
      timestamp: "00:02:10",
      speaker: "S3",
      text: "我是我们公司的行政负责人，后续合同细节可以由我对接，我把联系方式留给您。",
    },
    {
      id: "seg-007",
      startMs: 156000,
      timestamp: "00:02:36",
      speaker: "S1",
      text: "好的，那我们把下一步定下来：本周五前我发升级方案初稿，下周二给您答复报价异议。",
    },
    {
      id: "seg-008",
      startMs: 182000,
      timestamp: "00:03:02",
      speaker: "S2",
      text: "可以。另外我提一个需求：希望平台提供园区招商数据分析的月报。",
    },
  ],
};

export const mockHandwrittenVisit: VisitRecord = {
  ...mockVisit,
  id: "v-2026-1201-0002",
  hasRecording: false,
  segments: [],
  handwritten: {
    rawText:
      "手写要点原文（虚构）：\n" +
      "1. 客户有意向升级金牌档，关注季度费用 15800 元。\n" +
      "2. 提出园区招商数据月报需求。\n" +
      "3. 行政负责人后续对接合同细节。",
  },
};

export const mockMinutes: StructuredMinutes = {
  summary:
    "客户就会员权益升级展开沟通，聚焦金牌档季度费用（15800 元）与园区招商数据月报需求，约定本周五发方案初稿、下周二答复报价异议。",
  needs: [
    {
      id: "need-1",
      text: "提供园区招商数据分析的月报",
      citedSegmentIds: ["seg-008"],
    },
    {
      id: "need-2",
      text: "明确金牌档季度费用与结算口径",
      citedSegmentIds: ["seg-004", "seg-005"],
    },
  ],
  decision_makers: [
    {
      id: "dm-1",
      text: "客户方行政负责人（S3）",
      citedSegmentIds: ["seg-006"],
      matchedContactId: null,
    },
    {
      id: "dm-2",
      text: "客户方经营负责人（S2）",
      citedSegmentIds: ["seg-002", "seg-004"],
      matchedContactId: null,
    },
  ],
  next_steps: [
    {
      id: "step-1",
      text: "本周五前发出会员权益升级方案初稿",
      citedSegmentIds: ["seg-007"],
    },
    {
      id: "step-2",
      text: "下周二答复客户对报价的异议",
      citedSegmentIds: ["seg-007"],
    },
  ],
};

export const mockReviewContexts: Record<string, ReviewContext> = {
  generating: {
    state: "generating",
    reviewStatusText: "生成中",
    minutes: null,
  },
  success: {
    state: "success",
    reviewStatusText: "成功",
    minutes: mockMinutes,
  },
  validation_failed: {
    state: "validation_failed",
    reviewStatusText: "告知校验未通过",
    minutes: mockMinutes,
    notice:
      "AI 生成的纪要未通过一致性校验：部分引用分段与转写原文不符，请人工逐条核对后再确认。",
  },
  consent_withdrawn: {
    state: "consent_withdrawn",
    reviewStatusText: "已撤回同意",
    minutes: mockMinutes,
    notice:
      "客户已撤回本次拜访录音与纪要处理的同意授权，页面进入只读模式：所有编辑与写回按钮已禁用。",
  },
};
