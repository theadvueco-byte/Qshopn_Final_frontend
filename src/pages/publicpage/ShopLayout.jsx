import React, { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import api from "@/lib/axios"
import { queryKeys } from "@/lib/queryKeys"
import { ShopContext } from "@/components/publicshop/ShopContext"
import ShopHeader from "@/components/publicshop/ShopHeader"
import Footer from "@/components/publicshop/ShopFooter"
import { useNavigate } from "react-router-dom"
import slugify from "slugify"
import useShopCode from "@/lib/useShopCode"

const EMPTY_FEATURES = []

export default function ShopLayout({ children }) {
  const [isOpen, setIsOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [search, setSearch] = useState("")
  const navigate = useNavigate();
  const shopCode = useShopCode()

  const {
    data: features = EMPTY_FEATURES,
    isLoading: loadingFeatures,
  } = useQuery({
    queryKey: queryKeys.publicShop.features(shopCode),
    queryFn: async () => {
      try {
        const res = await api.get(`/api/public/${shopCode}/features`)
        return res.data?.features ?? EMPTY_FEATURES
      } catch {
        return EMPTY_FEATURES
      }
    },
    enabled: Boolean(shopCode),
  })

  const canUseShopName = features.includes("SHOP_NAME")

  const {
    data: shop = null,
    isLoading: loading,
    isError: error,
  } = useQuery({
    queryKey: queryKeys.publicShop.shop(shopCode),
    queryFn: async () => {
      const res = await api.get(`/api/public/${shopCode}`)
      return res.data
    },
    enabled: Boolean(shopCode),
  })

  // useEffect(() => {
  //   if (!shop || !features.length) return

  //   const slug = slugify(shop.shopName, { lower: true })
  //   const currentPath = window.location.pathname

  //   const isHomePage =
  //     currentPath === `/${shopCode}` ||
  //     currentPath === `/${shopCode}/`

  //   if (canUseShopName && isHomePage) {
  //     navigate(`/${shopCode}/${slug}`, { replace: true })
  //   }

  // }, [shop, features, shopCode, navigate])

  useEffect(() => {
    if (!shop || !features.length) return

    const slug = slugify(shop.shopName, { lower: true })
    const currentPath = window.location.pathname

    const isHomePage =
      currentPath === `/` 

    if (canUseShopName && isHomePage) {
      navigate(`/${slug}`, { replace: true })
    }

  }, [shop, features, shopCode, navigate])

  // 1️⃣ Loading state → Skeleton
  if (loading) {
    return <ShopSkeleton />;
  }

  // 2️⃣ Not found / error state
  if (error || !shop) {
    return <ShopNotFound />;
  }




  if (!shop) return <div className="p-10">Loading shop...</div>


  return (
    <ShopContext.Provider value={{ shop, search, setSearch, features, loadingFeatures }}>
      <ShopHeader isOpen={isOpen} setIsOpen={setIsOpen} />

      <main className="min-h-screen bg-gray-50 transition-all duration-300">
        {children}  {/* 🔥 REQUIRED */}
      </main>

      <Footer />
    </ShopContext.Provider>
  );

}

// function ShopSkeleton() {
//   return (
//     <div className="p-6 space-y-8 animate-pulse">

//       {/* Header */}
//       <div className="flex items-center gap-4">
//         <div className="h-12 w-12 rounded-xl bg-gray-200" />
//         <div className="space-y-2">
//           <div className="h-4 w-32 bg-gray-200 rounded-md" />
//           <div className="h-3 w-24 bg-gray-100 rounded-md" />
//         </div>
//       </div>

//       {/* Banner */}
//       <div className="h-56 rounded-3xl bg-gray-200" />

//       {/* Products */}
//       <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
//         {[...Array(6)].map((_, i) => (
//           <div key={i} className="space-y-3">
//             <div className="h-32 rounded-2xl bg-gray-200" />
//             <div className="h-3 w-3/4 bg-gray-200 rounded-md" />
//             <div className="h-3 w-1/2 bg-gray-100 rounded-md" />
//           </div>
//         ))}
//       </div>

//     </div>
//   );
// }

function ShopSkeleton() {
  return (
    <div className="relative p-6 space-y-8">

      {/* Center Loading Logo */}
      <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">



          {/* Text */}
          <span className="text-xs font-medium text-gray-500">
            Loading shop…
          </span>

        </div>
      </div>

      {/* Skeleton Content */}
      <div className="animate-pulse">
        {/* Header / Shop Info */}
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-gray-200" />
          <div className="space-y-2">
            <div className="h-4 w-32 bg-gray-200 rounded-md" />
            <div className="h-3 w-24 bg-gray-100 rounded-md" />
          </div>
        </div>

        {/* Products Grid */}
        <div
          className="
            grid 
            grid-cols-2 
            md:grid-cols-3 
            xl:grid-cols-4
            gap-3
            sm:gap-4
            md:gap-6
            my-12
            sm:my-0
            sm:mb-8
            sm:px-4
            md:px-0
          "
        >
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-xl shadow-sm"
            >
              <div className="h-40 sm:h-48 md:h-44 bg-gray-100" />

              <div className="p-4 space-y-3">
                <div className="h-4 w-3/4 rounded-md bg-gray-200" />

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="h-5 w-20 rounded-md bg-gray-200" />
                    <div className="h-3 w-16 rounded-md bg-gray-100" />
                  </div>

                  <div className="h-5 w-14 rounded-full bg-gray-200" />
                </div>

                <div className="space-y-1">
                  <div className="h-3 w-full rounded-md bg-gray-100" />
                  <div className="h-3 w-5/6 rounded-md bg-gray-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <span className="fixed bottom-4 left-4 text-xs font-medium text-gray-500">
        Powered by AdvueQshop
      </span>
    </div>
  );
}






function ShopNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 via-white to-gray-200 px-6">

      <div className="relative max-w-md w-full rounded-3xl p-[1px] bg-gradient-to-br from-gray-200 to-gray-100 shadow-2xl">
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-10 text-center">

          {/* Icon */}
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-gray-100 to-white shadow-md">
            <svg
              className="h-10 w-10 text-gray-500"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75M12 15.75h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>

          <h2 className="text-2xl font-semibold text-gray-900">
            This shop is temporarily unavailable
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-gray-500">
            This Qshopn store is currently inactive or under maintenance.
            Please try again later or contact the store owner.
          </p>

          {/* Subtle Brand Footer */}
          <p className="mt-6 text-xs text-gray-400">
            Powered by <span className="font-medium">AdvueQshop</span>
          </p>

        </div>
      </div>
    </div>
  );
}

