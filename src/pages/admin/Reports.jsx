import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"
// src/admin/pages/Reports.jsx
import { useEffect, useMemo, useState } from "react"
import { X, Search } from "lucide-react"
import api from "@/lib/axios"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"

export default function Reports() {
  const [reports, setReports] = useState([])
  const [selectedReport, setSelectedReport] = useState(null)
  const [orderDetails, setOrderDetails] = useState(null)
  const [search, setSearch] = useState("")
  const [sortBy, setSortBy] = useState("newest")
  const [loadingOrder, setLoadingOrder] = useState(false)
  const [loading, setLoading] = useState(true)

  /* ---------------- FETCH CUSTOMER TICKETS ---------------- */
  useEffect(() => {
    const fetchReports = async () => {
      try {
        setLoading(true)

        const res = await api.get("/api/admin/support")

        const customerReports = res.data
          .filter((r) => r.raisedBy === "CUSTOMER")
          .map((r) => ({
            id: r.id,
            ticketId: `TCK-${r.id}`,
            reporter: r.senderName,
            email: r.senderEmail,
            type: r.type,
            status: r.status,
            description: r.message,
            date: r.createdAt,
            orderId: r.complainOrder,
          }))

        setReports(customerReports)

      } catch (err) {
        console.error("Error fetching reports:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchReports()
  }, [])

  /* ---------------- FETCH ORDER DETAILS ---------------- */
  const openReport = async (report) => {
    setSelectedReport(report)
    setOrderDetails(null)

    if (!report.orderId) return

    try {
      setLoadingOrder(true)
      const res = await api.get(`/admin/orders/${report.orderId}`)
      setOrderDetails(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingOrder(false)
    }
  }

  /* ---------------- SEARCH + SORT ---------------- */
  const filteredReports = useMemo(() => {
    let data = [...reports]

    if (search) {
      data = data.filter((r) =>
        r.ticketId.toLowerCase().includes(search.toLowerCase()) ||
        r.reporter.toLowerCase().includes(search.toLowerCase()) ||
        r.email.toLowerCase().includes(search.toLowerCase()) ||
        r.type.toLowerCase().includes(search.toLowerCase()) ||
        (r.orderId && r.orderId.toString().includes(search)) ||
        
        r.description.toLowerCase().includes(search.toLowerCase()) ||
        new Date(r.date).toLocaleDateString("en-IN", { dateStyle: "medium" }).toLowerCase().includes(search.toLowerCase())
      )
    }

    if (sortBy === "newest") {
      data.sort((a, b) => new Date(b.date) - new Date(a.date))
    }

    if (sortBy === "oldest") {
      data.sort((a, b) => new Date(a.date) - new Date(b.date))
    }

    if (sortBy === "status") {
      data.sort((a, b) => a.status.localeCompare(b.status))
    }

    return data
  }, [reports, search, sortBy])

  /* ---------------- DEACTIVATE SHOP ---------------- */
  const deactivateShop = async () => {
    if (!orderDetails?.shopCode) return

    // Ask first: this switches the shop off for its customers
    if (!window.confirm(`Deactivate shop ${orderDetails.shopCode}? Its customers will not be able to order.`)) {
      return
    }

    try {
      await api.patch(`/admin/${orderDetails.shopCode}/status`, null, {
        params: { active: false },
      })

      alert(`Shop ${orderDetails.shopCode} deactivated`)
      setSelectedReport(null)
      setOrderDetails(null)
    } catch (err) {
      console.error("Failed to deactivate shop", err)
      alert("Failed to deactivate the shop. Please try again.")
    }
  }
if(loading) {
    return (
      <DashboardLoader label="Loading reports..." />
    )
  }


  return (
    <div className="pt-6 px-6">
      <h2 className="text-2xl font-bold mb-6">Customer Reports</h2>

      {/* SEARCH + SORT */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-2xl p-4 shadow-sm mb-6">

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

          {/* SEARCH INPUT */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />

            <Input
              placeholder="Search Ticket ID / Reporter / Email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 rounded-xl bg-gray-50 dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 focus-visible:ring-2 focus-visible:ring-indigo-500"
            />
          </div>

          {/* SORT SELECT */}
          <div className="flex items-center gap-3">

            <p className="text-sm text-muted-foreground">
              Sort by
            </p>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[180px] h-10 rounded-xl bg-gray-50 dark:bg-zinc-800 border-gray-200 dark:border-zinc-700">
                <SelectValue placeholder="Select sorting" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="oldest">Oldest</SelectItem>
                <SelectItem value="status">Status</SelectItem>
              </SelectContent>
            </Select>

          </div>

        </div>
      </div>

      {/* TABLE */}
      <div className="max-w-8xl mx-auto">

        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 
                  rounded-2xl shadow-sm overflow-hidden">

          <div className="overflow-x-auto">
            <table className="w-full text-sm">

              {/* HEADER */}
              <thead className="bg-gray-50 dark:bg-zinc-800 
                          text-xs uppercase tracking-wider 
                          text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold">Ticket</th>
                  <th className="px-6 py-4 text-left font-semibold">Reporter</th>
                  <th className="px-6 py-4 text-left font-semibold">Type</th>
                  <th className="px-6 py-4 text-left font-semibold">Order ID</th>
                  <th className="px-6 py-4 text-left font-semibold">Date</th>
                  <th className="px-6 py-4 text-left font-semibold">Status</th>
                  <th className="px-6 py-4 text-left font-semibold">Action</th>
                </tr>
              </thead>

              {/* BODY */}
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">

                {filteredReports.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors"
                  >
                    {/* Ticket */}
                    <td className="px-6 py-4 font-semibold text-gray-900 dark:text-gray-100">
                      #{r.ticketId}
                    </td>

                    {/* Reporter */}
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-300">
                      {r.reporter}
                    </td>

                    {/* Type */}
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-300">
                      {r.type}
                    </td>

                    {/* Order ID */}
                    <td className="px-6 py-4 text-gray-500 dark:text-gray-400">
                      {r.orderId || "—"}
                    </td>

                    {/* Date */}
                    <td className="px-6 py-4 text-gray-500 dark:text-gray-400">
                      {new Date(r.date).toLocaleDateString("en-IN", {
                        dateStyle: "medium",
                      })}
                    </td>

                    {/* Status Badge */}
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold
                    ${r.status === "OPEN"
                            ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400"
                            : "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                          }
                  `}
                      >
                        {r.status}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="px-6 py-4">
                      <button
                        onClick={() => openReport(r)}
                        className="px-4 py-1.5 rounded-xl text-xs font-medium
                             bg-indigo-600 text-white
                             hover:bg-indigo-700 transition shadow-sm"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredReports.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="text-center py-10 text-gray-500 dark:text-gray-400"
                    >
                      No reports found
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* POPUP MODAL */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-center items-start pt-16 px-4">

          <div className="relative bg-white dark:bg-zinc-900 w-full max-w-4xl 
                  rounded-3xl shadow-2xl border border-gray-200 dark:border-zinc-700 
                  flex flex-col max-h-[92vh] overflow-hidden">

            {/* ===== HEADER ===== */}
            <div className="flex justify-between items-center px-8 py-6 
                    border-b border-gray-100 dark:border-zinc-800
                    bg-gradient-to-r from-blue-50 to-blue-500 
                    dark:from-zinc-900 dark:to-zinc-800">

              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                  Report Ticket
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  #{selectedReport.ticketId} • {selectedReport.type}
                </p>
              </div>

              <button
                onClick={() => setSelectedReport(null)}
                className="w-9 h-9 rounded-full hover:bg-gray-100 
                   dark:hover:bg-zinc-700 flex items-center 
                   justify-center transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* ===== BODY ===== */}
            <div className="flex-1 overflow-y-auto px-8 py-8 space-y-8">

              {/* ===== COMPLAINT CARD ===== */}
              <div className="bg-gray-50 dark:bg-zinc-800 rounded-2xl p-6 
                      border border-gray-100 dark:border-zinc-700">
                <h3 className="text-sm font-semibold uppercase tracking-wide 
                       text-gray-600 dark:text-gray-300 mb-3">
                  Complaint Message
                </h3>

                <p className="text-sm text-gray-700 dark:text-gray-400 leading-relaxed">
                  {selectedReport.description}
                </p>
              </div>

              {/* ===== LOADING ===== */}
              {loadingOrder && (
                <div className="text-sm text-gray-500 animate-pulse">
                  Fetching order details...
                </div>
              )}

              {/* ===== ORDER + CUSTOMER ===== */}
              {orderDetails && (
                <>
                  <div className="grid md:grid-cols-1 gap-6">

                    {/* ORDER CARD */}
                    <div className="bg-gray-50 dark:bg-zinc-800 rounded-2xl p-6 
                            border border-gray-100 dark:border-zinc-700">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold uppercase tracking-wide 
                 text-gray-600 dark:text-gray-300">
                          Order Details
                        </h3>

                        <span
                          className={`px-4 py-1.5 rounded-full text-xs font-semibold
      ${orderDetails.status === "NEW"
                              ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400"
                              : "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                            }
    `}
                        >
                          {orderDetails.status}
                        </span>
                      </div>

                      <div className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
                        <Info label="Order ID:" value={`#${orderDetails.orderId}`} />
                        <Info label="Total Amount:" value={`₹${orderDetails.totalAmount}`} />
                        <Info label="Payment Mode:" value={orderDetails.paymentMode} />
                      </div>
                      <h3 className="text-sm font-semibold uppercase tracking-wide 
                             text-gray-600 dark:text-gray-300 mb-4">
                        Customer Information
                      </h3>

                      <p className="font-medium text-gray-900 dark:text-white">
                        <Info label="Name:" value={orderDetails.customerName.toUpperCase()} />
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        <Info label="Phone:" value={orderDetails.customerPhone} />
                      </p>
                     
                    </div>

                    
                  </div>

                  {/* ===== SHOP INFO (Alert Style) ===== */}
                  <div className="rounded-2xl border border-red-200 dark:border-red-800 
                          bg-red-50 dark:bg-red-900/20 p-6">
                    <h3 className="text-sm font-semibold uppercase tracking-wide 
                           text-red-600 dark:text-red-400 mb-4">
                      Shop Information
                    </h3>

                    <div className="space-y-2 text-sm text-gray-800 dark:text-gray-300">
                      <Info label="Shop Name:" value={orderDetails.shopName} />
                      <Info label="Owner Name:" value={orderDetails.ownerName} />
                      <Info label="Owner Phone:" value={orderDetails.ownerPhone} />
                      <Info label="Shop Code:" value={orderDetails.shopCode} />
                      
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* ===== FOOTER ===== */}
            {orderDetails && (
              <div className="px-8 py-5 border-t border-gray-100 dark:border-zinc-800 
                      bg-gray-50 dark:bg-zinc-900 flex justify-end gap-4">

                <button
                  onClick={() => setSelectedReport(null)}
                  className="px-5 py-2 rounded-xl border border-gray-300 
                     dark:border-zinc-600 text-sm 
                     hover:bg-gray-100 dark:hover:bg-zinc-800 transition"
                >
                  Close
                </button>

                <button
                  onClick={deactivateShop}
                  className="px-6 py-2 rounded-xl text-sm font-medium 
                     bg-red-600 text-white hover:bg-red-700 
                     transition shadow-md"
                >
                  Deactivate Shop
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  )
}

function Info({ label, value }) {
  return (
    <div className="flex justify-between items-start py-3 border-b last:border-b-0 border-gray-100 dark:border-zinc-700">
      <p className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">
        {label}
      </p>

      <p
        className={`
      text-sm font-semibold
     
    `}
      >
        {value}
      </p>
    </div>
  )
}