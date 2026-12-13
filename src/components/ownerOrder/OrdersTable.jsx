import { useState, useMemo } from "react"
import { useEffect } from "react"
import { jsPDF } from "jspdf"
import { Button } from "@/components/ui/button"
import StatusBadge from "./StatusBadge"
import { MessageSquare, Copy, Check } from "lucide-react"
import { exportOrdersPDF } from "./exportOrdersPDF"
import useFeatures from "../useFeatures"
import useOwnerEarningsT from "../TranslateOwner/useOwnerEarningsT"

/* ------------------ Main Table ------------------ */

export default function OrdersTable({ ordersTable = [] }) {
  const T = useOwnerEarningsT()
  const [currentPage, setCurrentPage] = useState(1)
  const [search, setSearch] = useState("")
  const [sortKey, setSortKey] = useState("date")
  const [sortDir, setSortDir] = useState("desc")

  const { hasFeature, loading } = useFeatures()

  const today = new Date()
  const weekAgo = new Date()
  weekAgo.setDate(today.getDate() - 7)

  const [fromDate, setFromDate] = useState(weekAgo)
  const [toDate, setToDate] = useState(today)

  const itemsPerPage = 10

  /* ---------- Filter + Sort ---------- */

  const normalizedOrders = useMemo(() => normalizeOrders(ordersTable), [ordersTable])
   // Look for missing createdAt or different key names
  const filteredOrders = useMemo(() => {
    // Only plans with the filters feature can pick dates; the others must still see all their orders
    const canPickDates = hasFeature("ORDER_FILTERS")
    return normalizedOrders
      .filter(o => !canPickDates || isWithinRange(o.date, fromDate, toDate))
      .filter(o =>
        `${o.id} ${o.customer} ${o.status} ${o.payment} ${o.waNumber}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )
      .sort((a, b) => {
        let A = a[sortKey]
        let B = b[sortKey]

        if (sortKey === "date") {
          return sortDir === "asc"
            ? new Date(A) - new Date(B)
            : new Date(B) - new Date(A)
        }

        if (typeof A === "number") {
          return sortDir === "asc" ? A - B : B - A
        }

        return sortDir === "asc"
          ? String(A).localeCompare(String(B))
          : String(B).localeCompare(String(A))
      })
  }, [normalizedOrders, search, fromDate, toDate, sortKey, sortDir, hasFeature])

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage)

  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  const handleSort = key => {
    if (sortKey === key) {
      setSortDir(prev => (prev === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(key)
      setSortDir("desc")
    }
  }
  useEffect(() => {
    setCurrentPage(1)
  }, [search, fromDate, toDate, sortKey, sortDir])

  const stripCountryCode = (phone) => {
    if (!phone) return "-"
    return phone.replace(/^(\+91|91)/, "").trim()
  }


  const handleExportPDF = () => {
    exportOrdersPDF({
      orders: filteredOrders,
      fromDate: toLocalDateString(fromDate),
      toDate: toLocalDateString(toDate),
      stripCountryCode,
    })
  }

  const canExportExcel = hasFeature("EXPORT_EXCEL")
  const canExportPDF = hasFeature("EXPORT_PDF")
  const canUseOrderFilters = hasFeature("ORDER_FILTERS")



  return (
    <div className="rounded-2xl bg-white p-5 shadow-xl border">

      {/* Header */}
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">{T.orders}</h3>

        {(canExportExcel || canExportPDF) && (
          <div className="flex items-center gap-2">
            {canExportExcel && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => exportCSV(filteredOrders)}
              >
                {T.exportCSV}
              </Button>
            )}

            {canExportPDF && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleExportPDF}
              >
                {T.exportPDF}
              </Button>
            )}
          </div>
        )}
      </div>


      {/* Filters */}
      {canUseOrderFilters ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
          <input
            placeholder={T.searchOrders}
            className="border rounded-md px-3 py-2 text-sm"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <input
            type="date"
            value={toLocalDateString(fromDate)}
            onChange={e => {
              const [y, m, d] = e.target.value.split("-").map(Number)
              setFromDate(new Date(y, m - 1, d))
            }}
            className="border rounded-md px-2 py-2 text-sm"
          />

          <input
            type="date"
            value={toLocalDateString(toDate)}
            onChange={e => {
              const [y, m, d] = e.target.value.split("-").map(Number)
              setToDate(new Date(y, m - 1, d))
            }}            
            className="border rounded-md px-2 py-2 text-sm"
          />
        </div>
      ) : (
        <div className="mb-4 flex justify-center">
          <p className="text-xs text-gray-400">
            🔒 {T.upgradeFilters}
          </p>
        </div>
      )}


      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b">
            <tr className="uppercase text-xs text-gray-500">
              {[
                [T.orderId, "id"],
                [T.date, "date"],
                [T.time, "time"],
                [T.customer, "customer"],
                [T.whatsapp, null],
                [T.payment, "payment"],
                [T.amount, "amount"],
                [T.status, "status"],
              ].map(([label, key]) => (
                <th
                  key={label}
                  onClick={() => key && handleSort(key)}
                  className={`px-4 py-3 text-left ${key ? "cursor-pointer" : ""}`}
                >
                  {label}
                  {sortKey === key && (sortDir === "asc" ? " ▲" : " ▼")}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {paginatedOrders.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-gray-400">
                  {T.noOrders}
                </td>
              </tr>
            ) : (
              paginatedOrders.map(o => (
                <tr key={o.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-blue-600">
                    #{o.id}
                  </td>
                  <td className="px-4 py-3">{o.date}</td>
                  <td className="px-4 py-3">{o.time}</td>
                  <td className="px-4 py-3">{o.customer}</td>
                  <td className="px-4 py-3">
                    {o.waNumber && <WhatsAppNumberCell o={o} />}
                  </td>
                  <td className="px-4 py-3">{o.payment}</td>
                  <td className="px-4 py-3 font-semibold">
                    ₹{o.amount}
                  </td>

                  <td className="px-4 py-3">
                    <StatusBadge status={o.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex justify-end items-center gap-2 text-sm">

          {/* Prev */}
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => p - 1)}
          >
            {T.prev}
          </Button>

          {/* Page Numbers */}
          {[...Array(totalPages)].map((_, i) => {
            const page = i + 1
            return (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`px-3 py-1 rounded-md font-medium transition
            ${currentPage === page
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 hover:bg-gray-200"
                  }`}
              >
                {page}
              </button>
            )
          })}

          {/* Next */}
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(p => p + 1)}
          >
            {T.next}
          </Button>

        </div>
      )}

    </div>
  )
}
function toLocalDateString(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}


/* ------------------ Helpers ------------------ */

function maskNumber(num) {
  return num.slice(0, -4).replace(/\d/g, "•") + num.slice(-4)
}

function exportCSV(rows) {
  if (!rows.length) return

  const headers = Object.keys(rows[0])
  const csv = [
    headers.join(","),
    ...rows.map(r =>
      headers.map(h => `"${r[h] ?? ""}"`).join(",")
    ),
  ].join("\n")

  const blob = new Blob([csv], { type: "text/csv" })
  const url = URL.createObjectURL(blob)

  const a = document.createElement("a")
  a.href = url
  a.download = "orders.csv"
  a.click()
}

function normalizeOrders(apiOrders = []) {
  return apiOrders.map(o => {
    if (!o.date || !o.time) {
      console.warn("Invalid date/time detected:", o)
      return null
    }

    return {
      id: o.id,
      customer: o.customer,
      waNumber: o.waNumber,
      payment: o.payment,
      amount: o.amount,
      status: o.status,
      date: toISODate(o.date), // convert DD/MM/YYYY → YYYY-MM-DD
      time: to24HourTime(o.time), // optional, for sorting
    }
  }).filter(Boolean)
}

// Convert "24/2/2026" → "2026-02-24"
function toISODate(dateStr) {
  const [d, m, y] = dateStr.split("/").map(Number)
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`
}

// Optional: convert "10:20 am" → "10:20" 24-hour for sorting
function to24HourTime(timeStr) {
  const [time, modifier] = timeStr.split(" ")
  let [hours, minutes] = time.split(":").map(Number)
  if (modifier.toLowerCase() === "pm" && hours < 12) hours += 12
  if (modifier.toLowerCase() === "am" && hours === 12) hours = 0
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

function isWithinRange(dateStr, from, to) {
  if (!dateStr) return false

  const d = new Date(`${dateStr}T00:00:00`)

  const fromDate = from
    ? new Date(from.getFullYear(), from.getMonth(), from.getDate())
    : null

  const toDate = to
    ? new Date(to.getFullYear(), to.getMonth(), to.getDate(), 23, 59, 59, 999)
    : null

  if (fromDate && d < fromDate) return false
  if (toDate && d > toDate) return false

  return true
}

function parseBackendDate(dateStr) {
  if (!dateStr) return null

  // Split microseconds safely
  const [datePart, timePart] = dateStr.split("T")
  if (!timePart) return null

  const [hms, fraction = ""] = timePart.split(".")
  const ms = fraction.substring(0, 3).padEnd(3, "0")

  return new Date(`${datePart}T${hms}.${ms}`)
}
/* ------------------ WhatsApp Cell ------------------ */

function WhatsAppNumberCell({ o }) {
  const [copied, setCopied] = useState(false)

  const waNumber = o.waNumber.replace(/^(\+91|0)/, "")
  // The link needs the country code: put 91 back in front of a 10 digit number
  let linkDigits = waNumber.replace(/\D/g, "")
  if (linkDigits.length === 10) linkDigits = `91${linkDigits}`
  const waLink = `https://wa.me/${linkDigits}?text=${encodeURIComponent(
    `Hello ${o.customer},\nYour order #${o.id} is currently ${o.status}.`
  )}`

  const handleCopy = () => {
    navigator.clipboard.writeText(waNumber)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="flex items-center gap-2 group">
      <a
        href={waLink}
        target="_blank"
        rel="noopener noreferrer"
        className="text-green-600 hover:scale-110 transition"
      >
        <MessageSquare className="w-4 h-4" />
      </a>

      <span
        onClick={handleCopy}
        className="text-green-700 font-medium cursor-pointer hover:underline"
      >
        {maskNumber(waNumber)}
      </span>

      {copied ? (
        <Check className="w-4 h-4 text-green-500" />
      ) : (
        <Copy className="w-4 h-4 text-gray-400 opacity-0 group-hover:opacity-100 transition" />
      )}
    </div>
  )
}