import { Button } from "@/components/ui/button"
import { Link, useNavigate } from "react-router-dom"
import { useState } from "react"
import api from "@/lib/axios"
import ForgotPasswordModal from "./ForgotPasswordModal"
import toast from "react-hot-toast"
import { useTranslation } from "react-i18next"

// If the server has not answered by then, stop waiting and tell the user
const LOGIN_TIMEOUT_MS = 20000

export default function LoginForm() {
  const { t } = useTranslation()
  const [form, setForm] = useState({ email: "", password: "" })
  const [forgotOpen, setForgotOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("")
  const [needsVerify, setNeedsVerify] = useState(false)
  const navigate = useNavigate()

  // Goes to the OTP step; a new code is emailed there automatically
  const goVerify = () => {
    localStorage.setItem("registerEmail", (form.email || "").trim().toLowerCase())
    navigate("/register?verify=1")
  }
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setNeedsVerify(false);
    setLoading(true);

    const cleanEmail = (form.email || "").trim().toLowerCase();
    const cleanPassword = form.password || "";

    try {
      let res;

      // 🔀 Decide API based on email (or backend role)
      if (cleanEmail === "dharanpostmail@gmail.com") {
        // 🔐 ADMIN LOGIN
        res = await api.post(
          "/auth/admin/login",
          { email: cleanEmail, password: cleanPassword },
          { timeout: LOGIN_TIMEOUT_MS }
        );
      } else {
        // 👤 USER LOGIN
        res = await api.post(
          "/auth/login",
          { email: cleanEmail, password: cleanPassword },
          { timeout: LOGIN_TIMEOUT_MS }
        );
      }

      const { role, fullName, onboarding } = res.data;

      // ✅ Save non-sensitive session metadata (JWT is stored in HttpOnly cookie)
      localStorage.removeItem("token");
      localStorage.setItem("role", role);
      localStorage.setItem("email", cleanEmail);
      if (fullName) localStorage.setItem("fullName", fullName);

      setError("");

      // 🔀 Redirect by role
      if (role === "ADMIN") {
        toast.success("Welcome Admin!");
        navigate("/admin");
      } else {
        if (onboarding === false) {
          toast.success(t("login.completeOnboarding"));
          navigate("/onboarding/info");
        } else {
          toast.success(t("login.welcomeBack"));
          navigate("/owner/home");
        }
      }

    } catch (err) {
      console.error("LOGIN ERROR:", err);
      // A slow or sleeping server must end with a clear message, not an endless "Please wait"
      if (err.code === "ECONNABORTED") {
        setError(t("login.loginTimeout"));
      } else {
        const message = err.response?.data?.message
        setError(message || t("login.loginFailed"));
        // Registered but the OTP was never entered: offer the verification step
        setNeedsVerify(/not verified/i.test(message || ""))
      }
      toast.error("Login failed");
    } finally {
      setLoading(false);
    }
  };



  return (
    <div className="w-full max-w-md bg-white/80 backdrop-blur p-5 sm:p-8">
      <div className="text-left">
        <img src="/qshopn.png" alt="Qshopn" className="mx-auto h-16" />
        <h1 className="mt-4 text-2xl font-bold text-gray-900">
          {t("login.welcomeTitle")}
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          {t("login.welcomeDesc")}
        </p>
      </div>

      <form className="mt-8 space-y-4" onSubmit={handleLogin}>
        <Input
          label={t("login.emailLabel")}
          type="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck="false"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />

        <div className="relative">
          <Input
            label={t("login.passwordLabel")}
            type={showPassword ? "text" : "password"}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />

          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-9 text-gray-500"
          >
            {showPassword ? "🙈" : "👁"}
          </button>
        </div>

        <div className="flex justify-end">
          <a
            className="text-xs text-primary hover:underline cursor-pointer"
            onClick={() => {
              setError("")
              setForgotOpen(true)
            }}
          >
            {t("login.forgotPassword")}
          </a>


          <ForgotPasswordModal open={forgotOpen} onClose={setForgotOpen} />

        </div>

        <Button className="w-full" type="submit" disabled={loading}>
          {loading ? t("login.loginLoading") : t("login.loginButton")}
        </Button>

        {error && (
          <p className="text-center text-sm text-red-600">{error}</p>
        )}
        {needsVerify && (
          <button
            type="button"
            onClick={goVerify}
            className="block w-full text-center text-sm font-medium text-primary hover:underline"
          >
            {t("login.verifyNow")}
          </button>
        )}

        <p className="text-center text-sm text-gray-600">
          {t("login.signupText")}{" "}
          <Link to="/register" className="text-primary hover:underline">
            {t("login.signupLink")}
          </Link>
        </p>
      </form>
    </div>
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
        required
        className="w-full rounded-lg border px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary"
      />
    </div>
  )
}
