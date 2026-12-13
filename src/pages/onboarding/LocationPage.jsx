import OnboardingLayout from "@/components/onboarding/OnboardingLayout"
import { Button } from "@/components/ui/button"
import { useNavigate } from "react-router-dom"
import { useState } from "react"
import api from "@/lib/axios"
import LocationCapture from "./LocationCapture"
import { useTranslation } from "react-i18next"

export default function Location() {
  const navigate = useNavigate()
  const {t} = useTranslation() // ⭐ NEW: Translation hook
  const [shopPhoto, setShopPhoto] = useState(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [gpsLocation, setGpsLocation] = useState("")


  const handleContinue = async () => {
    try {
      setError("")
      setLoading(true)

      if (!shopPhoto) {
        setError(t("onboarding.location.shopPhotoRequired"))
        return
      }

      if (!gpsLocation) {
        setError(t("onboarding.location.gpsLocationRequired"))
        return
      }

      const formData = new FormData()
      formData.append("shopPhoto", shopPhoto)
      formData.append("gpsLocation", gpsLocation) // ⭐ NEW

      await api.post("/shop/onboarding/location-proof", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })

      navigate("/onboarding/upi-verify")
    } catch (err) {
      setError(err.response?.data?.message || t("onboarding.location.uploadFailed"))
    } finally {
      setLoading(false)
    }
  }



  return (
    <OnboardingLayout
      step={4}
      title={t("onboarding.location.title")}
      description={t("onboarding.location.description")}
      imageSrc="/on-boarding/location-preview.jpg"

    >
      <div className="space-y-6">

        {/* Shop Photo Upload */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            {t("onboarding.location.shopPhoto")}
          </label>

          <div className="relative flex items-center justify-center h-40 w-full rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 hover:border-gray-400 hover:bg-gray-100 transition cursor-pointer">

            {/* Preview uploaded photo */}
            {shopPhoto ? (
              <img
                src={URL.createObjectURL(shopPhoto)}
                alt="Shop Front"
                className="h-36 object-contain rounded-xl"
              />
            ) : (
              <span className="text-gray-400 text-sm">
                {t("onboarding.location.shopPhotoPlaceholder")}
              </span>
            )}

            {/* Hidden file input */}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setShopPhoto(e.target.files[0])}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>

          <p className="text-xs text-gray-500">
            {t("onboarding.location.shopPhotoHelp")}
          
          </p>
        </div>

        {/* Location Info Card */}
        <div className="flex items-center gap-2 rounded-xl border bg-gradient-to-r p-4 text-sm text-gray-600 shadow-sm">
          
          <LocationCapture onLocation={setGpsLocation} />

        </div>

        {/* CTA Button */}
        <Button
          className="w-full py-6 text-base shadow-md"
          onClick={handleContinue}
          disabled={loading}
        >
          {loading ? t("onboarding.location.submitting") : t("onboarding.location.continue")}
        </Button>

        {error && (
          <p className="mt-2 text-center text-sm text-red-600">
            {error}
          </p>
        )}

      </div>
    </OnboardingLayout>

  )
}
