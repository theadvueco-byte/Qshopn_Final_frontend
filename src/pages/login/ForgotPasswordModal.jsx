import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import api from "@/lib/axios"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import toast from "react-hot-toast"

// The email is sent by the server, which can be slow: stop waiting after this time
const REQUEST_TIMEOUT_MS = 30000

export default function ForgotPasswordModal({ open, onClose }) {
  const { t } = useTranslation()
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  // Same cleaning as login and registration (the server stores emails in lower case)
  const cleanEmail = email.trim().toLowerCase()

  const messageFor = (e, fallback) =>
    e.code === "ECONNABORTED"
      ? t("forgotPassword.timeout")
      : e.response?.data?.message || fallback

  const sendOtp = async () => {
    try {
      setLoading(true)
      setError("")
      // "params" encodes the email, so characters such as "+" are not lost
      await api.post("/api/auth/password-reset/request", null, {
        params: { email: cleanEmail },
        timeout: REQUEST_TIMEOUT_MS,
      })
      toast.success(t("forgotPassword.otpSent"))
      setStep(2)
    } catch (e) {
      setError(messageFor(e, t("forgotPassword.sendFailed")))
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async () => {
    try {
      setLoading(true)
      setError("")
      await api.post(
        "/api/auth/password-reset/verify-otp",
        { email: cleanEmail, otp: otp.trim() },
        { timeout: REQUEST_TIMEOUT_MS }
      )
      toast.success(t("forgotPassword.otpVerified"))
      setStep(3)
    } catch (e) {
      setError(messageFor(e, t("forgotPassword.invalidOtp")))
    } finally {
      setLoading(false)
    }
  }

  const resetPassword = async () => {
    try {
      setLoading(true)
      setError("")
      await api.post(
        "/api/auth/password-reset/reset",
        { email: cleanEmail, newPassword },
        { timeout: REQUEST_TIMEOUT_MS }
      )
      toast.success(t("forgotPassword.success"))
      onClose(false)
      setStep(1)
      setOtp("")
      setNewPassword("")
    } catch (e) {
      setError(messageFor(e, t("forgotPassword.resetFailed")))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <h3 className="text-lg font-semibold">{t("forgotPassword.title")}</h3>
          <p className="text-sm text-gray-500">
            {t("forgotPassword.subtitle")}
          </p>
          <p className="text-sm text-gray-500">
            {t("forgotPassword.spamNote")}
          </p>
        </DialogHeader>

        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-4">
            <Input
              type="email"
              placeholder={t("forgotPassword.emailPlaceholder")}
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
            <Button
              className="w-full"
              disabled={!cleanEmail || loading}
              onClick={sendOtp}
            >
              {loading ? t("forgotPassword.sending") : t("forgotPassword.sendOtp")}
            </Button>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-4">
            <Input
              placeholder={t("forgotPassword.otpPlaceholder")}
              value={otp}
              onChange={e => setOtp(e.target.value)}
            />
            <Button
              className="w-full"
              disabled={!otp || loading}
              onClick={verifyOtp}
            >
              {loading ? t("forgotPassword.verifying") : t("forgotPassword.verifyOtp")}
            </Button>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-4">
            <Input
              type="password"
              placeholder={t("forgotPassword.newPassword")}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
            />
            <Button
              className="w-full"
              disabled={!newPassword || loading}
              onClick={resetPassword}
            >
              {loading ? t("forgotPassword.resetting") : t("forgotPassword.resetPassword")}
            </Button>
          </div>
        )}

        {error && (
          <p className="text-sm text-red-600 text-center">
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
