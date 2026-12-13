import React, { useState, useRef, useEffect } from "react";
import { X, Maximize2, ChevronLeft, ChevronRight, Flame } from "lucide-react";
import { useShop } from "./ShopContext";

export default function OffersSection({ shop: propShop }) {
  const shopContext = useShop();
  const shop = propShop || shopContext?.shop || {};
  const [selectedImage, setSelectedImage] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef(null);

  // Extract dynamic offer banners / GIFs uploaded by the shop owner
  const rawBanners = Array.isArray(shop?.offerBanners)
    ? shop.offerBanners.filter(url => typeof url === "string" && url.trim().length > 0)
    : [];

  // If the shop owner has not uploaded any offer banners, show NOTHING!
  if (rawBanners.length === 0) {
    return null;
  }

  // 1 to 5 offer cards in view (Image or Animated GIF only)
  const offers = rawBanners.map((url, idx) => ({
    id: `offer-${idx}`,
    image: url,
  }));

  const count = offers.length;

  // Track horizontal scroll position on mobile to update active dot
  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, clientWidth } = scrollRef.current;
    if (clientWidth > 0) {
      const newIndex = Math.round(scrollLeft / (clientWidth * 0.78));
      setActiveIndex(Math.min(count - 1, Math.max(0, newIndex)));
    }
  };

  const scrollToCard = (index) => {
    if (!scrollRef.current) return;
    const cardWidth = scrollRef.current.clientWidth * 0.78;
    scrollRef.current.scrollTo({
      left: index * cardWidth,
      behavior: "smooth",
    });
    setActiveIndex(index);
  };

  // Dynamic responsive grid columns for tablet / desktop
  const gridColsClass =
    count === 1
      ? "sm:grid-cols-1 max-w-sm mx-auto"
      : count === 2
      ? "sm:grid-cols-2 max-w-xl mx-auto"
      : count === 3
      ? "sm:grid-cols-3 max-w-3xl mx-auto"
      : count === 4
      ? "sm:grid-cols-2 md:sm:grid-cols-4 max-w-5xl mx-auto"
      : "sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 max-w-6xl mx-auto";

  return (
    <>
      <section className="px-3 sm:px-6 md:px-12 py-2.5 sm:py-3.5 bg-gray-50/60">
        {/* Subtle Section Header */}
        <div className="flex items-center justify-between mb-2 sm:mb-2.5 px-0.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-gray-800 uppercase tracking-wide">
            <Flame className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
            <span>Featured Offers & Deals</span>
          </div>
          <span className="text-[10px] sm:text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-full">
            {count === 1 ? "1 Active Deal" : `${count} Active Deals`}
          </span>
        </div>

        {/* 1 CARD: Full-Width Panoramic Hero Banner (Compact & Professional) */}
        {count === 1 && (
          <div className="max-w-4xl mx-auto w-full">
            <div
              onClick={() => setSelectedImage(offers[0].image)}
              className="group relative w-full rounded-xl sm:rounded-2xl overflow-hidden border border-gray-200/90 bg-white shadow-2xs hover:shadow-md transition-all duration-300 cursor-pointer aspect-[21/9] sm:aspect-[24/8] max-h-32 sm:max-h-44 md:max-h-48"
            >
              <img
                src={offers[0].image}
                alt="Featured Offer"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                loading="lazy"
              />
              <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 bg-black/60 backdrop-blur-xs text-white p-1.5 rounded-full shadow-xs">
                <Maximize2 className="h-3.5 w-3.5" />
              </div>
            </div>
          </div>
        )}

        {/* 2 CARDS: Compact & Professional Duo Grid (Side-by-side, no oversize blocks) */}
        {count === 2 && (
          <div className="grid grid-cols-2 gap-2 sm:gap-3.5 max-w-3xl sm:max-w-4xl mx-auto w-full">
            {offers.map((offer, idx) => (
              <div
                key={offer.id}
                onClick={() => setSelectedImage(offer.image)}
                className="group relative rounded-xl sm:rounded-2xl overflow-hidden border border-gray-200/90 bg-white shadow-2xs hover:shadow-md transition-all duration-300 cursor-pointer aspect-[16/9] sm:aspect-[16/8] md:aspect-[21/9] max-h-28 sm:max-h-36 md:max-h-44"
              >
                <img
                  src={offer.image}
                  alt={`Offer ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
                <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 bg-black/60 backdrop-blur-xs text-white p-1 sm:p-1.5 rounded-full shadow-xs">
                  <Maximize2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 3 CARDS: Compact Bento on Mobile / Sleek 3-Column on Desktop */}
        {count === 3 && (
          <div className="max-w-5xl mx-auto w-full">
            {/* Mobile Bento (< 640px) */}
            <div className="sm:hidden space-y-2">
              {/* Lead Card (Full-width, compact) */}
              <div
                onClick={() => setSelectedImage(offers[0].image)}
                className="group relative w-full rounded-xl overflow-hidden border border-gray-200/90 bg-white shadow-2xs aspect-[21/9] max-h-28 cursor-pointer"
              >
                <img
                  src={offers[0].image}
                  alt="Lead Offer"
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <div className="absolute top-1.5 right-1.5 bg-black/60 backdrop-blur-xs text-white p-1 rounded-full shadow-xs">
                  <Maximize2 className="h-3 w-3" />
                </div>
              </div>

              {/* Companion Cards (Side-by-side Duo, compact) */}
              <div className="grid grid-cols-2 gap-2">
                {offers.slice(1).map((offer, idx) => (
                  <div
                    key={offer.id}
                    onClick={() => setSelectedImage(offer.image)}
                    className="group relative rounded-xl overflow-hidden border border-gray-200/90 bg-white shadow-2xs aspect-[16/9] max-h-24 cursor-pointer"
                  >
                    <img
                      src={offer.image}
                      alt={`Offer ${idx + 2}`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute top-1.5 right-1.5 bg-black/60 backdrop-blur-xs text-white p-1 rounded-full shadow-xs">
                      <Maximize2 className="h-3 w-3" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Desktop 3-Column Grid (>= 640px) */}
            <div className="hidden sm:grid grid-cols-3 gap-3 md:gap-3.5 w-full">
              {offers.map((offer, idx) => (
                <div
                  key={offer.id}
                  onClick={() => setSelectedImage(offer.image)}
                  className="group relative rounded-xl sm:rounded-2xl overflow-hidden border border-gray-200/90 bg-white shadow-2xs hover:shadow-md transition-all duration-300 cursor-pointer hover:-translate-y-0.5 aspect-[16/9] max-h-36 sm:max-h-40"
                >
                  <img
                    src={offer.image}
                    alt={`Offer Card ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-xs text-white p-1.5 rounded-full shadow-xs">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4 CARDS: 2x2 on Mobile / 4-Column on Desktop */}
        {count === 4 && (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3.5 w-full">
            {offers.map((offer, idx) => (
              <div
                key={offer.id}
                onClick={() => setSelectedImage(offer.image)}
                className="group relative rounded-xl sm:rounded-2xl overflow-hidden border border-gray-200/90 bg-white shadow-xs hover:shadow-lg transition-all duration-300 cursor-pointer aspect-[4/5] sm:aspect-[3/4]"
              >
                <img
                  src={offer.image}
                  alt={`Offer Card ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
                <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-xs text-white p-1.5 rounded-full shadow-xs">
                  <Maximize2 className="h-3.5 w-3.5" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 5 CARDS: Horizontal Carousel on Mobile / 5-Column Grid on Desktop */}
        {count >= 5 && (
          <>
            {/* Mobile Carousel */}
            <div className="sm:hidden relative">
              <div
                ref={scrollRef}
                onScroll={handleScroll}
                className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-2 pt-0.5 no-scrollbar scroll-smooth"
                style={{ WebkitOverflowScrolling: "touch", scrollbarWidth: "none" }}
              >
                {offers.map((offer, idx) => (
                  <div
                    key={offer.id}
                    onClick={() => setSelectedImage(offer.image)}
                    className="relative rounded-xl overflow-hidden border border-gray-200/90 bg-white shadow-xs hover:shadow-md transition-all cursor-pointer snap-center shrink-0 aspect-[3/4] w-[74vw] max-w-[260px]"
                  >
                    <img
                      src={offer.image}
                      alt={`Offer Card ${idx + 1}`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-xs text-white p-1.5 rounded-full shadow-xs">
                      <Maximize2 className="h-3.5 w-3.5" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Dots */}
              <div className="flex items-center justify-center gap-1.5 pt-1.5 pb-0.5">
                {offers.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => scrollToCard(idx)}
                    className={`transition-all duration-200 rounded-full ${
                      activeIndex === idx
                        ? "w-5 h-1.5 bg-amber-500"
                        : "w-1.5 h-1.5 bg-gray-300"
                    }`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                ))}
              </div>
            </div>

            {/* Desktop 5-Column Grid */}
            <div className="hidden sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 w-full">
              {offers.map((offer, idx) => (
                <div
                  key={offer.id}
                  onClick={() => setSelectedImage(offer.image)}
                  className="group relative rounded-2xl overflow-hidden border border-gray-200/90 bg-white shadow-xs hover:shadow-xl transition-all duration-300 cursor-pointer hover:-translate-y-1 aspect-[3/4]"
                >
                  <img
                    src={offer.image}
                    alt={`Offer Card ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/70 backdrop-blur-xs text-white p-2 rounded-full shadow-md">
                      <Maximize2 className="h-4 w-4" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* POPUP MODAL (IMAGE / GIF PREVIEW) */}
      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative bg-black/95 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex items-center justify-center border border-white/10"
          >
            {/* CLOSE BUTTON */}
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-10 h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center transition border border-white/20 cursor-pointer shadow-lg"
              title="Close"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            {/* FULL SIZE IMAGE / GIF */}
            <img
              src={selectedImage}
              alt="Offer Preview"
              className="w-full h-auto max-h-[90vh] object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
}
