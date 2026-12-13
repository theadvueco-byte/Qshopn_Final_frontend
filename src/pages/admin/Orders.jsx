import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"
// src/admin/pages/Orders.jsx
import { useEffect, useMemo, useState } from "react"
import { Search } from "lucide-react"
import { FaWhatsapp } from "react-icons/fa"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import StatCard from "@/components/adminshop/StateCard"
import api from "@/lib/axios"

const statusColor = status => {
  switch (status) {
    case "COMPLETED":
      return "text-green-600"
    case "NEW":
      return "text-blue-600"
    case "PROCESSING":
      return "text-indigo-600"
    case "CANCELLED":
      return "text-red-600"
    case "FAILED":
      return "text-red-500"
    case "REFUNDED":
      return "text-orange-600"
    default:
      return "text-gray-600"
  }
}

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [paymentFilter, setPaymentFilter] = useState("all")

  /* PAGINATION */
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 15

  /* FETCH */
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await api.get("/admin/orders")
        setOrders(res.data)
      } catch (err) {
        console.error("Failed to fetch orders", err)
      } finally {
        setLoading(false)
      }
    }
    fetchOrders()
  }, [])

  /* FILTER */
  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const matchesSearch =
        o.orderId.toString().includes(search) ||
        o.shopName.toLowerCase().includes(search.toLowerCase()) ||
        o.customerName.toLowerCase().includes(search.toLowerCase())

      const matchesStatus =
        statusFilter === "all" || o.status === statusFilter

      const matchesPayment =
        paymentFilter === "all" || o.paymentMode === paymentFilter

      return matchesSearch && matchesStatus && matchesPayment
    })
  }, [orders, search, statusFilter, paymentFilter])

  /* PAGINATED DATA */
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage)

  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage
    return filteredOrders.slice(start, start + itemsPerPage)
  }, [filteredOrders, currentPage])

  /* RESET PAGE ON FILTER CHANGE */
  useEffect(() => {
    setCurrentPage(1)
  }, [search, statusFilter, paymentFilter])

  /* STATS */
  const stats = {
    totalOrders: orders.length,
    new: orders.filter(o => o.status === "NEW").length,
    completed: orders.filter(o => o.status === "COMPLETED").length,
    cancelled: orders.filter(o => o.status === "CANCELLED").length,
    refunded: orders.filter(o => o.status === "REFUNDED").length,
    // Still being worked on: new orders and orders being processed
    inProgress: orders.filter(o =>
      ["NEW", "PROCESSING"].includes(o.status)
    ).length,
  }

  if (loading) return <DashboardLoader label="Loading orders..." />

  return (
    <div className="space-y-6">
      {/* OVERVIEW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Total" value={stats.totalOrders} />
        <StatCard title="New" value={stats.new} />
        <StatCard title="Completed" value={stats.completed} />
        <StatCard title="Refunded" value={stats.refunded} />
        <StatCard title="Cancelled" value={stats.cancelled} />
        <StatCard title="In-Progress" value={stats.inProgress} />
      </div>

      {/* FILTERS */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-2xl shadow-sm p-5">

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">

          {/* SEARCH */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search order, shop, or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-11 rounded-xl bg-gray-50 dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* FILTERS */}
          <div className="flex flex-col sm:flex-row items-center gap-4">

            {/* STATUS FILTER */}
            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value)}
            >
              <SelectTrigger className="w-[180px] h-11 rounded-xl bg-gray-50 dark:bg-zinc-800">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="NEW">New</SelectItem>
                <SelectItem value="PROCESSING">Processing</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="REFUNDED">Refunded</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            {/* PAYMENT FILTER */}
            <Select
              value={paymentFilter}
              onValueChange={(value) => setPaymentFilter(value)}
            >
              <SelectTrigger className="w-[160px] h-11 rounded-xl bg-gray-50 dark:bg-zinc-800">
                <SelectValue placeholder="All Payments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Payments</SelectItem>
                <SelectItem value="UPI">UPI</SelectItem>
                <SelectItem value="COD">Cash on Delivery</SelectItem>
              </SelectContent>
            </Select>

          </div>

        </div>
      </div>

      {/* TABLE */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-sm">
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-2xl shadow-sm overflow-hidden">

          <div className="overflow-x-auto">
            <table className="w-full text-sm">

              {/* HEADER */}
              <thead className="bg-gray-50 dark:bg-zinc-800 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold">Order</th>
                  <th className="px-6 py-4 text-left font-semibold">Shop</th>
                  <th className="px-6 py-4 text-left font-semibold">Owner</th>
                  <th className="px-6 py-4 text-left font-semibold">Customer</th>
                  <th className="px-6 py-4 text-left font-semibold">Payment</th>
                  <th className="px-6 py-4 text-left font-semibold">Amount</th>
                  <th className="px-6 py-4 text-left font-semibold">Status</th>
                  <th className="px-6 py-4 text-left font-semibold">Created</th>
                  <th className="px-6 py-4 text-left font-semibold">Completed</th>
                </tr>
              </thead>

              {/* BODY */}
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">

                {paginatedOrders.map((o) => (
                  <tr
                    key={o.orderId}
                    className="hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
                  >

                    {/* ORDER ID */}
                    <td className="px-6 py-4 font-semibold text-gray-800 dark:text-gray-100">
                      #{o.orderId}
                    </td>

                    {/* SHOP */}
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-800 dark:text-gray-100">
                        {o.shopName}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Code: {o.shopCode}
                      </div>
                    </td>

                    {/* OWNER */}
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-800 dark:text-gray-100">
                        {o.ownerName}
                      </div>
                      <div className="text-xs mt-1">
                        <FaWhatsapp className="inline text-green-500 mr-1" />
                        <a
                          href={`https://wa.me/91${o.ownerPhone}?text=${encodeURIComponent(
                            `Hi ${o.ownerName}, regarding order #${o.orderId}.`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-green-600 hover:text-green-700 hover:underline"
                        >
                          {o.ownerPhone}
                        </a>
                      </div>
                    </td>

                    {/* CUSTOMER */}
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-800 dark:text-gray-100">
                        {o.customerName}
                      </div>
                      <div className="text-xs mt-1">
                        <FaWhatsapp className="inline text-green-500 mr-1" />
                        <a
                          href={`https://wa.me/${o.customerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(
                            `Hi ${o.customerName}, this is Admin from Qshop regarding your order ${o.orderId}.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-green-600 hover:text-green-700 hover:underline"
                        >
                          {o.customerPhone}
                        </a>
                      </div>
                    </td>

                    {/* PAYMENT MODE */}
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-zinc-800 text-gray-700 dark:text-gray-300">
                        {o.paymentMode}
                      </span>
                    </td>

                    {/* AMOUNT */}
                    <td className="px-6 py-4 font-semibold text-gray-900 dark:text-gray-100">
                      ₹{o.totalAmount}
                    </td>

                    {/* STATUS */}
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold
                  ${o.status === "COMPLETED"
                            ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                            : o.status === "PROCESSING"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400"
                              : o.status === "CANCELLED"
                                ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
                                : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400"
                          }
                `}
                      >
                        {o.status}
                      </span>
                    </td>

                    {/* CREATED */}
                    <td className="px-6 py-4 text-gray-500 dark:text-gray-400">
                      {new Date(o.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>

                    {/* COMPLETED */}
                    <td className="px-6 py-4 text-gray-500 dark:text-gray-400">
                      {o.completedAt
                        ? new Date(o.completedAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                        : "—"}
                    </td>
                  </tr>
                ))}

                {/* EMPTY STATE */}
                {paginatedOrders.length === 0 && (
                  <tr>
                    <td colSpan={9} className="text-center py-10 text-gray-500">
                      No orders found
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>
        </div>

        {/* PAGINATION */}
        <div className="flex justify-between items-center p-4 text-sm">
          <span>
            Page {currentPage} of {totalPages || 1}
          </span>

          <div className="flex gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => p - 1)}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Prev
            </button>

            <button
              disabled={currentPage >= (totalPages || 1)}
              onClick={() => setCurrentPage(p => p + 1)}
              className="px-3 py-1 border rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
