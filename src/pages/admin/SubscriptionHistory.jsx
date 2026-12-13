// src/admin/pages/SubscriptionHistory.jsx
import { useEffect, useMemo, useState } from "react"
import { X, Search, Download, Trash, Trash2 } from "lucide-react"
import api from "@/lib/axios"
import jsPDF from "jspdf"
import "jspdf-autotable"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

export default function SubscriptionHistory() {
  const [history, setHistory] = useState([])
  const [search, setSearch] = useState("")
  const [sortBy, setSortBy] = useState("newest")
  const [currentPage, setCurrentPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [sortOrder, setSortOrder] = useState("desc") // asc | desc
  const [selectedIds, setSelectedIds] = useState([])
  const [error, setError] = useState(null)
  const itemsPerPage = 15

  /* ---------------- FETCH DATA ---------------- */


  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true)
        const res = await api.get("/admin/shops/billing/history")
        setHistory(res.data)
      } catch (err) {
        console.error("Error fetching billing history:", err)
        setError("Failed to load billing history")
      } finally {
        setLoading(false)
      }
    }

    fetchHistory()
  }, [])

  /* ---------------- SEARCH + SORT ---------------- */
  const filteredHistory = useMemo(() => {
    let data = [...history]

    if (search) {
      // Any field can be empty (for example a payment without a gateway): treat it as text "" instead of failing
      const q = search.toLowerCase()
      const has = (value) => String(value ?? "").toLowerCase().includes(q)
      data = data.filter(
        (r) =>
          has(r.shopName) ||
          has(r.ownerEmail) ||
          has(r.plan) ||
          String(r.amount ?? "").includes(search) ||
          has(r.paymentGateway) ||
          has(r.status) ||
          (r.paidAt
            ? new Date(r.paidAt).toLocaleDateString("en-IN", { dateStyle: "medium" }).toLowerCase().includes(q)
            : false)
      )
    }

   
    if (sortBy === "oldest") {
      data.sort((a, b) => new Date(a.paidAt) - new Date(b.paidAt))
    }
    
    
    if (sortBy === "newest") {
      data.sort((a, b) =>
        sortOrder === "asc"
          ? new Date(a.paidAt) - new Date(b.paidAt)
          : new Date(b.paidAt) - new Date(a.paidAt)
      )
    }

    if (sortBy === "amount") {
      data.sort((a, b) =>
        sortOrder === "asc"
          ? a.amount - b.amount
          : b.amount - a.amount
      )
    }

    if (sortBy === "status") {
      data.sort((a, b) =>
        sortOrder === "asc"
          ? a.status.localeCompare(b.status)
          : b.status.localeCompare(a.status)
      )
    }

    return data
  }, [history, search, sortBy, sortOrder])

  /* ---------------- PAGINATION ---------------- */
  // A new search or sort starts again at page 1 (otherwise a short result list can leave the admin on an empty page)
  useEffect(() => {
    setCurrentPage(1)
  }, [search, sortBy, sortOrder])

  const totalPages = Math.ceil(filteredHistory.length / itemsPerPage)
  const paginatedHistory = filteredHistory.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  /* ---------------- PDF EXPORT ---------------- */
  const exportPDF = () => {
    const doc = new jsPDF()
    doc.text("Subscription History", 14, 16)
    doc.autoTable({
      startY: 20,
      head: [["Shop", "Owner", "Plan", "Amount", "Gateway", "Status", "Paid At"]],
      body: filteredHistory.map((r) => [
        r.shopName,
        r.ownerEmail,
        r.plan,
        `₹${r.amount}`,
        r.paymentGateway,
        r.status,
        new Date(r.paidAt).toLocaleString(),
      ]),
      theme: "striped",
    })
    doc.save("subscription-history.pdf")
  }
  const deleteHistory = async (id) => {
    // Ask first: a deleted billing record cannot be brought back
    if (!window.confirm("Delete this billing record?")) return

    try {
      await api.delete(`/admin/shops/billing/history/${id}`)

      // remove deleted row from UI instantly
      setHistory((prev) => prev.filter((item) => item.id !== id))

    } catch (err) {
      console.error("Delete failed:", err)
      alert("Failed to delete billing history")
    }
  }
  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((i) => i !== id)
        : [...prev, id]
    )
  }
  const toggleSelectAll = () => {
    const currentPageIds = paginatedHistory.map((r) => r.id)

    const allSelected = currentPageIds.every((id) =>
      selectedIds.includes(id)
    )

    if (allSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !currentPageIds.includes(id))
      )
    } else {
      setSelectedIds((prev) => [
        ...new Set([...prev, ...currentPageIds]),
      ])
    }
  }
  const deleteSelected = async () => {
    if (selectedIds.length === 0) return

    if (!window.confirm("Delete selected billing history?")) return

    try {
      await api.delete("/admin/shops/billing/history", {
        data: selectedIds,
      })

      setHistory((prev) =>
        prev.filter((item) => !selectedIds.includes(item.id))
      )

      setSelectedIds([])

    } catch (err) {
      console.error("Bulk delete failed:", err)
      alert("Failed to delete selected items")
    }
  }
  if (loading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <div className="animate-spin  h-10 w-10 border-4 border-gray-300 border-t-black rounded-full"></div>
      </div>
    )
  }
  return (
    <div className="px-6 pt-6 max-w-9xl">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">
        Subscription History
      </h2>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* SEARCH + SORT + EXPORT */}

      <Card className="p-4 mb-6 border border-border bg-white dark:bg-zinc-900 shadow-sm rounded-2xl">

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

          {/* LEFT SIDE */}
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">

            {/* SEARCH */}
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search Shop / Owner / Plan"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-10"
              />
            </div>

            {/* SORT SELECT */}
            <Select
              value={sortBy}
              onValueChange={(value) => setSortBy(value)}
            >
              <SelectTrigger className="w-full sm:w-[180px] h-10">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="oldest">Oldest</SelectItem>
                <SelectItem value="amount">Amount</SelectItem>
                <SelectItem value="status">Status</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={sortOrder}
              onValueChange={(value) => setSortOrder(value)}
            >
              <SelectTrigger className="w-full sm:w-[140px] h-10">
                <SelectValue placeholder="Order" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="asc">Ascending</SelectItem>
                <SelectItem value="desc">Descending</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* RIGHT SIDE - EXPORT */}
          
          {/* RIGHT SIDE */}
          <div className="flex flex-wrap items-center justify-end gap-3 ml-auto max-w-full">
            <Button
              onClick={exportPDF}
              className="h-10 px-5 rounded-xl shadow-sm"
            >
              <Download className="mr-2 h-4 w-4" />
              Export PDF
            </Button>

            <Button
              onClick={deleteSelected}
              disabled={selectedIds.length === 0}
              className="h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white disabled:opacity-40"
            >
              Delete Selected ({selectedIds.length})
            </Button>
          </div>

        </div>
      </Card>

      {/* TABLE */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden">

        <div className="overflow-x-auto">
          <table className="w-full text-sm">

            {/* HEADER */}
            <thead className="bg-gray-50 dark:bg-zinc-800 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
              <tr>
                <th className="px-6 py-4 text-center">
                  <input
                    type="checkbox"
                    onChange={toggleSelectAll}
                    checked={
                      paginatedHistory.length > 0 &&
                      paginatedHistory.every((r) =>
                        selectedIds.includes(r.id)
                      )
                    }
                  />
                </th>
                <th className="px-6 py-4 text-left font-semibold">Shop</th>
                <th className="px-6 py-4 text-left font-semibold">Owner</th>
                <th className="px-6 py-4 text-left font-semibold">Plan</th>
                <th className="px-6 py-4 text-left font-semibold">Amount</th>
                <th className="px-6 py-4 text-left font-semibold">Gateway</th>
                <th className="px-6 py-4 text-left font-semibold">Status</th>
                <th className="px-6 py-4 text-left font-semibold">Paid At</th>
                <th className="px-6 py-4 text-center font-semibold">Action</th>
              </tr>
            </thead>

            {/* BODY */}
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">

              {paginatedHistory.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-500 dark:text-gray-400">
                    No billing history found
                  </td>
                </tr>
              ) : (
                paginatedHistory.map((r, idx) => (
                  <tr
                    key={idx}
                    className="hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <td className="px-6 py-4 text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(r.id)}
                        onChange={() => toggleSelect(r.id)}
                      />
                    </td>
                    {/* SHOP */}
                    <td className="px-6 py-4 font-semibold text-gray-800 dark:text-gray-100">
                      {r.shopName}
                    </td>

                    {/* OWNER */}
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-300">
                      {r.ownerEmail}
                    </td>

                    {/* PLAN */}
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-300">
                      {r.plan}
                    </td>

                    {/* AMOUNT */}
                    <td className="px-6 py-4 font-medium text-gray-800 dark:text-gray-100">
                      ₹{r.amount?.toLocaleString("en-IN")}
                    </td>

                    {/* GATEWAY */}
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-300">
                      {r.paymentGateway || "—"}
                    </td>

                    {/* STATUS BADGE */}
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold
                    ${r.status === "SUCCESS"
                            ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                            : r.status === "PENDING"
                              ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400"
                              : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                          }
                  `}
                      >
                        {r.status}
                      </span>
                    </td>

                    {/* PAID DATE */}
                    <td className="px-6 py-4 text-gray-500 dark:text-gray-400 text-sm">
                      {r.paidAt
                        ? new Date(r.paidAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                        : "—"}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => deleteHistory(r.id)}
                        className="text-red-500 hover:text-red-700 transition"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">

          {/* Left Info */}
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Page <span className="font-semibold text-gray-800 dark:text-gray-200">
              {currentPage}
            </span> of {totalPages}
          </p>

          {/* Controls */}
          <div className="flex items-center gap-2">

            {/* Prev */}
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="px-4 py-2 text-sm font-medium rounded-lg border 
                   border-gray-200 dark:border-zinc-700
                   bg-white dark:bg-zinc-900
                   hover:bg-gray-50 dark:hover:bg-zinc-800
                   transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ← Previous
            </button>

            {/* Page Number Badge */}
            <div className="px-4 py-2 text-sm font-semibold rounded-lg 
                      bg-gray-100 dark:bg-zinc-800
                      text-gray-800 dark:text-gray-200">
              {currentPage}
            </div>

            {/* Next */}
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="px-4 py-2 text-sm font-medium rounded-lg border 
                   border-gray-200 dark:border-zinc-700
                   bg-white dark:bg-zinc-900
                   hover:bg-gray-50 dark:hover:bg-zinc-800
                   transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next →
            </button>

          </div>
        </div>
      )}
    </div>
  )
}
