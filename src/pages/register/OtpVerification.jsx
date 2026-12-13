import { Button } from "@/components/ui/button"
import { useNavigate } from "react-router-dom";
import api from "@/lib/axios"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import { useRef } from "react";
import { useTranslation } from "react-i18next";


// The server allows one new code every 30 seconds
const RESEND_WAIT_SECONDS = 30

export default function OtpVerification({ autoSend = false }) {
  const navigate = useNavigate();
  const { t } = useTranslation()
  const [secondsLeft, setSecondsLeft] = useState(autoSend ? 0 : RESEND_WAIT_SECONDS)
  const [resending, setResending] = useState(false)
  const [otp, setOtp] = useState(["", "", "", "", "", ""])
  const [loading, setLoading] = useState(false)
  const inputRefs = useRef([]);

  const [error, setError] = useState("")

  const registerEmail = localStorage.getItem("registerEmail") || ""

  const handleVerifyOtp = async () => {
    const finalOtp = otp.join("")

    // Check the code first, so no "verifying" message is left hanging
    if (finalOtp.length !== 6) {
      setError(t("otp.enterComplete"))
      return
    }

    setError("")
    setLoading(true)
    const toastId = toast.loading(t("otp.verifying"))

    try {
      await api.post("/auth/verify-email-otp", {
        email: registerEmail,
        otp: finalOtp,
      })
      toast.success(t("otp.success"), { id: toastId })

      navigate("/login")

    } catch (err) {
      setError(err.response?.data?.message || t("otp.invalid"))
      toast.error(t("otp.invalid"), { id: toastId })

    } finally {
      setLoading(false)
    }
  }
  // Asks the server to email a new code (the code is only ever sent to the email address)
  const handleResend = async () => {
    if (!registerEmail) {
      setError(t("otp.noEmail"))
      return
    }
    setError("")
    setResending(true)
    try {
      await api.post("/auth/resend-otp", { email: registerEmail }, { timeout: 30000 })
      toast.success(t("otp.resent"))
      setOtp(["", "", "", "", "", ""])
      inputRefs.current[0]?.focus()
      setSecondsLeft(RESEND_WAIT_SECONDS)
    } catch (err) {
      setError(err.response?.data?.message || t("otp.resendFailed"))
    } finally {
      setResending(false)
    }
  }

  useEffect(() => {
    inputRefs.current[0]?.focus();
  },[]);

  // Count down to the next allowed "Resend"
  useEffect(() => {
    if (secondsLeft <= 0) return
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [secondsLeft])

  // Coming from the login page ("Email not verified"): send a fresh code at once
  useEffect(() => {
    if (autoSend) handleResend()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])


  return (
    <>
      <h2 className="text-2xl font-bold text-gray-900">
        {t("otp.title")}
      </h2>

      <p className="mt-2 text-sm text-gray-600">
        {t("otp.subtitle", { email: registerEmail })}
      </p>

      <div className="mt-6 flex justify-between gap-2">
        {[...Array(6)].map((_, i) => (
          <input
            key={i}
            ref={(el) => (inputRefs.current[i] = el)}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={otp[i]}
            onChange={(e) => {
              const value = e.target.value.replace(/[^0-9]/g, "");
              if (!value) return;

              const newOtp = [...otp];
              newOtp[i] = value;
              setOtp(newOtp);

              // 👉 Move to next input
              if (i < 5) {
                inputRefs.current[i + 1]?.focus();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace") {
                if (otp[i]) {
                  const newOtp = [...otp];
                  newOtp[i] = "";
                  setOtp(newOtp);
                } else if (i > 0) {
                  inputRefs.current[i - 1]?.focus();
                }
              }
            }}
            onPaste={(e) => {
              e.preventDefault();
              const paste = e.clipboardData.getData("text").replace(/[^0-9]/g, "");
              if (paste.length !== 6) return;

              const newOtp = paste.split("").slice(0, 6);
              setOtp(newOtp);

              inputRefs.current[5]?.focus();
            }}
            className="
        h-12 w-12 rounded-lg border text-center text-lg
        focus:ring-2 focus:ring-primary
        outline-none
      "
          />
        ))}
      </div>


      <Button className="mt-6 w-full" onClick={handleVerifyOtp} disabled={loading}>
        {loading ? t("otp.loading") : t("otp.submit")}
      </Button>

      {error && (
        <p className="mt-2 text-center text-sm text-red-600">
          {error}
        </p>
      )}

      <p className="mt-4 text-center text-xs text-gray-500">{t("otp.checkSpam")}</p>
      <button
        type="button"
        onClick={handleResend}
        disabled={resending || secondsLeft > 0}
        className="mt-2 block w-full text-center text-sm font-medium text-primary disabled:cursor-not-allowed disabled:text-gray-400"
      >
        {secondsLeft > 0 ? t("otp.resendIn", { seconds: secondsLeft }) : t("otp.resend")}
      </button>

    </>
  )
}
