import { useEffect, useRef, useState } from "react"
import { ZoomIn, X } from "lucide-react"

const ProductImageGallery = ({ images = [], productName = "Product" }) => {
  const [activeIndex, setActiveIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [isZooming, setIsZooming] = useState(false)
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 })
  const stageRef = useRef(null)

  const nextImage = () =>
    setActiveIndex((i) => (i + 1) % images.length)

  const prevImage = () =>
    setActiveIndex((i) => (i === 0 ? images.length - 1 : i - 1))

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "auto"
    return () => {
      document.body.style.overflow = "auto"
    }
  }, [open])

  const handleMouseMove = (e) => {
    if (!stageRef.current) return
    const rect = stageRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100))
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100))
    setZoomPos({ x, y })
  }

  const activeImg = images[activeIndex] || "/placeholder-image.jpg"

  return (
    <>
      {/* MAIN GALLERY (Responsive: horizontal thumbs on mobile/tablet, vertical on lg+) */}
      <div className="relative w-full flex flex-col-reverse lg:flex-row gap-3 bg-white">
        {/* THUMBNAILS */}
        {images.length > 1 && (
          <div className="flex lg:flex-col gap-2.5 overflow-x-auto lg:overflow-y-auto lg:max-h-[460px] py-1 px-0.5 shrink-0">
            {images.map((img, index) => (
              <button
                key={index}
                type="button"
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
                className={`shrink-0 rounded-xl border p-1.5 bg-white transition ${
                  index === activeIndex
                    ? "border-orange-500 ring-2 ring-orange-200"
                    : "border-gray-200 hover:border-gray-400"
                }`}
              >
                <img
                  src={img}
                  className="h-14 w-14 sm:h-16 sm:w-16 lg:h-14 lg:w-14 object-contain"
                  alt=""
                />
              </button>
            ))}
          </div>
        )}

        {/* MAIN IMAGE STAGE + AMAZON HOVER ZOOM */}
        <div className="relative flex-1 min-w-0">
          <div
            ref={stageRef}
            onMouseEnter={() => setIsZooming(true)}
            onMouseLeave={() => setIsZooming(false)}
            onMouseMove={handleMouseMove}
            onClick={() => setOpen(true)}
            className="relative w-full bg-gray-50/40 border border-gray-200 rounded-2xl p-4 sm:p-6 flex items-center justify-center aspect-square max-h-[360px] sm:max-h-[440px] lg:max-h-[480px] overflow-hidden cursor-zoom-in"
          >
            <img
              src={activeImg}
              alt={productName}
              className="max-h-full max-w-full object-contain select-none"
            />

            {/* AMAZON-STYLE LENS INDICATOR (Desktop lg+) */}
            {isZooming && (
              <div
                style={{
                  left: `calc(${zoomPos.x}% - 64px)`,
                  top: `calc(${zoomPos.y}% - 64px)`,
                }}
                className="hidden lg:block pointer-events-none absolute h-32 w-32 rounded-lg border border-indigo-400/70 bg-indigo-500/10 backdrop-blur-[1px]"
              />
            )}

            {/* ZOOM HINT */}
            <span className="hidden sm:inline-flex items-center gap-1.5 absolute bottom-3 right-3 rounded-full bg-white/90 border border-gray-200 px-2.5 py-1 text-[11px] font-medium text-gray-600 shadow-2xs pointer-events-none">
              <ZoomIn className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Hover to zoom</span>
              <span className="lg:hidden">Tap to zoom</span>
            </span>

            {/* NAV ARROWS */}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    prevImage()
                  }}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white shadow-sm border border-gray-200/70 rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold text-gray-700 transition z-10"
                  aria-label="Previous image"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    nextImage()
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white shadow-sm border border-gray-200/70 rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold text-gray-700 transition z-10"
                  aria-label="Next image"
                >
                  ›
                </button>

                {/* DOT INDICATORS (MOBILE) */}
                <div className="lg:hidden absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/40 backdrop-blur-xs px-2 py-0.5 rounded-full">
                  {images.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setActiveIndex(i)
                      }}
                      className={`h-1.5 rounded-full transition-all ${
                        i === activeIndex ? "w-3.5 bg-white" : "w-1.5 bg-white/60"
                      }`}
                      aria-label={`Go to image ${i + 1}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* AMAZON-STYLE SIDE ZOOM FLYOUT (Desktop lg+) */}
          {isZooming && (
            <div
              style={{
                backgroundImage: `url("${activeImg}")`,
                backgroundPosition: `${zoomPos.x}% ${zoomPos.y}%`,
                backgroundSize: "240%",
              }}
              className="hidden lg:block absolute left-[calc(100%+16px)] top-0 w-[380px] xl:w-[460px] aspect-square z-40 rounded-2xl border border-gray-200 bg-white bg-no-repeat shadow-2xl pointer-events-none"
            />
          )}
        </div>
      </div>

      {/* FULLSCREEN LIGHTBOX MODAL */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute top-5 right-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition"
            aria-label="Close fullscreen image"
          >
            <X size={26} />
          </button>

          {images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                prevImage()
              }}
              className="absolute left-4 rounded-full bg-white/10 px-3 py-1 text-white text-3xl hover:bg-white/20 transition"
              aria-label="Previous image"
            >
              ‹
            </button>
          )}

          <img
            src={activeImg}
            alt={productName}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[90vw] object-contain rounded-xl"
          />

          {images.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                nextImage()
              }}
              className="absolute right-4 rounded-full bg-white/10 px-3 py-1 text-white text-3xl hover:bg-white/20 transition"
              aria-label="Next image"
            >
              ›
            </button>
          )}
        </div>
      )}
    </>
  )
}

export default ProductImageGallery
