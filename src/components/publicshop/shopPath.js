import slugify from "slugify";

export function getShopBasePath(shop) {
  if (!shop) return "";

  return shop.shopPlanStatus === "FREE_TRIAL"
    ? `/${shop.publicCode}/${slugify(shop.shopName)}`
    : `/${shop.publicCode}`;
}
