import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts"
import useFeatures from "../useFeatures"
import useOwnerDashboardT from "../TranslateOwner/useOwnerDashboardT"

const RANGE_FEATURE_MAP = {
  week: "REVENUE_GRAPH_WEEK",
  month: "REVENUE_GRAPH_MONTH",
  year: "REVENUE_GRAPH_YEAR",
}


export default function RevenueChart({ data, range, onRangeChange }) {
  const T = useOwnerDashboardT()
  const { hasFeature, loading } = useFeatures()

  const currentFeature = RANGE_FEATURE_MAP[range]
  const canViewChart = hasFeature(currentFeature)


  return (
    <div className="min-h-[260px] sm:min-h-[320px] rounded-3xl
                    bg-gradient-to-br from-white via-gray-50 to-white
                    p-6 border border-gray-100 
                    transition">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
            {T.revenueOverview}
          </h3>
          <p className="text-xs text-gray-500 mt-1">{T.revenueRangeDesc}</p>
        </div>

        {/* Range Switch */}
        <div className="flex rounded-lg bg-gray-100 p-1 text-xs overflow-x-auto">
          {["week", "month", "year"].map((r) => {
            const allowed = hasFeature(RANGE_FEATURE_MAP[r])

            return (
              <button
                key={r}
                disabled={!allowed}
                onClick={() => allowed && onRangeChange(r)}
                className={`px-3 py-1 rounded-md transition font-medium
          ${range === r && allowed
                    ? "bg-white shadow text-gray-900"
                    : allowed
                      ? "text-gray-500 hover:text-gray-800"
                      : "text-gray-400 cursor-not-allowed opacity-60"
                  }`}
                title={!allowed ? T.upgradeRequired : ""}
              >
                {T[r]}
                {!allowed && " 🔒"}
              </button>
            )
          })}
        </div>

      </div>

      {/* Chart */}
      <div className="mt-4 h-[220px] flex items-center justify-center">
        {canViewChart ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#6B7280" }} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={30} tick={{ fontSize: 12, fill: "#6B7280" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderRadius: "16px",
                  border: "1px solid #e5e7eb",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
                  fontSize: "13px",
                }}
                labelStyle={{
                  color: "#6b7280",
                  fontWeight: 500,
                  marginBottom: "6px"
                }}
                formatter={(value, name) => [
                  `₹${value.toLocaleString()}`,
                  name
                ]}
              />              <Line
                type="monotone"
                dataKey="value"
                stroke="#22c55e"
                strokeWidth={3}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center text-sm text-gray-500">
              🔒 {T.higherPlanMessage(T.revenueOverview, T[range])}
            <div className="mt-2 text-xs text-gray-400">
              {T.upgradeSuggestion}
            </div>
          </div>
        )}
      </div>

    </div>
  )
}
