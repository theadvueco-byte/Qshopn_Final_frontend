import { useMemo } from "react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts"
import useFeatures from "../useFeatures"
import useOwnerDashboardT from "../TranslateOwner/useOwnerDashboardT"

const RANGE_LABELS = {
  week: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  month: ["Week 1", "Week 2", "Week 3", "Week 4"],
  year: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
}

// Map backend data to chart format and fill missing labels with 0
function normalizeChartData(range, backendData, key = "count") {
  const labels = RANGE_LABELS[range]
  const map = {}
  labels.forEach(label => (map[label] = 0))

  backendData.forEach(item => {
    if (map[item.label] !== undefined) {
      map[item.label] += item[key]
    }
  })

  return labels.map(label => ({ label, value: map[label] }))
}

const RANGE_FEATURE_MAP = {
  week: "ORDER_GRAPH_WEEK",
  month: "ORDER_GRAPH_MONTH",
  year: "ORDER_GRAPH_YEAR",
}

export default function OrdersChart({ data = [], range = "week", onRangeChange }) {
  const T = useOwnerDashboardT()
  const { hasFeature, loading } = useFeatures()

  const chartData = useMemo(() => normalizeChartData(range, data), [data, range])

  const currentFeature = RANGE_FEATURE_MAP[range]
  const canViewChart = hasFeature(currentFeature)

  return (
    <div className="min-h-[260px] sm:min-h-[320px] rounded-3xl
                    bg-gradient-to-br from-white via-gray-50 to-white
                    p-6 border border-gray-100   transition">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
            {T.ordersOverview}
          </h3>
          <p className="text-xs text-gray-500 mt-1">{T.ordersPerRange(T[range])}</p>
        </div>

        {/* Range Selector */}
        <div className="flex rounded-lg bg-gray-100 p-1 text-xs overflow-x-auto">
          {Object.keys(RANGE_LABELS).map((r) => {
            const allowed = hasFeature(RANGE_FEATURE_MAP[r])

            return (
              <button
                key={r}
                disabled={!allowed}
                onClick={() => allowed && onRangeChange(r)}
                className={`
          relative px-4 py-1.5 rounded-md font-medium transition-all duration-200
          whitespace-nowrap
          ${range === r
                    ? "bg-white shadow text-gray-900"
                    : "text-gray-500 hover:text-gray-800"}
          ${!allowed ? "opacity-60 cursor-not-allowed hover:text-gray-500" : ""}
        `}
                title={!allowed ? "Upgrade plan to unlock" : ""}

              >
                {T[r]}

                {!allowed && (
                  <span className="ml-1 text-[10px]">🔒</span>
                )}
              </button>
            )
          })}
        </div>

      </div>

      {/* Chart */}
      <div className="mt-4 h-[220px]">
        {canViewChart ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid vertical={false} stroke="#E5E7EB" strokeDasharray="3 3" />
              <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#6B7280" }} />
              <YAxis allowDecimals={false} axisLine={false} width={30} tickLine={false} tick={{ fontSize: 12, fill: "#6B7280" }} />
              <Tooltip
                contentStyle={{
                  borderRadius: "10px",
                  border: "none",
                  boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
                  fontSize: "12px",
                }}
                formatter={(value) => [`${value}`, "Orders"]}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#6366f1" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center text-sm text-gray-500">
              🔒  {T.higherPlanMessage(T.orders, T[range])}
            <div className="mt-2 text-xs text-gray-400">
              {T.upgradeSuggestion}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
