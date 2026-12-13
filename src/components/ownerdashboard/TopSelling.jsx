import useOwnerDashboardT from "../TranslateOwner/useOwnerDashboardT"

export default function TopSelling({ products = [] }) {
  const T = useOwnerDashboardT()
  return (
    <div className="rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white
                    p-6 shadow-lg border border-gray-100  transition">

      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-900 text-sm uppercase tracking-wide">
            {T.topSellingProducts}
          </h3>
          <p className="mt-1 text-xs text-gray-500">{T.bestPerformingItems}</p>
        </div>
        <span className="text-xs px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
          {T.topFive}
        </span>
      </div>

      {/* Empty State */}
      {products.length === 0 && (
        <p className="text-sm text-gray-400 text-center py-6">
          {T.noSalesData}
        </p>
      )}

      {/* Product List */}
      <div className="space-y-4">
        {products.slice(0, 5).map((item, index) => (
          <div
            key={index}
            className="flex items-center justify-between gap-3 hover:bg-gray-50 p-2 rounded-lg transition"
          >
            {/* Left: Rank + Name */}
            <div className="flex items-center gap-3">
              <span
                className={`h-6 w-6 flex items-center justify-center rounded-full text-xs font-semibold 
                  ${index === 0 ? "bg-yellow-400 text-white" :
                    index === 1 ? "bg-gray-400 text-white" :
                      index === 2 ? "bg-orange-400 text-white" :
                        "bg-gray-200 text-gray-700"}`}
              >
                #{index + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-gray-900">{item.name}</p>
                <p className="text-xs text-gray-500"> { T.unitsSold(item.quantitySold) }</p>
                <p className="text-xs text-gray-400">{T.perUnit(item.productPrice)}</p>
              </div>
            </div>

            {/* Right: Revenue */}
            <p className="text-sm font-semibold text-gray-900">
              ₹{item.revenue.toLocaleString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
