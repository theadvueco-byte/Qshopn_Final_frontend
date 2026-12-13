import { Button } from "@/components/ui/button"
import {
  User,
  Store,
  CreditCard,
  Palette,
  Bell,
  ShieldCheck,
  UserLockIcon,
  BookCopy,
  RotateCcwSquareIcon,
  TruckElectricIcon,
  CreditCardIcon,
  Loader2,
  X,
  Plus,
  Trash2,
  Flame,
  Upload,
  RefreshCw,
} from "lucide-react"
import { useState, useEffect } from "react"
import { useQuery } from "@tanstack/react-query"
import toast, { toast as Toast } from "react-hot-toast"
import api from "@/lib/axios"
import { queryKeys } from "@/lib/queryKeys"
import DeleteAccountModal from "./DeleteAccountModal"
import useFeatures from "@/components/useFeatures"
import HelpAssistant from "../ai/HelpAssistant"
import useOwnerSettingsT from "@/components/TranslateOwner/useOwnerSettingsT"
import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"


// The keys must match the tab keys below (lower case), or no tab is ever locked
const TAB_FEATURE_MAP = {
  shop: "SHOP_SETTINGS_EDIT",
  branding: "SHOP_BRANDING_EDIT",
}


export default function OwnerSettingsPage() {
  const T = useOwnerSettingsT()
  const [activeTab, setActiveTab] = useState("account")
  const [shopInfo, setShopInfo] = useState(null)
  const [error, setError] = useState("")
  const [shop, setShop] = useState(null)

  const { hasFeature, loading: featuresLoading } = useFeatures()


  const TABS = [
    { key: "account", label: T.account, icon: User },
    { key: "shop", label: T.shop, icon: Store },
    { key: "branding", label: T.branding, icon: Palette },
    { key: "security", label: T.security, icon: ShieldCheck },
    { key: "policies", label: T.policies, icon: Bell }
  ]

  // useEffect(() => {
  //   api.get("/owner/shop")
  //     .then((res) => {
  //       setShop(res.data[0])
  //     })
  //     .finally(() => setLoading(false))
  // }, [])

  const { data: fetchedShop, isLoading: loading, isError: shopError } = useQuery({
    queryKey: queryKeys.owner.shop,
    queryFn: async () => {
      const resStatus = await api.get("/owner/shop")
      return resStatus.data?.[0] || null
    },
  })

  useEffect(() => {
    if (fetchedShop) setShopInfo(fetchedShop)
  }, [fetchedShop])

  useEffect(() => {
    if (shopError) setError("Failed to load shop info")
  }, [shopError])


  if (loading || featuresLoading) {
    return <DashboardLoader />
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">

      <main className="flex-1 mx-4 sm:mx-6 lg:mx-12 px-3 sm:px-4 py-4">

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">

          {/* SIDEBAR */}
          <aside className="md:sticky md:top-24 h-fit rounded-3xl bg-white p-4 sm:p-6 shadow-lg border border-gray-100">

            <h2 className="mb-4 text-xs font-semibold tracking-widest text-gray-400 hidden md:block">
              {T.settings}
            </h2>

            <nav className="flex md:block gap-2 md:space-y-1.5 overflow-x-auto md:overflow-visible pb-2 md:pb-0">

              {TABS.map(({ key, label, icon: Icon }) => {
                const requiredFeature = TAB_FEATURE_MAP[key]
                const isLocked = requiredFeature && !hasFeature(requiredFeature)

                return (
                  <button
                    key={key}
                    disabled={isLocked}
                    onClick={() => !isLocked && setActiveTab(key)}
                    className={`flex md:w-full items-center gap-2 md:gap-3 rounded-xl px-3 md:px-4 py-2 md:py-3 text-xs md:text-sm font-medium whitespace-nowrap transition-all
                  ${activeTab === key
                        ? "bg-primary/10 text-primary"
                        : "text-gray-700 hover:bg-gray-100"}
                  ${isLocked && "opacity-50 cursor-not-allowed"}
                `}
                  >
                    <Icon className="h-4 w-4" />

                    <span
                      className="truncate max-w-[110px] md:max-w-none"
                      title={label}
                    >
                      {label}
                    </span>

                    {isLocked && (
                      <span className="text-[10px] text-orange-600 font-semibold">
                        🔒
                      </span>
                    )}
                  </button>
                )
              })}

            </nav>
          </aside>

          {/* CONTENT */}
          <section className="no-lift md:col-span-3 rounded-3xl bg-white p-5 sm:p-8 shadow-lg border border-gray-100">

            <div className="mb-6 sm:mb-8">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                {T[activeTab]} {T.settings}
              </h1>

              <p className="mt-1 text-xs sm:text-sm text-gray-500">
                {T.settingsDesc(T[activeTab].toLowerCase())}
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-4 sm:p-6">

              {activeTab === "account" && <AccountSettings shop={shopInfo} />}

              {activeTab === "shop" && (
                <ShopSettings shopInfo={shopInfo} setShopInfo={setShopInfo} />
              )}

              {activeTab === "branding" && (
                <BrandingSettings
                  brandingInfo={shopInfo}
                  setBrandingInfo={setShopInfo}
                />
              )}

              {activeTab === "security" && <SecuritySettings />}

              {activeTab === "policies" && <PoliciesSettings />}

            </div>

          </section>

        </div>

        <HelpAssistant />

      </main>

      {/* FOOTER */}
      <footer className="py-4 text-center text-[11px] sm:text-xs text-gray-500 ">
        © {new Date().getFullYear()} All Rights Reserved by{" "}
        <span className="font-semibold text-gray-800">Qshopn</span>
      </footer>

    </div>
  )
}




function AccountSettings({ shop }) {
  const T = useOwnerSettingsT()
  const ownerName = localStorage.getItem("fullName")
  const ownerEmail = localStorage.getItem("email")

  if (!shop) {
    return <p className="text-sm text-red-500">
      <Loader2 className="h-4 w-4 animate-spin" />
    </p>
  }

  return (
    <>

      <div className="space-y-8">

        {/* ================= BASIC INFO ================= */}
        <section className="rounded-2xl border bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold tracking-wide text-gray-500 uppercase">
            {T.ownerShopInfo}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label={T.ownerName} value={ownerName} disabled />
            <Input label={T.email} type="email" value={ownerEmail} disabled />

            <Input label={T.shopName} value={shop.shopName} disabled />
            <Input label={T.publicCode} value={shop.publicCode} disabled />

            <Input label={T.category} value={shop.category} disabled />
            <Input label={T.whatsapp} value={shop.whatsappNumber} disabled />
          </div>
        </section>

        {/* ================= LOCATION ================= */}
        <section className="rounded-2xl border bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold tracking-wide text-gray-500 uppercase">
            {T.location}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input label={T.area} value={shop.area} disabled />
            <Input label={T.city} value={shop.city} disabled />
            <Input label={T.pincode} value={shop.pincode} disabled />
          </div>
        </section>

        {/* ================= SOCIAL ================= */}
        <section className="rounded-2xl border bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold tracking-wide text-gray-500 uppercase">
            {T.socialBranding}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label={T.instagram} value={shop.instagramId} disabled />
            <Input label={T.shortBio} value={shop.shortBio} disabled />
          </div>
        </section>

        {/* ================= SUBSCRIPTION ================= */}
        <section className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-white to-gray-50 p-6 shadow-md">
          {/* subtle top accent */}
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary to-blue-400" />

          <h3 className="mb-5 text-sm font-semibold tracking-wide text-gray-500 uppercase">
            {T.subscription}
          </h3>

          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">{T.plan}</span>
              <span className="rounded-lg bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-900">
                {shop.subscriptionPlan}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-gray-500">{T.status}</span>
              <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                {shop.subscriptionStatus}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-gray-500">{T.validTill}</span>
              <span className="font-medium text-gray-900">
                {shop.subscriptionEndDate
                  ? new Date(shop.subscriptionEndDate).toLocaleDateString()
                  : "—"}
              </span>
            </div>
          </div>
        </section>

        {/* ================= SHOP STATUS ================= */}
        <section className="flex items-center justify-between rounded-2xl border bg-white p-5 shadow-sm">
          <span className="text-sm font-medium text-gray-700">
            {T.shopStatus}
          </span>

          <span
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1 text-xs font-semibold
        ${shop.active
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
              }`}
          >
            <span
              className={`h-2 w-2 rounded-full
          ${shop.active ? "bg-green-500" : "bg-red-500"}
        `}
            />
            {shop.active ? "Active" : "Inactive"}
          </span>
        </section>

      </div>

    </>
  )
}



function ShopSettings({ shopInfo, setShopInfo }) {
  const [localInfo, setLocalInfo] = useState(shopInfo || {})
  const [loading, setLoading] = useState(false)
  const T = useOwnerSettingsT()
  useEffect(() => {
    if (shopInfo) setLocalInfo(shopInfo)
  }, [shopInfo])

  // shop.service.js



  const updateBusinessInfo = async (info) => {
    try {
      setLoading(true)

      const res = await api.post("/shop/onboarding/business-info", {
        shopName: info.shopName,
        category: info.category,
        whatsapp: info.whatsappNumber,
      })

      return res
    } finally {
      setLoading(false)
    }
  }

  const updateShopStatus = async (active) => {
    try {
      setLoading(true)

      const res = await api.patch("/owner/shop/status", {
        active,
      })

      return res
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateBusinessInfo = async () => {
    try {
      await updateBusinessInfo(localInfo)
      Toast.success(T.businessUpdateSuccess)
      setShopInfo(prev => ({ ...prev, ...localInfo }))
    } catch (err) {
      console.error(err)
      Toast.error(T.businessUpdateFail)
    }
  }

  const handleActivateShop = async () => {
    try {
      await updateShopStatus(true)

      Toast.success(T.shopActivated)

      setShopInfo(prev => ({ ...prev, active: true }))
    } catch (err) {
      console.error(err)

      Toast.error(T.shopActivateFail)
    }
  }

  const handleDeactivateShop = async () => {
    try {
      await updateShopStatus(false)

      Toast.success(T.shopDeactivated)

      setShopInfo(prev => ({ ...prev, active: false }))
    } catch (err) {
      console.error(err)

      Toast.error(T.shopDeactivateFail)
    }
  }

  if (!localInfo) return null

  return (
    <>
      <h3 className="mb-4 text-lg font-semibold text-gray-900">
        {T.shopSettings}
      </h3>

      <div className="space-y-5">

        {/* Shop Name */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            {T.shopName}
          </label>
          <Input
            value={localInfo.shopName}
            onChange={(e) =>
              setLocalInfo({ ...localInfo, shopName: e.target.value })
            }
          />
        </div>

        {/* Category */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            {T.category}
          </label>
          <Input
            value={localInfo.category}
            onChange={(e) =>
              setLocalInfo({ ...localInfo, category: e.target.value })
            }
          />
        </div>

        {/* WhatsApp */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            {T.whatsapp}
          </label>
          <Input
            value={localInfo.whatsappNumber}
            onChange={(e) =>
              setLocalInfo({ ...localInfo, whatsappNumber: e.target.value })
            }
          />
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 pt-2">
          <Button
            onClick={handleUpdateBusinessInfo}
            disabled={loading}
            className="flex items-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />

              </>
            ) : (
              T.saveChanges
            )}
          </Button>


        </div>

        {/* Current Status */}
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-600">{T.currentStatus}:</span>
          <span
            className={`rounded-full px-3 py-0.5 text-xs font-semibold
          ${shopInfo?.active
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
              }`}
          >
            {shopInfo?.active ? "Active" : "Inactive"}
          </span>
        </div>

        {/* Toggle Active */}
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            className="h-4 w-4 accent-green-600"
            checked={Boolean(shopInfo?.active)}
            disabled={loading}
            onChange={(e) =>
              // The checkbox changes the shop's status for real (it used to change only the form)
              e.target.checked ? handleActivateShop() : handleDeactivateShop()
            }
          />
          {T.enableShopVisibility}
        </label>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 pt-2">


          {!shopInfo?.active ? (
            <Button onClick={handleActivateShop}>
              {T.activateShop}
            </Button>
          ) : (
            <Button variant="destructive" onClick={handleDeactivateShop} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />

                </>
              ) : (
                T.deactivateShop
              )}

            </Button>
          )}
        </div>

      </div>
    </>
  )
}

// Quick client-side optimization: compress large static photos, leave animated GIFs 100% untouched
const compressImageIfNeeded = async (file) => {
  if (!file) return file
  // Never touch animated GIFs to preserve all animation frames
  const isGif =
    file.type === "image/gif" ||
    (file.type && file.type.toLowerCase().includes("gif")) ||
    (file.name && file.name.toLowerCase().endsWith(".gif")) ||
    (file.name && file.name.toLowerCase().includes(".gif"))

  if (isGif || file.size <= 1024 * 1024) {
    return file
  }

  const compressionPromise = new Promise((resolve) => {
    try {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = (e) => {
        const img = new Image()
        img.src = e.target.result
        img.onload = () => {
          try {
            const maxWidth = 1600
            const maxHeight = 1600
            let { width, height } = img
            if (width > maxWidth || height > maxHeight) {
              if (width > height) {
                height = Math.round((height * maxWidth) / width)
                width = maxWidth
              } else {
                width = Math.round((width * maxHeight) / height)
                height = maxHeight
              }
            }
            const canvas = document.createElement("canvas")
            canvas.width = width
            canvas.height = height
            const ctx = canvas.getContext("2d")
            ctx.drawImage(img, 0, 0, width, height)
            canvas.toBlob(
              (blob) => {
                if (!blob || blob.size >= file.size) {
                  resolve(file)
                } else {
                  resolve(
                    new File([blob], file.name.replace(/\.[^/.]+$/, ".webp"), {
                      type: "image/webp",
                      lastModified: Date.now(),
                    })
                  )
                }
              },
              "image/webp",
              0.85
            )
          } catch {
            resolve(file)
          }
        }
        img.onerror = () => resolve(file)
      }
      reader.onerror = () => resolve(file)
    } catch {
      resolve(file)
    }
  })

  // Timeout safety: if canvas compression takes longer than 1.5 seconds, use original file directly
  const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(file), 1500))
  return Promise.race([compressionPromise, timeoutPromise])
}

function BrandingSettings({ brandingInfo, setBrandingInfo }) {
  const [localBrand, setLocalBrand] = useState(brandingInfo || {})
  const [loading, setLoading] = useState(false)
  const [uploadingOffer, setUploadingOffer] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadingInfo, setUploadingInfo] = useState(null)
  const [optimisticPreview, setOptimisticPreview] = useState(null)
  const [deletingUrl, setDeletingUrl] = useState(null)
  const [deletingHeaderBanner, setDeletingHeaderBanner] = useState(false)
  const T = useOwnerSettingsT()

  useEffect(() => {
    if (brandingInfo) {
      const rawOffers = Array.isArray(brandingInfo.offerBanners) ? brandingInfo.offerBanners : []
      const isHeaderSameAsOffer = rawOffers.includes(brandingInfo.shopBannerUrl)
      setLocalBrand({
        ...brandingInfo,
        shopBannerUrl: isHeaderSameAsOffer ? "" : (brandingInfo.shopBannerUrl || "")
      })
    }
  }, [brandingInfo])

  const handleSaveBranding = async () => {
    try {
      const ONE_MB = 1024 * 1024
      if (localBrand.logo && localBrand.logo.size > ONE_MB) {
        toast.error(`Logo must be 1 MB or below (selected: ${(localBrand.logo.size / ONE_MB).toFixed(2)} MB).`)
        return
      }
      if (localBrand.banner && localBrand.banner.size > ONE_MB) {
        toast.error(`Header banner must be 1 MB or below (selected: ${(localBrand.banner.size / ONE_MB).toFixed(2)} MB).`)
        return
      }

      setLoading(true)
      toast.loading("Saving branding...", { id: "branding-toast" })
      const formData = new FormData()
      if (localBrand.logo) formData.append("logo", localBrand.logo)
      if (localBrand.banner) {
        formData.append("banner", localBrand.banner)
      } else if (!localBrand.shopBannerUrl) {
        formData.append("removeBanner", "true")
      }
      formData.append("shortBio", localBrand.shortBio || "")
      formData.append("instagramId", localBrand.instagramId || "")

      const res = await api.post("/shop/onboarding/branding", formData)

      const newLogoUrl = res.data?.logoUrl || localBrand.shopLogoUrl
      const newBannerUrl = localBrand.banner
        ? (res.data?.bannerUrl || localBrand.shopBannerUrl)
        : (localBrand.shopBannerUrl ? (res.data?.bannerUrl || localBrand.shopBannerUrl) : "")

      const updatedBrand = {
        ...localBrand,
        shopLogoUrl: newLogoUrl,
        shopBannerUrl: newBannerUrl,
        logo: null,
        banner: null
      }
      setLocalBrand(updatedBrand)
      setBrandingInfo(updatedBrand)
      toast.success("Branding info saved successfully!", { id: "branding-toast" })
    } catch (err) {
      console.error("Branding save error:", err)
      const errMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Failed to save branding info"
      toast.error(errMsg, { id: "branding-toast" })
    } finally {
      setLoading(false)
    }
  }

  const handleAddOfferBanner = async (file) => {
    if (!file) return

    const ONE_MB = 1024 * 1024

    const isGif =
      file.type === "image/gif" ||
      (file.type && file.type.toLowerCase().includes("gif")) ||
      (file.name && file.name.toLowerCase().endsWith(".gif")) ||
      (file.name && file.name.toLowerCase().includes(".gif"))

    // Strict 1 MB restriction for banner images and animated GIFs
    if (file.size > ONE_MB) {
      const sizeMb = (file.size / ONE_MB).toFixed(2)
      toast.error(`File is too large (${sizeMb} MB). Banner images and animated GIFs must be 1 MB or below.`)
      return
    }

    const sizeKb = Math.round(file.size / 1024)
    setUploadingInfo(`${file.name} (${sizeKb} KB)`)

    // 1. Instant optimistic local preview (0ms visual delay)
    const previewUrl = URL.createObjectURL(file)
    setOptimisticPreview(previewUrl)
    setUploadingOffer(true)
    setUploadProgress(5)

    try {
      // 2. Never touch animated GIFs to keep 100% of animation frames; compress large JPG/PNG
      const optimizedFile = isGif ? file : await compressImageIfNeeded(file)
      if (optimizedFile.size > ONE_MB) {
        toast.error(`Optimized file exceeds 1 MB limit (${(optimizedFile.size / ONE_MB).toFixed(2)} MB). Please choose a smaller file.`)
        return
      }
      setUploadProgress(10)

      const formData = new FormData()
      formData.append("file", optimizedFile)

      const res = await api.post("/owner/shops/offer-banners", formData, {
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const pct = Math.round((progressEvent.loaded / progressEvent.total) * 100)
            setUploadProgress(Math.min(99, Math.max(10, pct)))
            const loadedMb = (progressEvent.loaded / (1024 * 1024)).toFixed(1)
            const totalMb = (progressEvent.total / (1024 * 1024)).toFixed(1)
            setUploadingInfo(`${file.name} (${loadedMb} / ${totalMb} MB)`)
          }
        },
      })

      setUploadProgress(100)
      const updatedBanners = res.data?.offerBanners || []
      const updated = {
        ...localBrand,
        offerBanners: updatedBanners,
      }
      setLocalBrand(updated)
      setBrandingInfo(updated)
      toast.success(isGif ? "Animated GIF uploaded successfully!" : "Offer image uploaded successfully!")
    } catch (err) {
      console.error("Offer banner upload error:", err)
      const errMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Failed to upload offer banner"
      toast.error(errMsg)
    } finally {
      setUploadingOffer(false)
      setOptimisticPreview(null)
      setUploadingInfo(null)
      setUploadProgress(0)
    }
  }

  const handleReplaceOfferBanner = async (oldUrl, file) => {
    if (!file) return

    const ONE_MB = 1024 * 1024

    const isGif =
      file.type === "image/gif" ||
      (file.type && file.type.toLowerCase().includes("gif")) ||
      (file.name && file.name.toLowerCase().endsWith(".gif")) ||
      (file.name && file.name.toLowerCase().includes(".gif"))

    if (file.size > ONE_MB) {
      const sizeMb = (file.size / ONE_MB).toFixed(2)
      toast.error(`File is too large (${sizeMb} MB). Offer cards must be 1 MB or below.`)
      return
    }

    try {
      setDeletingUrl(oldUrl)
      toast.loading("Replacing banner...", { id: "replace-toast" })
      const optimizedFile = isGif ? file : await compressImageIfNeeded(file)
      if (optimizedFile.size > ONE_MB) {
        toast.error(`Optimized file exceeds 1 MB limit (${(optimizedFile.size / ONE_MB).toFixed(2)} MB). Please choose a smaller file.`, { id: "replace-toast" })
        return
      }

      const formData = new FormData()
      formData.append("file", optimizedFile)
      formData.append("replaceUrl", oldUrl)

      const res = await api.post("/owner/shops/offer-banners", formData)
      const updatedBanners = res.data?.offerBanners || []
      const updated = {
        ...localBrand,
        offerBanners: updatedBanners,
      }
      setLocalBrand(updated)
      setBrandingInfo(updated)
      toast.success(isGif ? "Animated GIF replaced successfully!" : "Offer image replaced successfully!", { id: "replace-toast" })
    } catch (err) {
      console.error("Offer banner replace error:", err)
      const errMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Failed to replace offer banner"
      toast.error(errMsg, { id: "replace-toast" })
    } finally {
      setDeletingUrl(null)
    }
  }

  const handleDeleteOfferBanner = async (bannerUrl) => {
    try {
      setDeletingUrl(bannerUrl)
      const res = await api.delete("/owner/shops/offer-banners", {
        params: { url: bannerUrl }
      })
      const updatedBanners = res.data?.offerBanners || []
      const updated = {
        ...localBrand,
        offerBanners: updatedBanners
      }
      setLocalBrand(updated)
      setBrandingInfo(updated)
      toast.success("Offer card deleted successfully")
    } catch (err) {
      console.error(err)
      toast.error("Failed to delete offer banner")
    } finally {
      setDeletingUrl(null)
    }
  }

  const handleDeleteHeaderBanner = async () => {
    // If it's a locally selected unsaved file
    if (localBrand.banner && !localBrand.shopBannerUrl?.startsWith("http")) {
      setLocalBrand({ ...localBrand, banner: null, shopBannerUrl: "" })
      toast.success("Header banner removed")
      return
    }

    try {
      setDeletingHeaderBanner(true)
      await api.delete("/owner/shops/header-banner")
      const updated = {
        ...localBrand,
        banner: null,
        shopBannerUrl: ""
      }
      setLocalBrand(updated)
      setBrandingInfo(updated)
      toast.success("Header banner removed successfully")
    } catch (err) {
      console.error(err)
      // Fallback: clear state locally and prompt save
      setLocalBrand({ ...localBrand, banner: null, shopBannerUrl: "" })
      toast.success("Header banner removed. Click 'Save Branding' to apply.")
    } finally {
      setDeletingHeaderBanner(false)
    }
  }

  return (
    <>
      <section className="rounded-2xl border bg-white p-6 shadow-sm space-y-6">

        {/* HEADER */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            {T.brandingTitle}
          </h3>
          <p className="text-sm text-gray-500">
            {T.brandingDesc}
          </p>
        </div>

        {/* FORM */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          <Input
            label={T.instagram}
            placeholder="@yourbrand"
            value={localBrand.instagramId || ""}
            onChange={(e) =>
              setLocalBrand({ ...localBrand, instagramId: e.target.value })
            }
          />

          <Input
            label={T.shortBio}
            placeholder={T.bioPlaceholder}
            value={localBrand.shortBio || ""}
            onChange={(e) =>
              setLocalBrand({ ...localBrand, shortBio: e.target.value })
            }
          />
        </div>

        {/* LOGO UPLOAD */}
        <div className="rounded-xl border border-dashed p-5 bg-gray-50">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {T.brandLogo}
          </label>

          <div className="flex items-center gap-4">
            {/* LOGO PREVIEW */}
            <div className="h-16 w-16 rounded-xl border bg-white flex items-center justify-center text-xs text-gray-400 overflow-hidden">
              <img
                src={localBrand.shopLogoUrl || "/placeholder-logo.png"}
                alt="Shop Logo"
                className="h-16 w-16 object-contain drop-shadow-md"
              />
            </div>

            <input
              type="file"
              accept="image/*,.gif,image/gif"
              className="text-sm"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  if (file.size > 1024 * 1024) {
                    const sizeMb = (file.size / (1024 * 1024)).toFixed(2)
                    toast.error(`Logo must be 1 MB or below (selected: ${sizeMb} MB).`)
                    e.target.value = ""
                    return
                  }
                  setLocalBrand({
                    ...localBrand,
                    logo: file,
                    shopLogoUrl: URL.createObjectURL(file),
                  })
                }
              }}
            />
          </div>

          <p className="mt-2 text-xs text-gray-500">
            {T.logoRecommendation}
          </p>
        </div>

        {/* PROMOTIONAL OFFER CARDS & BANNERS */}
        <div className="rounded-2xl border-2 border-amber-200/90 bg-gradient-to-b from-amber-50/50 via-white to-orange-50/20 p-5 md:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-gradient-to-tr from-amber-500 to-red-500 text-white shadow-xs">
                  <Flame className="h-4 w-4" />
                </span>
                <h4 className="text-base font-bold text-gray-900">
                  Promotional Offer Cards & Banners
                </h4>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Upload up to 5 promotional offer images or animated GIFs (Max 1 MB each). The customer storefront automatically adapts into a balanced, professional layout whether you upload 1, 2, 3, 4, or 5 cards.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                {(localBrand.offerBanners || []).length}/5 Offers Active (Max 1 MB each)
              </span>
              {(localBrand.offerBanners || []).length > 0 && (
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {(localBrand.offerBanners || []).length === 1 && "Layout: Full-Width Hero"}
                  {(localBrand.offerBanners || []).length === 2 && "Layout: Duo Split Grid"}
                  {(localBrand.offerBanners || []).length === 3 && "Layout: Bento 3-Card Showcase"}
                  {(localBrand.offerBanners || []).length >= 4 && "Layout: Multi-Card Grid"}
                </span>
              )}
            </div>
          </div>

          {/* 5 SLOTS GRID */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5 pt-1">
            {[0, 1, 2, 3, 4].map((index) => {
              const bannerUrl = (localBrand.offerBanners || [])[index]
              const isFirstEmpty = !bannerUrl && index === (localBrand.offerBanners || []).length
              const slotLabels = [
                "Card 1 (Primary Deal)",
                "Card 2 (Special Offer)",
                "Card 3 (Seasonal Promo)",
                "Card 4 (Featured Highlight)",
                "Card 5 (Exclusive Discount)"
              ]

              if (bannerUrl) {
                return (
                  <div
                    key={index}
                    className="relative group rounded-xl border border-gray-200 bg-white overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
                  >
                    <div className="px-2.5 py-1.5 bg-gray-50 border-b flex items-center justify-between text-[11px] font-semibold text-gray-700">
                      <span className="truncate">{slotLabels[index]}</span>
                      <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" title="Active on Public Shop" />
                    </div>

                    <div className="relative aspect-[3/4] w-full bg-gray-100 overflow-hidden flex items-center justify-center">
                      <img
                        src={bannerUrl}
                        alt={`Offer Card ${index + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {deletingUrl === bannerUrl && (
                        <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex items-center justify-center">
                          <Loader2 className="h-5 w-5 animate-spin text-red-500" />
                        </div>
                      )}
                    </div>

                    <div className="p-1.5 sm:p-2 bg-white flex items-center justify-between gap-1 border-t">
                      <label
                        className={`text-[10px] text-amber-800 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-1 rounded transition flex items-center gap-1 font-medium ${
                          deletingUrl === bannerUrl ? "opacity-50 pointer-events-none" : "cursor-pointer"
                        }`}
                        title="Replace this card with a new image"
                      >
                        <input
                          type="file"
                          accept="image/*,.gif,image/gif"
                          className="hidden"
                          disabled={deletingUrl === bannerUrl}
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) {
                              handleReplaceOfferBanner(bannerUrl, file)
                            }
                            e.target.value = ""
                          }}
                        />
                        <RefreshCw className="h-3 w-3" />
                        <span>Replace</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleDeleteOfferBanner(bannerUrl)}
                        disabled={deletingUrl === bannerUrl}
                        className="text-[10px] text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-2 py-1 rounded transition flex items-center gap-1 cursor-pointer font-medium disabled:opacity-50"
                        title="Delete offer card"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                )
              }

              if (isFirstEmpty) {
                if (optimisticPreview) {
                  return (
                    <div
                      key={index}
                      className="relative rounded-xl border border-amber-300 bg-white overflow-hidden shadow-md flex flex-col"
                    >
                      <div className="px-2.5 py-1.5 bg-amber-50 border-b flex items-center justify-between text-[11px] font-semibold text-amber-900">
                        <span className="truncate">{slotLabels[index]}</span>
                        <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                      </div>

                      <div className="relative aspect-[3/4] w-full bg-gray-100 overflow-hidden flex items-center justify-center">
                        <img
                          src={optimisticPreview}
                          alt="Uploading Preview"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center p-2 text-white">
                          <Loader2 className="h-5 w-5 animate-spin text-amber-400 mb-1" />
                          <span className="text-[11px] font-bold">Uploading {uploadProgress}%</span>
                          {uploadingInfo && (
                            <span className="text-[10px] text-amber-200 truncate max-w-[95%] text-center mt-0.5">
                              {uploadingInfo}
                            </span>
                          )}
                          <div className="w-24 bg-white/30 h-1.5 rounded-full mt-1.5 overflow-hidden">
                            <div
                              className="bg-amber-400 h-full transition-all duration-150"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                }

                return (
                  <label
                    key={index}
                    className="relative rounded-xl border-2 border-dashed border-amber-300 hover:border-amber-500 bg-amber-50/40 hover:bg-amber-50/80 cursor-pointer transition flex flex-col items-center justify-center p-3 sm:p-4 text-center min-h-[170px] sm:min-h-[220px] group"
                  >
                    <input
                      type="file"
                      accept="image/*,.gif,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          if (file.size > 1024 * 1024) {
                            const sizeMb = (file.size / (1024 * 1024)).toFixed(2)
                            toast.error(`File is too large (${sizeMb} MB). Offer cards must be 1 MB or below.`)
                            e.target.value = ""
                            return
                          }
                          handleAddOfferBanner(file)
                        }
                        e.target.value = ""
                      }}
                    />
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center group-hover:scale-110 transition shadow-xs">
                        <Plus className="h-4 w-4 sm:h-5 sm:w-5" />
                      </div>
                      <span className="text-[11px] sm:text-xs font-bold text-gray-800">
                        + Add {slotLabels[index].split(":")[0]}
                      </span>
                      <span className="text-[9px] sm:text-[10px] text-amber-700 font-semibold bg-amber-100/80 px-2 py-0.5 rounded-full">
                        Max 1 MB
                      </span>
                    </div>
                  </label>
                )
              }

              return (
                <div
                  key={index}
                  className="rounded-xl border border-dashed border-gray-200 bg-gray-50/60 flex flex-col items-center justify-center p-3 sm:p-4 text-center min-h-[170px] sm:min-h-[220px] opacity-60"
                >
                  <span className="text-[11px] sm:text-xs font-medium text-gray-400">
                    {slotLabels[index].split(":")[0]}
                  </span>
                  <span className="text-[9px] sm:text-[10px] text-gray-400 mt-1">Empty Slot</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* SHOP BANNER (OPTIONAL HEADER HERO BANNER) */}
        <div className="rounded-xl border border-dashed p-5 bg-gray-50 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label className="block text-sm font-semibold text-gray-800">
                Shop Top Header Banner (Optional Image or GIF, Max 1 MB)
              </label>
              <p className="text-xs text-gray-500 mt-0.5">
                Upload an optional wide hero banner (1 MB or below) to display above your offer cards at the top of the shop.
              </p>
            </div>
            {localBrand.shopBannerUrl && (
              <button
                type="button"
                onClick={handleDeleteHeaderBanner}
                disabled={deletingHeaderBanner}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 text-xs font-semibold transition cursor-pointer self-start sm:self-auto"
                title="Remove header banner"
              >
                {deletingHeaderBanner ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                <span>Remove Banner</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {localBrand.shopBannerUrl ? (
              <div className="w-full aspect-[16/7] sm:aspect-[21/9] md:h-36 rounded-xl border bg-white overflow-hidden flex items-center justify-center relative group shadow-sm">
                <img
                  src={localBrand.shopBannerUrl}
                  alt="Shop Banner Preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2.5 right-2.5">
                  <button
                    type="button"
                    onClick={handleDeleteHeaderBanner}
                    disabled={deletingHeaderBanner}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-md transition cursor-pointer"
                    title="Remove header banner"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full aspect-[16/7] sm:aspect-[21/9] md:h-28 rounded-xl border border-dashed bg-white flex flex-col items-center justify-center text-xs text-gray-400 gap-1 p-2 text-center">
                <span className="font-medium text-gray-500">No header banner uploaded yet</span>
                <span className="text-[11px] text-gray-400">Supports JPG, PNG, WebP, animated GIF (Max 1 MB)</span>
              </div>
            )}

            <input
              type="file"
              accept="image/*,.gif,image/gif"
              className="text-sm"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  if (file.size > 1024 * 1024) {
                    const sizeMb = (file.size / (1024 * 1024)).toFixed(2)
                    toast.error(`Header banner must be 1 MB or below (selected: ${sizeMb} MB).`)
                    e.target.value = ""
                    return
                  }
                  setLocalBrand({
                    ...localBrand,
                    banner: file,
                    shopBannerUrl: URL.createObjectURL(file),
                  })
                }
              }}
            />
          </div>
        </div>

        {/* ACTION */}
        <div className="flex justify-end pt-2">
          <Button
            onClick={handleSaveBranding}
            disabled={loading}
            className="px-6"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
              </>
            ) : (
              T.saveBranding
            )}
          </Button>
        </div>

      </section>
    </>
  )
}




function SecuritySettings() {
  const [open, setOpen] = useState(false)
  const T = useOwnerSettingsT()
  return (
    <section className="space-y-6">

      {/* HEADER */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900">
          {T.security}
        </h3>
        <p className="text-sm text-gray-500">
          {T.manageAccountSecurity}
        </p>
      </div>

      {/* DANGER ZONE */}
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 space-y-4">

        <div className="flex items-start gap-3">
          <div className="mt-1 h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
            <span className="text-red-600 text-sm font-bold">!</span>
          </div>

          <div>
            <p className="text-sm font-semibold text-red-700">
              {T.dangerZone}
            </p>
            <p className="text-sm text-red-600">
              {T.deleteWarningTitle}
            </p>

            <ul className="list-disc pl-5 mt-2 text-red-600 text-sm space-y-1">
              <li>{T.deletePoint1}</li>
              <li>{T.deletePoint2}</li>
              <li>{T.deletePoint3}</li>
              <li>{T.deletePoint4}</li>
            </ul>

            <p className="mt-2 text-red-600 text-sm">
              {T.deleteBackupWarning}
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            variant="destructive"
            className="px-5"
            onClick={() => setOpen(true)}
          >
            {T.deleteAccount}
          </Button>
        </div>
      </div>

      {/* MODAL */}
      <DeleteAccountModal open={open} onClose={setOpen} />

    </section>


  )
}

function PoliciesSettings() {
  const T = useOwnerSettingsT()
  return (
    <>
      <h3 className="text-lg font-semibold mb-6">{T.policies}</h3>

      <div className="space-y-6 text-sm text-gray-700">

        {/* Privacy Policy */}
        <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 p-6 shadow-sm  transition">
          <h4 className="flex items-center gap-4 mb-6">
            <span className="flex-1 h-px bg-gray-200" />

            <span className="flex items-center gap-2 text-sm font-semibold text-gray-900 px-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-100 text-green-600">
                <UserLockIcon className="h-4 w-4" />
              </span>
              {T.privacyPolicy}
            </span>

            <span className="flex-1 h-px bg-gray-200" />
          </h4>

          <ul className="space-y-2 text-sm text-gray-700">
            {T.privacyPoints.map((point, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-green-500">•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>


        {/* Terms & Conditions */}
        <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 p-6 shadow-sm hover:shadow-md transition">
          <h4 className="flex items-center gap-4 mb-6">
            <span className="flex-1 h-px bg-gray-200" />
            <span className="flex items-center gap-2 text-sm font-semibold text-gray-900 px-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                <BookCopy className="h-4 w-4" />
              </span>
              {T.terms}
            </span>
            <span className="flex-1 h-px bg-gray-200" />
          </h4>

          <ul className="space-y-2 text-sm text-gray-700">
            {T.termsPoints.map((point, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-blue-500">•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        {/* Refund & Cancellation */}
        <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 p-6 shadow-sm hover:shadow-md transition">
          <h4 className="flex items-center gap-4 mb-6">
            <span className="flex-1 h-px bg-gray-200" />
            <span className="flex items-center gap-2 text-sm font-semibold text-gray-900 px-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100 text-red-600">
                <RotateCcwSquareIcon className="h-4 w-4" />
              </span>
              {T.refundPolicy}
            </span>
            <span className="flex-1 h-px bg-gray-200" />
          </h4>

          <ul className="space-y-2 text-sm text-gray-700">
            {T.refundPoints.map((point, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-red-500">•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        {/* Shipping & Delivery */}
        <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 p-6 shadow-sm hover:shadow-md transition">
          <h4 className="flex items-center gap-4 mb-6">
            <span className="flex-1 h-px bg-gray-200" />
            <span className="flex items-center gap-2 text-sm font-semibold text-gray-900 px-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-purple-600">
                <TruckElectricIcon className="h-4 w-4" />
              </span>
              {T.shippingPolicy}
            </span>
            <span className="flex-1 h-px bg-gray-200" />
          </h4>

          <ul className="space-y-2 text-sm text-gray-700">
            {T.shippingPoints.map((point, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-purple-500">•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        {/* Payment Policy */}
        <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 p-6 shadow-sm hover:shadow-md transition">
          <h4 className="flex items-center gap-4 mb-6">
            <span className="flex-1 h-px bg-gray-200" />
            <span className="flex items-center gap-2 text-sm font-semibold text-gray-900 px-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
                <CreditCardIcon className="h-4 w-4" />
              </span>
              {T.paymentPolicy}
            </span>
            <span className="flex-1 h-px bg-gray-200" />
          </h4>

          <ul className="space-y-2 text-sm text-gray-700">
            {T.paymentPoints.map((point, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-emerald-500">•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        {/* User Responsibility */}
        <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 p-6 shadow-sm hover:shadow-md transition">
          <h4 className="flex items-center gap-4 mb-6">
            <span className="flex-1 h-px bg-gray-200" />
            <span className="flex items-center gap-2 text-sm font-semibold text-gray-900 px-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                <User className="h-4 w-4" />
              </span>
              {T.userResponsibility}
            </span>
            <span className="flex-1 h-px bg-gray-200" />
          </h4>

          <ul className="space-y-2 text-sm text-gray-700">
            {T.userPoints.map((point, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-orange-500">•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>


      </div>
    </>
  )
}





function Input({ label, ...props }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        {...props}
        className="w-full rounded-lg border px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
      />
    </div>
  )
}




