import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Menu,
  X,
  Home,
  ShoppingBag,
  ClipboardList,
  MessageCircle,
  Search,
  Flame,
  MapPin,
  Store,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useShop } from "./ShopContext";
import api from "@/lib/axios";
import { isSubdomainHost } from "@/lib/useShopCode";
import { FaInstagram, FaWhatsapp } from "react-icons/fa";

export default function ShopHeader() {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { shop = {}, search = "", setSearch, features = [] } = useShop() || {};

  const shopCode = shop?.publicCode;
  const basePath = isSubdomainHost() ? "" : shopCode ? `/${shopCode}` : "";

  const { data: offer = null } = useQuery({
    queryKey: ["public", shopCode, "offer"],
    queryFn: async () => {
      try {
        const res = await api.get(`/api/public/${shopCode}/offer`);
        return res.data?.active ? res.data : null;
      } catch {
        return null;
      }
    },
    enabled: Boolean(shopCode),
  });

  const isFeature = (feature) =>
    Array.isArray(features) &&
    features.some((f) => f.toUpperCase() === feature.toUpperCase());

  const navItems = [
    { icon: Home, label: "Home", to: basePath || "/" },
    { icon: ClipboardList, label: "Orders", to: `${basePath}/order-track` },
    { icon: MessageCircle, label: "Support", to: `${basePath}/support` },
  ];

  const handleCartClick = () => {
    navigate(`${basePath}/cart`);
  };

  const whatsappUrl = shop?.whatsappNumber
    ? `https://wa.me/91${shop.whatsappNumber}?text=${encodeURIComponent(
        "Hi, I’m visiting your shop on AdvueShop and need some assistance."
      )}`
    : null;

  return (
    <>
      {/* ================= MOBILE NAVIGATION DRAWER ================= */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="bg-white w-72 h-full shadow-2xl flex flex-col">
            {/* Drawer Header */}
            <div className="px-4 py-3.5 border-b border-gray-200 bg-gray-50/80 flex justify-between items-center">
              <div className="flex items-center gap-2.5 min-w-0">
                {isFeature("BRANDING_BASIC") && shop?.shopLogoUrl ? (
                  <img
                    src={shop.shopLogoUrl}
                    alt={shop?.shopName || "Shop Logo"}
                    className="h-9 w-9 rounded-lg object-cover bg-white border border-gray-200 shrink-0"
                  />
                ) : (
                  <div className="h-9 w-9 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                    <Store size={18} className="text-blue-600" />
                  </div>
                )}
                <div className="min-w-0">
                  <h1 className="font-bold text-sm text-gray-900 truncate">
                    {shop?.shopName || "Store"}
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                      shop?.active ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        shop?.active ? "bg-emerald-500" : "bg-rose-500"
                      }`}
                    />
                    {shop?.active ? "Open Now" : "Closed"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-200/70 transition"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            {/* Drawer Nav */}
            <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
              {navItems.map((item) => (
                <NavItem
                  key={item.label}
                  to={item.to}
                  icon={item.icon}
                  label={item.label}
                  onClick={() => setMobileOpen(false)}
                />
              ))}

              {/* Store Info & Social Links inside Drawer */}
              {(shop?.location || whatsappUrl || shop?.instagramId) && (
                <div className="pt-4 mt-4 border-t border-gray-100 space-y-1.5">
                  <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Store Info
                  </p>
                  {isFeature("BRANDING_BASIC") && shop?.location && (
                    <a
                      href={`https://www.google.com/maps?q=${shop.location}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition"
                    >
                      <MapPin size={18} className="text-red-500 shrink-0" />
                      <span>Store Location</span>
                    </a>
                  )}
                  {isFeature("BRANDING_SOCIAL") && whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-green-50 transition"
                    >
                      <FaWhatsapp size={18} className="text-green-600 shrink-0" />
                      <span>WhatsApp Chat</span>
                    </a>
                  )}
                  {isFeature("BRANDING_SOCIAL") && shop?.instagramId && (
                    <a
                      href={`https://instagram.com/${shop.instagramId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-pink-50 transition"
                    >
                      <FaInstagram size={18} className="text-pink-500 shrink-0" />
                      <span>Instagram</span>
                    </a>
                  )}
                </div>
              )}
            </nav>

            {/* Drawer Footer */}
            <div className="p-4 border-t text-xs text-gray-500 text-center">
              Powered by <b>Qshopn</b>
            </div>
          </div>

          <div
            className="flex-1 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* ================= STICKY STOREFRONT HEADER (APP COLORS) ================= */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-2xs">
        {/* TIER 1: Main Storefront Bar */}
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 py-2.5 flex items-center justify-between gap-3">
          {/* LEFT: Menu + Logo + Shop Name + Status + Location */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 -ml-1 rounded-lg text-gray-700 hover:text-gray-900 hover:bg-gray-100 transition"
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <Link
              to={basePath || "/"}
              className="flex items-center gap-2.5 rounded-xl px-1.5 py-1 hover:bg-gray-50 transition min-w-0"
            >
              {isFeature("BRANDING_BASIC") && shop?.shopLogoUrl ? (
                <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl overflow-hidden bg-white border border-gray-200 shadow-2xs shrink-0 flex items-center justify-center">
                  <img
                    src={shop.shopLogoUrl}
                    alt={shop?.shopName ? `${shop.shopName} Logo` : "Shop Logo"}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-blue-50 border border-blue-100 shrink-0 flex items-center justify-center">
                  <Store size={19} className="text-blue-600" />
                </div>
              )}

              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm sm:text-base text-gray-900 truncate max-w-[140px] sm:max-w-[200px] lg:max-w-[220px]">
                    {shop?.shopName || "Store"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      shop?.active
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        shop?.active ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                      }`}
                    />
                    {shop?.active ? "Open" : "Closed"}
                  </span>
                </div>
                {shop?.shortBio && (
                  <p className="hidden sm:block text-[11px] text-gray-500 truncate max-w-[220px] mt-0.5">
                    {shop.shortBio}
                  </p>
                )}
              </div>
            </Link>

            {/* Location Pin (Desktop) */}
            {isFeature("BRANDING_BASIC") && shop?.location && (
              <a
                href={`https://www.google.com/maps?q=${shop.location}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden xl:flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 border border-gray-200/80 bg-gray-50/70 hover:bg-gray-100 transition shrink-0"
                title="View Shop Location"
              >
                <MapPin size={15} className="text-blue-600 shrink-0" />
                <div className="leading-tight text-left">
                  <span className="block text-[10px] text-gray-500">Visit Store</span>
                  <span className="block text-xs font-semibold text-gray-900">Location</span>
                </div>
              </a>
            )}
          </div>

          {/* CENTER: Search Bar (Desktop & Tablet) */}
          <div className="hidden md:flex flex-1 max-w-xl mx-2">
            <div className="flex w-full items-center rounded-xl overflow-hidden bg-gray-50 border border-gray-200 focus-within:bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15 transition">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch && setSearch(e.target.value)}
                placeholder={`Search products in ${shop?.shopName || "this shop"}...`}
                className="w-full px-3.5 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none bg-transparent"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch && setSearch("")}
                  className="px-2 text-gray-400 hover:text-gray-700 transition"
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
              <button
                type="button"
                aria-label="Search products"
                className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white flex items-center justify-center transition shrink-0"
              >
                <Search size={17} strokeWidth={2.2} />
              </button>
            </div>
          </div>

          {/* RIGHT: Deal + Social + Orders + Support + Cart */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* OFFER BADGE (falls back to 10% OFF when no active premium offer is set) */}
            <div className="hidden md:flex flex-col px-3 py-1 rounded-lg bg-orange-50 border border-orange-100">
              <span className="text-[10px] uppercase text-orange-500 tracking-wide">
                Today Deal
              </span>

              <span className="text-sm font-semibold text-orange-600">
                {offer?.active && offer?.offerPercent > 0 ? offer.offerPercent : 10}% OFF
              </span>
            </div>

            {/* Social Icons */}
            {isFeature("BRANDING_SOCIAL") && whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-lg text-green-600 hover:bg-green-50 transition"
                title="WhatsApp"
                aria-label="WhatsApp"
              >
                <FaWhatsapp size={18} />
              </a>
            )}

            {isFeature("BRANDING_SOCIAL") && shop?.instagramId && (
              <a
                href={`https://instagram.com/${shop.instagramId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex p-2 rounded-lg text-pink-500 hover:bg-pink-50 transition"
                title="Instagram"
                aria-label="Instagram"
              >
                <FaInstagram size={18} />
              </a>
            )}

            {/* Orders */}
            <Link
              to={`${basePath}/order-track`}
              className="hidden md:flex flex-col px-2.5 py-1 rounded-lg hover:bg-gray-100 transition leading-tight"
            >
              <span className="text-[10px] text-gray-500">Track</span>
              <span className="text-xs font-semibold text-gray-900">& Orders</span>
            </Link>

            {/* Support */}
            <Link
              to={`${basePath}/support`}
              className="hidden lg:flex flex-col px-2.5 py-1 rounded-lg hover:bg-gray-100 transition leading-tight"
            >
              <span className="text-[10px] text-gray-500">Customer</span>
              <span className="text-xs font-semibold text-gray-900">Support</span>
            </Link>

            {/* Cart */}
            <button
              type="button"
              onClick={handleCartClick}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white shadow-2xs transition"
              aria-label="View cart"
            >
              <ShoppingBag size={16} />
              <span className="hidden sm:inline text-xs font-semibold">Cart</span>
            </button>
          </div>
        </div>

        {/* MOBILE SEARCH ROW */}
        <div className="md:hidden px-3 pb-2.5">
          <div className="flex w-full items-center rounded-xl overflow-hidden bg-gray-50 border border-gray-200 focus-within:bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15 transition">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch && setSearch(e.target.value)}
              placeholder={`Search products in ${shop?.shopName || "this shop"}...`}
              className="w-full px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none bg-transparent"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch && setSearch("")}
                className="px-2 text-gray-400 hover:text-gray-700"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
            <button
              type="button"
              aria-label="Search products"
              className="px-3.5 py-2 bg-gray-900 hover:bg-gray-800 text-white flex items-center justify-center shrink-0"
            >
              <Search size={16} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </header>
    </>
  );
}

/* NAV ITEM */
function NavItem({ to, icon: Icon, label, onClick }) {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      onClick={onClick}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
        isActive
          ? "bg-blue-50 text-blue-700 font-semibold"
          : "text-gray-700 hover:bg-gray-100"
      }`}
    >
      {Icon && <Icon size={18} />}
      <span>{label}</span>
    </Link>
  );
}
