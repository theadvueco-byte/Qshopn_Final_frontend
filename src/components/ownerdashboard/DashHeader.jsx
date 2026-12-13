import StatusBadge from "./StatusBadge"
import { useState } from "react"
import { LocateFixedIcon, Menu, X } from "lucide-react"
import { Bell, Trash2 } from "lucide-react"
import { useEffect } from "react"
import api from "@/lib/axios"
import { queryClient } from "@/lib/queryClient"
import { NavLink } from "react-router-dom"
import useDashboardHeaderT from "../TranslateOwner/useDashboardHeaderT"
import { useTranslation } from "react-i18next"

const navLinkClass = ({ isActive }) =>
  `
    relative px-4 py-2 text-sm font-medium transition
    ${isActive
    ? "text-primary"
    : "text-gray-700 hover:text-primary"}
  `




export default function DashboardHeader() {
  const { i18n } = useTranslation()
  const T = useDashboardHeaderT()
  const [open, setOpen] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [shop, setShop] = useState(() => {
    try {
      const cached = sessionStorage.getItem("ownerShopCache")
      return cached ? JSON.parse(cached) : null
    } catch {
      return null
    }
  })
  const [loadingShop, setLoadingShop] = useState(() => !sessionStorage.getItem("ownerShopCache"))
  const [notifications, setNotifications] = useState([])
  const [deletingId, setDeletingId] = useState(null);
  const [deletingAll, setDeletingAll] = useState(false);
  
  const NAV_LINKS = [
    { name: T.home, href: "/owner/home" },
    { name: T.inventory, href: "/dashboard/inventory" },
    { name: T.orders, href: "/dashboard/orders" },
    { name: T.earnings, href: "/dashboard/earnings" },
    { name: T.support, href: "/dashboard/support" },
    { name: T.settings, href: "/dashboard/settings" },
    { name: T.subscription, href: "/dashboard/subscription" },
  ]

  const owner = {
    name: localStorage.getItem("fullName"),
    email: localStorage.getItem("email"),
  }
  // useEffect(() => {
  //   fetchNotifications();
  //   const interval = setInterval(fetchNotifications, 5000);
  //   return () => clearInterval(interval);
  // }, []);


  useEffect(() => {
    fetchShop()
    fetchNotifications()
  }, [])

  const fetchShop = async () => {
    try {
      const res = await api.get("/owner/shop")

      if (res.data && res.data.length > 0) {
        const shopData = {
          name: res.data[0].shopName,
          category: res.data[0].category,
          active: res.data[0].active,
          publicCode: res.data[0].publicCode,
          location: res.data[0].city,
          shopLogoUrl: res.data[0].shopLogoUrl,
          geoLocation: res.data[0].gpsLocation,
        }

        setShop(shopData)

        // store shop name & header cache globally
        sessionStorage.setItem("shopName", shopData.name)
        sessionStorage.setItem("ownerShopCache", JSON.stringify(shopData))
        localStorage.setItem("shopCode", shopData.publicCode)
      }
    } catch (err) {
      console.error("Failed to fetch shop", err)
    } finally {
      setLoadingShop(false)
    }

  }
  const fetchNotifications = async () => {
    try {
      const res = await api.get("/owner/notifications")
      setNotifications(res.data)
    } catch (err) {
      console.error("Failed to fetch notifications", err)
    }
  }
  const deleteNotification = async (id) => {
    try {
      setDeletingId(id);
      await api.delete(`/owner/notifications/${id}`)
      setNotifications((prev) => prev.filter(n => n.id !== id))
    } catch (err) {
      console.error("Delete failed", err)
    } finally {
      setDeletingId(null);
    }
  }
  const deleteAll = async () => {
    try {
      setDeletingAll(true);
      await api.delete("/owner/notifications/all");
      fetchNotifications();
    } catch (error) {
      console.error("Error deleting all notifications:", error);
    } finally {
      setDeletingAll(false);
    }
  };
  const handleLogout = async () => {
    try {
      await api.post("/auth/logout")
    } catch {
      // Ignore network errors on logout
    }
    localStorage.clear()
    sessionStorage.clear()
    queryClient.clear()
    window.location.href = "/login"
  }

  

  
  const changeLanguage = (lang) => {
    localStorage.setItem("lang", lang)
    i18n.changeLanguage(lang)
    setOpen(false)
  }

  // Map link: the saved GPS position, or the written location when there is no GPS (never "q=undefined")
  const mapLink = `https://www.google.com/maps?q=${
    shop?.geoLocation || encodeURIComponent(shop?.location || "")
  }`

  return (
    <>
      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b bg-white/90 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-6 py-4 flex items-center justify-between">

          {/* LEFT – Logo + Shop Info */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <img
                src={`${shop?.shopLogoUrl || "/placeholder-logo.png"}`}
                alt={shop?.name ? `${shop.name} Logo` : "Shop Logo"}
                className="w-24 h-12 object-cover rounded-lg shadow-md"
              />
            </div>

            <div className="hidden md:block h-6 w-px bg-gray-300" />

            <div className="hidden md:block">
              <h2 className="text-sm font-semibold text-gray-900">{shop?.name || (loadingShop ? "Loading..." : "Shop")}</h2>
              <p className="text-xs text-gray-500">{shop?.category}</p>
            </div>

            <div className="hidden md:block">
              {shop && <StatusBadge active={shop.active} />}
            </div>
          </div>

          {/* RIGHT – Owner + Notifications */}
          <div className="relative flex items-center pl-2 gap-4">

            {/* Owner Info */}
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium text-gray-900">{owner.name}</p>
              <p className="text-xs text-gray-500">{owner.email}</p>
            </div>

            {/* Avatar */}
            <div className="flex h-10 w-10 items-center  justify-center rounded-full bg-primary text-white font-semibold shadow-md hover:scale-105 transition-transform">
              {owner.name?.charAt(0) || "U"}
            </div>

            {/* Menu Toggle */}
            <button
              onClick={() => {
                setOpen(!open)
                if (!open) setShowNotifications(false) // close notifications when opening navbar
              }}
              className="rounded-lg border p-2 hover:bg-gray-100 transition"
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>

            {/* 🔔 Notification Button */}
            <button
              onClick={() => {
                setShowNotifications(!showNotifications)
                if (!showNotifications) setOpen(false) // close navbar when opening notifications
              }}
              className="relative rounded-lg p-2 hover:bg-gray-100 transition flex items-center justify-center"
            >
              {showNotifications ? <X size={20} /> : <Bell size={20} />}
              {notifications.some(n => !n.read) && (
                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" />
              )}
            </button>

            <span className="hidden sm:inline-flex items-center gap-2 text-gray-700 text-sm font-medium">
              
              <a
                  href={mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative group inline-flex"
                >
                <LocateFixedIcon size={20} className="text-green-600 mr-1" />

                {shop?.location || (loadingShop ? "Loading location..." : "Location unavailable")}

                <span className="absolute -bottom-10 left-1/2 -translate-x-1/2 
  scale-0 whitespace-nowrap rounded bg-black px-2 py-1 
  text-xs text-white transition group-hover:scale-100">
                  {T.shopLocation}
                </span>
                </a>
            </span>

            
            {/* 🔽 Notification Panel */}
            {showNotifications && (
              <div className="absolute right-0 top-12 w-[calc(100vw-2rem)] sm:w-80 max-w-sm rounded-xl border bg-white shadow-xl overflow-hidden z-60 animate-fade-in">
                <div className="flex items-center justify-between border-b px-4 py-3">
                  <p className="text-sm font-semibold text-gray-900">Notifications</p>
                  {notifications.length > 0 && (
                    <button
                      onClick={deleteAll}
                      disabled={deletingAll}
                      className={`
    text-xs transition
    ${deletingAll
                          ? "text-red-400 cursor-not-allowed"
                          : "text-red-500 hover:underline"}
  `}
                    >
                      {deletingAll ? (
                        <span className="flex items-center gap-1">
                          <div className="w-3 h-3 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                          {T.deleting}
                        </span>
                      ) : (
                        T.deleteAll
                      )}
                    </button>
                  )}
                </div>

                <ul className="max-h-72 overflow-y-auto divide-y">
                  {notifications.length === 0 ? (
                    <li className="px-6 py-10 text-center text-sm text-gray-500">
                      {T.noNotifications }
                    </li>
                  ) : (
                    notifications.map((n) => (
                      <li
                        key={n.id}
                        className={`group px-5 py-4 transition
                  ${!n.read ? "bg-blue-50" : "bg-white hover:bg-gray-50"}`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-1 space-y-1">
                            <p className="text-sm font-semibold text-gray-900">{n.title}</p>
                            <p className="text-sm text-gray-700 leading-relaxed">{n.message}</p>
                            <p className="text-xs text-gray-500">
                              {T.sentBy} <span className="font-medium">{n.sentBy || "System"}</span>
                            </p>
                          </div>

                          <button
                            onClick={() => deleteNotification(n.id)}
                            disabled={deletingId === n.id}
                            title={T.deleteNotifications}
                            className={`
    mt-1 rounded-md p-1.5 transition
    ${deletingId === n.id
                                ? "text-red-500"
                                : "text-gray-400 opacity-0 group-hover:opacity-100 hover:text-red-600 hover:bg-red-50"}
  `}
                          >
                            {deletingId === n.id ? (
                              <div className="w-3.5 h-3.5 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <Trash2 size={14} />
                            )}
                          </button>
                        </div>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* DESKTOP NAVBAR */}
        {open && (
          <div className="hidden md:block absolute top-full left-0 w-full border-t bg-white/95 backdrop-blur shadow-lg animate-slide-down z-50">

            <nav className="mx-auto max-w-screen-2xl px-6 py-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">

              {/* Navigation Links */}
              <ul className="flex flex-col md:flex-row md:justify-center items-center flex-wrap gap-3 md:gap-8">

                {NAV_LINKS.map((link) => (
                  <NavLink
                    key={link.href}
                    to={link.href}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `relative px-3 py-2 text-sm font-semibold transition-colors duration-200
              ${isActive ? "text-primary" : "text-gray-700 hover:text-primary"}

              after:absolute after:left-1/2 after:-translate-x-1/2
              after:bottom-0 after:h-[2px] after:rounded-full
              after:bg-primary after:transition-all after:duration-300
              ${isActive ? "after:w-16" : "after:w-0 hover:after:w-16"}`
                    }
                  >
                    {link.name}
                  </NavLink>
                ))}

              </ul>

              {/* Right Section */}
              <div className="flex flex-col md:flex-row items-center justify-center gap-4">

                {/* Language Switch */}
                <div className="flex items-center bg-gray-100 rounded-full p-1 text-sm font-medium shadow-sm">

                  <button
                    onClick={() => changeLanguage("en")}
                    className={`px-3 py-1 rounded-full transition-all ${i18n.language === "en"
                        ? "bg-white text-black shadow"
                        : "text-gray-600 hover:text-black"
                      }`}
                  >
                    EN
                  </button>

                  <button
                    onClick={() => changeLanguage("ta")}
                    className={`px-3 py-1 rounded-full transition-all ${i18n.language === "ta"
                        ? "bg-white text-black shadow"
                        : "text-gray-600 hover:text-black"
                      }`}
                  >
                    தமிழ்
                  </button>

                </div>

                {/* Logout */}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100 hover:border-red-300 transition"
                >
                  <span>{T.logout}</span>

                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M16 17l5-5-5-5v3h-9v4h9v3z" />
                  </svg>
                </button>

              </div>

            </nav>
          </div>
        )}



      </header>


      {/* MOBILE SIDEBAR */}
      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 h-full w-64 bg-white shadow-xl transform transition-transform duration-300 md:hidden
  ${open ? "translate-x-0 z-50" : "-translate-x-full z-50"}`}>
        <div className="flex h-full flex-col">

          {/* TOP */}
          <div>
            <div className="p-6 border-b">
              <h2 className="text-lg font-bold text-gray-900">
                {shop?.name || (loadingShop ? "Loading..." : "Shop")}
              </h2>
              <p className="text-sm text-gray-500">
                {shop?.category}
              </p>
              {shop?.location && (
                <a
                  href={mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs text-green-700 font-medium"
                >
                  <LocateFixedIcon size={14} className="text-green-600" />
                  {shop.location}
                </a>
              )}

            </div>

            <nav className="p-4">
              <ul className="space-y-4">
                {NAV_LINKS.map((link) => (
                  <li key={link.name}>
                    <a
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className="block rounded-lg px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-primary transition"
                    >
                      {link.name}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* BOTTOM */}
          <div className="mt-auto border-t p-5 space-y-5">

            {/* Language Switch */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                Language
              </span>

              <div className="flex items-center bg-gray-100 rounded-full p-1 shadow-sm">

                <button
                  onClick={() => changeLanguage("en")}
                  className={`px-3 py-1 text-sm rounded-full transition-all ${i18n.language === "en"
                      ? "bg-white text-black shadow"
                      : "text-gray-600 hover:text-black"
                    }`}
                >
                  EN
                </button>

                <button
                  onClick={() => changeLanguage("ta")}
                  className={`px-3 py-1 text-sm rounded-full transition-all ${i18n.language === "ta"
                      ? "bg-white text-black shadow"
                      : "text-gray-600 hover:text-black"
                    }`}
                >
                  தமிழ்
                </button>

              </div>
            </div>

            {/* Logout */}
            <button
              onClick={handleLogout}
              className="w-full rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 hover:border-red-300 transition"
            >
              {T.logout}
            </button>

            {/* Footer */}
            <p className="text-center text-xs text-gray-400">
              © 2025 <span className="font-medium text-gray-600">Qshopn</span>
            </p>

          </div>

        </div>
      </aside>

    </>
  )
}
