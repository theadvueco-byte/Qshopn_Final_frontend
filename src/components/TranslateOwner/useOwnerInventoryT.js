import { useTranslation } from "react-i18next"

export default function useOwnerInventoryT() {
  const { t } = useTranslation()
  const plural = (n) => (n > 1 ? "s" : "")
  return {

    
    products: t("ownerInventory.products"),
    categories: t("ownerInventory.categories"),

    lowStockItems: t("ownerInventory.lowStockItems"),
    needsAttention: t("ownerInventory.needsAttention"),

    outOfStockItems: t("ownerInventory.outOfStockItems"),
    reviewRestock: t("ownerInventory.reviewRestock"),

    categoryStock: t("ownerInventory.categoryStock"),
    inventory: t("ownerInventory.inventory"),
    categoryStockUpgrade: t("ownerInventory.categoryStockUpgrade"),

    salesVsStock: t("ownerInventory.salesVsStock"),
    salesVsStockUpgrade: t("ownerInventory.salesVsStockUpgrade"),

    week: t("ownerInventory.week"),
    month: t("ownerInventory.month"),

    sales: t("ownerInventory.sales"),
    stock: t("ownerInventory.stock"),

    shopOfferCard: t("ownerInventory.shopOfferCard"),
    shopOfferUpgrade: t("ownerInventory.shopOfferUpgrade"),

    copyright: t("ownerInventory.copyright"),

    addCategory: t("ownerInventory.addCategory"),
    valueRestriction: t("ownerInventory.valueRestriction"),

    addNewCategory: t("ownerInventory.addNewCategory"),
    editCategory: t("ownerInventory.editCategory"),
    deleteCategory: t("ownerInventory.deleteCategory"),
    validationName: t("ownerInventory.validationName"),
    validationMrp: t("ownerInventory.validationMrp"),
    validationSelling: t("ownerInventory.validationSelling"),
    validationCategory: t("ownerInventory.validationCategory"),
    validationDiscount: t("ownerInventory.validationDiscount"),
    categoryExists: t("ownerInventory.categoryExists"),
    confirmDeleteCategory: t("ownerInventory.confirmDeleteCategory"),
    categoryNamePlaceholder: t("ownerInventory.categoryNamePlaceholder"),
    noCategories: t("ownerInventory.noCategories"),
    createFirstCategory: t("ownerInventory.createFirstCategory"),
    organizeProducts: t("ownerInventory.organizeProducts"),
    saveCategory: t("ownerInventory.saveCategory"),
    saving: t("ownerInventory.saving"),
    cancel: t("ownerInventory.cancel"),
    edit: t("ownerInventory.edit"),
    delete: t("ownerInventory.delete"),
    categoryCreated: t("ownerInventory.categoryCreated"),
    categoryUpdated: t("ownerInventory.categoryUpdated"),
    categoryDeleted: t("ownerInventory.categoryDeleted"),
    saveFailed: t("ownerInventory.saveFailed"),
    deleteFailed: t("ownerInventory.deleteFailed"),
    shopOffer: t("ownerInventory.shopOffer"),
    shopOfferDesc: t("ownerInventory.shopOfferDesc"),

    liveOffer: t("ownerInventory.liveOffer"),

    offerName: t("ownerInventory.offerName"),
    discountPercent: t("ownerInventory.discountPercent"),

    offerNamePlaceholder: t("ownerInventory.offerNamePlaceholder"),
    discountPlaceholder: t("ownerInventory.discountPlaceholder"),

    activateOffer: t("ownerInventory.activateOffer"),
    activateOfferDesc: t("ownerInventory.activateOfferDesc"),

    saveOffer: t("ownerInventory.saveOffer"),
    saving: t("ownerInventory.saving"),

    offerUpdateFailed: t("ownerInventory.offerUpdateFailed"),


    searchProducts: t("ownerInventory.searchProducts"),
    sortBy: t("ownerInventory.sortBy"),

    sortNameAsc: t("ownerInventory.sortNameAsc"),
    sortNameDesc: t("ownerInventory.sortNameDesc"),
    sortPriceAsc: t("ownerInventory.sortPriceAsc"),
    sortPriceDesc: t("ownerInventory.sortPriceDesc"),
    sortStockAsc: t("ownerInventory.sortStockAsc"),
    sortStockDesc: t("ownerInventory.sortStockDesc"),

    addProduct: t("ownerInventory.addProduct"),

    product: t("ownerInventory.product"),
    price: t("ownerInventory.price"),

    category: t("ownerInventory.category"),
    status: t("ownerInventory.status"),
    cod: t("ownerInventory.cod"),
    upi: t("ownerInventory.upi"),
    deliveryCharge: t("ownerInventory.deliveryCharge"),
    actions: t("ownerInventory.actions"),

    active: t("ownerInventory.active"),
    inactive: t("ownerInventory.inactive"),
    bestSeller: t("ownerInventory.bestSeller"),

    units: t("ownerInventory.units"),
    inStock: t("ownerInventory.inStock"),

    planImageLimit: (maxImages) =>
      t("ownerInventory.planImageLimit", { maxImages }),

    planImageLimitError: (remainingSlots) =>
      t("ownerInventory.planImageLimitError", { remainingSlots }),

    addMoreImages: (remainingSlots) =>
      t("ownerInventory.addMoreImages", { remainingSlots }),
    sellingPriceHolder: t("ownerInventory.sellingPriceHolder"),
    inStockProduct: t("ownerInventory.inStockProduct"),

    loadingProducts: t("ownerInventory.loadingProducts"),
    noProductsFound: t("ownerInventory.noProductsFound"),
    adjustFilters: t("ownerInventory.adjustFilters"),

    deleteConfirm: t("ownerInventory.deleteConfirm"),

    productAdded: t("ownerInventory.productAdded"),
    productUpdated: t("ownerInventory.productUpdated"),
    productSaveFailed: t("ownerInventory.productSaveFailed"),



    editProduct: t("ownerInventory.editProduct"),
    enterProductDetails: t("ownerInventory.enterProductDetails"),
    basicInformation: t("ownerInventory.basicInformation"),
    pricing: t("ownerInventory.pricing"),

    delivery: t("ownerInventory.delivery"),
    paymentOptions: t("ownerInventory.paymentOptions"),
    additionalInfo: t("ownerInventory.additionalInfo"),
    productImages: t("ownerInventory.productImages"),
    productName: t("ownerInventory.productName"),
    description: t("ownerInventory.description"),
    mrp: t("ownerInventory.mrp"),
    offerPercent: t("ownerInventory.offerPercent"),
    sellingPrice: t("ownerInventory.sellingPrice"),

    allowUpiPayments: t("ownerInventory.allowUpiPayments"),
    allowCashOnDelivery: t("ownerInventory.allowCashOnDelivery"),

    deliveryDetails: t("ownerInventory.deliveryDetails"),
    highlights: t("ownerInventory.highlights"),
    warrantyInfo: t("ownerInventory.warrantyInfo"),
    selectCategory: t("ownerInventory.selectCategory"),

    saveProduct: t("ownerInventory.saveProduct"),
    updateProduct: t("ownerInventory.updateProduct"),

    updating: t("ownerInventory.updating"),
    processing: t("ownerInventory.processing"),

   
    deliveryDetailsPlaceholder: t("ownerInventory.deliveryDetailsPlaceholder"),
    highlightsPlaceholder: t("ownerInventory.highlightsPlaceholder"),
    warrantyInfoPlaceholder: t("ownerInventory.warrantyInfoPlaceholder"),

    remove: t("ownerInventory.remove"),
    selected: t("ownerInventory.selected"),
    addImages: t("ownerInventory.addImages"),

    paymentOption1: t("ownerInventory.paymentOption1"),
    paymentOption2: t("ownerInventory.paymentOption2"),

    productOffersLocked: t("ownerInventory.productOffersLocked"),

    productDesc: t("ownerInventory.productDesc")

  }
}