"use client";

interface OverviewProps {
  year: number;
  stats: {
    conferences: number;
    about: number;
    features: number;
    deadlines: number;
    speakers: number;
    tracks: number;
    committeeGroups: number;
    committeeMembers: number;
    submissionGuidelines: number;
    registrationFees: number;
    venues: number;
    accommodations: number;
    sponsors: number;
  };
}

export function Overview({ year, stats }: OverviewProps) {
  const cards = [
    { label: "Committee Members", value: stats.committeeMembers, accent: "from-secondary to-blue-700" },
    { label: "Committee Groups", value: stats.committeeGroups, accent: "from-purple-500 to-purple-700" },
    { label: "Speakers", value: stats.speakers, accent: "from-emerald-500 to-emerald-700" },
    { label: "Tracks", value: stats.tracks, accent: "from-amber-500 to-amber-700" },
    { label: "Deadlines", value: stats.deadlines, accent: "from-pink-500 to-pink-700" },
    { label: "Sponsors", value: stats.sponsors, accent: "from-indigo-500 to-indigo-700" },
    { label: "Accommodations", value: stats.accommodations, accent: "from-cyan-500 to-cyan-700" },
    { label: "Registration Fees", value: stats.registrationFees, accent: "from-violet-500 to-violet-700" },
  ];

  // ─── Bar chart data: EXCLUDE Committee (79 members is an outlier that flattens the rest)
  const barData = [
    { label: "Speakers", short: "SPK", count: stats.speakers, color: "#34d399" },
    { label: "Tracks", short: "TRK", count: stats.tracks, color: "#fbbf24" },
    { label: "Deadlines", short: "DLN", count: stats.deadlines, color: "#f472b6" },
    { label: "Sponsors", short: "SPN", count: stats.sponsors, color: "#818cf8" },
    { label: "Hotels", short: "HTL", count: stats.accommodations, color: "#22d3ee" },
    { label: "Fees", short: "FEE", count: stats.registrationFees, color: "#a78bfa" },
    { label: "Guidelines", short: "GDL", count: stats.submissionGuidelines, color: "#60a5fa" },
  ];

  // ─── Donut chart data: keep all sections including Committee
  const donutData = [
    { label: "Speakers", count: stats.speakers, color: "#34d399" },
    { label: "Tracks", count: stats.tracks, color: "#fbbf24" },
    { label: "Deadlines", count: stats.deadlines, color: "#f472b6" },
    { label: "Committee", count: stats.committeeMembers, color: "#00f6ff" },
    { label: "Sponsors", count: stats.sponsors, color: "#818cf8" },
    { label: "Hotels", count: stats.accommodations, color: "#22d3ee" },
    { label: "Fees", count: stats.registrationFees, color: "#a78bfa" },
    { label: "Guidelines", count: stats.submissionGuidelines, color: "#60a5fa" },
  ];

  const maxBar = Math.max(1, ...barData.map((d) => d.count));
  const total = donutData.reduce((s, c) => s + c.count, 0) || 1;

  // Donut geometry
  const size = 180;
  const radius = 70;
  const stroke = 28;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const slices = donutData
    .filter((d) => d.count > 0)
    .map((d) => {
      const fraction = d.count / total;
      const dash = circumference * fraction;
      const slice = {
        ...d,
        dash,
        offset,
        percent: Math.round(fraction * 100),
      };
      offset += dash;
      return slice;
    });

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="glass rounded-2xl p-4 border border-white/10 relative overflow-hidden"
          >
            <div
              className={`absolute -top-8 -right-8 w-24 h-24 rounded-full bg-gradient-to-br ${c.accent} opacity-20 blur-2xl`}
            />
            <p className="text-[10px] uppercase tracking-widest text-gray-400 font-semibold mb-1">
              {c.label}
            </p>
            <p className="font-display text-3xl font-extrabold text-white">
              {c.value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Bar chart */}
        <div className="glass rounded-2xl p-5 border border-white/10">
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold text-white">
              Content per Section
            </h2>
            <p className="text-xs text-gray-400">
              TGenAI {year} · {barData.length} sections
            </p>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-3 h-56 items-end">
            {barData.map((d) => {
              const heightPct = Math.max(3, (d.count / maxBar) * 100);
              return (
                <div
                  key={d.label}
                  className="flex flex-col items-center justify-end h-full gap-2"
                >
                  <div className="relative w-full flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-md transition-all"
                      style={{
                        height: `${heightPct}%`,
                        background: `linear-gradient(to top, ${d.color}33, ${d.color})`,
                        boxShadow: `0 0 12px ${d.color}55`,
                      }}
                    />
                    <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-white">
                      {d.count}
                    </span>
                  </div>
                  <span
                    className="text-[9px] sm:text-[10px] text-gray-400 text-center uppercase tracking-wider font-semibold"
                    title={d.label}
                  >
                    {d.short}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Donut chart */}
        <div className="glass rounded-2xl p-5 border border-white/10">
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold text-white">
              Distribution by Section
            </h2>
            <p className="text-xs text-gray-400">
              TGenAI {year} · total {total} items
            </p>
          </div>

          <div className="flex items-center gap-6 flex-col sm:flex-row">
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="shrink-0 -rotate-90"
            >
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth={stroke}
              />
              {slices.map((s) => (
                <circle
                  key={s.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${s.dash} ${circumference - s.dash}`}
                  strokeDashoffset={-s.offset}
                  strokeLinecap="butt"
                />
              ))}
            </svg>

            <div className="flex-1 w-full space-y-1.5">
              {slices.map((s) => (
                <div
                  key={s.label}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ background: s.color }}
                    />
                    <span className="text-gray-300 truncate">{s.label}</span>
                  </div>
                  <span className="text-white font-semibold whitespace-nowrap ml-2">
                    {s.count} ({s.percent}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
