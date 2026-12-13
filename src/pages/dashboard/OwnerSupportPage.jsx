import { useEffect, useState } from "react"
import api from "@/lib/axios"
import { Button } from "@/components/ui/button"
import useFeatures from "@/components/useFeatures"
import HelpAssistant from "../ai/HelpAssistant"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import useOwnerDashboardSupportT from "@/components/TranslateOwner/useOwnerDashboardSupportT"
import { ChevronDown, ChevronUp, Clock, Loader2, Mail, MessageSquare } from "lucide-react"
import DashboardLoader from "@/components/ownerdashboard/DashboardLoader"
import { set } from "date-fns"

export default function OwnerSupportPage() {
  const T = useOwnerDashboardSupportT()
  const [activeTab, setActiveTab] = useState("customer")
  const { hasFeature, loading } = useFeatures()


  const hasBasicSupport = hasFeature("SUPPORT_BASIC")
  const hasPrioritySupport = hasFeature("SUPPORT_PRIORITY")

  if (loading) {
    return <DashboardLoader />
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      <main className="flex-1 mx-4 sm:mx-6 lg:mx-12 px-3 sm:px-4 py-4 space-y-6">

        {/* PAGE HEADER CARD */}
        <div className="bg-gradient-to-br from-white via-gray-50 to-white rounded-3xl shadow-lg p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
              {T.title}
            </h1>
            <p className="text-sm text-gray-600 max-w-2xl">
              {T.description}
            </p>
          </div>

          <div className="no-lift rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm shrink-0">
            {hasPrioritySupport ? (
              <p className="text-green-700">
                <b>{T.priorityLabel}</b> — {T.prioritySupport}
              </p>
            ) : hasBasicSupport ? (
              <p className="text-gray-700">
                <b>{T.standardLabel}</b> — {T.standardSupport}
              </p>
            ) : (
              <p className="text-gray-500">
                {T.lockedSupport}
              </p>
            )}
          </div>
        </div>

        {/* TABS */}
        <div className="flex flex-wrap gap-3">
          <TabButton
            active={activeTab === "customer"}
            onClick={() => setActiveTab("customer")}
          >
            {T.customerQueries}
          </TabButton>

          <TabButton
            active={activeTab === "admin"}
            onClick={() => setActiveTab("admin")}
          >
            {T.adminSupport}
          </TabButton>
        </div>

        {/* CONTENT CARD */}
        <div className="no-lift bg-white rounded-3xl shadow-lg p-6 min-h-[400px]">
          {activeTab === "customer" && <CustomerSupport />}
          {activeTab === "admin" && <AdminSupport />}
        </div>
        <HelpAssistant />
      </main>

      {/* FOOTER */}
      <footer className="py-6 text-center text-xs text-gray-500">
        © 2025{" "}
        <span className="font-semibold text-gray-800">
          Qshopn
        </span>
        . All Rights Reserved
      </footer>
    </div>
  )
}

function CustomerSupport() {

  const T = useOwnerDashboardSupportT()
  const [tickets, setTickets] = useState([])
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [response, setResponse] = useState("")
  const [status, setStatus] = useState("IN_PROGRESS")
  const [shopCode, setShopCode] = useState(null)
  const [loading, setLoading] = useState(false)
  // Sending a reply has its own flag: the page-wide "loading" would hide the reply dialog
  const [submitting, setSubmitting] = useState(false)
  const [respondError, setRespondError] = useState("")


  useEffect(() => {
    const code = localStorage.getItem("shopCode")
    setShopCode(code)
  }, [])

  useEffect(() => {
    if (!shopCode) return
    fetchTickets()
  }, [shopCode])


  const fetchTickets = async () => {
    try {
      setLoading(true)
      const res = await api.get(`/api/owner/support/${shopCode}`)

      // Only tickets raised by OWNER
      const ownerTickets = res.data.filter(
        (t) => t.raisedBy === "CUSTOMER"
      )

      setTickets(ownerTickets)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }


  const handleSubmitResponse = async () => {
    if (submitting) return
    try {
      setSubmitting(true)
      setRespondError("")
      await api.patch(
        `/api/owner/support/${selectedTicket.id}/respond`,
        {
          status,
          response,
        }
      )
      setSelectedTicket(null)
      setResponse("")
      setStatus("IN_PROGRESS")
      fetchTickets()
    } catch (err) {
      console.error(err)
      // Tell the owner: the dialog stays open so the reply is not lost
      setRespondError("Failed to send the response. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  const openTickets = tickets.filter(t => t.status === "OPEN" || t.status === "IN_PROGRESS")
  const closedTickets = tickets.filter(t => t.status === "RESOLVED" || t.status === "REJECTED")

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="py-20 text-center text-gray-500">
          <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-primary" />
          <p className="text-sm">{T.loading || "Loading..."}</p>
        </div>
      ) : (
        <>
          {/* SUMMARY BAR */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  {T.openTickets}
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {openTickets.length}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                {openTickets.length} {T.tickets}
              </span>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  {T.closedTickets}
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {closedTickets.length}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                {closedTickets.length} {T.tickets}
              </span>
            </div>
          </div>

          {/* OPEN TICKETS */}
          <TicketSection
            title={T.openTickets}
            tickets={openTickets}
            onReply={setSelectedTicket}
          />

          {/* CLOSED TICKETS */}
          <TicketSection
            title={T.closedTickets}
            tickets={closedTickets}
            disabled
          />

          {/* REPLY MODAL */}
          {selectedTicket && (
            <ReplyModal
              ticket={selectedTicket}
              response={response}
              setResponse={setResponse}
              status={status}
              setStatus={setStatus}
              onClose={() => {
                setSelectedTicket(null)
                setRespondError("")
              }}
              onSubmit={handleSubmitResponse}
              loading={submitting}
              error={respondError}
            />
          )}
        </>
      )}
    </div>
  )
}

function TicketSection({ title, tickets, onReply, disabled }) {
  const T = useOwnerDashboardSupportT()
  const [openTicket, setOpenTicket] = useState(null);
  return (
    <div className="rounded-2xl bg-white border border-gray-200 overflow-hidden">

      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50/80 px-6 py-4">
        <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
          {title}
        </h3>
        <span className="px-2.5 py-0.5 rounded-full bg-white border border-gray-200 text-xs font-medium text-gray-600">
          {tickets.length} {T.tickets}
        </span>
      </div>

      {tickets.length === 0 && (
        <div className="p-10 text-center text-sm text-gray-500">
          {T.noTickets}
        </div>
      )}

      <div className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto">
        {tickets.map(t => {
          const isOpen = openTicket === t.id
          const initial = (t.senderName?.trim()?.[0] || "C").toUpperCase()

          return (
            <div key={t.id} className="transition-colors">
              {/* HEADER ROW (Always Visible) */}
              <div
                onClick={() => setOpenTicket(isOpen ? null : t.id)}
                className="grid grid-cols-1 lg:grid-cols-[minmax(200px,1.2fr)_minmax(220px,1.5fr)_150px_130px_auto] items-start lg:items-center gap-3 lg:gap-4 px-6 py-4 cursor-pointer hover:bg-gray-50/80 transition"
              >
                {/* 1. Sender */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-indigo-100 text-indigo-700 font-semibold text-sm flex items-center justify-center">
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {t.senderName}
                    </p>
                    <p className="text-xs text-gray-500">
                      {T.ticketId}: #{t.id}
                    </p>
                  </div>
                </div>

                {/* 2. Type & Preview */}
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0 rounded-full bg-gray-100 border border-gray-200 px-2.5 py-0.5 text-[11px] font-medium text-gray-700">
                    {t.type}
                  </span>
                  <p className="text-sm text-gray-600 truncate">
                    {t.message}
                  </p>
                </div>

                {/* 3. Created Date */}
                <div className="text-xs text-gray-500 lg:text-right">
                  {new Date(t.createdAt).toLocaleDateString()}
                </div>

                {/* 4. Status */}
                <div className="lg:flex lg:justify-center">
                  <StatusBadge status={t.status} />
                </div>

                {/* 5. Expand Icon */}
                <div className="flex justify-end text-gray-400">
                  {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </div>
              </div>

              {/* EXPANDABLE CONTENT */}
              {isOpen && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 px-6 py-5 bg-gray-50/70 border-t border-gray-100">
                  {/* LEFT: Customer Info */}
                  <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                      {t.senderName}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-600 break-all">
                      <Mail className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                      <span className="lowercase">{t.senderEmail?.toLowerCase()}</span>
                    </div>
                    <div>
                      <span className="inline-block rounded-full bg-gray-100 border border-gray-200 px-3 py-1 text-xs font-medium text-gray-700">
                        {t.type}
                      </span>
                    </div>
                  </div>

                  {/* CENTER: Message & Response */}
                  <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400 mb-1">
                        <MessageSquare className="h-3.5 w-3.5" />
                        {T.customerMessage}
                      </p>
                      <p className="text-sm text-gray-700 leading-relaxed">
                        {t.message}
                      </p>
                    </div>

                    {t.response && (
                      <div className="rounded-xl border border-green-200 bg-green-50 p-3">
                        <p className="text-xs font-semibold uppercase text-green-700 mb-1">
                          {T.response}
                        </p>
                        <p className="text-sm text-green-800 leading-relaxed">
                          {t.response}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* RIGHT: Timestamps & Action */}
                  <div className="rounded-xl border border-gray-200 bg-white p-4 flex flex-col justify-between gap-3">
                    <div className="text-xs text-gray-500 space-y-2">
                      <p className="flex items-start gap-1.5">
                        <Clock className="h-3.5 w-3.5 mt-0.5 text-gray-400 shrink-0" />
                        <span>
                          <span className="font-medium text-gray-700">{T.created}:</span>{" "}
                          {new Date(t.createdAt).toLocaleString()}
                        </span>
                      </p>

                      {t.respondedAt && (
                        <p className="flex items-start gap-1.5 text-green-700">
                          <Clock className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                          <span>
                            <span className="font-medium">{T.responded}:</span>{" "}
                            {new Date(t.respondedAt).toLocaleString()}
                          </span>
                        </p>
                      )}
                    </div>

                    {!disabled && t.status !== "RESOLVED" && (
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          onClick={() => onReply(t)}
                        >
                          {T.reply}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}



function ReplyModal({
  ticket,
  response,
  setResponse,
  status,
  setStatus,
  onClose,
  onSubmit,
  loading = false,
  error = "",
}) {
  const T = useOwnerDashboardSupportT()


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-xl border border-gray-100">

        {/* HEADER */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {T.respondTicket}
            </h3>
            <p className="text-xs text-gray-500">
              {T.respondDescription}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
          >
            ✕
          </button>
        </div>

        {/* BODY */}
        <div className="px-6 py-5 space-y-4">

          {/* CUSTOMER MESSAGE */}
          <div className="rounded-2xl bg-gray-50 border border-gray-100 p-4">
            <p className="text-xs uppercase tracking-wide text-gray-400 mb-1">
              {T.customerMessage}
            </p>
            <p className="text-sm text-gray-700 leading-relaxed">
              {ticket.message}
            </p>
          </div>

          {/* STATUS */}
          <div>
            <label className="block mb-1 text-xs font-semibold text-gray-500">
              {T.ticketStatus}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm
                     focus:border-black focus:ring-1 focus:ring-black outline-none"
            >
              <option value="IN_PROGRESS">{T.inProgress}</option>
              <option value="RESOLVED">{T.resolved}</option>
            </select>
          </div>

          {/* RESPONSE */}
          <div>
            <label className="block mb-1 text-xs font-semibold text-gray-500">
              {T.yourResponse}
            </label>
            <textarea
              rows={4}
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              placeholder={T.responsePlaceholder}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm
                     focus:border-black focus:ring-1 focus:ring-black outline-none resize-none"
            />
          </div>

          {error && (
            <p className="text-sm font-medium text-red-600">{error}</p>
          )}

        </div>

        {/* FOOTER */}
        <div className="flex justify-end gap-3 border-t bg-gray-50 px-6 py-4 rounded-b-3xl">
          <Button variant="outline" onClick={onClose}>
            {T.cancel}
          </Button>

          <Button
            onClick={onSubmit}
            disabled={loading}
            className="flex items-center gap-2"
          >
            {loading && (
              <svg
                className="h-4 w-4 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                />
              </svg>
            )}
            {loading ? T.submitting : T.submitResponse}
          </Button>
        </div>

      </div>
    </div>

  )
}


function AdminSupport() {

  const T = useOwnerDashboardSupportT()
  const [issueType, setIssueType] = useState("")
  const [message, setMessage] = useState("")
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(false)
  const [shopCode, setShopCode] = useState(null)
  const [openTicketId, setOpenTicketId] = useState(null);
  const [closedTicketId, setClosedTicketId] = useState(null);

  useEffect(() => {
    const code = localStorage.getItem("shopCode")
    setShopCode(code)
  }, [])

  useEffect(() => {
    if (!shopCode) return
    fetchTickets()
  }, [shopCode])




  const fetchTickets = async () => {
    try {
      setLoading(true)
      const res = await api.get(`/api/owner/support/${shopCode}`)

      // Only tickets raised by OWNER
      const ownerTickets = res.data.filter(
        (t) => t.raisedBy === "OWNER"
      )

      setTickets(ownerTickets)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!issueType || !message) {
      alert("Please select issue type and enter message")
      return
    }

    setLoading(true)
    try {
      await api.post("/api/owner/support/raise", {
        issueType,
        message,
      })

      setIssueType("")
      setMessage("")
      alert("Ticket raised successfully")
      fetchTickets()
    } catch (err) {
      console.error(err)
      alert("Failed to raise the ticket. Please try again.")
    } finally {
      setLoading(false)
    }
  }
  const openTickets = tickets.filter(
    (t) => t.status === "OPEN" || t.status === "IN_PROGRESS"
  )

  const closedTickets = tickets.filter(
    (t) => t.status === "REJECTED" || t.status === "RESOLVED"
  )


  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

      {/* RAISE TICKET */}
      <div className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl border border-gray-200 bg-gray-50/60 p-6 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-gray-900">
            {T.raiseTicket}
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {T.raiseTicketDesc}
          </p>
        </div>

        <div className="space-y-4">
          <Select
            value={issueType}
            onValueChange={setIssueType}
          >
            <SelectTrigger
              className="w-full h-11 rounded-xl border border-gray-200 bg-white
                 focus:ring-1 focus:ring-black focus:border-black"
            >
              <SelectValue placeholder={T.selectIssueType} />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="COMPLAINT">{T.complaint}</SelectItem>
              <SelectItem value="QUERY">{T.query}</SelectItem>
              <SelectItem value="REFUND">{T.refund}</SelectItem>
              <SelectItem value="SUGGESTION">{T.suggestion}</SelectItem>
            </SelectContent>
          </Select>

          <textarea
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={T.describeIssue}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm
                   focus:border-black focus:ring-1 focus:ring-black outline-none resize-none"
          />

          <Button
            className="w-full rounded-xl h-11"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? T.submitting : T.submitTicket}
          </Button>
        </div>
      </div>

      {/* TICKET HISTORY */}
      <div className="lg:col-span-7 space-y-6">
        {loading ? (
          <div className="py-20 text-center text-gray-500 rounded-2xl border border-gray-200 bg-white">
            <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-primary" />
            <p className="text-sm">{T.loading || "Loading..."}</p>
          </div>
        ) : (
          <>
            <AdminTicketList
              title={T.openTickets}
              emptyText={T.noOpenTickets}
              tickets={openTickets}
              openId={openTicketId}
              setOpenId={setOpenTicketId}
              responseLabel={T.supportResponse}
              T={T}
            />

            <AdminTicketList
              title={T.closedTickets}
              emptyText={T.noClosedTickets}
              tickets={closedTickets}
              openId={closedTicketId}
              setOpenId={setClosedTicketId}
              responseLabel={T.resolution}
              T={T}
            />
          </>
        )}
      </div>

    </div>
  )
}

function AdminTicketList({ title, emptyText, tickets, openId, setOpenId, responseLabel, T }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50/80 px-5 py-3.5">
        <h4 className="text-xs font-semibold text-gray-800 uppercase tracking-wide">
          {title}
        </h4>
        <span className="px-2.5 py-0.5 rounded-full bg-white border border-gray-200 text-xs font-medium text-gray-600">
          {tickets.length} {T.tickets}
        </span>
      </div>

      {tickets.length === 0 ? (
        <div className="p-8 text-center text-sm text-gray-500">
          {emptyText}
        </div>
      ) : (
        <div className="divide-y divide-gray-100 max-h-[400px] overflow-y-auto">
          {tickets.map((t) => {
            const isOpen = openId === t.id

            return (
              <div key={t.id} className="transition-colors">
                <div
                  onClick={() => setOpenId(isOpen ? null : t.id)}
                  className="grid grid-cols-1 sm:grid-cols-[140px_1fr_110px_auto] items-start sm:items-center gap-3 px-5 py-4 cursor-pointer hover:bg-gray-50/80 transition"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {t.type}
                    </span>
                    <span className="text-xs font-semibold text-gray-700">
                      #{t.id}
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 truncate">
                    {t.message}
                  </p>

                  <div className="sm:flex sm:justify-center">
                    <StatusBadge status={t.status} />
                  </div>

                  <div className="flex justify-end text-gray-400">
                    {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </div>
                </div>

                {isOpen && (
                  <div className="px-5 py-4 space-y-3 border-t border-gray-100 bg-gray-50/70">
                    <p className="flex items-center gap-1.5 text-xs text-gray-500">
                      <Clock className="h-3.5 w-3.5 text-gray-400" />
                      <span>{T.created}: {new Date(t.createdAt).toLocaleString()}</span>
                    </p>

                    <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-700 leading-relaxed">
                      {t.message}
                    </div>

                    {t.response && (
                      <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                        <p className="text-xs font-semibold uppercase text-green-700 mb-1">
                          {responseLabel}
                        </p>
                        <p className="text-sm text-green-800 leading-relaxed">
                          {t.response}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}



function TabButton({ active, children, ...props }) {
  return (
    <button
      {...props}
      className={`rounded-lg px-4 py-2 text-sm font-medium transition
        ${active ? "bg-primary text-white" : "bg-white text-gray-700 border"}
      `}
    >
      {children}
    </button>
  )
}

function StatusBadge({ status }) {
  const colors = {
    OPEN: "bg-yellow-100 text-yellow-700",
    IN_PROGRESS: "bg-blue-100 text-blue-700",
    RESOLVED: "bg-green-100 text-green-700",
    REJECTED: "bg-red-100 text-red-900",
  }

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-medium ${colors[status]}`}>
      {status.replace("_", " ")}
    </span>
  )
}


function TicketItem({ title, message, status, response }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="flex justify-between items-center mb-1">
        <p className="font-medium">{title}</p>
        <StatusBadge status={status} />
      </div>

      <p className="text-gray-600 text-sm">{message}</p>

      {response && (
        <p className="mt-2 text-sm text-green-700">
          Admin: {response}
        </p>
      )}
    </div>
  )
}

