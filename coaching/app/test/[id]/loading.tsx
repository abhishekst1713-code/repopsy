export default function TestLoading() {
  return (
    <div style={{ height: "100vh", background: "var(--surface, #f8fafc)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Header Skeleton */}
      <div
        style={{
          height: 56,
          background: "rgba(10, 22, 40, 0.95)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 24px",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div className="skeleton-shimmer" style={{ width: 110, height: 32, borderRadius: 20, opacity: 0.3 }} />
          <div className="skeleton-shimmer" style={{ width: 140, height: 16, borderRadius: 4, opacity: 0.2 }} />
        </div>
        <div className="skeleton-shimmer" style={{ width: 120, height: 32, borderRadius: 6, opacity: 0.3 }} />
      </div>

      {/* Main Board Layout Skeleton */}
      <div
        style={{
          flex: 1,
          display: "flex",
          gap: 20,
          maxWidth: 1400,
          width: "100%",
          margin: "0 auto",
          padding: "16px 24px",
          minHeight: 0,
          height: "calc(100vh - 65px)",
        }}
      >
        {/* Left Board Card Skeleton */}
        <div
          style={{
            flex: 1,
            background: "#ffffff",
            borderRadius: 16,
            border: "1.5px solid #cbd5e1",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <div style={{ padding: "12px 20px", background: "#f8fafc", borderBottom: "1.5px solid #cbd5e1", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div className="skeleton-shimmer" style={{ width: 160, height: 22, borderRadius: 6 }} />
            <div className="skeleton-shimmer" style={{ width: 80, height: 20, borderRadius: 12 }} />
          </div>

          <div style={{ flex: 1, background: "#fafafa", padding: 24, display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: 12, placeItems: "center" }}>
            {Array.from({ length: 40 }).map((_, i) => (
              <div key={i} className="skeleton-shimmer" style={{ width: 42, height: 42, borderRadius: "50%", opacity: 0.2 }} />
            ))}
          </div>
        </div>

        {/* Right Sticky Sidebar Skeleton */}
        <div
          style={{
            width: 320,
            flexShrink: 0,
            background: "#ffffff",
            borderRadius: 16,
            border: "1.5px solid #cbd5e1",
            padding: 20,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Timer Skeleton */}
            <div
              style={{
                height: 84,
                borderRadius: 12,
                background: "#f8fafc",
                border: "1.5px solid #e2e8f0",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <div className="skeleton-shimmer" style={{ width: 90, height: 12, borderRadius: 3 }} />
              <div className="skeleton-shimmer" style={{ width: 120, height: 34, borderRadius: 6 }} />
            </div>

            {/* Instruction */}
            <div className="skeleton-shimmer" style={{ width: "80%", height: 18, borderRadius: 4 }} />
            <div className="skeleton-shimmer" style={{ width: "95%", height: 14, borderRadius: 4 }} />

            {/* Progress */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <div className="skeleton-shimmer" style={{ width: 60, height: 14 }} />
                <div className="skeleton-shimmer" style={{ width: 50, height: 14 }} />
              </div>
              <div className="skeleton-shimmer" style={{ width: "100%", height: 8, borderRadius: 4 }} />
            </div>
          </div>

          {/* Action button */}
          <div className="skeleton-shimmer" style={{ width: "100%", height: 44, borderRadius: 8 }} />
        </div>
      </div>
    </div>
  );
}
