import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Flame,
  Lock,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import api from "@/lib/axios";
import { queryKeys } from "@/lib/queryKeys";
import { cn, getProductOfferDetails } from "@/lib/utils";
import useShopCode, { isSubdomainHost } from "@/lib/useShopCode";
import { readSavedCart } from "@/lib/cart";
import ShopLayout from "./ShopLayout";

export default function CartPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const shopCode = useShopCode();

  const shopHomePath = isSubdomainHost() || !shopCode ? "/" : `/${shopCode}`;
  const basePath = isSubdomainHost() || !shopCode ? "" : `/${shopCode}`;
  const cartStorageKey = `cart_${shopCode || "default"}`;

  const [cartItems, setCartItems] = useState(() => readSavedCart(cartStorageKey));

  useEffect(() => {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(cartItems));
    } catch {
      // ignore storage errors
    }
  }, [cartItems, cartStorageKey]);

  const shop = shopCode
    ? queryClient.getQueryData(queryKeys.publicShop.shop(shopCode))
    : null;

  const { data: allProducts = [] } = useQuery({
    queryKey: queryKeys.publicShop.products(shopCode),
    enabled: Boolean(shopCode),
    queryFn: async () => {
      const res = await api.get(`/api/public/${shopCode}/products`);
      return res.data || [];
    },
  });

  const recommendedProducts = useMemo(() => {
    if (!Array.isArray(allProducts) || allProducts.length === 0) return [];
    const cartIds = new Set(cartItems.map((i) => String(i.id)));
    const cartCategories = new Set(
      cartItems.map((i) => i.categoryId).filter((c) => c != null)
    );
    const available = allProducts.filter(
      (p) => !cartIds.has(String(p.id)) && p.inStock !== false
    );
    const sameCategory = available.filter(
      (p) => p.categoryId != null && cartCategories.has(p.categoryId)
    );
    const others = available.filter(
      (p) => p.categoryId == null || !cartCategories.has(p.categoryId)
    );
    return [...sameCategory, ...others].slice(0, 4);
  }, [allProducts, cartItems]);

  const addToCart = (product) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: (item.quantity || 1) + 1 }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    toast.success(`${product.name} added to cart`);
  };

  const codAllowed =
    cartItems.length === 0 || cartItems.every((item) => item.allowCod);
  const upiAllowed =
    cartItems.length === 0 || cartItems.every((item) => item.allowUpi);

  const [paymentMode, setPaymentMode] = useState(() => {
    if (codAllowed) return "COD";
    if (upiAllowed) return "UPI";
    return "";
  });

  useEffect(() => {
    if (cartItems.length === 0) return;
    if (codAllowed && paymentMode !== "UPI") {
      setPaymentMode("COD");
    } else if (!codAllowed && upiAllowed) {
      setPaymentMode("UPI");
    } else if (!codAllowed && !upiAllowed) {
      setPaymentMode("");
    }
  }, [cartItems, codAllowed, upiAllowed, paymentMode]);

  const totalUnits = cartItems.reduce(
    (sum, item) => sum + Number(item.quantity || 1),
    0
  );

  const subTotal = cartItems.reduce(
    (sum, item) => sum + Number(item.sellingPrice) * Number(item.quantity || 1),
    0
  );

  const totalSavings = cartItems.reduce((sum, item) => {
    const { savings } = getProductOfferDetails(item);
    return sum + savings * Number(item.quantity || 1);
  }, 0);

  const deliveryCharge =
    subTotal >= 500
      ? 0
      : Math.max(...cartItems.map((i) => i.deliveryCharge || 0), 0);

  const total = subTotal + deliveryCharge;

  const increaseQty = (id) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity: (item.quantity || 1) + 1 } : item
      )
    );
  };

  const decreaseQty = (id) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.id === id
            ? { ...item, quantity: (item.quantity || 1) - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (id) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) return;
    // No payment method is allowed for every item in the cart: do not go on
    if (!paymentMode) {
      toast.error("These items have no payment method in common. Remove one to continue.");
      return;
    }
    navigate(`${basePath}/checkout?paymentMode=${paymentMode}`, {
      state: {
        cartItems,
        paymentMode,
        subTotal,
        deliveryCharge,
        total,
        shopCode,
      },
    });
  };

  return (
    <ShopLayout>
      <div className="bg-gray-50 min-h-[85vh] py-6 sm:py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
          {/* STANDARD HEADER & BREADCRUMB */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-gray-200">
            <div>
              <button
                type="button"
                onClick={() => navigate(shopHomePath)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-900 transition mb-1"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Continue Shopping
              </button>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                My Cart
              </h1>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="font-semibold text-blue-600">1. Cart</span>
              <span>/</span>
              <span>2. Checkout</span>
              <span>/</span>
              <span>3. Confirmation</span>
            </div>
          </div>

          {cartItems.length === 0 ? (
            <div className="rounded-lg border border-gray-200 bg-white p-10 text-center max-w-md mx-auto">
              <ShoppingBag className="h-8 w-8 text-gray-400 mx-auto mb-3" />
              <h2 className="text-base font-semibold text-gray-900">
                Your cart is empty
              </h2>
              <p className="text-xs text-gray-500 mt-1 mb-5">
                Looks like you haven&apos;t added any products to your cart yet.
              </p>
              <button
                type="button"
                onClick={() => navigate(shopHomePath)}
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition"
              >
                Browse Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT: CART ITEMS LIST */}
              <section className="lg:col-span-7 rounded-lg border border-gray-200 bg-white overflow-hidden">
                <div className="px-5 py-3.5 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-900">
                    Shopping Cart ({totalUnits}{" "}
                    {totalUnits === 1 ? "item" : "items"})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCartItems([])}
                    className="text-xs font-medium text-rose-600 hover:text-rose-700 hover:underline"
                  >
                    Clear cart
                  </button>
                </div>

                <div className="divide-y divide-gray-100 px-5">
                  {cartItems.map((item) => {
                    const qty = Number(item.quantity || 1);
                    const {
                      sellingPrice,
                      offerPercent,
                      hasDiscount,
                      displayMrp,
                      savings,
                    } = getProductOfferDetails(item);
                    const lineTotal = sellingPrice * qty;
                    const lineSavings = savings * qty;
                    const imgSrc = Array.isArray(item.imageUrls)
                      ? item.imageUrls[0]
                      : null;

                    return (
                      <div
                        key={item.id}
                        className="py-4 flex items-start gap-4"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`${basePath}/product/${item.id}`, {
                              state: { product: item, shopCode },
                            })
                          }
                          className="flex-shrink-0 w-20 h-20 rounded-md border border-gray-200 bg-gray-50 p-1 flex items-center justify-center overflow-hidden hover:border-blue-300 transition"
                        >
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt=""
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Package className="w-6 h-6 text-gray-300" />
                          )}
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`${basePath}/product/${item.id}`, {
                                  state: { product: item, shopCode },
                                })
                              }
                              className="text-sm font-semibold text-gray-900 hover:text-blue-600 text-left line-clamp-1"
                            >
                              {item.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="p-1 rounded text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0"
                              aria-label={`Remove ${item.name}`}
                              title="Remove"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mt-1">
                            <span className="text-base font-bold text-gray-900">
                              ₹{lineTotal.toLocaleString("en-IN")}
                            </span>
                            {hasDiscount && displayMrp > sellingPrice && (
                              <span className="text-xs text-gray-400 line-through">
                                ₹{(displayMrp * qty).toLocaleString("en-IN")}
                              </span>
                            )}
                            {hasDiscount && (
                              <span className="text-xs font-semibold text-orange-600">
                                {offerPercent}% OFF
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-gray-500">
                            <span>
                              ₹{sellingPrice.toLocaleString("en-IN")} each
                            </span>
                            {lineSavings > 0 && (
                              <span className="text-emerald-700 font-medium">
                                • You save ₹{lineSavings.toLocaleString("en-IN")}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-3 mt-3">
                            <div className="inline-flex items-center rounded-md border border-gray-300 bg-white">
                              <button
                                type="button"
                                onClick={() => decreaseQty(item.id)}
                                className="px-2.5 py-1 text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="px-3 py-1 text-xs font-semibold text-gray-900 border-x border-gray-200">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => increaseQty(item.id)}
                                className="px-2.5 py-1 text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition"
                                aria-label="Increase quantity"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {item.allowCod && (
                                <span className="px-2 py-0.5 rounded border border-gray-200 bg-gray-50 text-[10px] font-medium text-gray-600">
                                  COD
                                </span>
                              )}
                              {item.allowUpi && (
                                <span className="px-2 py-0.5 rounded border border-blue-100 bg-blue-50 text-[10px] font-medium text-blue-700">
                                  UPI
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* RIGHT: ORDER SUMMARY */}
              <aside className="lg:col-span-5 lg:sticky lg:top-24">
                <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-900">
                      Order Summary
                    </h3>
                    <span className="text-xs text-gray-500">
                      {totalUnits} {totalUnits === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <div className="px-5 py-4 space-y-2 text-xs">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal</span>
                      <span className="font-medium text-gray-900">
                        ₹{subTotal.toLocaleString("en-IN")}
                      </span>
                    </div>

                    {totalSavings > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Discount</span>
                        <span className="font-medium">
                          -₹{totalSavings.toLocaleString("en-IN")}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between text-gray-600">
                      <span>Delivery</span>
                      {deliveryCharge === 0 ? (
                        <span className="font-medium text-emerald-700">FREE</span>
                      ) : (
                        <span className="font-medium text-gray-900">
                          ₹{deliveryCharge.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <div className="flex justify-between items-baseline border-t border-gray-200 pt-2.5 mt-1">
                      <span className="text-sm font-bold text-gray-900">
                        Estimated Total
                      </span>
                      <span className="text-lg font-bold text-gray-900">
                        ₹{total.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  {/* PAYMENT MODE */}
                  <div className="px-5 pb-4 space-y-2">
                    <p className="text-xs font-medium text-gray-700">
                      Payment Preference
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {["COD", "UPI"].map((mode) => {
                        const isDisabled =
                          (mode === "COD" && !codAllowed) ||
                          (mode === "UPI" && !upiAllowed);
                        const isActive = paymentMode === mode;

                        return (
                          <button
                            key={mode}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => !isDisabled && setPaymentMode(mode)}
                            className={cn(
                              "py-2 rounded-md border text-xs font-semibold transition",
                              isActive
                                ? "border-blue-600 bg-blue-50/50 text-blue-700"
                                : isDisabled
                                  ? "border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed"
                                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                            )}
                          >
                            {mode === "COD" ? "Cash on Delivery" : "UPI Payment"}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-5 pt-0 space-y-3">
                    {!paymentMode && (
                      <p className="text-xs text-rose-600">
                        These items have no payment method in common (some are
                        UPI only, some are Cash on Delivery only). Remove one to
                        continue.
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={handleCheckout}
                      disabled={!paymentMode}
                      className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 text-white py-3 text-sm font-semibold transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Lock className="w-4 h-4" />
                      <span>
                        Proceed to Checkout • ₹{total.toLocaleString("en-IN")}
                      </span>
                    </button>

                    <div className="space-y-1.5 text-xs text-gray-600 pt-1">
                      <div className="flex justify-between gap-2">
                        <span className="text-gray-500">Ships from</span>
                        <span className="font-medium text-gray-900 text-right truncate">
                          {shop?.shopName || "AdvueQshop"}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-gray-500">Sold by</span>
                        <button
                          type="button"
                          onClick={() => navigate(shopHomePath)}
                          className="font-medium text-blue-600 hover:underline text-right truncate"
                        >
                          {shop?.shopName || "Verified Seller"}
                        </button>
                      </div>
                      <div className="flex justify-between gap-2 pt-1.5 border-t border-gray-100 text-[11px] text-gray-400">
                        <span>Powered by</span>
                        <span className="font-semibold text-gray-600">
                          AdvueQshop
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          )}

          {/* SIMILAR / RECOMMENDED PRODUCTS TO BUY MORE */}
          {recommendedProducts.length > 0 && (
            <section className="pt-4 border-t border-gray-200 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-gray-900">
                    You May Also Like
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Add more popular items from this shop to your order
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(shopHomePath)}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline shrink-0"
                >
                  Browse all
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                {recommendedProducts.map((p) => {
                  const {
                    sellingPrice,
                    offerPercent,
                    hasDiscount,
                    displayMrp,
                    savings,
                  } = getProductOfferDetails(p);
                  const imgSrc = Array.isArray(p.imageUrls) ? p.imageUrls[0] : null;

                  return (
                    <div
                      key={p.id}
                      className="group flex flex-col rounded-xl border border-gray-200 bg-white overflow-hidden hover:border-blue-200 hover:shadow-md transition-all"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`${basePath}/product/${p.id}`, {
                            state: { product: p, shopCode },
                          })
                        }
                        className="relative aspect-square bg-gray-50 p-3 flex items-center justify-center border-b border-gray-100 overflow-hidden"
                      >
                        {hasDiscount && (
                          <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                            <Flame className="h-2.5 w-2.5" />
                            {offerPercent}% OFF
                          </span>
                        )}
                        {p.bestSeller && (
                          <span className="absolute top-2 right-2 z-10 inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            <Sparkles className="h-2.5 w-2.5 text-amber-500" />
                            Best Seller
                          </span>
                        )}

                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt=""
                            className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <Package className="h-10 w-10 text-gray-300" />
                        )}
                      </button>

                      <div className="flex-1 flex flex-col justify-between p-3 gap-2.5">
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`${basePath}/product/${p.id}`, {
                                state: { product: p, shopCode },
                              })
                            }
                            className="text-xs sm:text-sm font-semibold text-gray-900 hover:text-blue-600 text-left line-clamp-1 w-full"
                          >
                            {p.name}
                          </button>

                          <div className="flex flex-wrap items-baseline gap-x-1.5 mt-1">
                            <span className="text-sm sm:text-base font-bold text-gray-900">
                              ₹{sellingPrice.toLocaleString("en-IN")}
                            </span>
                            {hasDiscount && displayMrp > sellingPrice && (
                              <span className="text-[11px] text-gray-400 line-through">
                                ₹{displayMrp.toLocaleString("en-IN")}
                              </span>
                            )}
                          </div>

                          {savings > 0 && (
                            <span className="inline-block mt-1 rounded bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                              Save ₹{savings.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => addToCart(p)}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-600 bg-blue-50/50 hover:bg-blue-600 text-blue-700 hover:text-white py-1.5 text-xs font-semibold transition"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add to Cart
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </ShopLayout>
  );
}

