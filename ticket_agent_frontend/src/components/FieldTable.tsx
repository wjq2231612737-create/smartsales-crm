interface FieldTableProps {
  fields: Record<string, unknown> | null;
}

function normalizeValue(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "未提取";
  }
  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }
  return String(value);
}

export default function FieldTable({ fields }: FieldTableProps) {
  const entries = Object.entries(fields || {});

  if (entries.length === 0) {
    return <div className="empty-block">暂无提取字段</div>;
  }

  return (
    <div className="field-table">
      {entries.map(([key, value]) => (
        <div className="field-row" key={key}>
          <span>{key}</span>
          <strong>{normalizeValue(value)}</strong>
        </div>
      ))}
    </div>
  );
}
