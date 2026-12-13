import { useTranslation } from "react-i18next";

export default function useOwnerSubscriptionT() {
  const { t } = useTranslation();

  return {
    currentSubscription: t("ownerSubscriptionPage.currentSubscription"),
    managePlan: t("ownerSubscriptionPage.managePlan"),

    availablePlans: t("ownerSubscriptionPage.availablePlans"),
    choosePlan: t("ownerSubscriptionPage.choosePlan"),

    plan: t("ownerSubscriptionPage.plan"),
    startDate: t("ownerSubscriptionPage.startDate"),
    expiryDate: t("ownerSubscriptionPage.expiryDate"),
    paymentMethod: t("ownerSubscriptionPage.paymentMethod"),
    billingCycle: t("ownerSubscriptionPage.billingCycle"),
    balanceDue: t("ownerSubscriptionPage.balanceDue"),

    upgrade: t("ownerSubscriptionPage.upgrade"),
    renew: t("ownerSubscriptionPage.renew"),
    downloadInvoice: t("ownerSubscriptionPage.downloadInvoice"),

    billingHistory: t("ownerSubscriptionPage.billingHistory"),

    invoice: t("ownerSubscriptionPage.invoice"),
    date: t("ownerSubscriptionPage.date"),
    time: t("ownerSubscriptionPage.time"),
    planColumn: t("ownerSubscriptionPage.planColumn"),
    amount: t("ownerSubscriptionPage.amount"),
    payment: t("ownerSubscriptionPage.payment"),
    status: t("ownerSubscriptionPage.status"),

    page: t("ownerSubscriptionPage.page"),
    of: t("ownerSubscriptionPage.of"),
    prev: t("ownerSubscriptionPage.prev"),
    next: t("ownerSubscriptionPage.next"),

    redirectingPayment: t("ownerSubscriptionPage.redirectingPayment"),
    dontRefresh: t("ownerSubscriptionPage.dontRefresh")
  };
}