import { useEffect } from "react"

export default function OrderSuccessScreen({ message = "Order Placed Successfully!", onDone }) {

  useEffect(() => {
    const timer = setTimeout(() => {
      onDone()
    }, 2500) // 2.5 seconds delay

    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white">

      {/* Animated Checkmark */}
      <div className="w-24 h-24 rounded-full bg-green-100 flex items-center justify-center animate-scaleIn">
        <svg
          className="w-14 h-14 text-green-600 animate-draw"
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
        {message}
      </h2>

      <p className="mt-2 text-gray-500">
        Redirecting to confirmation...
      </p>
    </div>
  )
}