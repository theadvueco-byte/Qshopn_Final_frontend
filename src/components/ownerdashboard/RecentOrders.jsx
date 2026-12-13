import { Link } from "react-router-dom"
import useOwnerDashboardT from "../TranslateOwner/useOwnerDashboardT"

export default function RecentOrders({ orders = [] }) {
  const T = useOwnerDashboardT()

  return (
    <div className="rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white
                    p-6 shadow-lg border border-gray-100  transition">

      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-900 text-sm uppercase tracking-wide">
            {T.recentOrders}
          </h3>
          <p className="mt-1 text-xs text-gray-500">{T.recentOrdersDesc}</p>
        </div>

        <Link
          to="/dashboard/orders"
          className="text-xs px-3 py-1 rounded-full bg-blue-100 text-blue-700 font-medium cursor-pointer hover:bg-blue-200 transition"
        >
          {T.viewAll}
        </Link>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {orders.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">
            {T.noRecentOrders}
          </p>
        ) : (
          orders.slice(0, 5).map((order) => {
            const statusColors = {
              NEW: "bg-indigo-100 text-indigo-700",
              PAID: "bg-teal-100 text-teal-700",
              PENDING: "bg-orange-100 text-orange-700",
              PENDING_PAYMENT: "bg-yellow-100 text-yellow-700",
              CONFIRMED: "bg-blue-100 text-blue-700",
              OUT_FOR_DELIVERY: "bg-purple-100 text-purple-700",
              COMPLETED: "bg-green-100 text-green-700",
              CANCELLED: "bg-red-100 text-red-700",
            }

            return (
              <div
                key={order.orderId}
                className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3 hover:bg-gray-100 transition"
              >
                {/* Left: Order info */}
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    #{order.orderId}
                  </p>
                  <p className="text-xs text-gray-500">
                    {order.customerName}
                  </p>
                </div>

                {/* Right: Amount + Status */}
                <div className="text-right flex flex-col items-end gap-1">
                  <p className="text-sm font-semibold text-gray-900">
                    ₹{order.totalAmount.toLocaleString()}
                  </p>
                  <span
                    className={`text-xs font-semibold px-2 py-1 rounded-full ${statusColors[order.status] || "bg-gray-100 text-gray-500"}`}
                  >
                    {order.status}
                  </span>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
