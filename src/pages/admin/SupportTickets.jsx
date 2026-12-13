import { useEffect, useMemo, useState } from "react"
import { MessageCircle, Send, Search, X } from "lucide-react"
import api from "@/lib/axios"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export default function SupportTickets() {
  const [tickets, setTickets] = useState([])
  const [activeTab, setActiveTab] = useState("All")
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [reply, setReply] = useState("")
  const [search, setSearch] = useState("")
  const [sortBy, setSortBy] = useState("newest")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        setLoading(true)

        const res = await api.get("/api/admin/support")

        setTickets(
          res.data.map((t) => ({
            id: `TCK-${t.id}`,
            rawId: t.id,
            userType: t.raisedBy === "OWNER" ? "Shop" : "Customer",
            name: t.senderName,
            email: t.senderEmail,
            subject: t.type,
            message: t.message,
            // OPEN, IN_PROGRESS, RESOLVED, REJECTED: each is shown as what it is
            status:
              {
                OPEN: "Open",
                IN_PROGRESS: "In Progress",
                RESOLVED: "Resolved",
                REJECTED: "Rejected",
              }[t.status] || String(t.status || "Unknown"),
            priority:
              t.type === "REFUND" ? "High"
                : t.type === "COMPLAINT" ? "Medium"
                  : "Low",
            createdAt: t.createdAt,
            respondedAt: t.respondedAt,
            response: t.response,
          }))
        )

      } catch (err) {
        console.error("Error fetching tickets:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchTickets()
  }, [])

  const filteredTickets = useMemo(() => {
    let data = [...tickets]

    if (activeTab !== "All") {
      data = data.filter((t) => t.userType === activeTab)
    }

    if (search) {
      data = data.filter((t) =>
        t.id.toLowerCase().includes(search.toLowerCase()) ||
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.email.toLowerCase().includes(search.toLowerCase())
      )
    }

    if (sortBy === "newest") {
      data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }

    if (sortBy === "priority") {
      const rank = { High: 1, Medium: 2, Low: 3 }
      data.sort((a, b) => rank[a.priority] - rank[b.priority])
    }

    return data
  }, [tickets, activeTab, search, sortBy])


  const sendReply = async () => {
    // A reply made only of spaces is not an answer
    const text = reply.trim()
    if (!text) return

    try {
      await api.patch(
        `/api/admin/support/${selectedTicket.rawId}/respond`,
        {
          status: "RESOLVED",
          response: text,
        }
      )

      setTickets((prev) =>
        prev.map((t) =>
          t.rawId === selectedTicket.rawId
            ? { ...t, status: "Resolved", response: text }
            : t
        )
      )

      setReply("")
      setSelectedTicket(null)
    } catch (err) {
      console.error("Failed to send the reply", err)
      alert("Failed to send the reply. Please try again.")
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
    <div className="px-6 pt-6">
      <h2 className="text-2xl font-bold mb-4">Support Tickets</h2>

      {/* FILTER BAR */}
      

      <div className="flex flex-wrap gap-3 mb-4 items-center">

        {/* Tabs */}
        {["All", "Customer", "Shop"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition
        ${activeTab === tab
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700"
              }
      `}
          >
            {tab}
          </button>
        ))}

        {/* Search */}
        <div className="relative ml-auto">
          <Search
            className="absolute left-3 top-2.5 text-gray-400"
            size={16}
          />
          <input
            placeholder="Search Ticket ID / Name / Email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 border rounded-xl text-sm
                 bg-white dark:bg-zinc-900
                 focus:ring-2 focus:ring-blue-500
                 outline-none"
          />
        </div>

        {/* shadcn Select */}
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-[160px] rounded-xl text-sm">
            <SelectValue placeholder="Sort By" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="priority">Priority</SelectItem>
          </SelectContent>
        </Select>

      </div>

      {/* TICKET LIST */}
      <div className="max-w-8xl mx-auto my-6">

        <div className="bg-white dark:bg-zinc-900 
                  rounded-2xl shadow-sm 
                  border border-gray-200 dark:border-zinc-800 
                  overflow-hidden">

          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">

            {/* HEADER */}
            <thead className="bg-gray-50 dark:bg-zinc-800 text-gray-600 dark:text-gray-300">
              <tr>
                <th className="text-left px-6 py-4 font-semibold">Ticket</th>
                <th className="text-left px-6 py-4 font-semibold">User</th>
                <th className="text-left px-6 py-4 font-semibold">Type</th>
                <th className="text-left px-6 py-4 font-semibold">Status</th>
                <th className="text-right px-6 py-4 font-semibold">Priority</th>
                <th className="text-right px-6 py-4 font-semibold">Created At</th>
                <th className="text-right px-6 py-4 font-semibold">Response Time</th>
              </tr>
            </thead>

            {/* BODY */}
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">

              {filteredTickets.map((ticket) => (
                <tr
                  key={ticket.id}
                  onClick={() => setSelectedTicket(ticket)}
                  className="cursor-pointer hover:bg-gray-50 
                       dark:hover:bg-zinc-800 transition"
                >
                  {/* Subject */}
                  <td className="px-6 py-4">
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {ticket.subject}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      ID: {ticket.id}
                    </p>
                  </td>

                  {/* Name */}
                  <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                    {ticket.name}
                  </td>

                  {/* User Type */}
                  <td className="px-6 py-4">
                    <span className="text-xs px-3 py-1 rounded-full 
                               bg-blue-100 text-blue-700 
                               dark:bg-blue-900/40 dark:text-blue-400">
                      {ticket.userType}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="px-6 py-4">
                    <span className={`text-xs px-3 py-1 rounded-full
                               ${["Open", "In Progress"].includes(ticket.status)
                          ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                          : "bg-gray-200 text-gray-600 dark:bg-zinc-700 dark:text-gray-300"
                        }
                    `}>
                      {ticket.status}
                    </span>
                  </td>

                  {/* Priority */}
                  <td className="px-6 py-4 text-right">
                    <span
                      className={`inline-flex px-3 py-1.5 rounded-full text-xs font-semibold
                  ${ticket.priority === "High"
                          ? "bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400"
                          : ticket.priority === "Medium"
                            ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400"
                            : "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                        }
                `}
                    >
                      {ticket.priority}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right text-gray-500">
                    {new Date(ticket.createdAt).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true
                    })}
                  </td>
                  <td className="px-6 py-4 text-right text-gray-500">
                    {ticket.response ? (
                      <div>
                        <div>{formatRespondedAt(ticket.respondedAt)}</div>
                        <div className="text-xs text-gray-400">
                          {getResponseTime(ticket.createdAt, ticket.respondedAt)}
                        </div>
                      </div>
                    ) : "-"}
                  </td>

                </tr>
              ))}

            </tbody>
          </table>
          </div>
        </div>
      </div>

      {/* <div className="bg-white rounded-xl shadow divide-y">
        
      </div> */}

      {/* POPUP MODAL */}
      <Modal open={!!selectedTicket} onClose={() => setSelectedTicket(null)}>
        {selectedTicket && (
          <div className="flex flex-col max-h-[85vh]">

            {/* ===== HEADER ===== */}
            <div className="flex justify-between items-center px-6 py-5
                      border-b border-gray-200 dark:border-zinc-800
                      bg-gradient-to-r from-blue-50 to-indigo-50
                      dark:from-zinc-900 dark:to-zinc-800">

              <div>
                <h3 className="font-semibold text-lg text-gray-900 dark:text-white">
                  {selectedTicket.subject}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Ticket #{selectedTicket.id} • {selectedTicket.name} • {selectedTicket.email}
                </p>
              </div>

              <div className="flex items-center gap-4">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold
              ${["Open", "In Progress"].includes(selectedTicket.status)
                      ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
                      : "bg-gray-200 text-gray-600 dark:bg-zinc-700 dark:text-gray-300"
                    }
            `}
                >
                  {selectedTicket.status}
                </span>

                <button
                  onClick={() => setSelectedTicket(null)}
                  className="w-8 h-8 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-700 flex items-center justify-center transition"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* ===== BODY (Chat Style) ===== */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5 bg-gray-50 dark:bg-zinc-900">

              {/* Customer Message */}
              <div className="max-w-[75%] bg-white dark:bg-zinc-800 
                        border border-gray-200 dark:border-zinc-700
                        p-4 rounded-2xl shadow-sm text-sm text-gray-700 dark:text-gray-300">
                {selectedTicket.message}
              </div>

              {/* Admin Response */}
              {selectedTicket.response && (
                <div className="max-w-[75%] ml-auto 
                          bg-blue-600 text-white 
                          p-4 rounded-2xl shadow-md text-sm">
                  {selectedTicket.response}
                </div>
              )}

            </div>

            {/* ===== FOOTER (Reply Box) ===== */}
            {["Open", "In Progress"].includes(selectedTicket.status) && (
              <div className="border-t border-gray-200 dark:border-zinc-800 
                        px-6 py-4 bg-white dark:bg-zinc-900">

                <div className="flex items-center gap-3">

                  <input
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Type your reply..."
                    className="flex-1 rounded-xl border border-gray-300 
                         dark:border-zinc-700 
                         px-4 py-2 text-sm
                         bg-gray-50 dark:bg-zinc-800
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />

                  <button
                    onClick={sendReply}
                    className="px-5 py-2 rounded-xl bg-blue-600 
                         text-white text-sm font-medium 
                         hover:bg-blue-700 transition 
                         shadow-sm flex items-center gap-2"
                  >
                    <Send size={16} />
                    Send
                  </button>

                </div>
              </div>
            )}

          </div>
        )}
      </Modal>
    </div>
  )
}
const getResponseTime = (createdAt, respondedAt) => {
  if (!createdAt || !respondedAt) return "-";

  const start = new Date(createdAt).getTime();
  const end = new Date(respondedAt).getTime();

  if (isNaN(start) || isNaN(end)) return "-";

  const minutes = Math.round((end - start) / 60000);
  return `${minutes} mins`;
};

const formatRespondedAt = (respondedAt) => {
  if (!respondedAt) return "-";

  const date = new Date(respondedAt);
  if (isNaN(date.getTime())) return "-";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
};
function Modal({ open, onClose, children }) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 
                flex items-center justify-center 
                bg-black/50 backdrop-blur-sm
                px-4 py-8">

      <div className="relative w-full max-w-3xl 
                  bg-white dark:bg-zinc-900
                  rounded-3xl shadow-2xl 
                  border border-gray-200 dark:border-zinc-800
                  overflow-hidden
                  animate-in fade-in zoom-in-95 duration-200">

        {children}

      </div>
    </div>
  )
}
