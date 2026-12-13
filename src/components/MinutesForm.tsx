// MinutesForm — 右栏：结构化纪要表单。
// summary 文本框；needs / decision_makers / next_steps 三个可增删改的列表；
// 每条显示引用徽标（点击后左栏滚动+闪烁）；每个决策人旁有「匹配联系人」入口。
import { Button, Input, Tag, Textarea } from "tdesign-react";
import { CitationBadge } from "./CitationBadge";
import type { DecisionMaker, MinutesItem, StructuredMinutes } from "../types";

interface MinutesFormProps {
  minutes: StructuredMinutes;
  disabled: boolean;
  /** 无录音 fallback：转写分段不存在，引用徽标禁用 */
  citeDisabled?: boolean;
  dirty: boolean;
  onSummaryChange: (v: string) => void;
  onItemChange: (
    list: "needs" | "next_steps",
    itemId: string,
    text: string,
  ) => void;
  onDecisionMakerChange: (itemId: string, text: string) => void;
  onItemRemove: (
    list: "needs" | "decision_makers" | "next_steps",
    itemId: string,
  ) => void;
  onItemAdd: (list: "needs" | "decision_makers" | "next_steps") => void;
  onMatchContact: (itemId: string) => void;
  onCite: (segmentId: string) => void;
}

function ListEditor({
  citeDisabled,
  title,
  listKey,
  items,
  disabled,
  isDecisionMakers,
  onItemChange,
  onDecisionMakerChange,
  onItemRemove,
  onItemAdd,
  onMatchContact,
  onCite,
}: {
  title: string;
  listKey: "needs" | "decision_makers" | "next_steps";
  items: MinutesItem[] | DecisionMaker[];
  disabled: boolean;
  isDecisionMakers?: boolean;
  citeDisabled?: boolean;
  onItemChange: (list: "needs" | "next_steps", itemId: string, text: string) => void;
  onDecisionMakerChange: (itemId: string, text: string) => void;
  onItemRemove: (list: "needs" | "decision_makers" | "next_steps", itemId: string) => void;
  onItemAdd: (list: "needs" | "decision_makers" | "next_steps") => void;
  onMatchContact: (itemId: string) => void;
  onCite: (segmentId: string) => void;
}) {
  return (
    <div className="list-editor" data-testid={`list-${listKey}`}>
      <div className="list-header">
        <span className="list-title">{title}</span>
        <Button
          size="small"
          variant="outline"
          data-testid={`add-${listKey}`}
          disabled={disabled}
          onClick={() => onItemAdd(listKey)}
        >
          新增
        </Button>
      </div>
      {items.length === 0 && (
        <div className="list-empty" data-testid={`empty-${listKey}`}>
          暂无条目
        </div>
      )}
      {items.map((item, idx) => (
        <div
          key={item.id}
          className="list-item"
          data-testid={`item-${listKey}-${idx}`}
        >
          <span data-testid={`input-${listKey}-${idx}`}>
            <Input
              value={item.text}
              disabled={disabled}
              onChange={(v: string) => {
                if (listKey === "decision_makers") onDecisionMakerChange(item.id, v);
                else onItemChange(listKey, item.id, v);
              }}
            />
          </span>
          <span className="item-actions">
            <CitationBadge
              badgeId={`citation-badge-${listKey}-${idx}`}
              segmentIds={item.citedSegmentIds}
              onCite={onCite}
              disabled={disabled || citeDisabled}
            />
            {isDecisionMakers && (
              <Button
                size="small"
                variant="outline"
                theme="success"
                data-testid={`match-contact-${idx}`}
                disabled={disabled}
                onClick={() => onMatchContact(item.id)}
              >
                匹配联系人
              </Button>
            )}
            <Button
              size="small"
              variant="outline"
              theme="danger"
              data-testid={`remove-${listKey}-${idx}`}
              disabled={disabled}
              onClick={() => onItemRemove(listKey, item.id)}
            >
              删除
            </Button>
          </span>
          {isDecisionMakers && (item as DecisionMaker).matchedContactId && (
            <Tag theme="success" variant="light" data-testid={`matched-${idx}`}>
              已匹配联系人
            </Tag>
          )}
        </div>
      ))}
    </div>
  );
}

export function MinutesForm({
  minutes,
  disabled,
  citeDisabled = false,
  dirty,
  onSummaryChange,
  onItemChange,
  onDecisionMakerChange,
  onItemRemove,
  onItemAdd,
  onMatchContact,
  onCite,
}: MinutesFormProps) {
  return (
    <div className="minutes-form" data-testid="minutes-form">
      <div className="panel-title">结构化纪要</div>
      <div className="summary-box" data-testid="summary-box">
        <span className="field-label">summary</span>
        <span data-testid="summary-input">
          <Textarea
            value={minutes.summary}
            disabled={disabled}
            autosize={{ minRows: 3, maxRows: 6 }}
            onChange={(v: string) => onSummaryChange(v)}
          />
        </span>
      </div>
      <ListEditor
        title="needs（客户需求）"
        listKey="needs"
        citeDisabled={citeDisabled}
        items={minutes.needs}
        disabled={disabled}
        onItemChange={onItemChange}
        onDecisionMakerChange={onDecisionMakerChange}
        onItemRemove={onItemRemove}
        onItemAdd={onItemAdd}
        onMatchContact={onMatchContact}
        onCite={onCite}
      />
      <ListEditor
        title="decision_makers（决策人）"
        listKey="decision_makers"
        citeDisabled={citeDisabled}
        items={minutes.decision_makers}
        disabled={disabled}
        isDecisionMakers
        onItemChange={onItemChange}
        onDecisionMakerChange={onDecisionMakerChange}
        onItemRemove={onItemRemove}
        onItemAdd={onItemAdd}
        onMatchContact={onMatchContact}
        onCite={onCite}
      />
      <ListEditor
        title="next_steps（下一步行动）"
        listKey="next_steps"
        citeDisabled={citeDisabled}
        items={minutes.next_steps}
        disabled={disabled}
        onItemChange={onItemChange}
        onDecisionMakerChange={onDecisionMakerChange}
        onItemRemove={onItemRemove}
        onItemAdd={onItemAdd}
        onMatchContact={onMatchContact}
        onCite={onCite}
      />
      {dirty && (
        <span className="dirty-flag" data-testid="dirty-flag">
          有未保存修改
        </span>
      )}
    </div>
  );
}
