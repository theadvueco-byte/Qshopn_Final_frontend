/** Centralized TanStack Query keys for owner dashboard and public shop. */
export const queryKeys = {
  owner: {
    all: ["owner"],
    shop: ["owner", "shop"],
    features: ["owner", "features"],
    products: ["owner", "products"],
    product: (id) => ["owner", "products", String(id)],
    categories: ["owner", "categories"],
    orders: ["owner", "orders"],
    subscription: ["owner", "subscription"],
    stockReport: ["owner", "stock-report"],
    notifications: ["owner", "notifications"],
  },
  publicShop: {
    all: (shopCode) => ["public", shopCode],
    shop: (shopCode) => ["public", shopCode, "shop"],
    features: (shopCode) => ["public", shopCode, "features"],
    products: (shopCode) => ["public", shopCode, "products"],
    categories: (shopCode) => ["public", shopCode, "categories"],
    reviews: (productId) => ["public", "reviews", String(productId)],
  },
}

