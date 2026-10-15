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
        {/* Dark Hero Stage Skeleton */}
        <div
          style={{
            background: "#0D2B52",
            borderRadius: 16,
            padding: "36px 32px",
            boxShadow: "0 4px 20px rgba(0,0,0,0.06)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
            textAlign: "center",
          }}
        >
          <div className="skeleton-shimmer" style={{ width: 160, height: 20, borderRadius: 10, opacity: 0.4 }} />
          <div className="skeleton-shimmer" style={{ width: 280, height: 36, borderRadius: 8, opacity: 0.4 }} />

          {/* Two Time Cards Skeleton */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, width: "100%", maxWidth: 600, marginTop: 12 }}>
            <div className="skeleton-shimmer" style={{ height: 100, borderRadius: 12, opacity: 0.3 }} />
            <div className="skeleton-shimmer" style={{ height: 100, borderRadius: 12, opacity: 0.3 }} />
          </div>

          <div className="skeleton-shimmer" style={{ width: 440, height: 28, borderRadius: 8, marginTop: 8, opacity: 0.3 }} />

          {/* Action buttons skeleton */}
          <div style={{ display: "flex", gap: 14, marginTop: 12 }}>
            <div className="skeleton-shimmer" style={{ width: 140, height: 42, borderRadius: 8, opacity: 0.5 }} />
            <div className="skeleton-shimmer" style={{ width: 140, height: 42, borderRadius: 8, opacity: 0.3 }} />
          </div>
        </div>

        {/* 5 Case Cards Skeleton */}
        <div style={{ marginTop: 36, display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="skeleton-shimmer" style={{ width: 200, height: 24, borderRadius: 6 }} />
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              style={{
                background: "#ffffff",
                borderRadius: 14,
                border: "1.5px solid #e2e8f0",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div className="skeleton-shimmer" style={{ width: 120, height: 18 }} />
                <div className="skeleton-shimmer" style={{ width: 70, height: 22, borderRadius: 12 }} />
              </div>
              <div className="skeleton-shimmer" style={{ width: "95%", height: 14 }} />
              <div className="skeleton-shimmer" style={{ width: "80%", height: 14 }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
