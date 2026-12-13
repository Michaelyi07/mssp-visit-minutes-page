// TranscriptPanel — 左栏：转写分段列表（时间戳、说话人角色、文本）。
// 关键词搜索 + 按说话人筛选；被纪要引用的分段持久高亮；引用徽标触发滚动 + 闪烁高亮。
// 没有录音的拜访显示手写要点原文。
import { useMemo, useState } from "react";
import { Input, Select, Tag } from "tdesign-react";
import type { SpeakerSide, TranscriptSegment } from "../types";

interface TranscriptPanelProps {
  segments: TranscriptSegment[];
  speakers: string[];
  sides: Record<string, SpeakerSide>;
  onSideChange: (speaker: string, side: SpeakerSide) => void;
  citedSegmentIds: Set<string>;
  flashSegmentId: string | null;
  hasRecording: boolean;
  handwrittenRawText?: string;
  /** 可选受控值（测试/上层接管筛选；缺省用内部 state） */
  speakerFilter?: string;
  onSpeakerFilterChange?: (v: string) => void;
  /** 只读态（已撤回同意）：说话人标记按钮一并禁用 */
  disabled?: boolean;
}

const TIMESTAMP_RE = /^(\d{2}):(\d{2}):(\d{2})$/;

function formatTimestamp(ts: string): string {
  // 「分」不是本单字段；时间戳保持 mm:ss 形态展示
  if (!TIMESTAMP_RE.test(ts)) return ts;
  return ts;
}

export function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = String(Math.floor(total / 3600)).padStart(2, "0");
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export function TranscriptPanel({
  segments,
  speakers,
  sides,
  onSideChange,
  citedSegmentIds,
  flashSegmentId,
  hasRecording,
  handwrittenRawText,
  speakerFilter: speakerFilterProp,
  onSpeakerFilterChange,
  disabled = false,
}: TranscriptPanelProps) {
  const [keyword, setKeyword] = useState("");
  const [internalFilter, setInternalFilter] = useState("");
  const speakerFilter = speakerFilterProp ?? internalFilter;
  const setSpeakerFilter = (v: string) => {
    setInternalFilter(v);
    onSpeakerFilterChange?.(v);
  };

  const visibleSegments = useMemo(() => {
    let rows = segments;
    if (speakerFilter) rows = rows.filter((s) => s.speaker === speakerFilter);
    if (keyword.trim()) {
      const kw = keyword.trim().toLowerCase();
      rows = rows.filter((s) => s.text.toLowerCase().includes(kw));
    }
    return rows;
  }, [segments, speakerFilter, keyword]);

  if (!hasRecording) {
    return (
      <div className="transcript-panel" data-testid="transcript-panel">
        <div className="panel-title">手写要点原文</div>
        <pre className="handwritten-notes" data-testid="handwritten-notes">
          {handwrittenRawText ?? ""}
        </pre>
      </div>
    );
  }

  return (
    <div className="transcript-panel" data-testid="transcript-panel">
      <div className="panel-title">转写原文</div>
      <div className="speaker-mark-control" data-testid="speaker-mark-control">
        <span className="control-label">说话人标记：</span>
        {speakers.map((sp) => (
          <span key={sp} className="speaker-mark-item" data-testid={`speaker-mark-${sp}`}>
            <span className="speaker-name">{sp}</span>
            <button
              type="button"
              className={
                "side-btn" + (sides[sp] === "我方" ? " side-btn-active" : "")
              }
              disabled={disabled || sides[sp] === "我方"}
              onClick={() => onSideChange(sp, "我方")}
            >
              我方
            </button>
            <button
              type="button"
              className={
                "side-btn" + (sides[sp] === "对方" ? " side-btn-active" : "")
              }
              disabled={disabled || sides[sp] === "对方"}
              onClick={() => onSideChange(sp, "对方")}
            >
              对方
            </button>
          </span>
        ))}
      </div>
      <div className="search-row">
        <span className="search-input-wrap" data-testid="keyword-search">
          <Input
            placeholder="关键词搜索转写原文"
            value={keyword}
            onChange={(v: string) => setKeyword(v)}
            clearable
          />
        </span>
        <span data-testid="speaker-filter">
          <Select
            placeholder="按说话人筛选"
            clearable
            value={speakerFilter || undefined}
            onChange={(v: unknown) => setSpeakerFilter((v as string) || "")}
            options={speakers.map((s) => ({ label: s, value: s }))}
            style={{ width: 160 }}
          />
        </span>
      </div>
      <div className="segment-list" data-testid="segment-list">
        {visibleSegments.length === 0 ? (
          <div className="segment-empty" data-testid="segment-empty">
            没有匹配的分段
          </div>
        ) : (
          visibleSegments.map((seg: TranscriptSegment) => {
            const cited = citedSegmentIds.has(seg.id);
            const isFlash = flashSegmentId === seg.id;
            return (
              <div
                key={seg.id}
                id={`segment-row-${seg.id}`}
                data-testid="segment"
                data-segment-id={seg.id}
                className={
                  "segment-row" +
                  (cited ? " segment-cited" : "") +
                  (isFlash ? " segment-flash" : "")
                }
              >
                <div className="segment-meta">
                  <span className="segment-ts">{formatTimestamp(seg.timestamp)}</span>
                  <Tag
                    theme={sides[seg.speaker] === "我方" ? "success" : "warning"}
                    variant="light-outline"
                  >
                    {seg.speaker}
                    {sides[seg.speaker] ? `·${sides[seg.speaker]}` : ""}
                  </Tag>
                </div>
                <div className="segment-text">{seg.text}</div>
                {cited && (
                  <span className="cited-flag" data-testid={`cited-flag-${seg.id}`}>
                    被纪要引用
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
