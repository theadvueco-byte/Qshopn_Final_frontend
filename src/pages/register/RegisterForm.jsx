import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import OtpVerification from "./OtpVerification"
import PhoneInputField from "./PhoneInputField"
import { RotateCcw, Eye, EyeOff } from "lucide-react"
import api from "@/lib/axios"
import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"

const REQUEST_TIMEOUT_MS = 30000

/** Password rules, shown under the Password and Confirm Password fields. */
function getPasswordErrors(password, confirmPassword) {
  const newErrors = {}

  if (!password) {
    newErrors.password = "Password is required"
  } else if (password.length < 8) {
    newErrors.password = "Password must be at least 8 characters"
  } else if (!/[A-Z]/.test(password)) {
    newErrors.password = "Password must contain at least one uppercase letter"
  } else if (!/[0-9]/.test(password)) {
    newErrors.password = "Password must contain at least one number"
  }

  if (!confirmPassword) {
    newErrors.confirmPassword = "Please confirm your password"
  } else if (password !== confirmPassword) {
    newErrors.confirmPassword = "Passwords do not match"
  }

  return newErrors
}

export default function RegisterForm() {
  const { t } = useTranslation()
  // /register?verify=1 (from the login page) opens the OTP step for an account that is not verified yet
  const comingToVerify =
    new URLSearchParams(window.location.search).get("verify") === "1" &&
    Boolean(localStorage.getItem("registerEmail"))
  const [otpStep, setOtpStep] = useState(comingToVerify)
  const [captcha, setCaptcha] = useState("")
  const [loading, setLoading] = useState(false)

  const [captchaInput, setCaptchaInput] = useState("")
  const [error, setError] = useState("")
  const [errors, setErrors] = useState({})
  const [fieldErrors, setFieldErrors] = useState({})

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  })

  // The captcha stays locked until the password is valid and confirmed
  const passwordReady =
    Object.keys(getPasswordErrors(form.password, form.confirmPassword)).length === 0

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev))
  }

  // Generate random code
  const generateCaptcha = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    let code = ""
    for (let i = 0; i < 5; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setCaptcha(code)
  }

  useEffect(() => {
    generateCaptcha()
  }, [])

  const validatePassword = () => {
    const newErrors = getPasswordErrors(form.password, form.confirmPassword)
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Checks every field and returns the message for each wrong one
  const validateFields = () => {
    const found = {}
    const email = form.email.trim()

    if (!form.fullName.trim()) {
      found.fullName = t("register.fullNameRequired")
    }
    if (!email) {
      found.email = t("register.emailRequired")
    } else if (!/^\S+@\S+\.\S+$/.test(email)) {
      found.email = t("register.emailInvalid")
    }
    // The server needs the country code + number to be 8 to 20 characters
    if ((form.phone || "").replace(/\D/g, "").length < 8) {
      found.phone = t("register.phoneInvalid")
    }
    return found
  }

  const handleRegister = async (e) => {
    e.preventDefault()

    // 1. Block the form while any field is wrong
    const found = validateFields()
    setFieldErrors(found)
    const passwordOk = validatePassword()
    if (Object.keys(found).length > 0 || !passwordOk) {
      setError("")
      return
    }

    // 2. Check the captcha
    if (captchaInput.toUpperCase() !== captcha) {
      setError(t("register.captchaError"))
      generateCaptcha()
      setCaptchaInput("")
      return
    }

    try {
      setError("")
      setLoading(true)

      await api.post(
        "/auth/register",
        {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone,
          password: form.password,
          confirmPassword: form.confirmPassword,
        },
        { timeout: REQUEST_TIMEOUT_MS }
      )

      localStorage.setItem("registerEmail", form.email.trim())
      setOtpStep(true)
    } catch (err) {
      if (err.code === "ECONNABORTED") {
        setError(t("register.timeout"))
      } else {
        setError(err.response?.data?.message || t("register.failed"))
      }
      generateCaptcha()
      setCaptchaInput("")
    } finally {
      setLoading(false)
    }
  }

  // Show the password messages live while the owner types
  useEffect(() => {
    if (form.password || form.confirmPassword) {
      validatePassword()
    }
  }, [form.password, form.confirmPassword])

  return (
    <div className="w-full max-w-md rounded-2xl bg-white/80 backdrop-blur p-8 shadow-lg">
      {!otpStep ? (
        <>
          <img
            src="/qshopn.png"
            alt="Qshopn Logo"
            className="h-14 w-auto items-center"
          />
          <h1 className="text-2xl font-bold text-gray-900">
            {t("register.title")}
          </h1>

          <p className="mt-2 text-sm text-gray-600">
            {t("register.subtitle")}
          </p>

          <form className="mt-6 space-y-4" onSubmit={handleRegister} noValidate>
            <Input
              label={t("register.fullName")}
              placeholder={t("register.fullNamePlaceholder")}
              value={form.fullName}
              onChange={(e) => setField("fullName", e.target.value)}
              error={fieldErrors.fullName}
            />

            <Input
              label={t("register.email")}
              type="email"
              placeholder="your-mail@gmail.com"
              value={form.email}
              onChange={(e) => setField("email", e.target.value)}
              error={fieldErrors.email}
            />

            <PhoneInputField
              label={t("register.phone")}
              value={form.phone}
              onChange={(value) => setField("phone", value)}
              error={fieldErrors.phone}
            />

            {/* Eye icon only on the Password field */}
            <Input
              label={t("register.password")}
              type="password"
              showToggle
              value={form.password}
              onChange={(e) => setField("password", e.target.value)}
              error={errors.password}
            />

            <Input
              label={t("register.confirmPassword")}
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setField("confirmPassword", e.target.value)}
              error={errors.confirmPassword}
            />

            {/* CAPTCHA */}
            <div className="mt-4">
              <div className="flex items-center gap-2">
                <div className="min-w-[110px] select-none rounded-lg bg-gradient-to-r from-gray-900 to-gray-700 px-4 py-2 text-center text-lg font-mono tracking-widest text-white shadow-sm">
                  {captcha}
                </div>
                <input
                  value={captchaInput}
                  onChange={(e) => setCaptchaInput(e.target.value.toUpperCase())}
                  placeholder={t("register.captchaPlaceholder")}
                  disabled={!passwordReady}
                  title={!passwordReady ? t("register.captchaLocked") : undefined}
                  className="h-10 w-full rounded-lg border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                />
                <button
                  type="button"
                  onClick={generateCaptcha}
                  aria-label={t("register.refreshCaptcha")}
                  className="flex h-8 w-8 items-center justify-center bg-white text-gray-600 transition-colors hover:text-primary"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
              {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
            </div>

            {/* Legal */}
            <label className="flex items-start gap-2 text-xs text-gray-600">
              <input type="checkbox" required className="mt-1 accent-primary" />
              {t("register.termsText")}{" "}
              <Link to="/terms" className="text-primary">Terms</Link>
              <Link to="/privacy" className="text-primary">Privacy </Link>
              <Link to="/refund" className="text-primary">Refund </Link>
            </label>

            <Button className="w-full" disabled={loading}>
              {loading ? t("register.sendingOtp") : t("register.registerButton")}
            </Button>
          </form>
        </>
      ) : (
        <OtpVerification autoSend={comingToVerify} />
      )}
    </div>
  )
}

function Input({ label, error, required = false, showToggle = false, type, ...props }) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  const hasToggle = showToggle && type === "password"

  return (
    <div className="mb-4">
      <label className="mb-1 block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>

      <div className="relative">
        <input
          {...props}
          type={hasToggle && visible ? "text" : type}
          required={required}
          className={`w-full rounded-lg border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 ${hasToggle ? "pr-11" : ""}
          ${error
              ? "border-red-500 focus:ring-red-500"
              : "border-gray-300 focus:ring-primary"
            }`}
        />

        {hasToggle && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? t("register.hidePassword") : t("register.showPassword")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>

      {error && (
        <p className="mt-1 text-xs text-red-500">
          {error}
        </p>
      )}
    </div>
  )
}
