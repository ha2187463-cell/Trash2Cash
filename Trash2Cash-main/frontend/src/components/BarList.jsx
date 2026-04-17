export function BarList({ rows = [], labelKey = 'name', valueKey = 'value' }) {
  const max = Math.max(...rows.map((row) => Number(row[valueKey]) || 0), 1);

  return (
    <div className="bar-list">
      {rows.length === 0 && <p className="muted">No data yet.</p>}
      {rows.map((row) => {
        const value = Number(row[valueKey]) || 0;
        return (
          <div className="bar-row" key={`${row[labelKey]}-${value}`}>
            <div>
              <strong>{row[labelKey]}</strong>
              <span>{value}</span>
            </div>
            <i style={{ width: `${Math.max(8, (value / max) * 100)}%` }} />
          </div>
        );
      })}
    </div>
  );
}

