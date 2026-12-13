// CitationBadge — 引用徽标：点击后左栏滚动到对应分段并闪烁高亮（AC1）。
import { Button } from "tdesign-react";

interface CitationBadgeProps {
  segmentIds: string[];
  onCite: (segmentId: string) => void;
  badgeId?: string;
  disabled?: boolean;
}

export function CitationBadge({
  segmentIds,
  onCite,
  badgeId,
  disabled,
}: CitationBadgeProps) {
  if (segmentIds.length === 0) return null;
  const first = segmentIds[0];
  return (
    <span className="citation-badge-group">
      <Button
        size="small"
        variant="outline"
        theme="primary"
        className="citation-badge"
        data-testid={badgeId ?? "citation-badge"}
        data-cite-segment={first}
        disabled={disabled}
        onClick={() => onCite(first)}
      >
        引用 {segmentIds.length > 1 ? `×${segmentIds.length}` : ""}
      </Button>
      {segmentIds.slice(1).map((sid, i) => (
        <Button
          key={sid}
          size="small"
          variant="outline"
          theme="primary"
          className="citation-badge"
          data-cite-segment={sid}
          disabled={disabled}
          onClick={() => onCite(sid)}
        >
          引用 {i + 2}
        </Button>
      ))}
    </span>
  );
}
