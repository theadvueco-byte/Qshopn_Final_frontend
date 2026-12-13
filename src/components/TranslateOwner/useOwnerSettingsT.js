import { useTranslation } from "react-i18next"

export default function useOwnerSettingsT() {
  const { t } = useTranslation()

  return {
    settings: t("ownerSettings.settings"),
    account: t("ownerSettings.account"),
    shop: t("ownerSettings.shop"),
    branding: t("ownerSettings.branding"),
    security: t("ownerSettings.security"),
    policies: t("ownerSettings.policies"),

    ownerName: t("ownerSettings.ownerName"),
    email: t("ownerSettings.email"),
    shopName: t("ownerSettings.shopName"),
    publicCode: t("ownerSettings.publicCode"),
    category: t("ownerSettings.category"),
    whatsapp: t("ownerSettings.whatsapp"),
    settingsDesc: (tab) =>
      t("ownerSettings.settingsDesc", { tab }),
    settingsTitle: (tab) =>
      t("ownerSettings.settingsTitle", { tab }),
    location: t("ownerSettings.location"),
    ownerShopInfo: t("ownerSettings.ownerShopInfo"),
    socialBranding: t("ownerSettings.socialBranding"),
    subscription: t("ownerSettings.subscription"),

    area: t("ownerSettings.area"),
    city: t("ownerSettings.city"),
    pincode: t("ownerSettings.pincode"),

    instagram: t("ownerSettings.instagram"),
    shortBio: t("ownerSettings.shortBio"),

    shopStatus: t("ownerSettings.shopStatus"),
    plan: t("ownerSettings.plan"),
    status: t("ownerSettings.status"),
    validTill: t("ownerSettings.validTill"),
    shopSettings: t("ownerSettings.shopSettings"),
    saveChanges: t("ownerSettings.saveChanges"),
    activateShop: t("ownerSettings.activateShop"),
    deactivateShop: t("ownerSettings.deactivateShop"),
    enableShopVisibility: t("ownerSettings.enableShopVisibility"),
    currentStatus: t("ownerSettings.currentStatus"),
    brandingTitle: t("ownerSettings.brandingTitle"),
    brandingDesc: t("ownerSettings.brandingDesc"),
    bioPlaceholder: t("ownerSettings.bioPlaceholder"),
    privacyPolicy: t("ownerSettings.privacyPolicy"),
    terms: t("ownerSettings.terms"),
    refundPolicy: t("ownerSettings.refundPolicy"),
    shippingPolicy: t("ownerSettings.shippingPolicy"),
    paymentPolicy: t("ownerSettings.paymentPolicy"),
    userResponsibility: t("ownerSettings.userResponsibility"),
    saveBranding: t("ownerSettings.saveBranding"),
    logoRecommendation: t("ownerSettings.logoRecommendation"),
    deleteAccount: t("ownerSettings.deleteAccount"),
    dangerZone: t("ownerSettings.dangerZone"),
    manageAccountSecurity: t("ownerSettings.manageAccountSecurity"),
    deleteWarningTitle: t("ownerSettings.deleteWarningTitle"),
    deletePoint1: t("ownerSettings.deletePoint1"),
    deletePoint2: t("ownerSettings.deletePoint2"),
    deletePoint3: t("ownerSettings.deletePoint3"),
    deletePoint4: t("ownerSettings.deletePoint4"),
    deleteBackupWarning: t("ownerSettings.deleteBackupWarning"),
    policies: t("ownerSettings.policies"),
    brandLogo: t("ownerSettings.brandLogo"),
    privacyPolicy: t("ownerSettings.privacyPolicy"),
    privacyPoints: t("ownerSettings.privacyPoints", { returnObjects: true }),

    terms: t("ownerSettings.terms"),
    termsPoints: t("ownerSettings.termsPoints", { returnObjects: true }),

    refundPolicy: t("ownerSettings.refundPolicy"),
    refundPoints: t("ownerSettings.refundPoints", { returnObjects: true }),

    shippingPolicy: t("ownerSettings.shippingPolicy"),
    shippingPoints: t("ownerSettings.shippingPoints", { returnObjects: true }),

    paymentPolicy: t("ownerSettings.paymentPolicy"),
    paymentPoints: t("ownerSettings.paymentPoints", { returnObjects: true }),

    userResponsibility: t("ownerSettings.userResponsibility"),
    userPoints: t("ownerSettings.userPoints", { returnObjects: true }),

    title: t("ownerSettings.title"),
    warning: t("ownerSettings.warning"),

    password: t("ownerSettings.password"),
    emailOtp: t("ownerSettings.emailOtp"),

    passwordPlaceholder: t("ownerSettings.passwordPlaceholder"),
    deleteButton: t("ownerSettings.deleteButton"),
    deleting: t("ownerSettings.deleting"),

    sendOtp: t("ownerSettings.sendOtp"),
    sendingOtp: t("ownerSettings.sendingOtp"),

    otpPlaceholder: t("ownerSettings.otpPlaceholder"),
    verifyDelete: t("ownerSettings.verifyDelete"),
    verifying: t("ownerSettings.verifying"),

    otpFail: t("ownerSettings.otpFail"),
    verifyFail: t("ownerSettings.verifyFail"),
    success: t("ownerSettings.success"),
    businessUpdateSuccess: t("shopSettings.businessUpdateSuccess"),
    businessUpdateFail: t("shopSettings.businessUpdateFail"),

    shopActivated: t("shopSettings.shopActivated"),
    shopActivateFail: t("shopSettings.shopActivateFail"),

    shopDeactivated: t("shopSettings.shopDeactivated"),
    shopDeactivateFail: t("shopSettings.shopDeactivateFail")
  }
}