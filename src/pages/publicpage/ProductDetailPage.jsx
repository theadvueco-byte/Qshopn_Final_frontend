import { useEffect, useMemo, useState } from "react"
import { useLocation, useNavigate, useParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, ChevronDown, Loader2, Lock, MapPin, ShieldCheck, ShoppingCart, Star, Truck, Zap } from "lucide-react"
import { AiOutlineCheckCircle, AiOutlineCloseCircle } from "react-icons/ai"
import toast from "react-hot-toast"
import api from "@/lib/axios"
import { queryKeys } from "@/lib/queryKeys"
import { getProductOfferDetails } from "@/lib/utils"
import useShopCode, { isSubdomainHost } from "@/lib/useShopCode"
import { readSavedCart } from "@/lib/cart"
import ShopLayout from "./ShopLayout"
import ProductImageGallery from "@/components/publicshop/ProductImageGallery"
import ProductGrid from "@/components/publicshop/ProductGrid"

const getProductImages = (product) => {
  if (!product) return ["/placeholder-image.jpg"]
  if (product.imageUrls?.length) return product.imageUrls.map((img) => `${img}`)
  if (product.imageUrl) return [`${product.imageUrl}`]
  if (product.image) return [`${product.image}`]
  return ["/placeholder-image.jpg"]
}

function extractDeliveryDays(deliveryDetails) {
  if (!deliveryDetails) return null
  const match = deliveryDetails.match(/\d+/g)
  if (!match) return null
  return Math.max(...match.map(Number))
}

function addWorkingDays(startDate, days) {
  const result = new Date(startDate)
  let addedDays = 0
  while (addedDays < days) {
    result.setDate(result.getDate() + 1)
    if (result.getDay() !== 0) addedDays++
  }
  return result
}

function formatDate(date) {
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  })
}

/** Amazon-style full-page product view (/product/:productId). */
export default function ProductDetailPage() {
  const { productId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const shopCode = useShopCode()

  // This page is drawn above ShopLayout, so the shop context is not available here: load the shop
  // directly (same query key as the layout, so it is shared from the cache)
  const { data: shop = null } = useQuery({
    queryKey: queryKeys.publicShop.shop(shopCode),
    enabled: Boolean(shopCode),
    queryFn: async () => {
      const res = await api.get(`/api/public/${shopCode}`)
      return res.data
    },
  })

  const cachedProduct =
    location.state?.product ??
    (shopCode
      ? queryClient
          .getQueryData(queryKeys.publicShop.products(shopCode))
          ?.find((p) => String(p.id) === String(productId))
      : null) ??
    null

  const [quantity, setQuantity] = useState(1)
  const [showAllReviews, setShowAllReviews] = useState(false)
  const [showFullDesc, setShowFullDesc] = useState(false)
  const [showAllHighlights, setShowAllHighlights] = useState(false)
  const [expandedReviews, setExpandedReviews] = useState({})
  const [newReview, setNewReview] = useState({
    customerName: "",
    rating: 5,
    comment: "",
  })

  const shopHomePath = isSubdomainHost() || !shopCode ? "/" : `/${shopCode}`

  const {
    data: fetchedProduct,
    isLoading: loadingProduct,
    isError: productError,
  } = useQuery({
    queryKey: [...queryKeys.publicShop.products(shopCode), String(productId)],
    enabled: !cachedProduct && Boolean(shopCode) && Boolean(productId),
    queryFn: async () => {
      const res = await api.get(`/api/public/${shopCode}/products`)
      const found = (res.data || []).find((p) => String(p.id) === String(productId))
      if (!found) throw new Error("Product not found")
      return found
    },
  })

  const product = cachedProduct ?? fetchedProduct ?? null

  useEffect(() => {
    if (productError) {
      toast.error("Product not found")
      navigate(shopHomePath, { replace: true })
    }
  }, [productError, navigate, shopHomePath])

  const { data: allProducts = [] } = useQuery({
    queryKey: queryKeys.publicShop.products(shopCode),
    enabled: Boolean(shopCode),
    queryFn: async () => {
      const res = await api.get(`/api/public/${shopCode}/products`)
      return res.data || []
    },
  })

  const similarProducts = useMemo(() => {
    if (!Array.isArray(allProducts) || allProducts.length === 0) return []
    const others = allProducts.filter((p) => String(p.id) !== String(product?.id))
    const sameCategory =
      product?.categoryId != null
        ? others.filter((p) => p.categoryId === product.categoryId)
        : []
    const remaining =
      product?.categoryId != null
        ? others.filter((p) => p.categoryId !== product.categoryId)
        : others
    return [...sameCategory, ...remaining].slice(0, 4)
  }, [allProducts, product?.id, product?.categoryId])

  const { data: reviews = [], isLoading: loadingReviews } = useQuery({
    queryKey: queryKeys.publicShop.reviews(product?.id),
    enabled: Boolean(product?.id),
    queryFn: async () => {
      const res = await api.get(`/reviews/${product.id}`)
      return res.data || []
    },
  })

  const reviewMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post(`/reviews/${product.id}`, payload)
      return res.data
    },
    onSuccess: (created) => {
      queryClient.setQueryData(queryKeys.publicShop.reviews(product.id), (old = []) => [
        created,
        ...old,
      ])
      setNewReview({ customerName: "", rating: 5, comment: "" })
      toast.success("Review submitted")
    },
    onError: (err) => {
      console.error("Failed to submit review", err)
    },
  })

  const submitting = reviewMutation.isPending

  const pushToCart = () => {
    if (!product || product.stock === 0) return false
    const key = `cart_${shopCode || "default"}`
    try {
      // One row per product with its quantity (not one copy per unit)
      const existing = readSavedCart(key)
      const index = existing.findIndex((item) => String(item.id) === String(product.id))
      if (index >= 0) {
        existing[index] = {
          ...existing[index],
          quantity: Number(existing[index].quantity || 1) + quantity,
        }
      } else {
        existing.push({ ...product, quantity })
      }
      localStorage.setItem(key, JSON.stringify(existing))
    } catch {
      // Ignore storage quota errors
    }
    return true
  }

  const handleAddToCart = () => {
    if (!pushToCart()) return
    toast.success(`Added ${quantity} item${quantity > 1 ? "s" : ""} to cart`)
    navigate(shopHomePath)
  }

  const handleBuyNow = () => {
    if (!pushToCart()) return
    const checkoutPath = isSubdomainHost() || !shopCode ? "/checkout" : `/${shopCode}/checkout`
    try {
      const existing = readSavedCart(`cart_${shopCode || "default"}`)
      navigate(checkoutPath, { state: { cartItems: existing, shopCode } })
    } catch {
      navigate(shopHomePath)
    }
  }

  const handleSubmitReview = (e) => {
    e.preventDefault()
    if (!newReview.customerName || !newReview.comment || submitting || !product?.id) return
    reviewMutation.mutate(newReview)
  }

  const toggleReview = (id) => {
    setExpandedReviews((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  if (loadingProduct || !product) {
    return (
      <ShopLayout>
        <div className="min-h-[70vh] flex items-center justify-center bg-white">
          <div className="flex items-center gap-3 text-gray-500">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="text-sm font-medium">Loading product...</span>
          </div>
        </div>
      </ShopLayout>
    )
  }

  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 4)
  const averageRating =
    reviews.length === 0
      ? 0
      : Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))

  const highlightsArray = product.highlights
    ? product.highlights
        .split(/[\n,•|]+/)
        .map((item) => item.trim())
        .filter(Boolean)
    : []

  const deliveryDays = extractDeliveryDays(product.deliveryDetails)
  const maxQty = Math.min(Math.max(product.stock || 1, 1), 10)

  return (
    <ShopLayout>
      <div className="min-h-screen bg-white">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-5 space-y-8">

          {/* BREADCRUMB BAR */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3 text-xs text-gray-500">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => navigate(shopHomePath)}
                className="inline-flex items-center gap-1.5 font-medium text-indigo-600 hover:underline shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to {shop?.shopName || "Shop"}
              </button>
              <span>›</span>
              <span className="truncate text-gray-700 font-medium">{product.name}</span>
            </div>
            {product.bestSeller && (
              <span className="rounded bg-orange-100 px-2 py-0.5 text-[11px] font-bold text-orange-700">
                #1 Best Seller
              </span>
            )}
          </div>

          {/* AMAZON 3-COLUMN PRODUCT HERO */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* COL 1: STICKY IMAGE GALLERY (5 cols) */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <ProductImageGallery
                images={getProductImages(product)}
                productName={product.name}
              />
            </div>

            {/* COL 2: PRODUCT INFO & SPECS (4 cols) */}
            <div className="lg:col-span-4 space-y-5">
              {/* Title + Rating */}
              <div className="space-y-2 border-b border-gray-200 pb-4">
                <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 leading-snug">
                  {product.name}
                </h1>

                {shop?.shopName && (
                  <p className="text-xs text-indigo-600 font-medium">
                    Visit the {shop.shopName} Store
                  </p>
                )}

                <div className="flex items-center gap-3 pt-1">
                  <div className="flex items-center gap-1 text-amber-500">
                    <span className="text-sm font-semibold text-gray-800 mr-1">
                      {averageRating || "New"}
                    </span>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-4 w-4 ${
                          s <= Math.round(averageRating)
                            ? "fill-amber-400 text-amber-400"
                            : "text-gray-300"
                        }`}
                      />
                    ))}
                  </div>
                  <a
                    href="#customer-reviews"
                    className="text-xs font-medium text-indigo-600 hover:underline"
                  >
                    {reviews.length} {reviews.length === 1 ? "rating" : "ratings"}
                  </a>
                </div>
              </div>

              {/* Price Block */}
              {(() => {
                const {
                  sellingPrice,
                  offerPercent,
                  hasDiscount,
                  displayMrp,
                  savings,
                } = getProductOfferDetails(product);
                return (
                  <div className="space-y-1.5 border-b border-gray-200 pb-4">
                    <div className="flex items-baseline gap-2.5">
                      {hasDiscount && (
                        <span className="text-2xl font-light text-red-600">
                          -{offerPercent}%
                        </span>
                      )}
                      <span className="text-3xl font-bold text-gray-900">
                        <span className="text-base align-top font-semibold mr-0.5">₹</span>
                        {sellingPrice.toLocaleString("en-IN")}
                      </span>
                    </div>

                    {hasDiscount && displayMrp > sellingPrice && (
                      <p className="text-xs text-gray-500 flex flex-wrap items-center gap-2">
                        <span>
                          M.R.P.:{" "}
                          <span className="line-through">
                            ₹{displayMrp.toLocaleString("en-IN")}
                          </span>
                        </span>
                        {savings > 0 && (
                          <span className="inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200/70 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            You save ₹{savings.toLocaleString("en-IN")}
                          </span>
                        )}
                      </p>
                    )}
                    <p className="text-xs text-gray-500">Inclusive of all taxes</p>
                  </div>
                );
              })()}

              {/* Trust / Payment Icons Strip */}
              <div className="grid grid-cols-4 gap-2 border-b border-gray-200 pb-4 text-center">
                {product.allowCod && (
                  <div className="flex flex-col items-center p-2 rounded-xl bg-gray-50">
                    <img
                      src="https://cdn-icons-png.flaticon.com/512/11902/11902029.png"
                      alt="COD"
                      className="h-7 w-7 object-contain"
                    />
                    <span className="text-[11px] font-medium text-indigo-700 mt-1 leading-tight">
                      Pay on Delivery
                    </span>
                  </div>
                )}
                {product.allowUpi && (
                  <div className="flex flex-col items-center p-2 rounded-xl bg-gray-50">
                    <img
                      src="https://cdn-icons-png.flaticon.com/512/5097/5097344.png"
                      alt="UPI"
                      className="h-7 w-7 object-contain"
                    />
                    <span className="text-[11px] font-medium text-indigo-700 mt-1 leading-tight">
                      UPI Accepted
                    </span>
                  </div>
                )}
                <div className="flex flex-col items-center p-2 rounded-xl bg-gray-50">
                  <img
                    src="https://cdn-icons-png.flaticon.com/512/4715/4715261.png"
                    alt="Secure"
                    className="h-7 w-7 object-contain"
                  />
                  <span className="text-[11px] font-medium text-indigo-700 mt-1 leading-tight">
                    Secure Pay
                  </span>
                </div>
                <div className="flex flex-col items-center p-2 rounded-xl bg-gray-50">
                  <img
                    src="https://cdn-icons-png.flaticon.com/512/18696/18696001.png"
                    alt="Trusted"
                    className="h-7 w-7 object-contain"
                  />
                  <span className="text-[11px] font-medium text-indigo-700 mt-1 leading-tight">
                    Verified Shop
                  </span>
                </div>
              </div>

              {/* About this item (Highlights) */}
              {highlightsArray.length > 0 && (
                <div className="space-y-2 border-b border-gray-200 pb-4">
                  <h2 className="text-sm font-bold text-gray-900">About this item</h2>
                  <ul className="space-y-1.5 pl-4 list-disc text-sm text-gray-700">
                    {highlightsArray
                      .slice(0, showAllHighlights ? highlightsArray.length : 5)
                      .map((point, index) => (
                        <li key={index} className="leading-relaxed">
                          {point}
                        </li>
                      ))}
                  </ul>
                  {highlightsArray.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAllHighlights(!showAllHighlights)}
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      {showAllHighlights ? "Show less" : "See more details"}
                    </button>
                  )}
                </div>
              )}

              {/* Product Specifications & Description */}
              <div className="space-y-3 text-sm">
                {product.warrantyInfo && (
                  <div className="flex justify-between gap-4 py-1.5 border-b border-gray-100">
                    <span className="text-gray-500 font-medium">Warranty</span>
                    <span className="text-gray-900 text-right">{product.warrantyInfo}</span>
                  </div>
                )}
                {product.deliveryDetails && (
                  <div className="flex justify-between gap-4 py-1.5 border-b border-gray-100">
                    <span className="text-gray-500 font-medium">Delivery Info</span>
                    <span className="text-gray-900 text-right">{product.deliveryDetails}</span>
                  </div>
                )}
                {product.description && (
                  <div className="pt-1">
                    <h3 className="text-sm font-bold text-gray-900 mb-1">Description</h3>
                    <p className={`text-sm text-gray-700 leading-relaxed ${!showFullDesc ? "line-clamp-4" : ""}`}>
                      {product.description}
                    </p>
                    {product.description.length > 160 && (
                      <button
                        type="button"
                        onClick={() => setShowFullDesc(!showFullDesc)}
                        className="mt-1 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        {showFullDesc ? "Read less" : "Read more"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* COL 3: AMAZON-STYLE STICKY BUY BOX (3 cols) */}
            <div className="lg:col-span-3 lg:sticky lg:top-24">
              <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm space-y-4">
                <div className="text-2xl font-bold text-gray-900">
                  <span className="text-sm align-top font-semibold mr-0.5">₹</span>
                  {Number(product.sellingPrice).toLocaleString("en-IN")}
                </div>

                {/* Delivery ETA */}
                <div className="space-y-1.5 text-xs text-gray-700">
                  <p className="flex items-start gap-2">
                    <Truck className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span>
                      {product.deliveryCharge > 0 ? (
                        <>Delivery ₹{product.deliveryCharge} </>
                      ) : (
                        <span className="font-semibold text-emerald-700">FREE delivery </span>
                      )}
                      {deliveryDays && (
                        <>
                          by{" "}
                          <strong className="text-gray-900">
                            {formatDate(addWorkingDays(new Date(), deliveryDays))}
                          </strong>
                        </>
                      )}
                    </span>
                  </p>
                  {shop?.city && (
                    <p className="flex items-center gap-2 text-gray-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>Dispatched from {shop.city}</span>
                    </p>
                  )}
                </div>

                {/* Stock Status */}
                <div className="pt-1">
                  {product.stock > 0 ? (
                    <p className="inline-flex items-center gap-1.5 text-base font-semibold text-emerald-700">
                      <AiOutlineCheckCircle className="h-4 w-4" />
                      In stock
                    </p>
                  ) : (
                    <p className="inline-flex items-center gap-1.5 text-base font-semibold text-red-600">
                      <AiOutlineCloseCircle className="h-4 w-4" />
                      Currently unavailable
                    </p>
                  )}
                  {product.stock > 0 && product.stock <= 5 && (
                    <p className="text-xs text-red-600 font-medium mt-0.5">
                      Only {product.stock} left in stock
                    </p>
                  )}
                </div>

                {/* Quantity Selector */}
                {product.stock > 0 && (
                  <div className="flex items-center gap-3">
                    <label htmlFor="qty-select" className="text-xs font-medium text-gray-700">
                      Quantity:
                    </label>
                    <select
                      id="qty-select"
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      className="rounded-lg border border-gray-300 bg-gray-50 px-3 py-1.5 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
                    >
                      {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* CTA Buttons */}
                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={product.stock === 0}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition ${
                      product.stock === 0
                        ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                        : "bg-yellow-400 hover:bg-yellow-500 text-gray-900 shadow-xs"
                    }`}
                  >
                    <ShoppingCart className="h-4 w-4" />
                    Add to Cart
                  </button>

                  <button
                    type="button"
                    onClick={handleBuyNow}
                    disabled={product.stock === 0}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition ${
                      product.stock === 0
                        ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                        : "bg-orange-500 hover:bg-orange-600 text-white shadow-xs"
                    }`}
                  >
                    <Zap className="h-4 w-4" />
                    Buy Now
                  </button>
                </div>

                {/* Metadata Footer */}
                <div className="border-t border-gray-100 pt-3 space-y-1.5 text-xs text-gray-500">
                  <div className="flex justify-between">
                    <span>Sold by</span>
                    <span className="font-medium text-gray-800">{shop?.shopName || "Verified Seller"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-500 pt-1">
                    <Lock className="h-3.5 w-3.5 text-gray-400" />
                    <span>Secure transaction</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Direct shop fulfillment</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* CUSTOMER REVIEWS SECTION (2-Column Amazon Split) */}
          <section id="customer-reviews" className="border-t border-gray-200 pt-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left: Rating Summary + Write Review */}
              <div className="lg:col-span-4 space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Customer reviews</h2>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-5 w-5 ${
                            s <= Math.round(averageRating)
                              ? "fill-amber-400 text-amber-400"
                              : "text-gray-300"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-base font-semibold text-gray-900">
                      {averageRating || 0} out of 5
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {reviews.length} global {reviews.length === 1 ? "rating" : "ratings"}
                  </p>
                </div>

                <form
                  onSubmit={handleSubmitReview}
                  className="rounded-2xl border border-gray-200 bg-gray-50 p-5 space-y-3"
                >
                  <h3 className="text-sm font-bold text-gray-900">Review this product</h3>
                  <input
                    type="text"
                    required
                    placeholder="Your name"
                    value={newReview.customerName}
                    onChange={(e) => setNewReview({ ...newReview, customerName: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
                  />
                  <select
                    value={newReview.rating}
                    onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} ★
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={3}
                    required
                    placeholder="What did you like or dislike?"
                    value={newReview.comment}
                    onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm resize-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-full border border-gray-300 bg-white py-2 text-xs font-semibold text-gray-900 hover:bg-gray-100 transition disabled:opacity-50"
                  >
                    {submitting ? "Submitting..." : "Write a customer review"}
                  </button>
                </form>
              </div>

              {/* Right: Top Reviews */}
              <div className="lg:col-span-8 space-y-4">
                <h3 className="text-base font-bold text-gray-900">Top reviews</h3>

                {loadingReviews && (
                  <p className="text-sm text-gray-400">Loading reviews...</p>
                )}

                {!loadingReviews && reviews.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500">
                    No customer reviews yet. Be the first to share your feedback!
                  </div>
                )}

                {!loadingReviews && reviews.length > 0 && (
                  <div className="space-y-4">
                    {visibleReviews.map((r) => {
                      const isExpanded = expandedReviews[r.id]
                      return (
                        <div key={r.id} className="border-b border-gray-100 pb-4 space-y-1.5">
                          <div className="flex items-center gap-2.5">
                            <div className="h-7 w-7 rounded-full bg-gray-200 text-gray-700 text-xs font-bold flex items-center justify-center">
                              {(r.customerName?.[0] || "C").toUpperCase()}
                            </div>
                            <span className="text-sm font-medium text-gray-900">
                              {r.customerName}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-amber-500">
                              {"★".repeat(r.rating)}
                            </span>
                            <span className="text-[11px] font-semibold text-orange-700">
                              Verified Customer
                            </span>
                          </div>

                          <p
                            onClick={() => toggleReview(r.id)}
                            className={`text-sm text-gray-700 leading-relaxed cursor-pointer ${
                              !isExpanded ? "line-clamp-3" : ""
                            }`}
                          >
                            {r.comment}
                          </p>
                        </div>
                      )
                    })}

                    {reviews.length > 4 && (
                      <button
                        type="button"
                        onClick={() => setShowAllReviews(!showAllReviews)}
                        className="text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        {showAllReviews ? "Show fewer reviews" : `See all ${reviews.length} reviews`}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* FAQs */}
          <section className="border-t border-gray-200 pt-8 space-y-3">
            <h2 className="text-lg font-bold text-gray-900">Looking for specific info?</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  q: "How do I buy this product?",
                  a: "Choose quantity in the Buy Box, click Add to Cart or Buy Now, and complete checkout with COD or UPI.",
                },
                {
                  q: "How can I track my order?",
                  a: "Visit Track Order from the header using your Order ID and registered email or phone number.",
                },
                {
                  q: "How long does delivery take?",
                  a: "Delivery usually takes 3–5 working days depending on your location.",
                },
              ].map((faq, idx) => (
                <details
                  key={idx}
                  className="group rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 open:bg-white transition text-sm"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-gray-900">
                    {faq.q}
                    <ChevronDown className="h-4 w-4 text-gray-400 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-2 text-gray-600 text-xs leading-relaxed">{faq.a}</p>
                </details>
              ))}
            </div>
          </section>

          {/* SIMILAR PRODUCTS */}
          {similarProducts.length > 0 && (
            <section className="border-t border-gray-200 pt-8 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                    Similar Products
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    More items from this shop you may like
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(shopHomePath)}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline shrink-0"
                >
                  View all products
                </button>
              </div>

              <ProductGrid
                products={similarProducts}
                loading={false}
                onSelect={(p) => {
                  const target = isSubdomainHost()
                    ? `/product/${p.id}`
                    : `/${shopCode}/product/${p.id}`
                  navigate(target, { state: { product: p, shopCode } })
                  window.scrollTo({ top: 0, behavior: "smooth" })
                }}
              />
            </section>
          )}

        </div>
      </div>
    </ShopLayout>
  )
}
