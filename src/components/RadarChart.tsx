import type { DomainStat } from "@/lib/quiz-engine";

const SHORT_LABELS: Record<string, string> = {
  dom_a: "財務・ROIC",
  dom_b: "業務・データ",
  dom_c: "技術・AI判断",
  dom_d: "調達・危機管理",
  dom_e: "組織・変革定着",
};

export function RadarChart({ stats }: { stats: readonly DomainStat[] }) {
  const cx = 190;
  const cy = 175;
  const maxR = 112;
  const levels = [25, 50, 75, 100];
  const n = stats.length;

  const pointAt = (index: number, pct: number) => {
    const angle = (Math.PI * 2 * index) / n - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, pct)) / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const scorePoints = stats
    .map((st, i) => {
      const p = pointAt(i, st.pct ?? 0);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 380 345"
        className="w-full max-w-[360px]"
        role="img"
        aria-label="5ドメイン実戦スコア レーダーチャート"
      >
        {levels.map((level) => {
          const pts = stats
            .map((_, i) => {
              const p = pointAt(i, level);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(" ");
          return (
            <polygon
              key={level}
              points={pts}
              fill={level === 100 ? "#f8fafc" : "none"}
              stroke="#cbd5e1"
              strokeWidth={level === 100 ? "1.5" : "1"}
              strokeDasharray={level === 100 ? undefined : "3 3"}
            />
          );
        })}

        {stats.map((st, i) => {
          const outer = pointAt(i, 100);
          return (
            <line
              key={st.id}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="#cbd5e1"
              strokeWidth="1"
            />
          );
        })}

        <polygon
          points={scorePoints}
          fill="rgba(5, 150, 105, 0.22)"
          stroke="#059669"
          strokeWidth="2.5"
        />

        {stats.map((st, i) => {
          const p = pointAt(i, st.pct ?? 0);
          const lp = pointAt(i, 127);
          const textAnchor =
            Math.abs(lp.x - cx) < 12 ? "middle" : lp.x > cx ? "start" : "end";
          return (
            <g key={st.id}>
              {st.pct !== null ? (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="4.5"
                  fill="#059669"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              ) : null}
              <text
                x={lp.x}
                y={lp.y - 4}
                textAnchor={textAnchor}
                className="fill-slate-800 text-[11px] font-bold"
              >
                {SHORT_LABELS[st.id] ?? st.id}
              </text>
              <text
                x={lp.x}
                y={lp.y + 11}
                textAnchor={textAnchor}
                className="fill-emerald-700 text-[11px] font-extrabold"
              >
                {st.pct !== null ? `${st.pct}%` : "未受験"}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
