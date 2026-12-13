import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react"
import toast from "react-hot-toast"
import api from "@/lib/axios"
import { Button } from "@/components/ui/button"

/** Dedicated login page for the Qshopn Admin portal (/admin/login). */
export default function AdminLoginPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: "", password: "" })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleLogin = async (e) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    const cleanEmail = (form.email || "").trim().toLowerCase()
    const cleanPassword = form.password || ""

    try {
      const res = await api.post("/auth/admin/login", {
        email: cleanEmail,
        password: cleanPassword,
      })

      const { role, fullName } = res.data

      if (role !== "ADMIN") {
        // The server has already started a session for this account: end it
        try {
          await api.post("/auth/logout")
        } catch {
          // ignore: the page still refuses the account
        }
        setError("Access denied. Admin credentials required.")
        toast.error("Access denied")
        return
      }

      localStorage.removeItem("token")
      localStorage.setItem("role", role)
      localStorage.setItem("email", cleanEmail)
      if (fullName) localStorage.setItem("fullName", fullName)

      toast.success("Welcome Admin!")
      navigate("/admin", { replace: true })
    } catch (err) {
      console.error("ADMIN LOGIN ERROR:", err)
      setError(
        err.response?.data?.message || "Invalid admin credentials. Please try again."
      )
      toast.error("Admin login failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl border border-gray-100 space-y-6">
        <div className="text-center space-y-2">
          <img src="/qshopn.png" alt="Qshopn" className="mx-auto h-12" />
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700 mt-2">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Portal
          </div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            Admin Sign In
          </h1>
          <p className="text-sm text-gray-500">
            Sign in with your administrator account to access the dashboard.
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleLogin}>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="email"
                required
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck="false"
                placeholder="admin@qshopn.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary transition"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type={showPassword ? "text" : "password"}
                required
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-10 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 text-center">
              {error}
            </div>
          )}

          <Button className="w-full h-11 rounded-xl" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign In to Admin"}
          </Button>

          <p className="text-center text-xs text-gray-500">
            Forgot password? Please contact the platform owner to reset the
            administrator password.
          </p>
        </form>
      </div>
    </div>
  )
}

