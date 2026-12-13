// VisitMinutesPage — 工作台页面 /workbench/visits/:id/minutes
// 左栏：转写分段列表（搜索/筛选/引用高亮/说话人「我方」「对方」标记/手写要点原文 fallback）
// 右栏：结构化纪要表单（summary + needs/decision_makers/next_steps，引用徽标滚动+闪烁，「匹配联系人」）
// 底部：「保存草稿」「重新生成」（未保存修改二次确认）「确认并写回 CRM」（差异预览）
// 顶部固定：复核状态 + 提示「纪要仅供内部使用，确认前不会写入 CRM，也不会发给客户」
import { useCallback, useEffect, useMemo, useState } from "react";
import { Dialog, Loading } from "tdesign-react";
import { TranscriptPanel } from "../components/TranscriptPanel";
import { MinutesForm } from "../components/MinutesForm";
import { DiffPreview } from "../components/DiffPreview";
import {
  fetchReviewContext,
  fetchVisit,
  regenerateMinutes,
  saveDraft,
  type MockStateKey,
} from "../api/mockClient";
import type {
  DecisionMaker,
  MinutesItem,
  SpeakerSide,
  StructuredMinutes,
  VisitRecord,
} from "../types";

const FIXED_HINT = "纪要仅供内部使用，确认前不会写入 CRM，也不会发给客户";

export const STATE_LABELS: Record<MockStateKey, string> = {
  generating: "生成中",
  success: "成功",
  validation_failed: "告知校验未通过",
  consent_withdrawn: "已撤回同意",
};

function deepEqualMinutes(a: StructuredMinutes, b: StructuredMinutes): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

interface VisitMinutesPageProps {
  visitId: string;
  mockState: MockStateKey;
  withRecording?: boolean;
  latencyMs?: number;
  /** 可选受控说话人筛选（测试/上层接管；缺省由 TranscriptPanel 内部 state 管理） */
  speakerFilter?: string;
  onSpeakerFilterChange?: (v: string) => void;
}

export function VisitMinutesPage({
  visitId,
  mockState,
  withRecording = true,
  latencyMs = 0,
  speakerFilter,
  onSpeakerFilterChange,
}: VisitMinutesPageProps) {
  const [visit, setVisit] = useState<VisitRecord | null>(null);
  const [ctx, setCtx] = useState<Awaited<ReturnType<typeof fetchReviewContext>> | null>(null);
  const [minutes, setMinutes] = useState<StructuredMinutes | null>(null);
  const [aiMinutes, setAiMinutes] = useState<StructuredMinutes | null>(null);
  const [sides, setSides] = useState<Record<string, SpeakerSide>>({});
  const [dirty, setDirty] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [diffVisible, setDiffVisible] = useState(false);
  const [flashSegmentId, setFlashSegmentId] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState("");
  const [writeBackNote, setWriteBackNote] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([
      fetchVisit(visitId, { withRecording, latencyMs }),
      fetchReviewContext(mockState, { latencyMs }),
    ]).then(([v, c]) => {
      if (!alive) return;
      setVisit(v);
      setCtx(c);
      setAiMinutes(c.minutes ? JSON.parse(JSON.stringify(c.minutes)) : null);
      setMinutes(c.minutes ? JSON.parse(JSON.stringify(c.minutes)) : null);
      setDirty(false);
      setDiffVisible(false);
      setSavedNote("");
      setWriteBackNote("");
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [visitId, mockState, withRecording, latencyMs]);

  const citedSegmentIds = useMemo(() => {
    const ids = new Set<string>();
    if (minutes) {
      for (const list of [minutes.needs, minutes.decision_makers, minutes.next_steps]) {
        for (const item of list) for (const id of item.citedSegmentIds) ids.add(id);
      }
    }
    return ids;
  }, [minutes]);

  const handleCite = useCallback(
    (segmentId: string) => {
      // 点击引用徽标后左栏滚动到对应分段并闪烁高亮（AC1）
      const el = document.getElementById(`segment-row-${segmentId}`);
      if (!el) return; // 无录音 fallback：转写分段不存在，徽标点击为安全空操作
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("segment-flash");
      window.setTimeout(() => el.classList.remove("segment-flash"), 1400);
      setFlashSegmentId(segmentId);
      window.setTimeout(() => setFlashSegmentId(null), 1400);
    },
    [],
  );

  const handleSummaryChange = (v: string) => {
    setMinutes((m) => (m ? { ...m, summary: v } : m));
    setDirty(true);
  };

  const handleItemChange = (
    list: "needs" | "next_steps",
    itemId: string,
    text: string,
  ) => {
    setMinutes((m) =>
      m
        ? {
            ...m,
            [list]: (m[list] as MinutesItem[]).map((it) =>
              it.id === itemId ? { ...it, text } : it,
            ),
          }
        : m,
    );
    setDirty(true);
  };

  const handleDecisionMakerChange = (itemId: string, text: string) => {
    setMinutes((m) =>
      m
        ? {
            ...m,
            decision_makers: m.decision_makers.map((it) =>
              it.id === itemId ? { ...it, text } : it,
            ),
          }
        : m,
    );
    setDirty(true);
  };

  const handleItemRemove = (
    list: "needs" | "decision_makers" | "next_steps",
    itemId: string,
  ) => {
    setMinutes((m) =>
      m
        ? {
            ...m,
            [list]: (m[list] as MinutesItem[]).filter((it) => it.id !== itemId),
          }
        : m,
    );
    setDirty(true);
  };

  const handleItemAdd = (
    list: "needs" | "decision_makers" | "next_steps",
  ) => {
    setMinutes((m) => {
      if (!m) return m;
      const newItem = { id: `new-${list}-${Date.now()}`, text: "", citedSegmentIds: [] };
      if (list === "decision_makers") {
        const dm = { ...newItem, matchedContactId: null } as DecisionMaker;
        return { ...m, decision_makers: [...m.decision_makers, dm] };
      }
      return { ...m, [list]: [...(m[list] as MinutesItem[]), newItem] };
    });
    setDirty(true);
  };

  const handleMatchContact = (itemId: string) => {
    // 「匹配联系人」入口：匹配端点由 S2-CRM 工单提供，本单为 mock（记录匹配意图）
    setMinutes((m) =>
      m
        ? {
            ...m,
            decision_makers: m.decision_makers.map((it) =>
              it.id === itemId ? { ...it, matchedContactId: "mock-contact-0001" } : it,
            ),
          }
        : m,
    );
    setDirty(true);
  };

  const handleSideChange = (speaker: string, side: SpeakerSide) => {
    setSides((s) => ({ ...s, [speaker]: side }));
  };

  const readOnly = ctx?.state === "consent_withdrawn";
  // 已撤回同意状态：所有编辑与写回按钮禁用（AC2）

  const handleSaveDraft = async () => {
    if (!minutes) return;
    const r = await saveDraft(minutes, { latencyMs });
    setSavedNote(`已保存草稿（${r.kind}，${r.savedAt}）`);
    // AI 生成版本基线保持为页面加载时的原版：差异预览对比"AI 原版 vs 人工编辑当前值"
    setDirty(false);
  };

  const handleRegenerateClick = () => {
    if (dirty) {
      // 有未保存修改时二次确认（AC3）
      setConfirmVisible(true);
      return;
    }
    void doRegenerate();
  };

  const doRegenerate = async () => {
    const m = await regenerateMinutes({ latencyMs });
    setMinutes(JSON.parse(JSON.stringify(m)));
    setAiMinutes(JSON.parse(JSON.stringify(m)));
    setDirty(false);
    setConfirmVisible(false);
    setDiffVisible(false);
  };

  const handleConfirmWriteBackClick = () => {
    // 「确认并写回 CRM」进入差异预览（真实写回端点由 S2-CRM 提供，mock 桩不写库）
    setDiffVisible(true);
  };

  const handleWriteBack = async () => {
    setWriteBackNote("写回端点为 mock 桩：差异预览已确认（真实端点由 S2-CRM 工单接入）");
  };

  if (loading || !ctx || !visit) {
    return (
      <div className="page" data-testid="page-root" data-state="loading">
        <Loading text="加载中..." size="small" />
      </div>
    );
  }

  return (
    <div className="page" data-testid="page-root" data-state={ctx.state}>
      <div className="fixed-top" data-testid="fixed-top">
        <span className="review-status" data-testid="review-status">
          复核状态：{ctx.reviewStatusText}
        </span>
        <span className="fixed-hint" data-testid="fixed-hint">
          {FIXED_HINT}
        </span>
      </div>

      {ctx.notice && (
        <div className="state-notice" data-testid="state-notice">
          {ctx.notice}
        </div>
      )}

      {ctx.state === "generating" ? (
        <div className="two-columns" data-testid="generating-block">
          <div className="transcript-panel">
            <div className="panel-title">转写原文</div>
            <Loading text="纪要生成中，请稍候..." size="small" />
            <div className="skeleton-row" style={{ width: "78%" }} />
            <div className="skeleton-row" style={{ width: "92%" }} />
            <div className="skeleton-row" style={{ width: "85%" }} />
            <div className="skeleton-row" style={{ width: "60%" }} />
          </div>
          <div className="minutes-form">
            <div className="panel-title">结构化纪要</div>
            <div className="skeleton-row" style={{ width: "88%" }} />
            <div className="skeleton-row" style={{ width: "70%" }} />
            <div className="skeleton-row" style={{ width: "80%" }} />
            <div className="skeleton-row" style={{ width: "55%" }} />
          </div>
        </div>
      ) : (
        <>
          <div className="two-columns">
            <TranscriptPanel
              segments={visit.segments}
              speakers={visit.speakers}
              sides={sides}
              onSideChange={handleSideChange}
              citedSegmentIds={citedSegmentIds}
              flashSegmentId={flashSegmentId}
              hasRecording={visit.hasRecording}
              handwrittenRawText={visit.handwritten?.rawText}
              speakerFilter={speakerFilter}
              onSpeakerFilterChange={onSpeakerFilterChange}
              disabled={readOnly}
            />
            {minutes && (
              <MinutesForm
                minutes={minutes}
                disabled={readOnly}
                citeDisabled={!visit.hasRecording}
                dirty={dirty}
                onSummaryChange={handleSummaryChange}
                onItemChange={handleItemChange}
                onDecisionMakerChange={handleDecisionMakerChange}
                onItemRemove={handleItemRemove}
                onItemAdd={handleItemAdd}
                onMatchContact={handleMatchContact}
                onCite={handleCite}
              />
            )}
          </div>

          {diffVisible && minutes && aiMinutes && (
            <DiffPreview
              aiMinutes={aiMinutes}
              humanMinutes={minutes}
              disabled={readOnly}
              onConfirmWriteBack={handleWriteBack}
              onCancel={() => setDiffVisible(false)}
              writeBackNote={writeBackNote}
            />
          )}

          <div className="bottom-actions" data-testid="bottom-actions">
            <button
              type="button"
              className="action-btn"
              data-testid="save-draft"
              disabled={readOnly}
              onClick={() => void handleSaveDraft()}
            >
              保存草稿
            </button>
            <button
              type="button"
              className="action-btn"
              data-testid="regenerate"
              disabled={readOnly}
              onClick={handleRegenerateClick}
            >
              重新生成
            </button>
            <button
              type="button"
              className="action-btn action-primary"
              data-testid="writeback-crm"
              disabled={readOnly}
              onClick={handleConfirmWriteBackClick}
            >
              确认并写回 CRM
            </button>
            {savedNote && (
              <span className="saved-note" data-testid="saved-note">
                {savedNote}
              </span>
            )}
          </div>

          <Dialog
            visible={confirmVisible}
            header="重新生成确认"
            data-testid="regenerate-confirm"
            onClose={() => setConfirmVisible(false)}
            footer={
              <div className="dialog-footer">
                <button
                  type="button"
                  className="action-btn"
                  data-testid="confirm-regenerate"
                  onClick={() => void doRegenerate()}
                >
                  确认重新生成
                </button>
                <button
                  type="button"
                  className="action-btn"
                  data-testid="cancel-regenerate"
                  onClick={() => setConfirmVisible(false)}
                >
                  取消
                </button>
              </div>
            }
          >
            <span data-testid="regenerate-confirm-text">
              当前纪要有未保存修改，重新生成将覆盖这些修改。是否继续？
            </span>
          </Dialog>
        </>
      )}
    </div>
  );
}

export { deepEqualMinutes, FIXED_HINT };
