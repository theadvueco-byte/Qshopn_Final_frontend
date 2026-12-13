import OnboardingLayout from "@/components/onboarding/OnboardingLayout"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { useNavigate } from "react-router-dom"
import { useState } from "react"
import api from "@/lib/axios"
import { useTranslation } from "react-i18next"


export default function Address() {
    const { t } = useTranslation();
  
  const navigate = useNavigate()
  const [fullAddress, setFullAddress] = useState("")
  const [street, setStreet] = useState("")
  const [loading, setLoading] = useState(false)

  const [area, setArea] = useState("")
  const [city, setCity] = useState("")
  const [pincode, setPincode] = useState("")
  const [upiId, setUpiId] = useState("")
  const [error, setError] = useState("")

  const handleContinue = async () => {
    setError("")

    // Check the form before sending
    if (!fullAddress.trim()) {
      setError(t("onboarding.errors.addressRequired"))
      return
    }
    if (!city.trim()) {
      setError(t("onboarding.errors.cityRequired"))
      return
    }
    if (!/^\d{6}$/.test(String(pincode).trim())) {
      setError(t("onboarding.errors.pincodeInvalid"))
      return
    }

    try {
      setLoading(true)

      await api.post("/shop/onboarding/address", {
        fullAddress: fullAddress.trim(),
        street,
        area,
        city: city.trim(),
        pincode: String(pincode).trim(),
        upiId: upiId.trim(),
      })

      navigate("/onboarding/branding") // next step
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
      step={2}
      title={t("onboarding.address.title")}
      description={t("onboarding.address.description")}
      imageSrc="/on-boarding/address-preview.jpg"

    >
      <div className="space-y-8">

        {/* FULL ADDRESS */}
        <div className="space-y-1">
          <label className="text-sm font-medium text-gray-700">
            {t("onboarding.address.fullAddress")}
          </label>
          <Textarea
            placeholder={t("onboarding.address.fullAddressPlaceholder")}
            value={fullAddress}
            onChange={(e) => setFullAddress(e.target.value)}
            className="h-24 rounded-xl border-gray-300 focus:border-gray-900"
          />
          <p className="text-xs text-gray-500">
            {t("onboarding.address.fullAddressHelp")}
          </p>
        </div>

        {/* LANDMARK */}
        <div className="space-y-1">
          <label className="text-sm font-medium text-gray-700">
            {t("onboarding.address.landmark")}
          </label>
          <Input
            placeholder={t("onboarding.address.landmarkPlaceholder")}
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="h-11 rounded-xl"
          />
          <p className="text-xs text-gray-500">
            {t("onboarding.address.landmarkHelp")}
          </p>
        </div>

        {/* CITY & PINCODE */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              {t("onboarding.address.city")}
            </label>
            <Input
              placeholder={t("onboarding.address.cityPlaceholder")}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              {t("onboarding.address.pincode")}
            </label>
            <Input
              type="number"
              placeholder={t("onboarding.address.pincodePlaceholder")}
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
        </div>

        {/* UPI ID */}
        <div className="space-y-1">
          <label className="text-sm font-medium text-gray-700">
            {t("onboarding.address.upiId")}
          </label>
          <Input
            placeholder={t("onboarding.address.upiIdPlaceholder")}
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            className="h-11 rounded-xl"
          />
          <p className="text-xs text-gray-500">
            {t("onboarding.address.upiIdHelp")}
          </p>
        </div>

        {/* CTA */}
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

        {/* ERROR */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center">
            <p className="text-sm text-red-600 font-medium">{error}</p>
          </div>
        )}

      </div>
    </OnboardingLayout>

  )
}
