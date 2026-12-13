import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import useOwnerDashboardT from "../TranslateOwner/useOwnerDashboardT"

const COLORS = ["#22c55e", "#f97316", "#3b82f6", "#a855f7"]

export default function PaymentSplitChart({ data = [] }) {
  const T = useOwnerDashboardT()
  const total = data.reduce((sum, item) => sum + item.value, 0)

  const chartData = data.map(item => ({
    ...item,
    percentage: total > 0 ? Math.round((item.value / total) * 100) : 0
  }))

  return (
    <div
      className="rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white
                 p-6 shadow-lg h-[360px] flex flex-col transition-all
                 "
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
            {T.paymentSplit}
          </h3>
          <p className="text-xs text-gray-500">
            {T.paymentDistribution}
          </p>
        </div>
        <span className="text-xs px-3 py-1 rounded-full 
                         bg-blue-100 text-blue-700 font-semibold">
          {T.total} {total}
        </span>
      </div>

      {/* Chart */}
      <div className="pt-3 flex-1 relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="percentage"
              nameKey="name"
              innerRadius={55}
              outerRadius={95}
              paddingAngle={3}
            >
              {chartData.map((_, index) => (
                <Cell
                  key={index}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Pie>

            {/* Center Text */}
            <text
              x="50%"
              y="50%"
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-gray-900 text-lg font-bold"
            >
              {total}
            </text>
            <text
              x="50%"
              y="56%"
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-gray-500 text-xs"
            >
              {T.payments}
            </text>

            <Tooltip
              formatter={(value, name) => [`${value}%`, name]}
              contentStyle={{
                borderRadius: "12px",
                border: "none",
                fontSize: "12px",
                boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="mt-4 grid grid-cols-3 gap-y-3 text-xs">
        {chartData.map((item, i) => (
          <div key={item.name} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: COLORS[i % COLORS.length] }}
            />
            <span className="text-gray-600 font-medium">
              {item.name}
            </span>
            <span className="text-gray-400">
              {item.percentage}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
