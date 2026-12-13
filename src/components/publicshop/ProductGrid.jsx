import { ArrowRight, CheckCircle2, Flame, Package, Sparkles } from "lucide-react";
import { getProductOfferDetails } from "@/lib/utils";
import { useShop } from "./ShopContext";

export default function ProductGrid({ products = [], loading = false, onSelect }) {
  const { search } = useShop();

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-8 sm:px-4 md:px-0">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-gray-200/70 shadow-xs overflow-hidden animate-pulse"
          >
            <div className="aspect-square bg-gray-200/70" />
            <div className="p-4 space-y-2.5">
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-5 bg-gray-200 rounded w-1/3" />
              <div className="h-3 bg-gray-100 rounded w-full" />
              <div className="h-8 bg-gray-100 rounded-xl w-full mt-2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-8 sm:mb-8 sm:px-4 md:px-0">
      {filteredProducts.map((p) => {
        const {
          sellingPrice: selling,
          offerPercent: effectiveOfferPercent,
          hasDiscount,
          displayMrp,
          savings,
        } = getProductOfferDetails(p);
        const isOutOfStock = p.inStock === false;

        return (
          <div
            key={p.id}
            onClick={() => onSelect(p)}
            className="group relative flex flex-col bg-white rounded-2xl border border-gray-200/80 shadow-xs hover:shadow-xl hover:border-blue-200 hover:-translate-y-1 transition-all duration-300 overflow-hidden cursor-pointer"
          >
            {/* IMAGE STAGE */}
            <div className="relative aspect-square flex items-center justify-center p-4 bg-gradient-to-b from-gray-50/90 to-white border-b border-gray-100 overflow-hidden">
              {/* Top-Left: High-Contrast Discount Anchor */}
              {hasDiscount && (
                <div className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-2.5 py-1 text-[10px] sm:text-[11px] font-bold text-white shadow-xs">
                  <Flame className="h-3 w-3 shrink-0" />
                  <span>{effectiveOfferPercent}% OFF</span>
                </div>
              )}

              {/* Top-Right: Social Proof & Stock Status */}
              <div className="absolute top-2.5 right-2.5 flex flex-col items-end gap-1.5 z-10">
                {p.bestSeller && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50/95 border border-amber-200/90 backdrop-blur-xs px-2.5 py-1 text-[10px] font-semibold text-amber-800 shadow-2xs">
                    <Sparkles className="h-3 w-3 text-amber-500" />
                    Best Seller
                  </span>
                )}
                {isOutOfStock && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50/95 border border-rose-200 backdrop-blur-xs px-2.5 py-1 text-[10px] font-semibold text-rose-700 shadow-2xs">
                    <Package className="h-3 w-3" />
                    Out of Stock
                  </span>
                )}
              </div>

              {/* Product Image */}
              {p.imageUrls && p.imageUrls.length > 0 ? (
                <img
                  src={p.imageUrls[0]}
                  alt={p.name}
                  className={`max-h-full max-w-full object-contain transition-transform duration-500 group-hover:scale-105 ${
                    isOutOfStock ? "opacity-60 grayscale-[35%]" : ""
                  }`}
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-muted-foreground">
                  <Package className="h-12 w-12 mb-2 opacity-40" />
                  <span className="text-xs">No image</span>
                </div>
              )}
            </div>

            {/* CONTENT */}
            <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4 gap-2.5">
              <div className="space-y-1.5">
                {/* Product Name */}
                <h3 className="text-sm font-semibold text-gray-900 line-clamp-1 group-hover:text-blue-700 transition-colors">
                  {p.name}
                </h3>

                {/* Price Anchoring + Exact Savings */}
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-base sm:text-lg font-extrabold text-gray-900 tracking-tight">
                    ₹{p.sellingPrice}
                  </span>

                  {hasDiscount && displayMrp > selling && (
                    <span className="text-[11px] sm:text-xs text-gray-400">
                      M.R.P <span className="line-through">₹{displayMrp}</span>
                    </span>
                  )}
                </div>

                {savings > 0 && (
                  <div>
                    <span className="inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-emerald-700">
                      Save ₹{savings}
                    </span>
                  </div>
                )}

                {p.description && (
                  <p
                    title={p.description}
                    className="text-xs text-gray-500 line-clamp-2 leading-relaxed"
                  >
                    {p.description}
                  </p>
                )}
              </div>

              {/* Trust & Action Footer */}
              <div className="pt-2.5 mt-auto border-t border-gray-100 flex items-center justify-between gap-2">
                {isOutOfStock ? (
                  <span className="text-[11px] font-medium text-rose-600">
                    Unavailable
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    In Stock
                  </span>
                )}

                <span className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-800 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 transition-colors">
                  <span>View</span>
                  <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </div>
        );
      })}

      {filteredProducts.length === 0 ? (
        <div className="col-span-full text-center py-12 text-gray-500">
          No products found or products are out of stock. Please check back later.
        </div>
      ) : (
        ""
      )}
    </div>
  );
}
