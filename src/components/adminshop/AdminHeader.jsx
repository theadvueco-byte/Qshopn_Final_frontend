import { useEffect, useState } from "react"
import {
  Menu,
  Bell,
  Shield,
  IndentIcon,
  IndentDecreaseIcon,
  CheckCircle,
  X,
  Trash2,
} from "lucide-react"
import api from "@/lib/axios"

export default function AdminHeader({ isOpen, onToggleSidebar, onMobileMenu }) {
  const [now, setNow] = useState(new Date())
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [backendStatus, setBackendStatus] = useState("checking")
  const [databaseStatus, setDatabaseStatus] = useState("checking")
  const [deletingId, setDeletingId] = useState(null);
  const [deletingAll, setDeletingAll] = useState(false);
  // The name the admin signed in with (saved at login), or the default title
  const adminName = localStorage.getItem("fullName") || "Platform Admin"
  // live time
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    fetchNotifications(); // initial call

    const interval = setInterval(() => {
      fetchNotifications();
    }, 5000); // every 5 seconds

    return () => clearInterval(interval); // cleanup on unmount
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await api.get("/admin/notifications");

      setNotifications(res.data);

      const unread = res.data.filter((n) => !n.read).length;
      setUnreadCount(unread);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const markAsRead = async (id) => {
    try {
      await api.patch(`/admin/notifications/${id}/read`);
      fetchNotifications();
    } catch (error) {
      console.error("Error marking as read:", error);
    }
  };

  const deleteNotification = async (id) => {
    try {
      setDeletingId(id);
      await api.delete(`/admin/notifications/${id}`);
      await fetchNotifications();
    } catch (error) {
      console.error("Error deleting notification:", error);
    } finally {
      setDeletingId(null);
    }
  };

  const deleteAll = async () => {
    try {
      setDeletingAll(true);
      await api.delete("/admin/notifications/all");
      await fetchNotifications();
    } catch (error) {
      console.error("Error deleting all notifications:", error);
    } finally {
      setDeletingAll(false);
    }
  };

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await api.get("/health")

        const data = res.data  // ✅ Axios already parsed JSON

        setBackendStatus(data.backend === "UP" ? "up" : "down")
        setDatabaseStatus(data.database === "UP" ? "up" : "down")

      } catch (err) {
        setBackendStatus("down")
        setDatabaseStatus("down")
      }
    }

    checkHealth()

    const interval = setInterval(checkHealth, 30000)
    return () => clearInterval(interval)
  }, [])

  return (
    <header
      className={`
        fixed top-0 right-0 h-16 bg-white border-b z-30
        flex items-center justify-between px-6 w-full
        transition-all duration-300
        ${isOpen ? "md:pl-64" : "md:pl-[72px]"}
      `}
    >
      {/* LEFT */}
      <div className="flex items-center ml-5 gap-4">
        <button
          onClick={() => {
            if (window.innerWidth < 768) onMobileMenu()
            else onToggleSidebar()
          }}
          className="p-2 rounded-lg hover:bg-gray-100 transition"
        >
          {isOpen ? (
            <IndentDecreaseIcon size={22} />
          ) : (
            <IndentIcon size={22} />
          )}
        </button>

        <div>
          <h2 className="text-sm font-semibold text-gray-800">
            Admin Dashboard
          </h2>
          <p className="text-xs text-gray-500">
            Platform Trust & Safety
          </p>
        </div>
      </div>

      {/* RIGHT */}
      <div className="flex items-center gap-6 relative">
        {/* SYSTEM STATUS */}
        <div className="hidden md:flex items-center gap-6 text-sm">

          {/* Backend */}
          <div className="flex items-center gap-2">
            <Shield size={14} className={
              backendStatus === "up"
                ? "text-green-600"
                : backendStatus === "down"
                  ? "text-red-600"
                  : "text-gray-400"
            } />

            <span className={
              backendStatus === "up"
                ? "text-green-600"
                : backendStatus === "down"
                  ? "text-red-600"
                  : "text-gray-400"
            }>
              Backend {backendStatus === "checking"
                ? "Checking..."
                : backendStatus === "up"
                  ? "Healthy"
                  : "Down"}
            </span>
          </div>

          {/* Database */}
          <div className="flex items-center gap-2">
            <Shield size={14} className={
              databaseStatus === "up"
                ? "text-green-600"
                : databaseStatus === "down"
                  ? "text-red-600"
                  : "text-gray-400"
            } />

            <span className={
              databaseStatus === "up"
                ? "text-green-600"
                : databaseStatus === "down"
                  ? "text-red-600"
                  : "text-gray-400"
            }>
              Database {databaseStatus === "checking"
                ? "Checking..."
                : databaseStatus === "up"
                  ? "Healthy"
                  : "Down"}
            </span>
          </div>

        </div>

        {/* TIME */}
        <div className="hidden md:block text-right">
          <p className="text-xs text-gray-500">Today</p>
          <p className="text-sm font-medium">
            {now.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>

        {/* NOTIFICATIONS */}
        <button
          onClick={() => setShowNotifications(!showNotifications)}
          className="relative p-2 rounded-lg hover:bg-gray-100 transition"
        >
          {showNotifications ? (
            <X size={20} />
          ) : (
            <>
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] px-1.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </>
          )}
        </button>

        {/* 📩 PANEL */}
        {showNotifications && (
          <div className="absolute right-0 top-14 w-96 bg-white border rounded-xl shadow-xl z-50">

            {/* HEADER */}
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h4 className="font-semibold text-sm">Notifications</h4>

              {notifications.length > 0 && (
                <button
                  onClick={deleteAll}
                  disabled={deletingAll}
                  className="text-xs text-red-500 hover:underline disabled:opacity-50"
                >
                  {deletingAll ? "Deleting..." : "Delete All"}
                </button>
              )}
            </div>

            {/* BODY */}
            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-gray-500 text-sm">
                  No notifications
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`
                    px-4 py-3 border-b text-sm relative
                    ${n.read ? "bg-gray-50" : "bg-white"}
                  `}
                  >
                    <div className="flex justify-between items-center">
                      <p
                        onClick={() => markAsRead(n.id)}
                        className="font-medium cursor-pointer"
                      >
                        {n.title}
                      </p>

                      <div className="flex items-center gap-2">
                        {n.read && (
                          <CheckCircle
                            size={14}
                            className="text-green-500"
                          />
                        )}

                        {deletingId === n.id ? (
                          <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Trash2
                            size={14}
                            className="text-red-400 cursor-pointer hover:text-red-600"
                            onClick={() => deleteNotification(n.id)}
                          />
                        )}
                      </div>
                    </div>

                    <p className="text-gray-600 text-xs mt-1">
                      {n.message}
                    </p>

                    <div className="flex justify-between mt-2">
                      <p className="text-gray-400 text-[10px]">
                        {new Date(n.createdAt).toLocaleString()}
                      </p>

                      <span className="text-[10px] text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                        {n.sourceType}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}


        

        {/* ADMIN PROFILE */}
        <div className="flex items-center gap-3 cursor-pointer">
          <div className="w-9 h-9 rounded-full border flex items-center justify-center bg-gray-200 text-gray-700 font-semibold">
            {adminName.charAt(0).toUpperCase()}
          </div>

          <div className="hidden md:block leading-tight">
            <p className="text-sm font-semibold">{adminName}</p>
            <span className="text-xs text-gray-500">Super Admin</span>
          </div>
        </div>

      </div>
    </header>
  )
}
