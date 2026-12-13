export default function StatusBadge({ status }) {
  const map = {
    NEW: "bg-indigo-100 text-indigo-700",          // new status
    PAID: "bg-teal-100 text-teal-700",           // paid status
    PENDING_PAYMENT: "bg-yellow-100 text-yellow-700",
    PROCESSING: "bg-orange-100 text-orange-700",
    CONFIRMED: "bg-blue-100 text-blue-700",
    OUT_FOR_DELIVERY: "bg-purple-100 text-purple-700",
    COMPLETED: "bg-green-100 text-green-700",
    REFUNDED: "bg-pink-100 text-pink-700",
    CANCELLED: "bg-red-100 text-red-700",
  }

  // A missing status shows a dash instead of crashing the page
  const label = String(status ?? "").replaceAll("_", " ") || "—"

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${map[status] || "bg-gray-100 text-gray-700"}`}
    >
      {label}
    </span>
  )
}
