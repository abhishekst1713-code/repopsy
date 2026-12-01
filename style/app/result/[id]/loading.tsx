// Skeleton for the single-screen result dashboard: header, title bar, four
// KPI tiles, then the zone grid (profile + bars, heatmap + panel, radar +
// strengths + development) so the page does not jump when the data arrives.
export default function ResultLoading() {
  const card = {
    background: "#ffffff",
    border: "1px solid #dbe4f3",
    borderRadius: 14,
    padding: 16,
    display: "flex",
    flexDirection: "column" as const,
    gap: 10,
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f4f8ff" }}>
      {/* Header */}
      <div
        style={{
          height: 56,
          background: "rgba(10, 22, 40, 0.95)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 24px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div className="skeleton-shimmer" style={{ width: 110, height: 32, borderRadius: 20, opacity: 0.3 }} />
          <div className="skeleton-shimmer" style={{ width: 180, height: 16, borderRadius: 4, opacity: 0.2 }} />
        </div>
        <div className="skeleton-shimmer" style={{ width: 100, height: 32, borderRadius: 6, opacity: 0.3 }} />
      </div>

      {/* Title bar */}
      <div
        style={{
          background: "#ffffff",
          borderBottom: "1px solid #d2e2fb",
          padding: "15px 24px 14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 28,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          <div className="skeleton-shimmer" style={{ width: 210, height: 11, borderRadius: 4 }} />
          <div className="skeleton-shimmer" style={{ width: 300, height: 27, borderRadius: 7 }} />
          <div className="skeleton-shimmer" style={{ width: 440, height: 12, borderRadius: 4 }} />
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <div className="skeleton-shimmer" style={{ width: 170, height: 38, borderRadius: 8 }} />
          <div className="skeleton-shimmer" style={{ width: 140, height: 38, borderRadius: 8 }} />
        </div>
      </div>

      {/* Zone grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(12, 1fr)",
          gap: 14,
          padding: "14px 24px 24px",
        }}
      >
        <div
          style={{
            gridColumn: "span 12",
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 14,
          }}
        >
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton-shimmer" style={{ height: 86, borderRadius: 12 }} />
          ))}
        </div>

        <div style={{ ...card, gridColumn: "span 4", height: 252 }}>
          <div className="skeleton-shimmer" style={{ width: 120, height: 10, borderRadius: 4 }} />
          <div className="skeleton-shimmer" style={{ width: "72%", height: 28, borderRadius: 6 }} />
          <div className="skeleton-shimmer" style={{ width: "100%", height: 90, borderRadius: 6 }} />
        </div>
        <div style={{ ...card, gridColumn: "span 8", height: 252 }}>
          <div className="skeleton-shimmer" style={{ width: 170, height: 13, borderRadius: 4 }} />
          <div className="skeleton-shimmer" style={{ width: "100%", height: 170, borderRadius: 6 }} />
        </div>

        <div style={{ ...card, gridColumn: "span 8", height: 320 }}>
          <div className="skeleton-shimmer" style={{ width: 230, height: 13, borderRadius: 4 }} />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="skeleton-shimmer" style={{ height: 24, borderRadius: 5 }} />
          ))}
        </div>
        <div style={{ ...card, gridColumn: "span 4", height: 320, background: "#f8fbff" }}>
          <div className="skeleton-shimmer" style={{ width: 150, height: 10, borderRadius: 4 }} />
          <div className="skeleton-shimmer" style={{ width: "88%", height: 16, borderRadius: 4 }} />
          <div className="skeleton-shimmer" style={{ width: "100%", height: 46, borderRadius: 6 }} />
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton-shimmer" style={{ height: 22, borderRadius: 5 }} />
          ))}
        </div>

        {[0, 1, 2].map((i) => (
          <div key={i} style={{ ...card, gridColumn: "span 4", height: 268 }}>
            <div className="skeleton-shimmer" style={{ width: 150, height: 13, borderRadius: 4 }} />
            <div className="skeleton-shimmer" style={{ width: "100%", height: 190, borderRadius: 6 }} />
          </div>
        ))}
      </div>
    </div>
  );
}
