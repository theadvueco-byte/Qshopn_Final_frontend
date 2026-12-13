import { LocateIcon, RefreshCw } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

export default function LocationCapture({ onLocation }) {
  const {t} = useTranslation() // ⭐ NEW: Translation hook
  const [location, setLocation] = useState(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const captureLocation = () => {
    if (!navigator.geolocation) {
      setError(t("onboarding.location.geolocationNotSupported"))
      return
    }

    setLoading(true)
    setError("")

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude

        const locationString = `${lat},${lng}`

        setLocation({ lat, lng })
        onLocation(locationString)
        setLoading(false)
      },
      (err) => {
        setLoading(false)

        switch (err.code) {
          case err.PERMISSION_DENIED:
            setError(
              t("onboarding.location.locationPermissionDenied")
            )
            break
          case err.POSITION_UNAVAILABLE:
            setError(t("onboarding.location.locationUnavailable"))
            break
          case err.TIMEOUT:
            setError(t("onboarding.location.locationTimeout"))
            break
          default:
            setError(t("onboarding.location.locationCaptureFailed"))
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    )
  }

  // Auto-capture on load
  useEffect(() => {
    captureLocation()
  }, [])

  return (
    <div className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-gradient-to-r from-white to-gray-50 p-4 text-sm shadow-sm">
      <LocateIcon className="text-gray-500" />

      <div className="flex-1">
        {loading && <p className="text-gray-500">{t("onboarding.location.capturingLive")}</p>}

        {!loading && error && (
          <p className="text-red-600">{error}</p>
        )}

        {!loading && location && (
          <p className="text-gray-700">
            {t("onboarding.location.location")}:{" "}
            <span className="font-medium">
              {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
            </span>
          </p>
        )}

        {!loading && !location && !error && (
          <p className="text-gray-500">
            {t("onboarding.location.capturingLocation")}
          </p>  
        )}
      </div>

      {!location && (
        <button
          type="button"
          onClick={captureLocation}
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          title={t("onboarding.location.retryLocationCapture")}
        >
          <RefreshCw size={16} />
        </button>
      )}
    </div>
  )
}
