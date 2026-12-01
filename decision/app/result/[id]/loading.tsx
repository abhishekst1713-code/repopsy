// Skeleton for the Managerial Decision Intelligence Dashboard: a hero band,
// three analysis panels and three finding panels, matching the real layout so
// the transition does not jump.

function Line({
  w,
  h = 12,
  opacity = 0.35,
  radius = 4,
  mb = 8,
}: {
  w: string | number;
  h?: number;
  opacity?: number;
  radius?: number;
  mb?: number;
}) {
  return (
    <div
      className="skeleton-shimmer"
      style={{ width: w, height: h, borderRadius: radius, opacity, marginBottom: mb }}
    />
  );
}

function Panel({ rows = 6 }: { rows?: number }) {
  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid rgba(17, 68, 160, 0.13)",
        borderRadius: 14,
        padding: "14px 16px 13px",
        minHeight: 260,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          paddingBottom: 8,
          marginBottom: 10,
          borderBottom: "1px solid #eef2f7",
        }}
      >
        <Line w={140} h={13} mb={0} />
        <Line w={70} h={10} opacity={0.2} mb={0} />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <Line key={i} w={i % 3 === 2 ? "72%" : "100%"} h={10} opacity={0.22} />
      ))}
    </div>
  );
}

export default function ResultLoading() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--surface, #f0f4ff)" }}>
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
          <Line w={110} h={32} radius={20} opacity={0.3} mb={0} />
          <Line w={180} h={16} opacity={0.2} mb={0} />
        </div>
        <Line w={100} h={32} radius={6} opacity={0.3} mb={0} />
      </div>

      <div
        style={{
          maxWidth: 1480,
          margin: "0 auto",
          padding: "18px 22px 26px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        {/* Hero */}
        <div
          style={{
            borderRadius: 16,
            padding: "22px 26px",
            background: "linear-gradient(118deg, #061228 0%, #0d2b52 50%, #11409a 100%)",
          }}
        >
          <Line w={240} h={10} opacity={0.35} />
          <Line w="68%" h={26} opacity={0.3} mb={12} />
          <Line w="86%" h={12} opacity={0.22} />
          <Line w="54%" h={12} opacity={0.22} mb={14} />
          <div style={{ display: "flex", gap: 8 }}>
            {[120, 170, 110, 140].map((w) => (
              <Line key={w} w={w} h={22} radius={20} opacity={0.18} mb={0} />
            ))}
          </div>
        </div>

        {/* Analysis row */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0,1.05fr) minmax(0,1.35fr) minmax(0,0.95fr)",
            gap: 12,
          }}
        >
          <Panel rows={10} />
          <Panel rows={8} />
          <Panel rows={9} />
        </div>

        {/* Findings row */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0,1fr))",
            gap: 12,
          }}
        >
          <Panel rows={6} />
          <Panel rows={6} />
          <Panel rows={6} />
        </div>
      </div>
    </div>
  );
}
