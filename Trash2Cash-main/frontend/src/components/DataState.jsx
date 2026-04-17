export function DataState({ loading, error, children }) {
  if (loading) {
    return <div className="panel glass shimmer">Loading live data...</div>;
  }

  if (error) {
    return <div className="panel glass error-box">{error}</div>;
  }

  return children;
}

