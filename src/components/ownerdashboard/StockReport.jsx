import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { AlertTriangle, PackageX } from "lucide-react"
import useOwnerDashboardT from "../TranslateOwner/useOwnerDashboardT"

export default function StockReport({ data }) {
  const T = useOwnerDashboardT()
  const [open, setOpen] = useState(false)
  const [viewType, setViewType] = useState("LOW")

  if (!data) return null

  const isLow = viewType === "LOW"
  // The server may leave a list out: treat it as empty
  const products =
    (isLow ? data.lowStockProducts : data.outOfStockProducts) || []

  const product = [
    ...(data.lowStockProducts || []).map(p => ({ ...p, type: "LOW" })),
    ...(data.outOfStockProducts || []).map(p => ({ ...p, type: "OUT" }))
  ].slice(0, 2) // Show top 6 products in the summary

  return (
    <>
      {/* Card */}
      <div
        className="rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white
                   p-6 shadow-lg border border-gray-100
                   transition-all "
      >
        {/* Header */}
        <div className="mb-5">
          <h3 className="font-semibold text-gray-900 uppercase tracking-wide text-sm">
            {T.warehouseStock}
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {T.inventoryAlerts}
          </p>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-1 gap-4 text-sm">
          {/* Low Stock */}
          <div className="rounded-2xl bg-orange-50 p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-orange-600" />
                <p className="text-orange-700 font-semibold">
                  {T.lowStock}
                </p>
              </div>

              <span className="text-2xl sm:text-3xl font-bold text-orange-800">
                {data.lowStockCount}
              </span>
            </div>

           

            <Button
              size="sm"
              variant="outline"
              className="mt-3"
              onClick={() => {
                setViewType("LOW")
                setOpen(true)
              }}
            >
              {T.viewProducts}
            </Button>
          </div>

          {/* Out of Stock */}
          <div className="rounded-2xl bg-red-50 p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PackageX className="h-4 w-4 text-red-600" />
                <p className="text-orange-700 font-semibold">
                  {T.outOfStock}
                </p>
              </div>

              <span className="text-2xl sm:text-3xl font-bold text-orange-800">
                {data.outOfStockCount}
              </span>
            </div>
            

            <Button
              size="sm"
              variant="outline"
              className="mt-3"
              onClick={() => {
                setViewType("OUT")
                setOpen(true)
              }}
            >
              {T.viewProducts}
            </Button>
          </div>
          {product.map((p, i) => (
            <div
              key={i}
              className="flex justify-between items-center
                     rounded-2xl border border-gray-100
                     p-4 hover:bg-gray-50 transition"
            >
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {p.productName}
                </p>
                <p className="text-xs text-gray-500">
                  ₹{p.sellingPrice} · Stock: {p.stock}
                </p>
              </div>

              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full
              ${p.type === "LOW"
                    ? "bg-orange-100 text-orange-700"
                    : "bg-red-100 text-red-700"
                  }`}
              >
                {p.type === "LOW" ? T.lowStock : T.outOfStock}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {isLow ? (
                <>
                  <AlertTriangle className="h-4 w-4 text-orange-600" />
                  {T.lowStockProducts}
                </>
              ) : (
                <>
                  <PackageX className="h-4 w-4 text-red-600" />
                  {T.outOfStockProducts}
                </>
              )}
            </DialogTitle>
          </DialogHeader>

          {products.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              {T.noProductsFound}
            </p>
          ) : (
            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {products.map((p, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center
                             rounded-2xl border border-gray-100
                             p-4 hover:bg-gray-50 transition"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      {p.productName}
                    </p>
                    <p className="text-xs text-gray-500">
                      ₹{p.sellingPrice} · Stock: {p.stock}
                    </p>
                  </div>

                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-full
                      ${isLow
                        ? "bg-orange-100 text-orange-700"
                        : "bg-red-100 text-red-700"
                      }`}
                  >
                    {isLow ? T.lowStock : T.outOfStock}
                  </span>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
