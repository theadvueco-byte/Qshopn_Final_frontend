import {
  LayoutDashboard,
  Store,
  ShieldCheck,
  ClipboardList,
  CreditCard,
  AlertTriangle,
  Users,
  Settings,
  BarChart3,
  X,
  HistoryIcon,
  LogOut
} from "lucide-react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import api from "@/lib/axios"
import { queryClient } from "@/lib/queryClient"

export default function AdminSidebar({ isOpen, mobileOpen, onClose }) {
  const location = useLocation()
  const navigate = useNavigate()
  const handleLogout = async () => {
    try {
      await api.post("/auth/logout")
    } catch {
      // Ignore network errors on logout
    }
    localStorage.removeItem("token")
    localStorage.removeItem("role")
    localStorage.removeItem("email")
    localStorage.removeItem("fullName")
    queryClient.clear()
    navigate("/admin/login")
  }
  return (
    <>
      {/* SIDEBAR */}
      <aside
        className={`
          fixed top-0 left-0 h-screen bg-white border-r z-40
          transition-all duration-300 flex flex-col
          ${isOpen ? "w-64" : "w-20"}
          ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
      >
        {/* BRAND */}
        <div className="h-16 flex items-center justify-between px-4 border-b">
          {isOpen && (
            <div>
              <h1 className="font-bold text-gray-800">Platform Admin</h1>
              <p className="text-xs text-gray-500">Trust & Safety</p>
            </div>
          )}
          <button className="md:hidden" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* NAV */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          <NavItem to="/admin" icon={LayoutDashboard} label="Overview" isOpen={isOpen} />
          <NavItem to="/admin/shops" icon={Store} label="Shops" isOpen={isOpen} />
          <NavItem to="/admin/verifications" icon={ShieldCheck} label="Verifications" isOpen={isOpen} />
          <NavItem to="/admin/orders" icon={ClipboardList} label="Orders (Read-only)" isOpen={isOpen} />
          <NavItem to="/admin/subscriptions" icon={CreditCard} label="Subscriptions" isOpen={isOpen} />
          <NavItem to="/admin/reports" icon={AlertTriangle} label="Reports & Abuse" isOpen={isOpen} />
          <NavItem to="/admin/users" icon={Users} label="Supports" isOpen={isOpen} />
          <NavItem to="/admin/settings" icon={HistoryIcon} label="Subscriptions History" isOpen={isOpen} />
          <NavItem to="/admin/analytics" icon={BarChart3} label="Analytics" isOpen={isOpen} />
        </nav>
        {/* LOGOUT SECTION */}
        <div className="px-3 pb-4">
          <button
            onClick={handleLogout}
            className="
              w-full flex items-center gap-4 px-3 py-2 rounded-lg text-sm
              text-red-600 transition-all duration-200
              hover:bg-red-50 hover:translate-x-1 hover:shadow-[inset_4px_0_0_#dc2626]
            "
          >
            <LogOut size={18} />
            {isOpen && <span className="font-medium">Logout</span>}
          </button>
        </div>
        {/* FOOTER */}
        {isOpen && (
          <div className="p-4 text-xs text-gray-500 border-t">
            All admin actions are logged
          </div>
        )}
      </aside>

      {/* MOBILE OVERLAY */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={onClose}
        />
      )}
    </>
  )
}

/* ---------- NAV ITEM ---------- */
function NavItem({ to, icon: Icon, label, isOpen }) {
  const location = useLocation()
  // Highlight the item on its own page and on the pages inside it (for example /admin/shops/ABC123)
  const active =
    location.pathname === to ||
    (to !== "/admin" && location.pathname.startsWith(`${to}/`))

  return (
    <Link
      to={to}
      className={`
        group flex items-center gap-4 px-3 py-2 rounded-lg text-sm
        transition-all duration-200
        ${active
          ? "bg-blue-100 text-blue-700 shadow-[inset_4px_0_0_#0874b8]"
          : "hover:bg-[#e8f5fd] hover:text-[#0874b8] hover:translate-x-1 hover:shadow-[inset_4px_0_0_#2a9fe0]"}
      `}
    >
      <Icon size={18} className="transition-transform duration-200 group-hover:scale-110" />
      {isOpen && <span className="font-medium">{label}</span>}
    </Link>
  )
}
