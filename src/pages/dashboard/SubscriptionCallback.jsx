import { useEffect } from "react"
import { useSearchParams, useNavigate } from "react-router-dom"
import api from "@/lib/axios"

export default function SubscriptionCallback() {
  const [params] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    const verifyPayment = async () => {
      try {
        await api.put(
          "/owner/subscription/verify",
          null, // no request body
          {
            params: {
              razorpay_payment_id: params.get("razorpay_payment_id"),
              razorpay_payment_link_id: params.get("razorpay_payment_link_id"),
            },
          }
        )

        navigate("/dashboard/subscription?success=true")
      } catch (err) {
        console.error("Verification failed", err)
        navigate("/dashboard/subscription?success=false")
      }

    }



    verifyPayment()
  }, [])

  return <p className="p-6">Verifying payment, please wait...</p>
}
