export default function ReportLoading() {
  return (
    <div style={{ minHeight: "100vh", background: "#f1f5f9", paddingBottom: 60 }}>
      {/* Toolbar Skeleton */}
      <div
        style={{
          height: 54,
          background: "rgba(10, 22, 40, 0.95)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 24px",
          position: "sticky",
          top: 0,
          zIndex: 100,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div className="skeleton-shimmer" style={{ width: 110, height: 32, borderRadius: 6, opacity: 0.3 }} />
          <div className="skeleton-shimmer" style={{ width: 180, height: 18, borderRadius: 4, opacity: 0.2 }} />
        </div>
        <div className="skeleton-shimmer" style={{ width: 130, height: 36, borderRadius: 6, opacity: 0.3 }} />
      </div>

      {/* A4 Page-shaped Skeleton Block */}
      <div style={{ padding: "30px 16px" }}>
        <div
          style={{
            width: "100%",
            maxWidth: 794,
            minHeight: 1123,
            margin: "0 auto",
            background: "#ffffff",
            borderRadius: 6,
            boxShadow: "0 8px 30px rgba(15, 30, 60, 0.08)",
            padding: "48px 56px",
            display: "flex",
            flexDirection: "column",
            gap: 28,
            boxSizing: "border-box",
          }}
        >
          {/* Cover Header Shimmer */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div className="skeleton-shimmer" style={{ width: 140, height: 42, borderRadius: 8 }} />
            <div className="skeleton-shimmer" style={{ width: 100, height: 18, borderRadius: 4 }} />
          </div>

          {/* Wave banner placeholder */}
          <div className="skeleton-shimmer" style={{ width: "100%", height: 120, borderRadius: 8, marginTop: 12 }} />

          {/* Title and subtitle */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 18 }}>
            <div className="skeleton-shimmer" style={{ width: "35%", height: 14, borderRadius: 4 }} />
            <div className="skeleton-shimmer" style={{ width: "70%", height: 36, borderRadius: 6 }} />
            <div className="skeleton-shimmer" style={{ width: "50%", height: 18, borderRadius: 4 }} />
          </div>

          {/* Participant Card */}
          <div
            style={{
              padding: 24,
              borderRadius: 8,
              border: "1px solid #e2e8f0",
              background: "#f8fafc",
              display: "flex",
              flexDirection: "column",
              gap: 12,
              marginTop: 24,
            }}
          >
            <div className="skeleton-shimmer" style={{ width: "40%", height: 16 }} />
            <div className="skeleton-shimmer" style={{ width: "60%", height: 14 }} />
            <div className="skeleton-shimmer" style={{ width: "30%", height: 14 }} />
          </div>

          {/* Rows / Body Blocks */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 24 }}>
            <div className="skeleton-shimmer" style={{ width: "100%", height: 20 }} />
            <div className="skeleton-shimmer" style={{ width: "95%", height: 20 }} />
            <div className="skeleton-shimmer" style={{ width: "90%", height: 20 }} />
            <div className="skeleton-shimmer" style={{ width: "85%", height: 20 }} />
          </div>

          {/* Bottom Footer placeholder */}
          <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", paddingTop: 24 }}>
            <div className="skeleton-shimmer" style={{ width: 160, height: 12 }} />
            <div className="skeleton-shimmer" style={{ width: 80, height: 12 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
