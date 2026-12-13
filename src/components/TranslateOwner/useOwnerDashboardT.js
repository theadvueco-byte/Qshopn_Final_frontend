import { useTranslation } from "react-i18next"

export default function useOwnerDashboardT() {
  const { t } = useTranslation()

  return {
    sales: t("ownerDashboard.sales"),
    orders: t("ownerDashboard.orders"),
    subscriptionProducts: t("ownerDashboard.subscriptionProducts"),
    activePlan: t("ownerDashboard.activePlan"),
    currentPlan: t("ownerDashboard.currentPlan"),
    comparedLastPeriod: t("ownerDashboard.comparedLastPeriod"),

    today: t("ownerDashboard.today"),
    yesterday: t("ownerDashboard.yesterday"),
    thisMonth: t("ownerDashboard.thisMonth"),
    lastMonth: t("ownerDashboard.lastMonth"),
    subscriptionUpgrade: t("ownerDashboard.subscriptionUpgrade"),
    locked: t("ownerDashboard.locked"),
    notAvailable: t("ownerDashboard.notAvailable"),

    planOrders: t("ownerDashboard.planOrders"),
    products: t("ownerDashboard.products"),
    categories: t("ownerDashboard.categories"),

    performanceOverview: t("ownerDashboard.performanceOverview"),

    revenueAnalytics: t("ownerDashboard.revenueAnalytics"),
    revenueUpgrade: t("ownerDashboard.revenueUpgrade"),

    orderAnalytics: t("ownerDashboard.orderAnalytics"),
    orderUpgrade: t("ownerDashboard.orderUpgrade"),

    salesSummary: t("ownerDashboard.salesSummary"),
    salesSummaryDesc: t("ownerDashboard.salesSummaryDesc"),

    paymentSplit: t("ownerDashboard.paymentSplit"),
    paymentSplitUpgrade: t("ownerDashboard.paymentSplitUpgrade"),

    stockReport: t("ownerDashboard.stockReport"),
    stockUpgrade: t("ownerDashboard.stockUpgrade"),

    topProducts: t("ownerDashboard.topProducts"),
    topProductsUpgrade: t("ownerDashboard.topProductsUpgrade"),

    loadingDashboard: t("ownerDashboard.loadingDashboard"),

    copyright: t("ownerDashboard.copyright"),

    publicShopTitle: t("ownerDashboard.publicShopTitle"),
    publicShopDesc: t("ownerDashboard.publicShopDesc"),

    showQr: t("ownerDashboard.showQr"),
    loadingQr: t("ownerDashboard.loadingQr"),

    qrAutoHide: t("ownerDashboard.qrAutoHide"),

    publicShopLink: t("ownerDashboard.publicShopLink"),

    share: t("ownerDashboard.share"),
    downloadPdf: t("ownerDashboard.downloadPdf"),
    revenueOverview: t("ownerDashboard.revenueOverview"),
    revenueRangeDesc: t("ownerDashboard.revenueRangeDesc"),

    ordersOverview: t("ownerDashboard.ordersOverview"),
    ordersPerRange: (range) => t("ownerDashboard.ordersPerRange", { range }),

    paymentSplit: t("ownerDashboard.paymentSplit"),
    total: t("ownerDashboard.total"),
    paymentDistribution: t("ownerDashboard.paymentDistribution"),
    payments: t("ownerDashboard.payments"),

    topSellingProducts: t("ownerDashboard.topSellingProducts"),
    bestPerformingItems: t("ownerDashboard.bestPerformingItems"),
    topFive: t("ownerDashboard.topFive"),

    unitsSold: (count) => t("ownerDashboard.unitsSold", { count }),
    perUnit: (price) => t("ownerDashboard.perUnit", { price }),

    noSalesData: t("ownerDashboard.noSalesData"),

    upgradeUnlock: t("ownerDashboard.upgradeUnlock"),
    upgradeSuggestion: t("ownerDashboard.upgradeSuggestion"),

    higherPlanMessage: (type, range) =>
      t("ownerDashboard.higherPlanMessage", { type, range }),

    week: t("ownerDashboard.week"),
    month: t("ownerDashboard.month"),
    year: t("ownerDashboard.year"),

    recentOrders: t("ownerDashboard.recentOrders"),
    recentOrdersDesc: t("ownerDashboard.recentOrdersDesc"),
    viewAll: t("ownerDashboard.viewAll"),
    noRecentOrders: t("ownerDashboard.noRecentOrders"),


    warehouseStock: t("ownerDashboard.warehouseStock"),
    inventoryAlerts: t("ownerDashboard.inventoryAlerts"),

    lowStock: t("ownerDashboard.lowStock"),
    outOfStock: t("ownerDashboard.outOfStock"),

    viewProducts: t("ownerDashboard.viewProducts"),

    lowStockProducts: t("ownerDashboard.lowStockProducts"),
    outOfStockProducts: t("ownerDashboard.outOfStockProducts"),

    noProductsFound: t("ownerDashboard.noProductsFound"),

    stock: t("ownerDashboard.stock")

  }
}