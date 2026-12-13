import {
  BanknoteIcon,
  CornerLeftUpIcon,
  CreditCardIcon,
  Minus,
  Package,
  Plus,
  Shield,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getProductOfferDetails } from "@/lib/utils";
import { isSubdomainHost } from "@/lib/useShopCode";
import { Button } from "../ui/button";

export default function CartPanel({
  cartItems = [],
  setCartItems,
  shopCode,
}) {
  const navigate = useNavigate();
  const [paymentMode, setPaymentMode] = useState("COD");
  const [open, setOpen] = useState(false);
  const basePath = isSubdomainHost() || !shopCode ? "" : `/${shopCode}`;

  useEffect(() => {
    const handleOpenCart = () => setOpen(true);
    window.addEventListener("qshopn:open-cart", handleOpenCart);
    return () => window.removeEventListener("qshopn:open-cart", handleOpenCart);
  }, []);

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

  const orderDeliveryCharge =
    subTotal >= 500
      ? 0
      : Math.max(...cartItems.map((i) => i.deliveryCharge || 0), 0);

  const total = subTotal + orderDeliveryCharge;

  const increaseQty = (id) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: (item.quantity || 1) + 1 }
          : item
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

  const handleProceed = () => {
    if (cartItems.length === 0) return;

    navigate(`${basePath}/checkout?paymentMode=${paymentMode}`, {
      state: {
        cartItems,
        paymentMode,
        subTotal,
        deliveryCharge: orderDeliveryCharge,
        total,
        shopCode,
      },
    });
  };

  const codAllowed = cartItems.every((item) => item.allowCod);
  const upiAllowed = cartItems.every((item) => item.allowUpi);

  useEffect(() => {
    if (cartItems.length === 0) return;

    // Keep the customer's choice while it is still allowed; change it only when it no longer is
    setPaymentMode((current) => {
      if (current === "COD" && codAllowed) return current;
      if (current === "UPI" && upiAllowed) return current;
      if (codAllowed) return "COD";
      if (upiAllowed) return "UPI";
      return "";
    });
  }, [cartItems, codAllowed, upiAllowed]);

  const itemCountLabel = `${totalUnits} ${totalUnits === 1 ? "item" : "items"}`;

  return (
    <>
      {/* TABLET FLOATING CART BUTTON */}
      <div className="hidden md:flex lg:hidden fixed top-24 right-3 transform -translate-y-1/2 z-50">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="relative bg-white border border-gray-200 shadow-lg p-3 mb-4 rounded-full flex items-center justify-center transition-transform duration-300"
          aria-label="Toggle cart"
        >
          {open ? (
            <X size={22} className="text-gray-700" />
          ) : (
            <ShoppingCart size={22} className="text-gray-700" />
          )}

          {totalUnits > 0 && (
            <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-bold text-white bg-blue-600 rounded-full shadow">
              {totalUnits}
            </span>
          )}
        </button>
      </div>

      {/* CART DRAWER / SIDEBAR */}
      <div
        className={`
          fixed bottom-0 left-0 right-0
          z-30 bg-white border border-gray-200/90 shadow-xl
          rounded-t-3xl
          transition-transform duration-300 ease-in-out
          ${
            open
              ? "translate-y-0 md:translate-x-0"
              : "translate-y-[calc(100%-72px)] md:translate-x-full md:translate-y-0"
          }
          h-[75vh]
          md:top-16 md:bottom-auto md:right-0 md:left-auto
          md:w-[390px] md:h-[calc(100vh-64px)]
          md:rounded-l-2xl md:rounded-tr-none
          lg:static lg:translate-x-0 lg:translate-y-0 lg:h-auto lg:max-h-[calc(100vh-110px)] lg:sticky lg:top-24 lg:w-auto lg:rounded-2xl lg:shadow-xs
          flex flex-col overflow-hidden
        `}
      >
        {/* MOBILE HANDLE */}
        <div
          className="block md:hidden sticky top-0 z-10 bg-white px-4 py-3 border-b border-gray-200 rounded-t-3xl cursor-pointer"
          onClick={() => setOpen((prev) => !prev)}
        >
          <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-gray-300" />
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <ShoppingCart className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">Your Cart</p>
                <p className="text-xs text-gray-500">
                  {itemCountLabel} • ₹{total.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-blue-600 px-2.5 py-1 rounded-lg bg-blue-50">
              {open ? "Close" : "View Cart"}
            </span>
          </div>
        </div>

        {/* DESKTOP / TABLET HEADER */}
        <div className="hidden md:flex items-center justify-between gap-3 px-4 py-3.5 border-b border-gray-100 bg-gray-50/70">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-2xs">
              <ShoppingCart className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">Your Cart</h3>
              <p className="text-xs text-gray-500">{itemCountLabel}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {totalSavings > 0 && (
              <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                Save ₹{totalSavings.toLocaleString("en-IN")}
              </span>
            )}
            <button
              type="button"
              onClick={() => navigate(`${basePath}/cart`)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline whitespace-nowrap"
            >
              View Cart
            </button>
          </div>
        </div>

        {cartItems.length === 0 ? (
          <div className="flex-1 overflow-y-auto flex flex-col justify-center items-center text-center p-4 text-sm text-gray-600 min-h-0">
            <div className="w-full my-auto flex flex-col items-center space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto shrink-0">
                <ShoppingCart className="h-6 w-6 text-gray-400" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Your cart is empty</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Add products to get started
                </p>
              </div>

              {/* INSTRUCTIONS */}
              <div className="w-full border hidden md:block border-gray-200 rounded-2xl p-4 text-left bg-gray-50/50">
                <p className="font-semibold text-gray-800 text-xs uppercase tracking-wider mb-3.5">
                  Order Flow
                </p>

                <div className="relative space-y-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex-shrink-0 w-6 h-6 rounded-lg bg-gray-900 text-white text-xs font-bold flex items-center justify-center">
                      1
                    </span>
                    <p className="text-xs text-gray-700">
                      Add products & choose quantity
                    </p>
                  </div>

                  <div className="ml-5 space-y-2 border-l-2 border-gray-200 pl-4">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2 py-0.5 rounded-full bg-gray-800 text-white text-[10px] font-semibold">
                        COD
                      </span>
                      <p className="text-xs text-gray-600">
                        Order confirmed instantly
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <span className="flex-shrink-0 w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                      <CornerLeftUpIcon className="h-3 w-3" />
                    </span>
                    <p className="text-xs text-gray-700">
                      Track order in <strong>Orders</strong> section
                    </p>
                  </div>
                </div>
              </div>

              <div className="w-full flex flex-wrap items-center justify-center gap-2 pt-1 text-xs text-gray-500">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 whitespace-nowrap text-[11px] font-medium">
                  <Shield className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                  Secure Checkout
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 whitespace-nowrap text-[11px] font-medium">
                  <Truck className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                  Fast Delivery
                </span>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* CART ITEMS */}
            <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5">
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
                const imgSrc = Array.isArray(item.imageUrls) ? item.imageUrls[0] : null;

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-gray-200/80 bg-white p-3 shadow-2xs hover:border-blue-200 transition-colors space-y-2.5"
                  >
                    <div className="flex items-start gap-3">
                      {/* Thumbnail */}
                      <div className="flex-shrink-0 w-16 h-16 rounded-xl border border-gray-100 bg-gray-50 p-1 flex items-center justify-center overflow-hidden">
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt=""
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Package className="h-6 w-6 text-gray-300" />
                        )}
                      </div>

                      {/* Item Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-gray-900 line-clamp-1">
                            {item.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="p-1 -mr-1 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                            aria-label={`Remove ${item.name}`}
                            title="Remove item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Unit & Total Price */}
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mt-1">
                          <span className="text-sm font-extrabold text-gray-900">
                            ₹{lineTotal.toLocaleString("en-IN")}
                          </span>
                          {hasDiscount && displayMrp > sellingPrice && (
                            <span className="text-[11px] text-gray-400 line-through">
                              ₹{(displayMrp * qty).toLocaleString("en-IN")}
                            </span>
                          )}
                          {hasDiscount && (
                            <span className="text-[11px] font-semibold text-orange-600">
                              {offerPercent}% OFF
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <span className="text-[11px] text-gray-500">
                            ₹{sellingPrice.toLocaleString("en-IN")} each
                          </span>
                          {lineSavings > 0 && (
                            <span className="inline-flex items-center rounded bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                              Save ₹{lineSavings.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quantity Stepper & Payment Tags */}
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                      <div className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50/70 p-0.5">
                        <button
                          type="button"
                          onClick={() => decreaseQty(item.id)}
                          className="w-7 h-7 rounded-md bg-white border border-gray-200/70 flex items-center justify-center text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-bold text-gray-900 min-w-[28px] text-center">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => increaseQty(item.id)}
                          className="w-7 h-7 rounded-md bg-white border border-gray-200/70 flex items-center justify-center text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        {item.allowCod && (
                          <span className="px-1.5 py-0.5 rounded bg-gray-100 text-[10px] font-medium text-gray-600">
                            COD
                          </span>
                        )}
                        {item.allowUpi && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[10px] font-medium text-blue-700">
                            UPI
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* SUMMARY & PAYMENT */}
            <div className="border-t border-gray-200 px-4 py-3.5 space-y-3 bg-gray-50/60">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal ({itemCountLabel})</span>
                  <span className="font-medium text-gray-900">
                    ₹{subTotal.toLocaleString("en-IN")}
                  </span>
                </div>

                {totalSavings > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Total Discount</span>
                    <span className="font-semibold">
                      -₹{totalSavings.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-gray-600">
                  <span>Delivery</span>
                  {orderDeliveryCharge === 0 ? (
                    <span className="font-semibold text-emerald-600">FREE</span>
                  ) : (
                    <span className="font-medium text-gray-900">
                      ₹{orderDeliveryCharge.toLocaleString("en-IN")}
                    </span>
                  )}
                </div>

                <div className="flex justify-between items-baseline text-sm font-bold text-gray-900 border-t border-gray-200 pt-2 mt-1">
                  <span>Order Total</span>
                  <span className="text-base">
                    ₹{total.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {/* Payment Mode */}
              <div className="flex gap-2">
                {["COD", "UPI"].map((mode) => {
                  const isDisabled =
                    (mode === "COD" && !codAllowed) ||
                    (mode === "UPI" && !upiAllowed);
                  const isActive = paymentMode === mode;

                  return (
                    <button
                      type="button"
                      key={mode}
                      disabled={isDisabled}
                      onClick={() => !isDisabled && setPaymentMode(mode)}
                      className={`flex-1 py-2 rounded-xl border text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                        isActive
                          ? "bg-gray-900 text-white border-gray-900 shadow-xs"
                          : isDisabled
                            ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                            : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      {mode === "COD" ? (
                        <BanknoteIcon className="h-3.5 w-3.5" />
                      ) : (
                        <CreditCardIcon className="h-3.5 w-3.5" />
                      )}
                      {mode}
                    </button>
                  );
                })}
              </div>

              {/* PROCEED BUTTON */}
              <Button
                onClick={handleProceed}
                className="w-full h-11 rounded-xl font-semibold text-sm bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
              >
                Proceed to Checkout • ₹{total.toLocaleString("en-IN")}
              </Button>

              <p className="text-[11px] text-gray-500 text-center flex items-center justify-center gap-1">
                <Shield className="h-3 w-3 text-gray-400" />
                Secure checkout • Trusted payments
              </p>
            </div>
          </>
        )}
      </div>
    </>
  );
}
