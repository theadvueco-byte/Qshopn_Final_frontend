import { useState } from "react"
import api from "@/lib/axios"
import ShopLayout from "./ShopLayout"
import { AudioWaveform, AudioWaveformIcon, CaravanIcon, ChevronDown, CreditCard, FileText, FileTextIcon, Headphones, Loader2, Lock, MessageSquare, Scale, Search, Send, ShieldCheck, Truck, UserCircle2, Users } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { Textarea } from "@/components/ui/textarea"


// Ticket statuses from the server: OPEN, IN_PROGRESS, RESOLVED, REJECTED
const isOpenStatus = (s) => s === "OPEN" || s === "IN_PROGRESS"
const isResolvedStatus = (s) => s === "RESOLVED" || s === "CLOSED"

const initialTicketState = {
  orderId: "",
  email: "",
  name: "",
  type: "REFUND",
  target: "OWNER",
  message: "",
};

export default function SupportTicketsPage() {
  const [activeTab, setActiveTab] = useState("TRACK")
  const [search, setSearch] = useState({ ticketId: "", email: "" })
  const [foundTicket, setFoundTicket] = useState(null)
  const [loading, setLoading] = useState(false)
  // Each form has its own message, so one failure is shown once, next to the form that failed
  const [trackError, setTrackError] = useState("")
  const [raiseError, setRaiseError] = useState("")
  const [ticket, setTicket] = useState(initialTicketState);


  const handleRaiseTicket = async () => {
    setRaiseError("")

    // Check the form before sending (the order id is optional, the rest is needed)
    const orderIdText = String(ticket.orderId ?? "").trim()
    if (!ticket.name.trim()) {
      setRaiseError("Please enter your full name.")
      return
    }
    if (!/^\S+@\S+\.\S+$/.test(ticket.email.trim())) {
      setRaiseError("Please enter a valid email address.")
      return
    }
    if (orderIdText && !/^\d+$/.test(orderIdText)) {
      setRaiseError("Order ID must be a number.")
      return
    }
    if (!ticket.message.trim()) {
      setRaiseError("Please describe the issue.")
      return
    }

    try {
      setLoading(true)

      const res = await api.post("/api/public/support", {
        orderId: orderIdText ? Number(orderIdText) : null,
        email: ticket.email.trim(),
        name: ticket.name.trim(),
        type: ticket.type,
        target: ticket.target,
        message: ticket.message.trim(),
      })

      // The ticket id is needed to track the ticket later, so show it
      const newId = res?.data?.id
      alert(
        newId
          ? `Ticket Raised Successfully. Your ticket ID is ${newId} - keep it to track your ticket.`
          : "Ticket Raised Successfully"
      )
      setActiveTab("TRACK")

      // reset form
      setTicket(initialTicketState);

    } catch (err) {
      console.error(err)
      setRaiseError("Failed to raise ticket. Please try again." + (err.response?.data?.message ? ` (${err.response.data.message})` : ""))
    } finally {
      setLoading(false)
    }
  }

  const handleTrackTicket = async () => {
    if (!search.ticketId || !search.email) return

    try {
      setLoading(true)
      setTrackError("")
      setFoundTicket(null)

      const res = await api.get(
        `/api/public/support/${search.ticketId}`,
        {
          params: {
            email: search.email,
          },
        }
      )

      setFoundTicket({
        id: res.data.id,
        type: res.data.type,
        status: res.data.status,
        message: res.data.message,
        email: search.email,
        response: res.data.response,
        createdAt: res.data.createdAt,
        respondedAt: res.data.respondedAt,
      })

    } catch (err) {
      console.error(err)
      setTrackError("Ticket not found")
      setFoundTicket(null)
    } finally {
      setLoading(false)
    }
  }
  const formatDateTime = (isoString) => {
    if (!isoString) return "-"
    return new Date(isoString).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    })
  }


  return (
    <ShopLayout>
      {/* BACKGROUND */}
      <div className="min-h-screen bg-white">

        
        
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />
          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="text-center">
              <Badge variant="secondary" className="mb-4 px-4 py-1.5">
                Customer Support Center
              </Badge>
              <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                AdvueQShop Help Center
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground">
                We&apos;re here to support you at every step. Track your requests, raise
                new support tickets, and receive timely responses from our dedicated
                customer care team.
              </p>
              <p className="mt-3 text-sm text-muted-foreground/80 italic">
                Your requests are securely handled and visible only to you and our
                support team.
              </p>

              {/* Trust Badges */}
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  Secure & Verified
                </div>
                <div className="flex items-center gap-2 rounded-full bg-sky-50 px-4 py-2 text-sm font-medium text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                  <FileText className="h-4 w-4" />
                  Order-Based Assistance
                </div>
                <div className="flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                  <Users className="h-4 w-4" />
                  Trusted by Customers
                </div>
              </div>
            </div>
          </div>
        </section>

        
        {/* Ticket Tracker Section */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
          <Card className="overflow-hidden border-border/50 shadow-xl">
            <CardHeader className="border-b bg-muted/30 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Search className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-xl">Track Your Ticket</CardTitle>
                  <CardDescription>
                    Enter your ticket ID and email to check status
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                <Input
                  placeholder="Enter Ticket ID"
                  className="h-12 text-base"
                  value={search.ticketId}
                  onChange={(e) =>
                    setSearch({ ...search, ticketId: e.target.value })
                  }
                />

                {search.ticketId && (
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Input
                      placeholder="Enter your email"
                      type="email"
                      className="h-12 flex-1 text-base"
                      value={search.email}
                      onChange={(e) =>
                        setSearch({ ...search, email: e.target.value })
                      }
                    />
                    <Button
                      onClick={handleTrackTicket}
                      disabled={loading}
                      className="h-12 px-8"
                      size="lg"
                    >
                      {loading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="mr-2 h-4 w-4" />
                      )}
                      Track Ticket
                    </Button>
                  </div>
                )}

                {trackError && (
                  <p className="text-center text-sm font-medium text-destructive">
                    {trackError}
                  </p>
                )}

                {/* Found Ticket Display */}
                {foundTicket && (
                  <div className="mt-6 space-y-4">
                    <div className="flex items-center gap-2">
                      <CaravanIcon className="h-5 w-5 text-muted-foreground" />
                      <h3 className="text-lg font-semibold text-foreground">
                        Ticket Details & Status
                      </h3>
                    </div>

                    <div className="relative overflow-hidden rounded-xl border bg-card p-6 shadow-sm">
                      {/* Status Strip */}
                      <div
                        className={cn(
                          "absolute left-0 top-0 h-1 w-full",
                          isOpenStatus(foundTicket.status)
                            ? "bg-gradient-to-r from-amber-400 to-orange-400"
                            : isResolvedStatus(foundTicket.status)
                              ? "bg-gradient-to-r from-emerald-400 to-teal-500"
                              : "bg-gradient-to-r from-slate-300 to-slate-400"
                        )}
                      />

                      {/* Header */}
                      <div className="mb-6 flex items-start justify-between">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                            Support Ticket
                          </p>
                          <p className="mt-1 text-lg font-semibold text-foreground">
                            {foundTicket.type} • #{foundTicket.id}
                          </p>
                        </div>
                        <Badge
                          variant={
                            isOpenStatus(foundTicket.status)
                              ? "secondary"
                              : "default"
                          }
                          className={cn(
                            "px-3 py-1",
                            isOpenStatus(foundTicket.status)
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
                              : isResolvedStatus(foundTicket.status)
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"
                                : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          )}
                        >
                          {isOpenStatus(foundTicket.status)
                            ? "In Progress"
                            : isResolvedStatus(foundTicket.status)
                              ? "Resolved"
                              : String(foundTicket.status || "Unknown")
                                  .toLowerCase()
                                  .replace(/^\w/, (c) => c.toUpperCase())}
                        </Badge>
                      </div>

                      {/* Customer Message */}
                      <div className="mb-4 rounded-lg border bg-muted/30 p-4">
                        <div className="mb-2 flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                            <UserCircle2 className="h-4 w-4" />
                            Your Message
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {formatDateTime(foundTicket.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm leading-relaxed text-foreground">
                          {foundTicket.message}
                        </p>
                      </div>

                      {/* Support Response */}
                      <div
                        className={cn(
                          "rounded-lg p-4",
                          foundTicket.response
                            ? "border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950"
                            : "border border-dashed"
                        )}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                            <AudioWaveform className="h-4 w-4" />
                            Support Response
                          </div>
                          {foundTicket.respondedAt && (
                            <span className="text-xs text-muted-foreground">
                              {formatDateTime(foundTicket.respondedAt)}
                            </span>
                          )}
                        </div>
                        <p
                          className={cn(
                            "text-sm leading-relaxed",
                            foundTicket.response
                              ? "text-foreground"
                              : "italic text-muted-foreground"
                          )}
                        >
                          {foundTicket.response ||
                            "Our support team is reviewing your request. You'll receive an update soon."}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* guide section */}
        <section className="bg-muted/30 py-20 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-14 text-center">
              <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Your Shopping Journey with AdvueQShop
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-pretty text-muted-foreground">
                From placing an order to tracking support tickets, AdvueQShop
                ensures every step is transparent, secure, and easy to manage.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  step: 1,
                  icon: CreditCard,
                  title: "Secure Order Placement",
                  description:
                    "Place your order confidently using UPI or online payment. Receive instant confirmation along with a unique Order ID.",
                  color: "bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300",
                },
                {
                  step: 2,
                  icon: Truck,
                  title: "Real-Time Order Tracking",
                  description:
                    "Track your shipment status from processing to delivery. All updates are visible clearly in one place.",
                  color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300",
                },
                {
                  step: 3,
                  icon: FileTextIcon,
                  title: "Manage Payments & Orders",
                  description:
                    "Complete pending UPI payments, request cancellations, or view your complete order history anytime.",
                  color: "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300",
                },
                {
                  step: 4,
                  icon: MessageSquare,
                  title: "Support Ticket System",
                  description:
                    "Raise tickets for refunds, complaints, or questions and track their status using your Ticket ID.",
                  color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300",
                },
                {
                  step: 5,
                  icon: Scale,
                  title: "Shop & Admin Resolution",
                  description:
                    "Tickets are handled by the shop first. If needed, AdvueQShop Admin ensures a fair and transparent resolution.",
                  color: "bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300",
                },
                {
                  step: 6,
                  icon: Lock,
                  title: "Complete Transparency & Trust",
                  description:
                    "Every order, payment, and support request is logged securely. You always know what's happening — no hidden steps.",
                  color: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
                },
              ].map((item) => (
                <Card
                  key={item.step}
                  className="group border-border/50 transition-all hover:shadow-lg"
                >
                  <CardContent className="p-6">
                    <div
                      className={cn(
                        "mb-4 flex h-12 w-12 items-center justify-center rounded-xl font-bold",
                        item.color
                      )}
                    >
                      <item.icon className="h-6 w-6" />
                    </div>
                    <h3 className="mb-2 text-lg font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Trust Note */}
            <div className="mt-14 border-t border-border pt-8 text-center">
              <p className="mx-auto max-w-2xl text-sm text-muted-foreground">
                Every order, payment, and ticket is securely logged and
                traceable. With AdvueQShop, you are always informed and always
                in control.
              </p>
            </div>
          </div>
        </section>

        {/* RAISE TICKET FORM */}
        <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
          <Card className="overflow-hidden border-border/50 shadow-xl">
            <CardHeader className="border-b bg-gradient-to-r from-muted/50 to-muted/30 px-6 py-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Send className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-xl">Raise a Support Ticket</CardTitle>
                  <CardDescription>
                    Need help with an order, refund, or general query? We&apos;re here
                    to assist you.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 p-6">
              {/* Order Information */}
              <div className="space-y-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Order Information
                </label>
                <Input
                  placeholder="Order ID"
                  className="h-11"
                  value={ticket.orderId}
                  onChange={(e) =>
                    setTicket({ ...ticket, orderId: e.target.value })
                  }
                />
              </div>

              {/* Contact Details */}
              <div className="space-y-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Contact Details
                </label>
                <Input
                  placeholder="Full Name"
                  className="h-11"
                  value={ticket.name}
                  onChange={(e) =>
                    setTicket({ ...ticket, name: e.target.value })
                  }
                />
                <Input
                  placeholder="Email Address"
                  type="email"
                  className="h-11"
                  value={ticket.email}
                  onChange={(e) =>
                    setTicket({ ...ticket, email: e.target.value })
                  }
                />
              </div>

              {/* Issue Type */}
              <div className="space-y-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Issue Type
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    value={ticket.type}
                    onValueChange={(value) =>
                      setTicket({ ...ticket, type: value })
                    }
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Select ticket type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="REFUND">Refund Request</SelectItem>
                      <SelectItem value="COMPLAINT">Complaint</SelectItem>
                      <SelectItem value="QUERY">General Query</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select
                    value={ticket.target}
                    onValueChange={(value) =>
                      setTicket({ ...ticket, target: value })
                    }
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder="Select recipient" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OWNER">Contact Shop Owner</SelectItem>
                      <SelectItem value="ADMIN">
                        Escalate to AdvueQShop Admin
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Message */}
              <div className="space-y-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Issue Description
                </label>
                <Textarea
                  rows={4}
                  placeholder="Please describe the issue in detail so we can assist you faster..."
                  className="resize-none"
                  value={ticket.message}
                  onChange={(e) =>
                    setTicket({ ...ticket, message: e.target.value })
                  }
                />
              </div>

              {/* Submit Button */}
              <Button
                onClick={handleRaiseTicket}
                disabled={loading}
                className="h-12 w-full text-base font-semibold"
                size="lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-5 w-5" />
                    Submit Ticket
                  </>
                )}
              </Button>

              {raiseError && (
                <p className="text-center text-sm font-medium text-destructive">
                  {raiseError}
                </p>
              )}

              {/* Footer */}
              <p className="text-center text-xs text-muted-foreground">
                By submitting, you agree to AdvueQShop&apos;s support & resolution
                policy.
              </p>
            </CardContent>
          </Card>
        </section>

        <FAQSection />
        <div className="mx-auto bg-muted/20 max-w-8xl  px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Headphones className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                24/7 Customer Support Available
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Terms of Service | Privacy Policy | Contact Us | AdvueQShop © 2024
            </p>
          </div>
        </div>

      </div>
      
    </ShopLayout>
  )
}
const faqs = [
  {
    q: "What is the typical response time for support requests?",
    a: "Our support team generally responds within 24–48 hours, depending on the nature and complexity of the request."
  },
  {
    q: "Is it possible to submit a ticket without an Order ID?",
    a: "While you may submit a ticket without an Order ID, providing a valid Order ID helps us resolve your issue more quickly."
  },
  {
    q: "How will I receive updates regarding my support request?",
    a: "Updates will be communicated through the Support Center and sent to your registered email address."
  },
  {
    q: "Is my personal and order information secure?",
    a: "Yes. AdvueQShop follows industry-standard security practices to ensure your personal and transactional data remains protected."
  },
  {
    q: "What types of issues can I contact support for?",
    a: "You can raise requests related to refunds, complaints, order-related concerns, and general inquiries."
  },
];



function FAQSection() {
  const [openIndex, setOpenIndex] = useState(null);

  const toggle = (idx) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section className="bg-muted/20 py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((item, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all"
            >
              <button
                onClick={() => toggle(idx)}
                className="flex w-full items-center justify-between p-5 text-left transition-colors hover:bg-muted/50"
              >
                <span className="pr-4 text-base font-medium text-foreground sm:text-lg">
                  {item.q}
                </span>
                <ChevronDown
                  className={cn(
                    "h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200",
                    openIndex === idx && "rotate-180 text-primary"
                  )}
                />
              </button>

              {openIndex === idx && (
                <div className="border-t border-border bg-muted/30 px-5 py-4">
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {item.a}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}