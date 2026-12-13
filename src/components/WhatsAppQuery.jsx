import { useState } from "react"
import { Button } from "@/components/ui/button"
import api from "@/lib/axios"
import { useTranslation } from "react-i18next"

export default function WhatsAppQuery() {
  const [step, setStep] = useState(1)
  const [phone, setPhone] = useState("")
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState(false)
  const handleSubmit = async (e) => {
    e.preventDefault()

    // STEP 1 → just move to step 2
    if (step === 1) {
      // Digits only (spaces, dashes and a leading + are allowed), 10 to 15 digits
      if (!/^\+?\d{10,15}$/.test(phone.replace(/[\s-]/g, ""))) {
        alert(t("contact.invalidPhone"))
        return
      }
      setStep(2)
      return
    }

    // STEP 2 → submit API
    try {
      setLoading(true)

      await api.post("/api/public/support/contact", {
        phone,
        message,
      })

      alert(t("contact.success"))

      // Reset form
      setPhone("")
      setMessage("")
      setStep(1)

    } catch (error) {
      console.error(error)
      alert(t("contact.error"))
    } finally {
      setLoading(false)
    }
  }

  const { t } = useTranslation()

  return (
    <div className="mx-auto mt-24 max-w-xl text-center">
      <h2 className="text-5xl text-left font-bold text-gray-900">
        {t("contact.title")}

      </h2>

      <p className="mt-3 text-left text-gray-600">
        {t("contact.desc")}
      </p>

      <form className="mt-8" onSubmit={handleSubmit}>
        <div className="rounded-xl border bg-white p-2 shadow-sm">
          <div className="flex items-center">
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t("contact.phonePlaceholder")}
              className="flex-1 px-4 py-3 text-sm outline-none"
            />

            <Button
              type="submit"
              disabled={loading}
              className="ml-2 px-6"
            >
              {loading
                ? t("contact.sending")
                : step === 1
                  ? t("contact.continue")
                  : t("contact.requestCallback")}
            </Button>

          </div>

          {step === 2 && (
            <div className="mt-4 border-t px-4 pt-4">
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t("contact.messagePlaceholder")}
                className="w-full resize-none text-sm outline-none"
              />
            </div>
          )}
        </div>
      </form>
    </div>
  )
}
