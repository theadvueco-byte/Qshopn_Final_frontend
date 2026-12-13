import OnboardingLayout from "@/components/onboarding/OnboardingLayout"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { useNavigate } from "react-router-dom"
import { useState } from "react"
import api from "@/lib/axios"
import { useTranslation } from "react-i18next"


export default function Branding() {
  const navigate = useNavigate()
  const{t} = useTranslation();
  const [logo, setLogo] = useState(null)
  const [shortBio, setShortBio] = useState("")
  const [instagramId, setInstagramId] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleContinue = async () => {
    try {
      setError("")
      setLoading(true)

      if (!logo) {
        setError(t("onboarding.branding.logoRequired"))
        return
      }

      // Only a picture can be a logo
      if (!String(logo.type || "").startsWith("image/")) {
        setError(t("onboarding.errors.logoInvalidType"))
        return
      }

      const formData = new FormData()
      formData.append("logo", logo)
      formData.append("shortBio", shortBio)
      formData.append("instagramId", instagramId)

      await api.post(
        "/shop/onboarding/branding",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      )

      navigate("/onboarding/location") // next step
    } catch (err) {
      setError(
        err.response?.data?.message || t("onboarding.errors.submitFailed")
      )
    } finally {
      setLoading(false)
    }
  }


  return (
    <OnboardingLayout
      step={3}
      title={t("onboarding.branding.title")}
      description={t("onboarding.branding.description")}
      imageSrc="/on-boarding/branding-preview.jpg"

    >
      <div className="space-y-8">

        {/* STORE LOGO */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            {t("onboarding.branding.logo")}
          </label>
    
          {/* Logo Upload Card */}
          <div className="relative flex items-center justify-center h-28 w-full rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 hover:border-gray-400 hover:bg-gray-100 transition cursor-pointer">

            {/* Preview uploaded image */}
            {logo ? (
              <img
                src={URL.createObjectURL(logo)}
                alt={t("onboarding.branding.logo")}
                className="h-24 w-24 object-contain rounded-xl"
              />
            ) : (
              <span className="text-gray-400 text-sm">
                {t("onboarding.branding.logoPlaceholder")}
              
              </span>
            )}

            {/* Hidden file input */}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setLogo(e.target.files[0])}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>

          <p className="text-xs text-gray-500">
            {t("onboarding.branding.logoHelp")}
          </p>
        </div>


        {/* SHORT BIO */}
        <div className="space-y-1">
          <label className="text-sm font-medium text-gray-700">
            {t("onboarding.branding.shortBio")}
          </label>
          <Textarea
            placeholder={t("onboarding.branding.shortBioPlaceholder")}
            maxLength={120}
            value={shortBio}
            onChange={(e) => setShortBio(e.target.value)}
            className="h-24 rounded-xl border-gray-300 focus:border-gray-900"
          />
          <p className="text-xs text-gray-500">
            {t("onboarding.branding.shortBioHelp")}
          </p>
        </div>

        {/* INSTAGRAM ID */}
        <div className="space-y-1">
          <label className="text-sm font-medium text-gray-700">
            {t("onboarding.branding.instagramId")}
          </label>
          <Input
            placeholder={t("onboarding.branding.instagramIdPlaceholder")}
            value={instagramId}
            onChange={(e) => setInstagramId(e.target.value)}
            className="h-11 rounded-xl"
          />
          <p className="text-xs text-gray-500">
            {t("onboarding.branding.instagramIdHelp")}
          </p>
        </div>

        {/* CTA BUTTON */}
        <div className="pt-4">
          <Button
            className="w-full h-12 text-base rounded-xl shadow-lg transition-all
                    disabled:opacity-60"
            onClick={handleContinue}
            disabled={loading}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                {t("onboarding.info.continueLoading")}
              </span>
            ) : (
              t("onboarding.info.continue")
            )}
          </Button>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center">
            <p className="text-sm text-red-600 font-medium">{error}</p>
          </div>
        )}

      </div>
    </OnboardingLayout>

  )
}
