import { useEffect, useState } from "react"
import api from "@/lib/axios"
import ProductImageGallery from "./ProductImageGallery"
import { AiOutlineCheckCircle, AiOutlineCloseCircle, AiOutlineDeliveredProcedure } from "react-icons/ai";
import { ChevronDown, Truck, X } from "lucide-react";


export default function ProductModal({ product, onClose, onAddToCart }) {

  const [reviews, setReviews] = useState([])
  const [loadingReviews, setLoadingReviews] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showAllReviews, setShowAllReviews] = useState(false)
  const [showFullDesc, setShowFullDesc] = useState(false)
  const [showAllHighlights, setShowAllHighlights] = useState(false)
  const [expandedReviews, setExpandedReviews] = useState({})



  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 2)

  const [newReview, setNewReview] = useState({
    customerName: "",
    rating: 5,
    comment: "",
  })

  useEffect(() => {
    if (!product?.id) return
    fetchReviews()
  }, [product?.id])

  const fetchReviews = async () => {
    try {
      setLoadingReviews(true)
      const res = await api.get(`/reviews/${product.id}`)
      setReviews(res.data)
    } catch (err) {
      console.error("Failed to fetch reviews", err)
    } finally {
      setLoadingReviews(false)
    }
  }

  const handleSubmitReview = async (e) => {
    e.stopPropagation()

    if (!newReview.customerName || !newReview.comment || submitting) return

    try {
      setSubmitting(true)

      const res = await api.post(`/reviews/${product.id}`, newReview)
      setReviews((prev) => [res.data, ...prev])

      setNewReview({
        customerName: "",
        rating: 5,
        comment: "",
      })
    } catch (err) {
      console.error("Failed to submit review", err)
    } finally {
      setSubmitting(false)
    }
  }

  const getProductImages = (product) => {
    if (product.imageUrls?.length)
      return product.imageUrls.map(
        (img) => `${img}`
      )

    if (product.imageUrl)
      return [`${product.imageUrl}`]

    if (product.image)
      return [`${product.image}`]

    return ["/placeholder-image.jpg"]
  }




  // const ProductImagePreview = ({ product }) => {
  //   const images = getProductImages(product)
  //   const [activeIndex, setActiveIndex] = useState(0)

  //   // 🔄 Auto preview every 3 seconds
  //   useEffect(() => {
  //     if (images.length <= 1) return

  //     const interval = setInterval(() => {
  //       setActiveIndex((prev) => (prev + 1) % images.length)
  //     }, 3000)

  //     return () => clearInterval(interval)
  //   }, [images.length])

  //   const nextImage = () =>
  //     setActiveIndex((prev) => (prev + 1) % images.length)

  //   const prevImage = () =>
  //     setActiveIndex((prev) =>
  //       prev === 0 ? images.length - 1 : prev - 1
  //     )

  //   return (
  //     <div className="flex w-full md:w-1/2 gap-2">
  //       {/* THUMBNAILS */}
  //       <div className="flex md:flex-col gap-3 p-4 overflow-auto">
  //         {images.map((img, index) => (
  //           <div
  //             key={index}
  //             onMouseEnter={() => setActiveIndex(index)}
  //             onClick={() => setActiveIndex(index)}
  //             className={`h-16 w-16 flex items-center justify-center rounded-md border bg-white cursor-pointer
  //         transition-all duration-200
  //         ${index === activeIndex
  //                 ? "border-orange-500 ring-2 ring-orange-200"
  //                 : "border-gray-200 hover:border-orange-400"
  //               }`}
  //           >
  //             <img
  //               src={img}
  //               className="max-h-14 object-contain"
  //               alt=""
  //             />
  //           </div>
  //         ))}
  //       </div>

  //       {/* MAIN IMAGE */}
  //       <div className="relative flex-1 bg-white border rounded-lg shadow-sm flex items-center justify-center p-6 group">
  //         <img
  //           src={images[activeIndex]}
  //           alt={product.name}
  //           className="max-h-96 object-contain transition-all duration-300 group-hover:scale-[1.02]"
  //         />

  //         {/* LEFT ARROW */}
  //         {images.length > 1 && (
  //           <button
  //             onClick={prevImage}
  //             className="absolute left-3 top-1/2 -translate-y-1/2
  //         opacity-0 group-hover:opacity-100
  //         bg-white border shadow-md rounded-full p-2
  //         hover:bg-gray-100 transition"
  //           >
  //             ‹
  //           </button>
  //         )}

  //         {/* RIGHT ARROW */}
  //         {images.length > 1 && (
  //           <button
  //             onClick={nextImage}
  //             className="absolute right-3 top-1/2 -translate-y-1/2
  //         opacity-0 group-hover:opacity-100
  //         bg-white border shadow-md rounded-full p-2
  //         hover:bg-gray-100 transition"
  //           >
  //             ›
  //           </button>
  //         )}
  //       </div>
  //     </div>

  //   )
  // }


  const averageRating =
    reviews.length === 0
      ? 0
      : (
        reviews.reduce((sum, r) => sum + r.rating, 0) /
        reviews.length
      ).toFixed(1)

  const highlightsArray = product.highlights
    ? product.highlights
      .split(/[\n,•|]+/) // split on newline, comma, bullet, or pipe
      .map(item => item.trim()) // remove extra spaces
      .filter(Boolean) // remove empty items
    : [];

  function extractDeliveryDays(deliveryDetails) {
    if (!deliveryDetails) return null

    // Match numbers like: 3, 5, 2-4
    const match = deliveryDetails.match(/\d+/g)

    if (!match) return null

    // If range exists (2-4), take the max for safer ETA
    return Math.max(...match.map(Number))
  }
  function addWorkingDays(startDate, days) {
    const result = new Date(startDate)
    let addedDays = 0

    while (addedDays < days) {
      result.setDate(result.getDate() + 1)
      const day = result.getDay()
      if (day !== 0) { // skip Sunday
        addedDays++
      }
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

  const toggleReview = (id) => {
    setExpandedReviews((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }


  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white shadow-xl w-full md:w-[95%] md:max-w-5xl max-h-[92vh] md:h-[85vh] rounded-t-2xl md:rounded-xl flex flex-col md:flex-row overflow-y-auto md:overflow-hidden"
      >
        {/* Mobile Close Button (Sticky at top-right on mobile) */}
        <button
          onClick={onClose}
          className="md:hidden sticky top-3 right-3 self-end z-30 -mb-10 mr-3 p-2 rounded-full bg-white/90 backdrop-blur shadow-md text-gray-700 hover:text-black hover:bg-white transition"
          aria-label="Close modal"
        >
          <X size={18} />
        </button>

        {/* IMAGE GALLERY */}
        <ProductImageGallery
          images={getProductImages(product)}
          productName={product.name}
        />

        {/* DETAILS */}
        <div className="w-full md:w-1/2 flex flex-col min-h-0 bg-white">
          <div className="px-4 py-4 md:px-6 md:py-6 space-y-6 md:flex-1 md:overflow-y-auto">

            <div className="space-y-2">
              {/* PRODUCT NAME (UPPERCASE) */}
              <div className="flex items-start justify-between gap-3">
                {/* Product Name */}
                <h2 className="text-lg md:text-2xl font-semibold text-gray-900 tracking-wide uppercase leading-snug">
                  {product.name}
                </h2>

                {/* Rating Summary */}
                <div className="flex items-center gap-2 text-sm shrink-0">
                  <span className="text-yellow-500 tracking-wide">
                    {"★".repeat(Math.round(averageRating))}
                    {"☆".repeat(5 - Math.round(averageRating))}
                  </span>

                  <span className="text-gray-600 font-medium">
                    {averageRating} / 5
                  </span>

                  <span className="text-blue-600 cursor-pointer hover:underline">
                    ({reviews.length})
                  </span>
                </div>
              </div>


              {/* DESCRIPTION */}
              {product.description && (
                <div className="text-sm text-gray-600 leading-relaxed">
                  <p className={`${showFullDesc ? "" : "line-clamp-3"}`}>
                    {product.description}
                  </p>

                  {product.description.length > 120 && (
                    <button
                      type="button"
                      onClick={() => setShowFullDesc(!showFullDesc)}
                      className="mt-1 text-blue-600 text-sm font-medium hover:underline"
                    >
                      {showFullDesc ? "Show less" : "Show more"}
                    </button>
                  )}
                </div>
              )}
            </div>
            <hr />

            {/* PRICE SECTION */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 w-full">
              {/* Left: Price & MRP */}
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wide text-gray-500">Price</p>

                {/* Selling Price */}
                <span className="text-xl md:text-2xl font-extrabold text-gray-900">
                  ₹{product.sellingPrice}
                </span>

                {/* MRP & Savings */}
                {product.offerPercent > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-sm text-gray-400">
                    <span>M.R.P <span className="line-through">₹{product.mrpPrice}</span></span>
                    <span className="text-green-700 font-medium">
                      You save ₹{product.mrpPrice - product.sellingPrice}
                    </span>
                  </div>
                )}
              </div>

              {/* Right: Badge & Stock */}
              <div className="flex flex-wrap sm:flex-col sm:items-end gap-2">
                {/* Discount Badge */}
                {product.offerPercent > 0 && (
                  <span className="shrink-0 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
                    {product.offerPercent}% OFF
                  </span>
                )}

                {/* Stock Status */}
                <p
                  className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold
      ${product.stock > 0 ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}
                >
                  {product.stock > 0 ? "In Stock" : "Out of Stock"}
                </p>
              </div>
            </div>

            {/* PAYMENT & SHOP FEATURES */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
              {/* COD */}
              {product.allowCod && (
                <div className="flex flex-col items-center bg-white shadow-sm rounded-xl p-4 hover:shadow-md hover:scale-105 transition-transform cursor-pointer">
                  <img
                    src="https://cdn-icons-png.flaticon.com/512/11902/11902029.png"
                    alt="COD Available"
                    className="h-12 w-12 object-contain"
                  />
                  <span className="text-xs font-semibold text-gray-800 mt-2 text-center">
                    Cash on Delivery
                  </span>
                </div>
              )}

              {/* UPI */}
              {product.allowUpi && (
                <div className="flex flex-col items-center bg-white shadow-sm rounded-xl p-4 hover:shadow-md hover:scale-105 transition-transform cursor-pointer">
                  <img
                    src="https://cdn-icons-png.flaticon.com/512/5097/5097344.png"
                    alt="UPI Payment Available"
                    className="h-12 w-12 object-contain"
                  />
                  <span className="text-xs font-semibold text-gray-800 mt-2 text-center">
                    UPI
                  </span>
                </div>
              )}

              {/* Secure Payments */}
              <div className="flex flex-col items-center bg-white shadow-sm rounded-xl p-4 hover:shadow-md hover:scale-105 transition-transform cursor-pointer">
                <img
                  src="https://cdn-icons-png.flaticon.com/512/4715/4715261.png"
                  alt="Secure Payments"
                  className="h-12 w-12 object-contain"
                />
                <span className="text-xs font-semibold text-gray-800 mt-2 text-center">
                  Secure Payments
                </span>
              </div>

              {/* Trusted Shop */}
              <div className="flex flex-col items-center bg-white shadow-sm rounded-xl p-4 hover:shadow-md hover:scale-105 transition-transform cursor-pointer">
                <img
                  src="https://cdn-icons-png.flaticon.com/512/18696/18696001.png"
                  alt="Trusted Shop"
                  className="h-12 w-12 object-contain"
                />
                <span className="text-xs font-semibold text-gray-800 mt-2 text-center">
                  Trusted Seller
                </span>
              </div>
            </div>

            {/* PRODUCT DETAILS */}
            <div className="mt-6 rounded-2xl bg-white shadow-sm p-5">
              <h3 className="text-base font-bold text-gray-900 mb-4 border-b pb-2">
                Product Details
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">

                {/* LEFT COLUMN — HIGHLIGHTS */}
                {highlightsArray.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <img
                        src="https://cdn-icons-png.flaticon.com/512/1828/1828884.png"
                        alt="Highlights"
                        className="h-5 w-5 object-contain"
                      />
                      <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                        Highlights
                      </h4>
                    </div>

                    <ul className="space-y-2 pl-5 list-disc text-gray-700">
                      {highlightsArray.slice(0, showAllHighlights ? highlightsArray.length : 6).map((point, index) => (
                        <li key={index} className="leading-relaxed">
                          {point}
                        </li>
                      ))}
                    </ul>

                    {highlightsArray.length > 6 && (
                      <button
                        onClick={() => setShowAllHighlights(!showAllHighlights)}
                        className="mt-2 text-xs text-blue-600 hover:underline"
                      >
                        {showAllHighlights ? "Show less" : "Show more"}
                      </button>
                    )}
                  </div>
                )}

                {/* RIGHT COLUMN — META INFO */}
                <div className="space-y-4">

                  {/* CATEGORY */}
                  {product.categoryName && (
                    <div className="flex items-start gap-3">
                      <img
                        src="https://cdn-icons-png.flaticon.com/512/3500/3500833.png"
                        alt="Category"
                        className="h-5 w-5 object-contain"
                      />
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">
                          Category
                        </p>
                        <p className="font-semibold text-gray-800 uppercase">
                          {product.categoryName}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* WARRANTY */}
                  {product.warrantyInfo && (
                    <div className="flex items-start gap-3">
                      <img
                        src="https://cdn-icons-png.flaticon.com/512/942/942748.png"
                        alt="Warranty"
                        className="h-5 w-5 object-contain"
                      />
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">
                          Warranty
                        </p>
                        <p className="font-medium text-gray-800">
                          {product.warrantyInfo}
                        </p>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </div>
            <hr />

            {/* DELIVERY INFORMATION */}
            {product.deliveryDetails && (() => {
              const deliveryDays = extractDeliveryDays(product.deliveryDetails)
              const deliveryDate = deliveryDays
                ? addWorkingDays(new Date(), deliveryDays)
                : null

              return (
                <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-4 md:p-5">

                  {/* HEADER */}
                  <div className="flex items-center gap-2 mb-5">
                    <span className="text-xl leading-none">
                      <AiOutlineDeliveredProcedure className="text-green-600" />
                    </span>
                    <h4 className="font-semibold text-gray-900 tracking-wide">
                      Delivery Information
                    </h4>
                  </div>

                  {/* CONTENT */}
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">

                    {/* LEFT SIDE */}
                    <div className="space-y-2">
                      {deliveryDate ? (
                        <>
                          <p className="text-xs uppercase tracking-wide text-gray-500">
                            Delivery by{" "}
                            <span className="ml-1 text-base font-bold text-gray-900">
                              {formatDate(deliveryDate)}
                            </span>
                          </p>

                          {deliveryDays && (
                            <p className="text-xs text-gray-500">
                              ({deliveryDays} working days)
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="text-sm text-gray-600">
                          Delivery details available after order
                        </p>
                      )}

                      {product.deliveryDetails && (
                        <div className="flex items-start gap-2 text-sm text-gray-700">
                          <span className="text-green-600 mt-[2px]">✔</span>
                          <span className="leading-relaxed">
                            {product.deliveryDetails}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* RIGHT SIDE */}
                    <div className="flex flex-col items-start md:items-end gap-2">

                      {(product.deliveryCharge == null || product.deliveryCharge === 0) ? (
                        <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-4 py-1.5 text-xs font-semibold text-green-700">
                          <Truck className="h-4 w-4" />
                          Free Delivery
                        </span>
                      ) : (
                        <div className="text-sm text-gray-700">
                          <span className="text-gray-500">Delivery Charge</span>{" "}
                          <span className="font-semibold text-gray-900">
                            ₹{product.deliveryCharge}
                          </span>
                        </div>
                      )}
                    </div>

                  </div>
                </div>


              )
            })()}

            {/* REVIEWS */}
            {loadingReviews && (
              <p className="text-sm text-gray-400">Loading reviews...</p>
            )}
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-gray-900 tracking-wide">
                What Customers Are Saying
              </h3>

              <div className="h-px w-full bg-gray-200" />
            </div>
            <div className="space-y-4">
              {visibleReviews.map((review) => (
                <div
                  key={review.id}
                  className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow"
                >
                  {/* HEADER */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {/* Avatar */}
                      <div className="h-8 w-8 flex items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-700">
                        {(review.customerName || "C").charAt(0).toUpperCase()}
                      </div>

                      {/* Name + Date */}
                      <div className="flex flex-col leading-tight">
                        <p className="font-semibold text-sm text-gray-900">
                          {(review.customerName || "Anonymous").charAt(0).toUpperCase() +
                            (review.customerName || "Anonymous").slice(1)}
                        </p>

                        <span className="text-xs text-gray-400">
                          Reviewed on{" "}
                          {new Date(review.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Rating */}
                    <div className="flex items-center gap-1 text-sm text-yellow-500">
                      {"★".repeat(review.rating)}
                      <span className="text-gray-300">
                        {"☆".repeat(5 - review.rating)}
                      </span>
                      <span className="inline-flex items-center gap-1  px-2 py-0.5 font-semibold text-green-700">
                        Verified Purchase
                      </span>
                    </div>
                  </div>

                  {/* REVIEW TEXT */}
                  <p
                    className={`mt-3 text-sm text-gray-700 leading-relaxed ${expandedReviews[review.id] ? "" : "line-clamp-2"
                      }`}
                  >
                    {review.comment}
                  </p>

                  {/* SHOW MORE / LESS */}
                  {review.comment.length > 120 && (
                    <button
                      type="button"
                      onClick={() => toggleReview(review.id)}
                      className="mt-1 text-xs font-medium text-blue-600 hover:underline"
                    >
                      {expandedReviews[review.id] ? "Show less" : "Show more"}
                    </button>
                  )}



                </div>
              ))}
            </div>

            {/* SHOW MORE / LESS */}
            {!loadingReviews && reviews.length > 2 && (
              <button
                type="button"
                onClick={() => setShowAllReviews(!showAllReviews)}
                className="text-sm text-blue-600 hover:underline"
              >
                {showAllReviews ? "Show less reviews" : `Show all ${reviews.length} reviews`}
              </button>
            )}

            {!loadingReviews && reviews.length === 0 && (
              <p className="text-sm text-gray-400">No reviews yet</p>
            )}


            {/* WRITE REVIEW */}
            <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-5 space-y-4">
              {/* HEADER */}
              <h4 className="text-sm font-semibold text-gray-900 tracking-wide">
                Write a Review
              </h4>

              {/* NAME INPUT */}
              <input
                type="text"
                placeholder="Your name"
                value={newReview.customerName}
                onChange={(e) =>
                  setNewReview({ ...newReview, customerName: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition"
              />

              {/* RATING */}
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700">Rating:</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setNewReview({ ...newReview, rating: star })
                      }}
                      className={`text-2xl transition-colors ${star <= newReview.rating
                        ? "text-yellow-500"
                        : "text-gray-300 hover:text-yellow-400"
                        }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              {/* COMMENT TEXTAREA */}
              <textarea
                rows="4"
                placeholder="Write your comment..."
                value={newReview.comment}
                onChange={(e) =>
                  setNewReview({ ...newReview, comment: e.target.value })
                }
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition resize-none"
              />

              {/* SUBMIT BUTTON */}
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitReview}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-semibold transition"
              >
                {submitting ? "Submitting..." : "Submit Review"}
              </button>
            </div>

            <div className="rounded-2xl  bg-white p-5 shadow-sm space-y-4">
              <h3 className="text-base font-semibold text-gray-900">
                Why Buy From Us
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="flex items-start gap-2">
                  <span className="text-green-600 text-lg">✔</span>
                  <p className="text-gray-700">
                    100% Genuine & Quality-Checked Products
                  </p>
                </div>

                <div className="flex items-start gap-2">
                  <span className="text-green-600 text-lg">✔</span>
                  <p className="text-gray-700">
                    Secure Payments with Trusted Gateways
                  </p>
                </div>

                <div className="flex items-start gap-2">
                  <span className="text-green-600 text-lg">✔</span>
                  <p className="text-gray-700">
                    Fast & Reliable Delivery Across India
                  </p>
                </div>

                <div className="flex items-start gap-2">
                  <span className="text-green-600 text-lg">✔</span>
                  <p className="text-gray-700">
                    Easy Returns & Customer Support
                  </p>
                </div>
              </div>
            </div>

            {/* F.A.Q. */}

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm space-y-5">
              {/* HEADER */}
              <div className="flex items-center gap-2">
                <span className="text-lg">❓</span>
                <h3 className="text-base font-semibold text-gray-900">
                  Frequently Asked Questions
                </h3>
              </div>

              <div className="space-y-3 text-sm">

                {/* BUY PRODUCT */}
                <details className="group rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 open:bg-white open:shadow-sm transition">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-gray-800">
                    How do I buy this product?
                    <span className="text-gray-400 transition-transform group-open:rotate-180">
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </summary>
                  <p className="mt-2 text-gray-600 leading-relaxed">
                    Select the product, choose quantity, click <strong>Add to Cart</strong> or
                    <strong> Buy Now</strong>, and complete the payment to place your order.
                  </p>
                </details>

                {/* PRODUCT USAGE */}
                <details className="group rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 open:bg-white open:shadow-sm transition">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-gray-800">
                    How can I use this product?
                    <span className="text-gray-400 transition-transform group-open:rotate-180">
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </summary>
                  <p className="mt-2 text-gray-600 leading-relaxed">
                    Usage instructions may vary by product. Please refer to the product
                    description or packaging for detailed guidelines.
                  </p>
                </details>

                {/* PAYMENT METHODS */}
                <details className="group rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 open:bg-white open:shadow-sm transition">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-gray-800">
                    What payment methods are supported?
                    <span className="text-gray-400 transition-transform group-open:rotate-180">
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </summary>
                  <p className="mt-2 text-gray-600">
                    We support UPI, Credit/Debit Cards, Net Banking, and other secure payment options.
                    If your UPI payment fails or times out, you can retry the payment from the
                    <strong> Track Order </strong> page.
                  </p>
                </details>

                {/* ORDER TRACKING */}
                <details className="group rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 open:bg-white open:shadow-sm transition">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-gray-800">
                    How can I track my product or shop order?
                    <span className="text-gray-400 transition-transform group-open:rotate-180">
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </summary>
                  <p className="mt-2 text-gray-600">
                    You can track your order status from the <strong>Track Order</strong> page
                    using your Order ID and registered email or phone number.
                    It will show real-time updates like Order Confirmed, Shipped, and Delivered.
                  </p>
                </details>

                {/* RETRY PAYMENT */}
                <details className="group rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 open:bg-white open:shadow-sm transition">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-gray-800">
                    What if I missed or failed the payment?
                    <span className="text-gray-400 transition-transform group-open:rotate-180">
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </summary>
                  <p className="mt-2 text-gray-600">
                    If your payment was not completed (for example, UPI timeout or payment failure),
                    you can visit the <strong>Track Order</strong> page and click
                    <strong> Pay Now</strong> to complete the pending payment.
                  </p>
                </details>

                {/* DELIVERY */}
                <details className="group rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 open:bg-white open:shadow-sm transition">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-gray-800">
                    How long does delivery take?
                    <span className="text-gray-400 transition-transform group-open:rotate-180">
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </summary>
                  <p className="mt-2 text-gray-600">
                    Delivery usually takes <strong>3–5 working days</strong>, depending on your location.
                  </p>
                </details>

                

              </div>
            </div>



          </div>

          


          {/* ACTION BAR */}
          <div className="border-t p-3 sm:p-4 flex gap-3 bg-white sticky bottom-0 z-20">
            <button
              onClick={() => {
                onAddToCart(product)
                onClose()
              }}
              disabled={product.stock === 0}
              className={`flex-1 rounded-xl font-semibold py-2 ${product.stock === 0 ? 'bg-gray-400 cursor-not-allowed' : 'bg-yellow-400 hover:bg-yellow-500 transition'}`}
            >
              {product.stock === 0 ? "Out of Stock" : "Add to Cart"}

         
            </button>

            <button
              onClick={onClose}
              className="rounded-xl border px-4 text-sm"
            >
              Close
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}
