export function StatCard({ label, value, meta, icon: Icon, trend, tone = 'default' }) {
  return (
    <article className={`stat-card glass stat-card-${tone}`}>
      <div className="stat-card-head">
        <span>{label}</span>
        {Icon ? <i className="stat-card-icon"><Icon size={18} /></i> : null}
      </div>
      <strong>{value ?? 0}</strong>
      {typeof trend !== 'undefined' && (
        <small className={`trend ${Number(trend) >= 0 ? 'positive' : 'negative'}`}>
          {Number(trend) >= 0 ? '+' : ''}{Number(trend).toFixed(1)}% vs last month
        </small>
      )}
      {meta && <small>{meta}</small>}
    </article>
  );
}

