export default function TermsLoading() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--surface, #f8fafc)", display: "flex", flexDirection: "column" }}>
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
          <div className="skeleton-shimmer" style={{ width: 140, height: 16, borderRadius: 4, opacity: 0.2 }} />
        </div>
      </div>

      {/* Main Skeleton */}
      <div style={{ maxWidth: 620, width: "100%", margin: "auto", padding: "40px 20px" }}>
        <div className="skeleton-shimmer" style={{ width: 140, height: 32, borderRadius: 6, marginBottom: 16 }} />

        <div
          style={{
            background: "#ffffff",
            borderRadius: 16,
            border: "1.5px solid #cbd5e1",
            padding: "36px 34px",
            boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div className="skeleton-shimmer" style={{ width: 160, height: 16, borderRadius: 4 }} />
          <div className="skeleton-shimmer" style={{ width: 260, height: 30, borderRadius: 6 }} />
          <div className="skeleton-shimmer" style={{ width: "100%", height: 16, borderRadius: 4 }} />
          <div className="skeleton-shimmer" style={{ width: "90%", height: 16, borderRadius: 4 }} />

          <div
            style={{
              background: "#eff6ff",
              border: "1px solid #dbeafe",
              borderRadius: 12,
              padding: "18px",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              marginTop: 10,
            }}
          >
            <div className="skeleton-shimmer" style={{ width: 120, height: 14, borderRadius: 4 }} />
            <div className="skeleton-shimmer" style={{ width: "95%", height: 14, borderRadius: 4 }} />
            <div className="skeleton-shimmer" style={{ width: "90%", height: 14, borderRadius: 4 }} />
            <div className="skeleton-shimmer" style={{ width: "85%", height: 14, borderRadius: 4 }} />
          </div>

          <div className="skeleton-shimmer" style={{ width: "100%", height: 48, borderRadius: 8, marginTop: 14 }} />
        </div>
      </div>
    </div>
  );
}
