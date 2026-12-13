import { useTranslation } from "react-i18next"

export default function useOwnerEarningsT() {
  const { t } = useTranslation()

  return {
    totalEarnings: t("ownerEarnings.totalEarnings"),
    monthlyEarnings: t("ownerEarnings.monthlyEarnings"),
    pendingPayments: t("ownerEarnings.pendingPayments"),
    totalOrders: t("ownerEarnings.totalOrders"),
    avgOrderValue: t("ownerEarnings.avgOrderValue"),

    upgradeMonthlyEarnings: t("ownerEarnings.upgradeMonthlyEarnings"),
    upgradeAvgOrderValue: t("ownerEarnings.upgradeAvgOrderValue"),

    revenueTrend: t("ownerEarnings.revenueTrend"),
    revenueSelectedPeriod: t("ownerEarnings.revenueSelectedPeriod"),
    revenueUpgrade: t("ownerEarnings.revenueUpgrade"),

    liveOrderStatus: t("ownerEarnings.liveOrderStatus"),
    orderDistribution: t("ownerEarnings.orderDistribution"),
    orderTrackingUpgrade: t("ownerEarnings.orderTrackingUpgrade"),
    upgradeGrowthChart: t("ownerEarnings.upgradeGrowthChart"),

    paymentMethods: t("ownerEarnings.paymentMethods"),
    ordersByPayment: t("ownerEarnings.ordersByPayment"),
    paymentAnalyticsUpgrade: t("ownerEarnings.paymentAnalyticsUpgrade"),
    upgradeGrowthPayments: t("ownerEarnings.upgradeGrowthPayments"),

    topProducts: t("ownerEarnings.topProducts"),
    revenueByProduct: t("ownerEarnings.revenueByProduct"),
    topProductsUpgrade: t("ownerEarnings.topProductsUpgrade"),
    noProductData: t("ownerEarnings.noProductData"),

    ordersCsv: t("ownerEarnings.ordersCsv"),

    copyright: t("ownerEarnings.copyright"),
    orders: t("ownerEarnings.orders"),
    exportCSV: t("ownerEarnings.exportCSV"),
    exportPDF: t("ownerEarnings.exportPDF"),
    searchOrders: t("ownerEarnings.searchOrders"),
    advancedFiltersLocked: t("ownerEarnings.advancedFiltersLocked"),
    orderId: t("ownerEarnings.orderId"),
    date: t("ownerEarnings.date"),
    time: t("ownerEarnings.time"),
    customer: t("ownerEarnings.customer"),
    whatsapp: t("ownerEarnings.whatsapp"),
    payment: t("ownerEarnings.payment"),
    amount: t("ownerEarnings.amount"),
    status: t("ownerEarnings.status"),
    noOrders: t("ownerEarnings.noOrders"),
    prev: t("ownerEarnings.prev"),
    next: t("ownerEarnings.next"),
    upgradeFilters: t("ownerEarnings.upgradeFilters")
  }
}