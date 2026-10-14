export default function ResultLoading() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--surface, #f8fafc)", paddingBottom: 60 }}>
      {/* Header Skeleton */}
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

      {/* Main Container */}
      <div style={{ maxWidth: 880, margin: "36px auto", padding: "0 20px" }}>
        {/* Hero Card */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: 16,
            border: "1.5px solid #e2e8f0",
            padding: "36px 32px",
            boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
            textAlign: "center",
          }}
        >
          <div className="skeleton-shimmer" style={{ width: 130, height: 24, borderRadius: 12 }} />
          <div className="skeleton-shimmer" style={{ width: 340, height: 38, borderRadius: 8 }} />
          <div className="skeleton-shimmer" style={{ width: 480, height: 16, borderRadius: 4 }} />

          {/* Action buttons skeleton */}
          <div style={{ display: "flex", gap: 14, marginTop: 12 }}>
            <div className="skeleton-shimmer" style={{ width: 150, height: 44, borderRadius: 8 }} />
            <div className="skeleton-shimmer" style={{ width: 150, height: 44, borderRadius: 8 }} />
          </div>
        </div>

        {/* Dominant Style Detail Card */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: 16,
            border: "1.5px solid #e2e8f0",
            padding: "32px",
            marginTop: 24,
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div className="skeleton-shimmer" style={{ width: "30%", height: 20 }} />
          <div className="skeleton-shimmer" style={{ width: "100%", height: 16 }} />
          <div className="skeleton-shimmer" style={{ width: "95%", height: 16 }} />
          <div className="skeleton-shimmer" style={{ width: "80%", height: 16 }} />
        </div>

        {/* Score Grid Skeleton */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 16,
            marginTop: 24,
          }}
        >
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div
              key={i}
              style={{
                background: "#ffffff",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div className="skeleton-shimmer" style={{ width: 90, height: 16 }} />
                <div className="skeleton-shimmer" style={{ width: 30, height: 16 }} />
              </div>
              <div className="skeleton-shimmer" style={{ width: "100%", height: 8, borderRadius: 4 }} />
              <div className="skeleton-shimmer" style={{ width: "80%", height: 12 }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
