/** Signature Qshopn orbital logo + shimmer wordmark loader. */
export default function DashboardLoader({ label = "Loading..." }) {
  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-gray-50 px-4">
      <div className="flex flex-col items-center gap-5 select-none">

        {/* Custom Dual-Arc Orbital Logo Emblem */}
        <div className="relative h-24 w-24 flex items-center justify-center">
          {/* Outer clockwise gradient arc */}
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 h-full w-full"
            style={{ animation: "qshopn-orbit-cw 2.4s linear infinite" }}
          >
            <defs>
              <linearGradient id="qshopnArcOuter" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0874b8" />
                <stop offset="100%" stopColor="#7cc8f5" stopOpacity="0" />
              </linearGradient>
            </defs>
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="url(#qshopnArcOuter)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="190 100"
            />
          </svg>

          {/* Inner counter-clockwise accent arc */}
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-2 h-20 w-20"
            style={{ animation: "qshopn-orbit-ccw 1.8s linear infinite" }}
          >
            <defs>
              <linearGradient id="qshopnArcInner" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#2a9fe0" />
                <stop offset="100%" stopColor="#0874b8" stopOpacity="0" />
              </linearGradient>
            </defs>
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="url(#qshopnArcInner)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="120 160"
            />
          </svg>

          {/* Breathing Qshopn Logo Centerpiece */}
          <div
            className="relative h-14 w-14 rounded-full bg-white shadow-md flex items-center justify-center p-2.5"
            style={{ animation: "qshopn-breathe 2.2s ease-in-out infinite" }}
          >
            <img
              src="/qshopn.png"
              alt="Qshopn"
              className="h-full w-full object-contain"
            />
          </div>
        </div>

        {/* Metallic Shimmer Brand Wordmark */}
        <div className="flex flex-col items-center gap-1.5">
          <span
            style={{
              backgroundImage:
                "linear-gradient(110deg, #111827 35%, #0874b8 50%, #111827 65%)",
              backgroundSize: "200% auto",
              animation: "qshopn-shimmer-text 2.2s linear infinite",
            }}
            className="text-2xl font-extrabold tracking-tight bg-clip-text text-transparent"
          >
            Qshopn
          </span>

          <p className="text-[11px] uppercase tracking-[0.22em] text-gray-400 font-semibold">
            {label}
          </p>
        </div>

      </div>
    </div>
  )
}
