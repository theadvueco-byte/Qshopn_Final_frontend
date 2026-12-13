import { useEffect, useState } from "react"
import api from "@/lib/axios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { BadgePercent } from "lucide-react"
import useOwnerInventoryT from "../TranslateOwner/useOwnerInventoryT"

export default function ShopOfferCard() {
  const T = useOwnerInventoryT()
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")

  const [offer, setOffer] = useState({
    offerName: "",
    offerPercent: "",
    active: false,
  })

  /* ---------------- GET OFFER ---------------- */
  useEffect(() => {
    api
      .get(`owner/shops/offer`)
      .then((res) => {
        setOffer({
          offerName: res.data.offerName || "",
          offerPercent: res.data.offerPercent || "",
          active: res.data.active || false,
        })
      })
      .catch(() => { })
  }, [])

  /* ---------------- SAVE OFFER ---------------- */
  const saveOffer = async () => {
    // The discount must be a percentage between 1 and 100
    const percent = Number(offer.offerPercent)
    if (offer.offerPercent !== "" && (Number.isNaN(percent) || percent < 0 || percent > 100)) {
      setMessage("")
      alert(T.validationDiscount)
      return
    }

    try {
      setLoading(true)
      const res = await api.put(`owner/shops/offer`, offer)
      setMessage(res.data.message)
    } catch (err) {
      alert(T.offerUpdateFailed)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-3xl bg-white p-6 shadow-lg space-y-6">
      {/* HEADER */}
      <div className="flex items-start justify-between gap-2 rounded-2xl  bg-white  shadow-sm">
        {/* LEFT: ICON + INFO */}
        <div className="flex items-start gap-2 ">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
            <BadgePercent className="h-6 w-6 text-green-600" />
          </div>

          <div>
            <h3 className="text-base font-semibold text-gray-900">
              {T.shopOffer}
            </h3>
            <p className="text-sm text-gray-500">
              {T.shopOfferDesc}
            </p>
          </div>
        </div>

        {/* RIGHT: PREVIEW */}
        {offer.active && offer.offerName && (
          <div className="min-w-[180px] rounded-xl border border-green-200 bg-gradient-to-r from-green-50 to-emerald-50 pt-1 text-center shadow-sm">
            <p className="text-xs text-gray-500">{T.liveOffer}</p>

            <p className="mt-1 text-sm font-semibold text-gray-900">
              {offer.offerName}
            </p>

            <p className="mt-1 text-lg font-bold text-green-700">
              {offer.offerPercent}% OFF
            </p>
          </div>
        )}
      </div>


      {/* FORM */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium">{T.offerName}</label>
          <Input
            placeholder={T.offerNamePlaceholder}
            value={offer.offerName}
            onChange={(e) =>
              setOffer({ ...offer, offerName: e.target.value })
            }
          />
        </div>

        <div>
          <label className="text-sm font-medium">{T.discountPercent}</label>
          <Input
            type="number"
            placeholder={T.discountPlaceholder}
            value={offer.offerPercent}
            onChange={(e) =>
              setOffer({ ...offer, offerPercent: e.target.value })
            }
          />
        </div>
      </div>

      {/* ACTIVE TOGGLE */}
      <div className="flex items-center justify-between rounded-xl border p-4">
        <div>
          <p className="font-medium">{T.activateOffer}</p>
          <p className="text-xs text-gray-500">
            {T.activateOfferDesc}
          </p>
        </div>
        <Switch
          checked={offer.active}
          onCheckedChange={(v) =>
            setOffer({ ...offer, active: v })
          }
        />
      </div>

      

      {/* ACTION */}
      <Button
        onClick={saveOffer}
        disabled={loading}
        className="w-full"
      >
        {loading ? T.saving : T.saveOffer}
      </Button>

      {/* MESSAGE */}
      {message && (
        <p className="text-sm text-green-600 font-medium">
          {message}
        </p>
      )}
    </div>
  )
}
