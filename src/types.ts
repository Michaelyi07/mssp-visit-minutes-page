// Types — S5-SAI-028 visit minutes review page (all data fictional)

export type ReviewState =
  | "generating" // 生成中
  | "success" // 成功
  | "validation_failed" // 告知校验未通过
  | "consent_withdrawn"; // 已撤回同意

export type SpeakerSide = "我方" | "对方";

export interface TranscriptSegment {
  id: string;
  startMs: number;
  timestamp: string; // e.g. "00:01:23"
  speaker: string; // e.g. "S1", "S2"
  text: string;
}

export interface MinutesItem {
  id: string;
  text: string;
  citedSegmentIds: string[]; // citation badges -> transcript segments
}

export interface DecisionMaker extends MinutesItem {
  matchedContactId?: string | null; // 「匹配联系人」 entry result
}

export interface StructuredMinutes {
  summary: string;
  needs: MinutesItem[];
  decision_makers: DecisionMaker[];
  next_steps: MinutesItem[];
}

export interface HandwrittenNotes {
  rawText: string; // 没有录音时左栏显示手写要点原文
}

export interface VisitRecord {
  id: string;
  siteId: string;
  orgId: string;
  customerAlias: string; // fictional
  hasRecording: boolean;
  segments: TranscriptSegment[];
  handwritten?: HandwrittenNotes;
  speakers: string[]; // S1, S2, ...
}

export interface ReviewContext {
  state: ReviewState;
  reviewStatusText: string; // 复核状态（页面顶部固定显示）
  minutes: StructuredMinutes | null;
  notice?: string; // 告知校验未通过 / 已撤回同意 的说明
}

export interface DraftVersion {
  savedAt: string;
  minutes: StructuredMinutes;
  kind: "人工编辑版本" | "AI 生成版本";
}
