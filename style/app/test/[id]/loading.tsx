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

      {/* Main 2-Column Skeleton */}
      <div
        style={{
          flex: 1,
          display: "flex",
          gap: 24,
          maxWidth: 1200,
          width: "100%",
          margin: "0 auto",
          padding: "20px 24px 24px",
          minHeight: 0,
        }}
      >
        {/* Left Question Card */}
        <div
          style={{
            flex: 1,
            background: "#ffffff",
            borderRadius: 16,
            border: "1.5px solid #cbd5e1",
            padding: "28px 32px",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div className="skeleton-shimmer" style={{ width: 140, height: 24, borderRadius: 6 }} />
            <div className="skeleton-shimmer" style={{ width: 100, height: 20, borderRadius: 4 }} />
          </div>

          <div className="skeleton-shimmer" style={{ width: "90%", height: 22, borderRadius: 4, marginTop: 4 }} />
          <div className="skeleton-shimmer" style={{ width: "75%", height: 22, borderRadius: 4 }} />

          {/* 4 Option cards skeleton */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                style={{
                  height: 64,
                  borderRadius: 12,
                  border: "1.5px solid #e2e8f0",
                  padding: "16px 20px",
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                }}
              >
                <div className="skeleton-shimmer" style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0 }} />
                <div className="skeleton-shimmer" style={{ width: "80%", height: 18, borderRadius: 4 }} />
              </div>
            ))}
          </div>

          {/* Footer buttons */}
          <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", paddingTop: 18, borderTop: "1px solid #e2e8f0" }}>
            <div className="skeleton-shimmer" style={{ width: 100, height: 36, borderRadius: 7 }} />
            <div className="skeleton-shimmer" style={{ width: 100, height: 36, borderRadius: 7 }} />
          </div>
        </div>

        {/* Right Sidebar */}
        <div
          style={{
            width: 320,
            flexShrink: 0,
            background: "#ffffff",
            borderRadius: 16,
            border: "1.5px solid #cbd5e1",
            padding: 22,
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          {/* Timer skeleton */}
          <div
            style={{
              height: 88,
              borderRadius: 12,
              background: "#eff6ff",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <div className="skeleton-shimmer" style={{ width: 90, height: 12, borderRadius: 3 }} />
            <div className="skeleton-shimmer" style={{ width: 110, height: 32, borderRadius: 6 }} />
          </div>

          {/* Progress */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <div className="skeleton-shimmer" style={{ width: 60, height: 14 }} />
              <div className="skeleton-shimmer" style={{ width: 40, height: 14 }} />
            </div>
            <div className="skeleton-shimmer" style={{ width: "100%", height: 7, borderRadius: 4 }} />
          </div>

          {/* 12-cell grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="skeleton-shimmer" style={{ aspectRatio: "1", borderRadius: 8 }} />
            ))}
          </div>

          {/* Submit button */}
          <div className="skeleton-shimmer" style={{ width: "100%", height: 46, borderRadius: 10, marginTop: "auto" }} />
        </div>
      </div>
    </div>
  );
}
