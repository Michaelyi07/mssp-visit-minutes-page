// DiffPreview — 「确认并写回 CRM」进入的差异预览面板。
// 写回端点由 S2-CRM 工单提供（本单为 mock 桩）：预览只展示 AI 生成版本与人工编辑版本的差异。
import { Button, Table } from "tdesign-react";
import type { StructuredMinutes } from "../types";

interface DiffRow {
  key: string;
  field: string;
  aiValue: string;
  humanValue: string;
  changed: boolean;
}

function listToText(items: { text: string }[]): string {
  return items.map((i) => i.text).join("；") || "（空）";
}

function buildRows(
  ai: StructuredMinutes,
  human: StructuredMinutes,
): DiffRow[] {
  type RowDraft = Omit<DiffRow, "changed">;
  const rows: RowDraft[] = [
    { key: "summary", field: "summary", aiValue: ai.summary, humanValue: human.summary },
    { key: "needs", field: "needs", aiValue: listToText(ai.needs), humanValue: listToText(human.needs) },
    {
      key: "decision_makers",
      field: "decision_makers",
      aiValue: listToText(ai.decision_makers),
      humanValue: listToText(human.decision_makers),
    },
    { key: "next_steps", field: "next_steps", aiValue: listToText(ai.next_steps), humanValue: listToText(human.next_steps) },
  ];
  return rows.map((r) => ({ ...r, changed: r.aiValue !== r.humanValue }));
}

interface DiffPreviewProps {
  aiMinutes: StructuredMinutes;
  humanMinutes: StructuredMinutes;
  disabled: boolean;
  onConfirmWriteBack: () => void;
  onCancel: () => void;
  writeBackNote: string;
}

export function DiffPreview({
  aiMinutes,
  humanMinutes,
  disabled,
  onConfirmWriteBack,
  onCancel,
  writeBackNote,
}: DiffPreviewProps) {
  const rows = buildRows(aiMinutes, humanMinutes);
  return (
    <div className="diff-preview" data-testid="diff-preview">
      <div className="panel-title">差异预览（AI 生成版本 vs 人工编辑版本）</div>
      <Table
        data-testid="diff-table"
        rowKey="key"
        size="small"
        data={rows}
        columns={[
          {
            colKey: "field",
            title: "字段",
            width: 140,
            cell: ({ row }: { row: DiffRow }) => <span>{row.field}</span>,
          },
          {
            colKey: "aiValue",
            title: "AI 生成版本",
            cell: ({ row }: { row: DiffRow }) =>
              row.changed ? (
                <span className="diff-changed" data-testid={`diff-changed-${row.key}-ai`}>
                  {row.aiValue}
                </span>
              ) : (
                <span>{row.aiValue}</span>
              ),
          },
          {
            colKey: "humanValue",
            title: "人工编辑版本",
            cell: ({ row }: { row: DiffRow }) =>
              row.changed ? (
                <span className="diff-changed" data-testid={`diff-changed-${row.key}-human`}>
                  {row.humanValue}
                </span>
              ) : (
                <span>{row.humanValue}</span>
              ),
          },
        ]}
      />
      <div className="diff-actions">
        <Button
          theme="primary"
          data-testid="confirm-writeback"
          disabled={disabled}
          onClick={onConfirmWriteBack}
        >
          确认写回
        </Button>
        <Button
          variant="outline"
          data-testid="cancel-writeback"
          disabled={disabled}
          onClick={onCancel}
        >
          返回编辑
        </Button>
        <span className="writeback-note" data-testid="writeback-note">
          {writeBackNote}
        </span>
      </div>
    </div>
  );
}
