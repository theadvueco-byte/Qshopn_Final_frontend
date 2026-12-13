import { useEffect } from "react"

export default function PaymentSuccessScreen({ orderId, amount, onDone }) {

  useEffect(() => {
    const timer = setTimeout(() => {
      Promise.resolve().then(() => onDone?.())
    }, 2500)

    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white">

      {/* Green Pulse Background */}
      <div className="absolute inset-0 bg-green-50 animate-pulse opacity-40" />

      {/* Animated Circle */}
      <div className="relative w-28 h-28 rounded-full bg-green-100 flex items-center justify-center shadow-lg animate-scaleIn">
        <svg
          className="w-16 h-16 text-green-600 animate-draw"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 13l4 4L19 7"
          />
        </svg>
      </div>

      <h2 className="mt-6 text-2xl font-bold text-gray-800">
        Payment Successful
      </h2>

      <p className="mt-2 text-gray-600">
        ₹{amount?.toLocaleString("en-IN")} paid successfully
      </p>

      <p className="text-sm text-gray-400 mt-1">
        Order ID: {orderId}
      </p>

      <p className="mt-4 text-gray-500 text-sm">
        Redirecting to confirmation...
      </p>
    </div>
  )
}