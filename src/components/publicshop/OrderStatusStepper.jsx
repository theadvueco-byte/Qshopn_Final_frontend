import {
  Check,
  RotateCcw,
  Package,
  CreditCard,
  CheckCircle2,
  Truck,
  Home,
} from "lucide-react"
import { cn } from "@/lib/utils"

const ACCENT = "#c97847"

const STATUS_STEPS = [
  { key: "NEW", label: "Order Placed", icon: Package },
  { key: "PAID", label: "Payment Done", icon: CreditCard },
  { key: "CONFIRMED", label: "Confirmed", icon: CheckCircle2 },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery", icon: Truck },
  { key: "COMPLETED", label: "Delivered", icon: Home },
]

export default function OrderStatusStepper({ status }) {
  const activeIndex = STATUS_STEPS.findIndex((step) => step.key === status)

  // Cancelled
  if (status === "CANCELLED") {
    return (
      <div className="mt-8 p-6 text-center rounded-2xl bg-red-50 border border-red-200">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
          <span className="text-3xl text-red-600">✕</span>
        </div>
        <h3 className="text-xl font-semibold text-red-600">Order Cancelled</h3>
        <p className="text-muted-foreground mt-2">
          This order has been cancelled
        </p>
      </div>
    )
  }

  // Refunded
  if (status === "REFUNDED") {
    return (
      <div className="mt-8 p-6 text-center rounded-2xl bg-green-50 border border-green-200">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
          <RotateCcw className="w-8 h-8 text-green-600" />
        </div>
        <h3 className="text-xl font-semibold text-green-600">Order Refunded</h3>
        <p className="text-muted-foreground mt-2">
          Your refund has been processed
        </p>
      </div>
    )
  }

  return (
    <div className="mt-10 w-full">

      {/* Desktop Stepper */}
      <div className="hidden md:block">
        <div className="relative flex items-start justify-between">

          {/* Background Line */}
          <div className="absolute top-7 left-[10%] right-[10%] h-0.5 bg-border" />

          {/* Progress Line */}
          <div
            className="absolute top-7 left-[10%] h-0.5 transition-all duration-700"
            style={{
              backgroundColor: ACCENT,
              width:
                activeIndex >= 0
                  ? `${Math.min(
                    (activeIndex / (STATUS_STEPS.length - 1)) * 80,
                    80
                  )}%`
                  : "0%",
            }}
          />

          {STATUS_STEPS.map((step, i) => {
            const Icon = step.icon
            const isCompleted = i < activeIndex
            const isCurrent = i === activeIndex
            const isPending = i > activeIndex

            return (
              <div key={step.key} className="relative flex flex-col items-center flex-1">

                {/* Circle */}
                <div
                  className={cn(
                    "relative z-10 w-14 h-14 rounded-full flex items-center justify-center transition-all duration-500 border-2 shadow-lg",
                    isPending && "bg-card border-border text-muted-foreground",
                    isCurrent && "bg-card ring-4"
                  )}
                  style={{
                    backgroundColor: isCompleted ? ACCENT : undefined,
                    borderColor: isCompleted || isCurrent ? ACCENT : undefined,
                    color: isCompleted ? "white" : isCurrent ? ACCENT : undefined,
                  }}
                >
                  {isCompleted ? (
                    <Check className="w-6 h-6" strokeWidth={3} />
                  ) : (
                    <Icon className="w-6 h-6" />
                  )}
                </div>

                {/* Label */}
                <div className="mt-4 text-center">
                  <p
                    className="text-sm font-medium"
                    style={{
                      color:
                        isCompleted || isCurrent ? ACCENT : undefined,
                    }}
                  >
                    {step.label}
                  </p>

                  {isCurrent && (
                    <span
                      className="inline-block mt-1.5 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white rounded-full"
                      style={{ backgroundColor: ACCENT }}
                    >
                      Current
                    </span>
                  )}
                </div>

              </div>
            )
          })}
        </div>
      </div>

      {/* Mobile Stepper */}
      <div className="md:hidden space-y-0">
        {STATUS_STEPS.map((step, i) => {
          const Icon = step.icon
          const isCompleted = i < activeIndex
          const isCurrent = i === activeIndex
          const isPending = i > activeIndex
          const isLast = i === STATUS_STEPS.length - 1

          return (
            <div key={step.key} className="relative">
              <div className="flex items-start gap-4">

                {/* Icon Column */}
                <div className="relative flex flex-col items-center">

                  <div
                    className={cn(
                      "relative z-10 w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 border-2 shadow-md",
                      isPending && "bg-card border-border text-muted-foreground"
                    )}
                    style={{
                      backgroundColor: isCompleted ? ACCENT : undefined,
                      borderColor: isCompleted || isCurrent ? ACCENT : undefined,
                      color: isCompleted ? "white" : isCurrent ? ACCENT : undefined,
                    }}
                  >
                    {isCompleted ? (
                      <Check className="w-5 h-5" strokeWidth={3} />
                    ) : (
                      <Icon className="w-5 h-5" />
                    )}
                  </div>

                  {!isLast && (
                    <div className="w-0.5 h-12 mt-2 bg-border relative overflow-hidden">
                      <div
                        className="absolute top-0 left-0 w-full transition-all duration-500"
                        style={{
                          height: isCompleted ? "100%" : "0%",
                          backgroundColor: ACCENT,
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className={cn("flex-1 pb-8", isLast && "pb-0")}>
                  <div className="flex items-center gap-2">
                    <p
                      className="font-medium"
                      style={{
                        color:
                          isCompleted || isCurrent ? ACCENT : undefined,
                      }}
                    >
                      {step.label}
                    </p>

                    {isCurrent && (
                      <span
                        className="px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white rounded-full"
                        style={{ backgroundColor: ACCENT }}
                      >
                        Current
                      </span>
                    )}
                  </div>

                  {isCurrent && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Your order is being processed
                    </p>
                  )}
                </div>

              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}