import { QRCodeCanvas } from "qrcode.react"
import { useEffect, useState } from "react"
import OnboardingLayout from "@/components/onboarding/OnboardingLayout"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import api from "@/lib/axios"
import toast from "react-hot-toast"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"


export default function Upi() {
  const navigate = useNavigate()
  const {t} = useTranslation() // ⭐ NEW: Translation hook
  const [upiLink, setUpiLink] = useState("")
  const [loading, setLoading] = useState(false)
  const [file, setFile] = useState(null)
  const [error, setError] = useState("")

  // Fetch UPI link
  useEffect(() => {
    const fetchUpiLink = async () => {
      try {
        const res = await api.get("/shop/onboarding/upi-link")
        setUpiLink(res.data.upiLink)
      } catch (err) {
        setError(t("onboarding.upi.fetchUpiLinkFailed"))
      }
    }

    fetchUpiLink()
  }, [])

  const handleSubmit = async () => {
    if (!file) {
      toast.error(t("onboarding.upi.uploadScreenshot"))
      return
    }
    const toastId = toast.loading(t("onboarding.upi.submittingVerification"))

    try {
      setLoading(true)

      const formData = new FormData()
      formData.append("screenshot", file)

      await api.post("/shop/onboarding/upi-verification", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })

      toast.success(t("onboarding.upi.verificationSubmitted"), { id: toastId })
      setTimeout(() => navigate("/owner/home"), 1000)

    } catch (err) {
      toast.error(t("onboarding.upi.verificationFailed"), { id: toastId })
    } finally {
      setLoading(false)
    }

  }


  return (
    <OnboardingLayout
      step={5}
      title={t("onboarding.upi.verifyUpi")}
      description={t("onboarding.upi.upiDescription")}
      imageSrc="/on-boarding/upi-preview.jpg"

    >
      <div className="space-y-6">

        {/* Info Banner */}
        <div className="rounded-xl bg-gradient-to-r  to-white border  p-5 text-sm text-green-700 shadow-sm">
          <p className="font-medium">{t("onboarding.upi.upiInfo")}</p>
          <p className="mt-1  text-xs">
            {t("onboarding.upi.upiRefundInfo")}
          </p>
        </div>

        {/* QR Section */}
        {upiLink && (
          <div className="flex flex-col items-center gap-4 p-4 rounded-xl bg-white border border-gray-100 shadow-md">
            <QRCodeCanvas value={upiLink} size={220} className="rounded-lg shadow-sm" />
            <p className="text-sm text-gray-600 text-center">
              {t("onboarding.upi.scanQrCode")}
            </p>

            <Button
              variant="outline"
              onClick={() => window.open(upiLink)}
              className="w-full"
            >
              {t("onboarding.upi.openInApp")}
            </Button>
          </div>
        )}

        {/* Upload Proof */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            {t("onboarding.upi.uploadScreenshot")}
          </label>

          <div className="relative flex items-center justify-center w-full h-16 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50   transition-all cursor-pointer">
            <Input
              type="file"
              accept="image/png, image/jpeg"
              onChange={(e) => {
                const chosen = e.target.files[0]
                // The page says "max 2MB": enforce it
                if (chosen && chosen.size > 2 * 1024 * 1024) {
                  toast.error(t("onboarding.errors.fileTooLarge"))
                  setFile(null)
                  return
                }
                setFile(chosen)
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="text-center text-sm text-gray-500">
              {file ? file.name : t("onboarding.upi.dragFile")}
            </div>
          </div>

          <p className="text-xs text-gray-500">
            {t("onboarding.upi.acceptedFormats")}
          </p>
        </div>


        {/* Error */}
        {error && (
          <p className="text-sm text-red-500 text-center">{error}</p>
        )}

        {/* Finish */}
        <Button
          className="w-full py-6 text-base shadow-md"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? t("onboarding.upi.submitting") : t("onboarding.upi.finishOnboarding")}
        </Button>
      </div>
    </OnboardingLayout>

  )

}
