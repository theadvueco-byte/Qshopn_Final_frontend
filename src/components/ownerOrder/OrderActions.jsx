import { Button } from "@/components/ui/button"

export default function OrderActions({ order, onAction }) {
  return (
    <div className="flex justify-end gap-2">

      {order.status === "PENDING_PAYMENT" &&
        order.paymentMode === "UPI" && (
          <Button
            size="sm"
            onClick={() =>
              onAction(`/owner/orders/${order.id}/verify-payment`)
            }
          >
            Verify
          </Button>
        )}

      {order.status === "CONFIRMED" && (
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            onAction(`/owner/orders/${order.id}/out-for-delivery`)
          }
        >
          Out for Delivery
        </Button>
      )}

      {order.status === "OUT_FOR_DELIVERY" && (
        <Button
          size="sm"
          onClick={() =>
            onAction(`/owner/orders/${order.id}/complete`, "put")
          }
        >
          Complete
        </Button>
      )}

      {order.status !== "COMPLETED" &&
        order.status !== "CANCELLED" && (
          <Button
            size="sm"
            variant="destructive"
            onClick={() =>
              onAction(`/owner/orders/${order.id}/cancel`, "patch", {
                reason: "Cancelled by owner",
              })
            }
          >
            Cancel
          </Button>
        )}
    </div>
  )
}
