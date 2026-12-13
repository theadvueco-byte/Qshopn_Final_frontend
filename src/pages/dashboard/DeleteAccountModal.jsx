import { useState } from "react"
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import api from "@/lib/axios"
import useOwnerSettingsT from "@/components/TranslateOwner/useOwnerSettingsT"

export default function DeleteAccountModal({ open, onClose }) {
  const T = useOwnerSettingsT()
  const [mode, setMode] = useState("password") // password | otp
  const [password, setPassword] = useState("")
  const [otp, setOtp] = useState("")
  const [otpSent, setOtpSent] = useState(false)
  const [loading, setLoading] = useState(false)


  
  const requestOtp = async () => {
    setLoading(true)
    try {
      await api.post("/owner/delete/request")
      setOtpSent(true)
    } catch (e) {
      alert(T.otpFail)
    } finally {
      setLoading(false)
    }
  }

  const confirmDelete = async () => {
    setLoading(true)
    try {
      await api.post("/owner/delete/confirm",
        mode === "password"
          ? { password }
          : { otp }
      )

      alert(T.success)
      window.location.href = "/login"
    } catch (e) {
      alert(T.verifyFail)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className="max-w-md"
        onInteractOutside={(e) => e.preventDefault()} // prevent accidental close
      >
        <DialogHeader className="space-y-1">
          <h3 className="text-lg font-semibold text-red-600">
            {T.title}
          </h3>
          <p className="text-sm text-gray-500">
            {T.warning}
          </p>
        </DialogHeader>

        {/* MODE SWITCH */}
        <div className="flex gap-2 mt-4">
          <Button
            variant={mode === "password" ? "default" : "outline"}
            className="flex-1"
            onClick={() => setMode("password")}
          >
            {T.password}
          </Button>
          <Button
            variant={mode === "otp" ? "default" : "outline"}
            className="flex-1"
            onClick={() => setMode("otp")}
          >
            {T.emailOtp}
          </Button>
        </div>

        {/* PASSWORD FLOW */}
        {mode === "password" && (
          <div className="space-y-3 mt-4">
            <Input
              type="password"
              placeholder={T.passwordPlaceholder}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />

            <Button
              variant="destructive"
              className="w-full"
              onClick={confirmDelete}
              disabled={!password || loading}
            >
              {loading ? T.deleting : T.deleteButton}
            </Button>
          </div>
        )}

        {/* OTP FLOW */}
        {mode === "otp" && (
          <div className="space-y-3 mt-4">
            {!otpSent ? (
              <Button
                className="w-full"
                onClick={requestOtp}
                disabled={loading}
              >
                {loading ? T.sendingOtp : T.sendOtp}
              </Button>
            ) : (
              <>
                <Input
                  placeholder={T.otpPlaceholder}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />

                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={confirmDelete}
                  disabled={!otp || loading}
                >
                  {loading ? T.verifying : T.verifyDelete}
                </Button>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>

  )
}
