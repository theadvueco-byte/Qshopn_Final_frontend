import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"
import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import api from "@/lib/axios"
import { FaMailBulk, FaMailchimp, FaVoicemail, FaWhatsapp } from "react-icons/fa"
import { Mail } from "lucide-react"
import {  useMemo } from "react"
import { ChevronUp, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function ShopsPage() {
  const navigate = useNavigate()
  const [shops, setShops] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedShop, setSelectedShop] = useState(null)

  const [search, setSearch] = useState("")
  const [sortField, setSortField] = useState(null)
  const [sortOrder, setSortOrder] = useState("asc")
  const [currentPage, setCurrentPage] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [targetShopId, setTargetShopId] = useState(null)
  const [title, setTitle] = useState("")
  const [message, setMessage] = useState("")
  const [sending, setSending] = useState(false)
  const rowsPerPage = 6

  // 🔎 SEARCH FILTER
  const filteredData = useMemo(() => {
    return shops.filter(shop =>
      Object.values(shop)
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  }, [shops, search])

  // 🔃 SORTING
  const sortedData = useMemo(() => {
    if (!sortField) return filteredData

    // Compare text without caring about capital or small letters ("alpha" before "Beta")
    const key = (value) =>
      typeof value === "string" ? value.toLowerCase() : value

    return [...filteredData].sort((a, b) => {
      const A = key(a[sortField])
      const B = key(b[sortField])
      if (A < B) return sortOrder === "asc" ? -1 : 1
      if (A > B) return sortOrder === "asc" ? 1 : -1
      return 0
    })
  }, [filteredData, sortField, sortOrder])

  // 📄 PAGINATION (at least one page, even when the list is empty)
  const totalPages = Math.max(1, Math.ceil(sortedData.length / rowsPerPage))

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage
    return sortedData.slice(start, start + rowsPerPage)
  }, [sortedData, currentPage])

  const handleSort = field => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortOrder("asc")
    }
  }

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null
    return sortOrder === "asc" ? (
      <ChevronUp size={14} className="inline ml-1" />
    ) : (
      <ChevronDown size={14} className="inline ml-1" />
    )
  }
  useEffect(() => {
    const fetchShops = async () => {
      try {
        const res = await api.get("/admin/shops")

        // Approved shops and suspended shops (so a suspended shop can be found and activated again).
        // Shops still waiting for approval are on the Verifications page.
        setShops(
          res.data.filter(
            shop => shop.status === "APPROVE" || shop.status === "SUSPENSE"
          )
        )
      } catch (err) {
        console.error("Failed to fetch shops", err)
      } finally {
        setLoading(false)
      }
    }

    fetchShops()
  }, [])
  const sendNotification = async () => {
    if (!title || !message) {
      alert("Title and message required")
      return
    }
    // Ignore a second click while the first one is still being sent
    if (sending) return

    try {
      setSending(true)
      if (targetShopId) {
        // Single shop
        await api.post(
          `/admin/shop/${targetShopId}`,
          null,
          { params: { title, message } }
        )
      } else {
        // All shops
        await api.post(
          `/admin/all-shops`,
          null,
          { params: { title, message } }
        )
      }

      alert("Notification sent successfully")

      setShowModal(false)
      setTitle("")
      setMessage("")

    } catch (err) {
      console.error(err)
      alert("Failed to send notification")
    } finally {
      setSending(false)
    }
  }

  if (loading) return <DashboardLoader label="Loading..." />

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Shops Management</h1>

      {/* 🔎 SEARCH */}
      <div className="mb-4 flex justify-between items-center">
        <input
          type="text"
          placeholder="Search shops..."
          value={search}
          onChange={e => {
            setSearch(e.target.value)
            setCurrentPage(1)
          }}
          className="border px-4 py-2 rounded-lg text-sm w-64 focus:ring-2 focus:ring-indigo-500 outline-none"
        />
        {/* message of all shops */}
        <Button
          onClick={() => {
            setTargetShopId(null) // null = all shops
            setShowModal(true)
          }}
          className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
        >
          Message All
        </Button>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[800px]">
          <thead className="bg-gray-50 border-b pr-4">
            <tr className="text-xs uppercase text-gray-600 tracking-wide">
              <th className="p-4 text-left cursor-pointer" onClick={() => handleSort("shopName")}>
                Shop <SortIcon field="shopName" />
              </th>
              <th className="cursor-pointer" onClick={() => handleSort("category")}>
                Category <SortIcon field="category" />
              </th>
              <th className="cursor-pointer" onClick={() => handleSort("publicCode")}>
                Code <SortIcon field="publicCode" />
              </th>
              <th>Owner</th>
              <th>WhatsApp</th>
              <th>Email</th>
              <th>City</th>
              <th>Plan</th>
              <th>Plan Status</th>
              <th>Action</th>
              <th>Communicate</th>
            </tr>
          </thead>

          <tbody>
            {paginatedData.map(shop => (
              <tr
                key={shop.publicCode}
                className="border-t hover:bg-gray-50 transition"
              >
                <td className="p-4 font-medium">{shop.shopName}</td>
                <td className="text-left">{shop.category}</td>
                <td className="text-left font-mono">{shop.publicCode}</td>
                <td className="text-left">{shop.ownerName}</td>

                <td className="text-left">
                  <FaWhatsapp className="inline mr-1 text-green-500" />
                  
                    <a
                      href={`https://wa.me/91${shop.whatsappNumber}?text=${encodeURIComponent(
                        `Hi ${shop.ownerName}, this is regarding your shop "${shop.shopName}" subscription.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-green-600 hover:underline font-medium"
                    >
                    {shop.whatsappNumber}
                  </a>
                </td>

                <td className="text-left">
                  <FaMailBulk className="inline mr-1 text-blue-500" />
                  <a
                    href={`mailto:${shop.ownerEmail}?subject=${encodeURIComponent(
                      "Regarding your shop subscription"
                    )}&body=${encodeURIComponent(
                      `Hi ${shop.ownerName},\n\nThis is regarding your shop "${shop.shopName}".\n\nThanks,\nAdmin Team`
                    )}`}
                    className="text-blue-600 hover:underline font-medium"
                  >
                    {shop.ownerEmail}
                  </a>
                </td>

                <td className="text-left">
                  {shop.city} - {shop.pinCode}
                </td>

                <td className="text-left">
                  <span className="px-3 py-1 rounded-full text-xs bg-indigo-100 text-indigo-700">
                    {shop.subscriptionPlan}
                  </span>
                </td>

                <td className="text-left">
                  <button
                    onClick={() => setSelectedShop(shop)}
                    className={`px-3 py-1 rounded-full text-xs font-medium
                      ${shop.subscriptionStatus === "ACTIVE"
                        ? "bg-green-100 text-green-700"
                        : shop.subscriptionStatus === "EXPIRED"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                      }
                    `}
                  >
                    {shop.subscriptionStatus}
                  </button>
                </td>

                <td className="text-left">
                  <button
                    onClick={() =>
                      navigate(`/admin/shops/${shop.publicCode}`)
                    }
                    className="text-indigo-600 hover:underline"
                  >
                    View
                  </button>
                </td>
                <td className="text-center">
                  <button
                    onClick={() => {
                      setTargetShopId(shop.publicCode) // shopId
                      setShowModal(true)
                    }}
                    className="px-3 py-1 rounded-full text-xs bg-blue-100 text-blue-700 hover:bg-blue-200 transition"
                  >
                    Message
                  </button>
                </td>
              </tr>
            ))}

            {paginatedData.length === 0 && (
              <tr>
                <td colSpan="11" className="text-center py-6 text-gray-500">
                  No shops found
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-md p-6">

            <h3 className="text-lg font-semibold mb-4">
              {targetShopId ? "Notify Shop" : "Message All Shops"}
            </h3>

            <Input
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mb-3"
            />

            <textarea
              placeholder="Enter message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full border rounded-xl p-3 text-sm mb-4 dark:bg-zinc-800"
              rows={4}
            />

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </Button>

              <Button
                onClick={sendNotification}
                disabled={sending}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Send
              </Button>
            </div>

          </div>
        </div>
      )}

      {/* PLAN DETAILS (opens when a plan status is clicked) */}
      {selectedShop && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-semibold mb-4">
              {selectedShop.shopName} – Plan details
            </h3>

            <div className="space-y-2 text-sm">
              <Detail label="Plan" value={selectedShop.subscriptionPlan || "—"} />
              <Detail label="Status" value={selectedShop.subscriptionStatus || "—"} />
              <Detail
                label="Expiry"
                value={
                  selectedShop.subscriptionEndDate
                    ? new Date(selectedShop.subscriptionEndDate).toLocaleDateString("en-IN")
                    : "—"
                }
              />
              <Detail label="Shop status" value={selectedShop.status || "—"} />
            </div>

            <div className="flex justify-end mt-5">
              <Button variant="outline" onClick={() => setSelectedShop(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* 📄 PAGINATION */}
      <div className="flex justify-between items-center mt-4">
        <p className="text-sm text-gray-600">
          Page {currentPage} of {totalPages}
        </p>

        <div className="flex gap-2">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => p - 1)}
            className="px-3 py-1 rounded border disabled:opacity-40"
          >
            Prev
          </button>

          <button
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(p => p + 1)}
            className="px-3 py-1 rounded border disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}

function Detail({ label, value }) {
  return (
    <div className="flex justify-between border-b pb-1">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}
