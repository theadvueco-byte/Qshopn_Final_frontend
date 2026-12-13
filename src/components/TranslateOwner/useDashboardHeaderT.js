import { useTranslation } from "react-i18next"

export default function useDashboardHeaderT() {
  const { t } = useTranslation()

  return {
    home: t("dashboardHeader.home"),
    inventory: t("dashboardHeader.inventory"),
    orders: t("dashboardHeader.orders"),
    earnings: t("dashboardHeader.earnings"),
    support: t("dashboardHeader.support"),
    settings: t("dashboardHeader.settings"),
    subscription: t("dashboardHeader.subscription"),

    notifications: t("dashboardHeader.notifications"),
    deleteNotifications: t("dashboardHeader.deleteNotifications"),
    deleteAll: t("dashboardHeader.deleteAll"),
    deleting: t("dashboardHeader.deleting"),
    noNotifications: t("dashboardHeader.noNotifications"),

    sentBy: t("dashboardHeader.sentBy"),
    system: t("dashboardHeader.system"),

    logout: t("dashboardHeader.logout"),
    shopLocation: t("dashboardHeader.shopLocation"),

    loading: t("dashboardHeader.loading"),
    loadingLocation: t("dashboardHeader.loadingLocation")
  }
}