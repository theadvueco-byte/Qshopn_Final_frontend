import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"
import { useEffect, useState } from "react"
import api from "@/lib/axios"
import { QRCodeCanvas } from "qrcode.react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { ArrowUpDown } from "lucide-react"

export default function Verifications() {
  const [shops, setShops] = useState([])
  const [loading, setLoading] = useState(true)

  const [selectedShop, setSelectedShop] = useState(null)
  const [shopDetails, setShopDetails] = useState(null)
  const [rejectNote, setRejectNote] = useState("")
  const [actionLoading, setActionLoading] = useState(false)
  const [previewImage, setPreviewImage] = useState(null)
  const [showUpiPay, setShowUpiPay] = useState(false)
  const [detailsError, setDetailsError] = useState("")

  // SEARCH & SORT
  const [searchQuery, setSearchQuery] = useState("")
  const [sortField, setSortField] = useState("")
  const [sortOrder, setSortOrder] = useState("asc") // asc or desc
  // PAGINATION
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 15

  /* FETCH ALL SHOPS */
  useEffect(() => {
    const fetchShops = async () => {
      try {
        const res = await api.get("/admin/shops")
        setShops(res.data)
      } catch (e) {
        console.error("Failed to fetch shops", e)
      } finally {
        setLoading(false)
      }
    }
    fetchShops()
  }, [])

  /* FETCH SHOP DETAILS */
  const openReview = async (shop) => {
    setSelectedShop(shop)
    setShopDetails(null)
    setDetailsError("")
    setShowUpiPay(false)

    try {
      const res = await api.get(`/admin/shop/details/${shop.publicCode}`)
      setShopDetails(res.data)
    } catch (e) {
      console.error("Failed to load shop details", e)
      setDetailsError("Could not load the shop details. Please close this and try again.")
    }
  }

  /* REJECT SHOP: switch it off (server address /admin/{code}/status) and tell the owner why */
  const rejectShop = async () => {
    if (!selectedShop) return
    if (!rejectNote.trim()) {
      alert("Please write the reason for rejecting this shop")
      return
    }
    if (!window.confirm("Reject this shop? The owner will be told the reason.")) return

    setActionLoading(true)
    try {
      await api.patch(`/admin/${selectedShop.publicCode}/status`, null, {
        params: { active: false },
      })
      // Tell the owner the reason (the notification endpoint of the server)
      try {
        await api.post(`/admin/shop/${selectedShop.publicCode}`, null, {
          params: {
            title: "Shop verification rejected",
            message: rejectNote.trim(),
          },
        })
      } catch (notifyError) {
        console.error("Could not notify the owner", notifyError)
      }

      setShops(prev =>
        prev.map(s =>
          s.publicCode === selectedShop.publicCode
            ? { ...s, status: "SUSPENSE", active: false }
            : s
        )
      )
      alert("Shop rejected")
      closeModal()
    } catch (e) {
      console.error(e)
      alert("Failed to reject shop")
    } finally {
      setActionLoading(false)
    }
  }

  /* ACTIVATE SHOP */
  const approveShop = async () => {
    if (!selectedShop) return
    setActionLoading(true)

    try {
      await api.post(`/admin/shop/activate/${selectedShop.publicCode}`)

      setShops(prev =>
        prev.map(s =>
          s.publicCode === selectedShop.publicCode
            ? { ...s, status: "APPROVE", active: true }
            : s
        )
      )

      alert("Shop activated successfully")
      closeModal()
    } catch (e) {
      console.error(e)
      alert("Failed to activate shop")
    } finally {
      setActionLoading(false)
    }
  }
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, sortField, sortOrder])
  const closeModal = () => {
    setSelectedShop(null)
    setShopDetails(null)
    setRejectNote("")
  }

  if (loading) return <DashboardLoader label="Loading verification requests..." />

  /* FILTER & SORT SHOPS */
  /* FILTER */
  let filteredShops = shops.filter(shop =>
    shop.shopName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    shop.ownerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    shop.city?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  /* SORT */
  if (sortField) {
    filteredShops = [...filteredShops].sort((a, b) => {
      let aValue = a[sortField]
      let bValue = b[sortField]

      if (sortField === "createdAt") {
        aValue = new Date(aValue)
        bValue = new Date(bValue)
      } else {
        aValue = aValue?.toString().toLowerCase() || ""
        bValue = bValue?.toString().toLowerCase() || ""
      }

      if (aValue > bValue) return sortOrder === "asc" ? 1 : -1
      if (aValue < bValue) return sortOrder === "asc" ? -1 : 1
      return 0
    })
  }

  /* PAGINATION CALCULATION */
  const totalPages = Math.ceil(filteredShops.length / itemsPerPage)

  const indexOfLast = currentPage * itemsPerPage
  const indexOfFirst = indexOfLast - itemsPerPage

  const displayedShops = filteredShops.slice(indexOfFirst, indexOfLast)




  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Verification Requests</h1>

      {/* SEARCH & SORT */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">

        {/* SEARCH */}
        <div className="w-full md:w-1/3">
          <Input
            placeholder="Search by shop, owner, or city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10"
          />
        </div>

        {/* SORT CONTROLS */}
        <div className="flex items-center gap-3">

          <p className="text-sm text-muted-foreground">
            Sort by
          </p>

          <Select
            value={sortField}
            onValueChange={(value) => setSortField(value)}
          >
            <SelectTrigger className="w-[180px] h-10">
              <SelectValue placeholder="Select field" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="shopName">Shop Name</SelectItem>
              <SelectItem value="status">Status</SelectItem>
              <SelectItem value="createdAt">Created At</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="icon"
            onClick={() =>
              setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
            }
            className="h-10 w-10"
          >
            <ArrowUpDown className="h-4 w-4" />
          </Button>

        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-2xl shadow-sm overflow-hidden">

        <div className="overflow-x-auto">
          <table className="w-full text-sm">

            {/* HEADER */}
            <thead className="bg-gray-50 dark:bg-zinc-800 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
              <tr>
                <th className="px-5 py-4 text-left font-semibold">Shop</th>
                <th className="px-5 py-4 text-center font-semibold">Owner</th>
                <th className="px-5 py-4 text-center font-semibold">WhatsApp</th>
                <th className="px-5 py-4 text-center font-semibold">Email</th>
                <th className="px-5 py-4 text-center font-semibold">Status</th>
                <th className="px-5 py-4 text-center font-semibold">Action</th>
                <th className="px-5 py-4 text-center font-semibold">Active</th>
                <th className="px-5 py-4 text-center font-semibold">Created</th>
              </tr>
            </thead>

            {/* BODY */}
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
              {displayedShops.map((shop) => (
                <tr
                  key={shop.publicCode}
                  className="hover:bg-gray-50 dark:hover:bg-zinc-800 transition"
                >
                  {/* SHOP INFO */}
                  <td className="px-5 py-4">
                    <div className="font-semibold text-gray-800 dark:text-gray-100">
                      {shop.shopName}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {shop.city} • {shop.category}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-left text-gray-700 dark:text-gray-300">
                    {shop.ownerName}
                  </td>

                  <td className="px-5 py-4 text-center text-gray-600 dark:text-gray-400">
                    {shop.whatsappNumber}
                  </td>

                  <td className="px-5 py-4 text-left text-gray-600 dark:text-gray-400">
                    {shop.ownerEmail}
                  </td>

                  {/* STATUS BADGE */}
                  <td className="px-5 py-4 text-center">
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold
                  ${shop.status === "APPROVE"
                          ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                          : "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400"
                        }
                `}
                    >
                      {shop.status}
                    </span>
                  </td>

                  {/* ACTION BUTTON */}
                  <td className="px-5 py-4 text-center">
                    <button
                      onClick={() => openReview(shop)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 hover:bg-gray-100 dark:border-zinc-700 dark:hover:bg-zinc-700 transition"
                    >
                      Review
                    </button>
                  </td>

                  {/* ACTIVE STATUS */}
                  <td className="px-5 py-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium
                  ${shop.active
                          ? "text-green-600 dark:text-green-400"
                          : "text-gray-400"
                        }
                `}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${shop.active ? "bg-green-500" : "bg-gray-300"
                          }`}
                      />
                      {shop.active ? "Online" : "Offline"}
                    </span>
                  </td>

                  {/* CREATED DATE */}
                  <td className="px-5 py-4 text-left text-gray-500 dark:text-gray-400 text-sm">
                    {new Date(shop.createdAt).toLocaleDateString("en-IN", {
                      dateStyle: "medium",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>
      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center mt-6">

          <button
            onClick={() => setCurrentPage(prev => prev - 1)}
            disabled={currentPage === 1}
            className="px-4 py-2 text-sm rounded-lg border disabled:opacity-50"
          >
            Prev
          </button>

          <div className="flex items-center gap-2">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-9 h-9 rounded-lg text-sm font-medium
            ${currentPage === page
                    ? "bg-indigo-600 text-white"
                    : "border hover:bg-gray-100 dark:hover:bg-zinc-800"
                  }
          `}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            onClick={() => setCurrentPage(prev => prev + 1)}
            disabled={currentPage === totalPages}
            className="px-4 py-2 text-sm rounded-lg border disabled:opacity-50"
          >
            Next
          </button>

        </div>
      )}
      {/* MODAL */}
      {selectedShop && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-center items-start pt-16 px-4">

          <div className="relative bg-white dark:bg-zinc-900 w-full max-w-5xl rounded-3xl shadow-2xl border border-gray-200 dark:border-zinc-700 flex flex-col max-h-[92vh] overflow-hidden">

            {/* ===== HEADER ===== */}
            <div className="flex justify-between items-center px-8 py-6 border-b border-gray-100 dark:border-zinc-800 bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-zinc-900 dark:to-zinc-800">
              <div>
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                  Shop Verification
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  {selectedShop.shopName}
                </p>
              </div>

              <button
                onClick={closeModal}
                className="w-9 h-9 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-700 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {/* ===== BODY ===== */}
            <div className="flex-1 overflow-y-auto px-8 py-8 space-y-8">

              {!shopDetails ? (
                detailsError ? (
                  <div className="text-center text-sm font-medium text-red-600">
                    {detailsError}
                  </div>
                ) : (
                  <div className="text-center text-gray-500">
                    Loading shop details...
                  </div>
                )
              ) : (
                <>
                  {/* ===== BASIC INFO CARD ===== */}
                  <div className="bg-white-50 dark:bg-zinc-800 rounded-2xl p-6 border border-gray-100 dark:border-zinc-700">
                    <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide mb-5">
                      Basic Information
                    </h3>

                    <div className="grid md:grid-cols-2 gap-6">
                      <Info label="Shop Name" value={shopDetails.shopName} />
                      <Info label="Owner" value={shopDetails.ownerName} />
                      <Info label="Email" value={shopDetails.ownerEmail} />
                      <Info label="Mobile" value={shopDetails.mobileNumber} />
                      <Info label="City" value={shopDetails.city} />
                      <Info label="Pin Code" value={shopDetails.pinCode} />
                      <Info label="Category" value={shopDetails.category} />
                      <Info label="Status" value={shopDetails.status} />
                    </div>
                  </div>

                  {/* ===== ADDRESS ===== */}
                  <div className="bg-gray-50 dark:bg-zinc-800 p-6 rounded-2xl border border-gray-100 dark:border-zinc-700">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300 mb-2">
                      Full Address
                    </h3>
                    <p className="text-sm text-gray-700 dark:text-gray-400">
                      {shopDetails.fullAddress}
                    </p>
                  </div>

                  {/* ===== IMAGES ===== */}
                  <div>
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300 mb-4">
                      Documents & Images
                    </h3>

                    <div className="grid md:grid-cols-2 gap-6">
                      <ImageCard
                        title="Shop Photo"
                        src={shopDetails.shopPhotoUrl}
                        onClick={() => setPreviewImage(shopDetails.shopPhotoUrl)}
                      />

                      <ImageCard
                        title="Shop Logo"
                        src={shopDetails.logoUrl}
                        onClick={() => setPreviewImage(shopDetails.logoUrl)}
                      />
                    </div>
                  </div>

                  {/* ===== UPI RECEIPT ===== */}
                  <div className="bg-gray-50 dark:bg-zinc-800 p-6 rounded-2xl border border-gray-100 dark:border-zinc-700 flex justify-between items-center">
                    <div>
                      <p className="font-medium text-gray-800 dark:text-gray-100">
                        UPI Receipt
                      </p>
                      <p className="text-xs text-gray-500">
                        Click to view payment proof
                      </p>
                    </div>

                    {shopDetails.upiScreenshotUrl ? (
                      <button
                        onClick={() => setPreviewImage(shopDetails.upiScreenshotUrl)}
                        className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm hover:bg-indigo-700 transition shadow-sm"
                      >
                        View Receipt
                      </button>
                    ) : (
                      <span className="text-sm text-red-500 font-medium">
                        Not Uploaded
                      </span>
                    )}
                  </div>

                  {previewImage && (
                    <div
                      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center px-4"
                      onClick={() => setPreviewImage(null)}
                    >
                      <div
                        className="relative max-w-3xl w-full"
                        onClick={e => e.stopPropagation()}
                      >
                        <img
                          src={previewImage.replace(/^C:\\/, "/")}
                          alt="Preview"
                          className="w-full max-h-[85vh] object-contain rounded-xl bg-white"
                        />

                        <button
                          onClick={() => setPreviewImage(null)}
                          className="absolute -top-3 -right-3 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ===== UPI VERIFICATION STATUS ===== */}
                  <div className="flex justify-between items-center p-6 bg-gray-50 dark:bg-zinc-800 rounded-2xl border border-gray-100 dark:border-zinc-700">
                    <p className="font-medium text-gray-800 dark:text-gray-100">
                      UPI Verification
                    </p>

                    <span
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold
                ${shopDetails.upiVerified
                          ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                          : "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400"
                        }
              `}
                    >
                      {shopDetails.upiVerified ? "Verified" : "Pending"}
                    </span>
                  </div>

                  {/* ===== SEND ₹1 BUTTON ===== */}
                  {!shopDetails.upiVerified && (
                    <button
                      onClick={() => setShowUpiPay(true)}
                      className="px-6 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-medium hover:opacity-90 transition shadow-md"
                    >
                      💸 Send ₹1 to Shop Owner
                    </button>
                  )}

                  {/* QR to pay ₹1 to the owner's UPI id (opens with the button above) */}
                  {!shopDetails.upiVerified && showUpiPay && (
                    shopDetails.upiId ? (
                      <UpiQrPay
                        upiId={shopDetails.upiId}
                        ownerName={shopDetails.ownerName}
                      />
                    ) : (
                      <p className="text-sm font-medium text-red-500">
                        This shop has not saved a UPI ID yet.
                      </p>
                    )
                  )}

                  {/* ===== REJECT ===== */}
                  <div className="rounded-2xl border border-red-100 bg-red-50/50 p-6 space-y-3">
                    <p className="font-medium text-gray-800">Reject this shop</p>
                    <textarea
                      value={rejectNote}
                      onChange={(e) => setRejectNote(e.target.value)}
                      rows={3}
                      placeholder="Reason for rejection (sent to the shop owner)"
                      className="w-full rounded-xl border border-gray-300 p-3 text-sm"
                    />
                  </div>
                </>
              )}
            </div>

            {/* ===== FOOTER ===== */}
            <div className="px-8 py-5 border-t border-gray-100 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-900 flex justify-end gap-4">
              <button
                onClick={closeModal}
                className="px-5 py-2 rounded-xl border border-gray-300 dark:border-zinc-600 text-sm hover:bg-gray-100 dark:hover:bg-zinc-800 transition"
              >
                Cancel
              </button>

              <button
                disabled={!shopDetails || actionLoading}
                onClick={rejectShop}
                className="px-5 py-2 rounded-xl border border-red-300 text-sm font-medium text-red-600 hover:bg-red-50 transition disabled:opacity-50"
              >
                Reject
              </button>

              <button
                disabled={!shopDetails?.upiVerified || actionLoading}
                onClick={approveShop}
                className={`px-6 py-2 rounded-xl text-sm font-medium text-white transition
          ${shopDetails?.upiVerified
                    ? "bg-green-600 hover:bg-green-700 shadow-md"
                    : "bg-gray-300 cursor-not-allowed"
                  }
        `}
              >
                Approve & Activate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* SMALL REUSABLE COMPONENTS */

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

function ImageCard({ title, src, onClick }) {
  if (!src) return null

  return (
    <div>
      <p className="text-sm font-medium mb-1">{title}</p>

      <img
        src={src.replace(/^C:\\/, "/")}
        alt={title}
        onClick={onClick}
        className="w-full h-40 object-cover rounded-xl border cursor-pointer hover:opacity-90"
      />
    </div>
  )
}


function UpiQrPay({ upiId, ownerName }) {
  if (!upiId) return null

  const upiUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(
    ownerName || "Shop Owner"
  )}&am=1&cu=INR&tn=Shop Verification`

  return (
    <div className="bg-gray-50 p-4 rounded-xl text-center space-y-3 border">
      <p className="text-sm font-medium">
        Pay ₹1 to verify UPI
      </p>

      <div className="flex justify-center">
        <QRCodeCanvas
          value={upiUrl}
          size={180}
          bgColor="#ffffff"
          fgColor="#000000"
          level="H"
          includeMargin
        />
      </div>

      <p className="text-xs text-gray-600">
        Scan with any UPI app (GPay / PhonePe / Paytm)
      </p>

      <p className="text-xs font-semibold text-gray-800">
        UPI ID: {upiId}
      </p>
    </div>
  )
}

