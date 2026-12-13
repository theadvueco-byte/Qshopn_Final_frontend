import AdminHeader from "@/components/adminshop/AdminHeader"
import AdminSidebar from "@/components/adminshop/AdminSidebar"
import { useState } from "react"
import { Outlet } from "react-router-dom"


export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="min-h-screen bg-zinc-100">
      
      <AdminSidebar
        isOpen={sidebarOpen}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <AdminHeader
        isOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        onMobileMenu={() => setMobileOpen(true)}
      />

      {/* MAIN CONTENT */}
      <main
        className={`
          pt-16 transition-all duration-300
          ${sidebarOpen ? "md:ml-64" : "md:ml-20"}
        `}
      >
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
