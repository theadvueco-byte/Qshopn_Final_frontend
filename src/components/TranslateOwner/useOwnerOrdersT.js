import { useTranslation } from "react-i18next"

export default function useOwnerOrdersT() {
  const { t } = useTranslation()
 
  return {
    orders: t("ownerOrders.orders"),
    ordersCompletedMonth: t("ownerOrders.ordersCompletedMonth"),
    currentlyWorking: t("ownerOrders.currentlyWorking"),
    planRestriction: t("ownerOrders.planRestriction"),
    statusT: (key) => t(`ownerOrders.statusLabels.${key}`),
    searchPlaceholder: t("ownerOrders.searchPlaceholder"),
    loadingOrders: t("ownerOrders.loadingOrders"),
    noOrdersFound: t("ownerOrders.noOrdersFound"),

    details: t("ownerOrders.details"),
    collapse: t("ownerOrders.collapse"),
    planUsage: (used, limit, percentage) =>
      t("ownerOrders.planUsage", { used, limit, percentage }),
    orderDetails: t("ownerOrders.orderDetails"),
    customerDetails: t("ownerOrders.customerDetails"),

    reasonForCancellation: t("ownerOrders.reasonForCancellation"),

    orderId: t("ownerOrders.orderId"),
    status: t("ownerOrders.status"),
    statusT: (key) => t(`ownerOrders.statusLabels.${key}`),
    paymentMode: t("ownerOrders.paymentMode"),
    orderedAt: t("ownerOrders.orderedAt"),

    name: t("ownerOrders.name"),
    phone: t("ownerOrders.phone"),
    email: t("ownerOrders.email"),
    deliveryAddress: t("ownerOrders.deliveryAddress"),

    priceSummary: t("ownerOrders.priceSummary"),
    subtotal: t("ownerOrders.subtotal"),
    discount: t("ownerOrders.discount"),
    deliveryCharge: t("ownerOrders.deliveryCharge"),
    total: t("ownerOrders.total"),

    paymentScreenshot: t("ownerOrders.paymentScreenshot"),
    viewScreenshot: t("ownerOrders.viewScreenshot"),
    downloadImage: t("ownerOrders.downloadImage"),

    products: t("ownerOrders.products"),
    product: t("ownerOrders.product"),
    price: t("ownerOrders.price"),
    qty: t("ownerOrders.qty"),
    planUnavailable: t("ownerOrders.planUnavailable"),

    cancelOrder: t("ownerOrders.cancelOrder"),
    reasonCancellation: t("ownerOrders.reasonCancellation"),
    failedToCancelOrder: t("ownerOrders.failedToCancelOrder"),
    orderCancelledSuccessfully: t("ownerOrders.orderCancelledSuccessfully"),
    failedToUpdateStatus: t("ownerOrders.failedToUpdateStatus"),
    orderStatusUpdated: (status) => t("ownerOrders.orderStatusUpdated", { status }),
    close: t("ownerOrders.close"),
    confirmCancel: t("ownerOrders.confirmCancel"),
    cancelling: t("ownerOrders.cancelling"),

    updating: t("ownerOrders.updating"),
    processing: t("ownerOrders.processing"),

    approveRefund: t("ownerOrders.approveRefund"),
    rejectRefund: t("ownerOrders.rejectRefund"),
    failedToRejectRefund: t("ownerOrders.failedToRejectRefund"),
    failedToApproveRefund: t("ownerOrders.failedToApproveRefund"),
    refundApproved: t("ownerOrders.refundApproved"),

    paymentPendingUPI: t("ownerOrders.paymentPendingUPI"),
    paymentConfirmedNote: t("ownerOrders.paymentConfirmedNote")
  }
}
