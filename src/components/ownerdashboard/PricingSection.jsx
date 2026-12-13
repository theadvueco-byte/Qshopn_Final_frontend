import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog"
import { GitBranchPlus, Package, Scale3dIcon, SortAscIcon } from "lucide-react";
import { ca } from "date-fns/locale";
import { set } from "date-fns";
import useOwnerSubscriptionT from "../TranslateOwner/useOwnerSubscriptionT";



const plans = [
  {
    id: "free",
    name: "FREE",
    price: 0,
    cycle: "Forever",
    recommended: false,

    limits: {
      products: 5,
      categories: 3,
      ordersPerMonth: 50,
      imagesPerProduct: 1,
    },

    features: [
      "Basic Dashboard",
      "Basic Order Tracking",
      "UPI & COD Payments",
      "QR / Shop Link",
    ],

    dashboard: {
      sales: "Total only",
      orders: "Basic",
      revenueGraph: false,
    },

    description: {
      summary: "Perfect for testing or very small shops.",

      dashboard: {
        sales: "Total",
        orders: "Basic",
        revenueGraph: false,
        paymentModeChart: false,
        topSellingProducts: 0,
        stockAlerts: "None",
        forecasting: false,
      },
      
      inventory: {
        productCrud: "Basic",
        multiImage: false,
        bulkUpload: false,
        categoryManagement: false,
        categoryGraphs: false,
        productLevelPayments: false,
        productOffers: false,
        outOfStockAlerts: false,
      },

      orders: {
        orderList: "Basic",
        statusTracking: "Basic",
        filters: false,
        export: "none",
        earnings: "Total",
        liveTracking: false,
        historicalData: false,
      },

      shopLive: {
        qrLink: true,
        branding: "Basic",
        filters: "Basic",
        cartAndPayment: "upi+cod",
        orderTracking: "Basic",
        ownerReports: false,
      },

      support: {
        customerReply: "Basic",
        adminTicket: false,
        sla: false,
      },

      subscription: {
        upgradePrompt: false,
        renewalAlerts: false,
      },

      supportLabel: "Basic support",
    },
  },

  {
    id: "retail",
    name: "RETAIL",
    price: 199,
    cycle: "1 Month",
    recommended: false,

    limits: {
      products: 30,
      categories: 10,
      ordersPerMonth: 100,
      imagesPerProduct: 3,
    },

    features: [
      "Full Product & Category Management",
      "Sales & Orders Dashboard",
      "Monthly Revenue Graph",
    ],

    dashboard: {
      sales: "Total + Monthly",
      orders: "Full",
      revenueGraph: "Monthly",
    },

    description: {
      summary: "Ideal for small retail shops going digital.",

      dashboard: {
        sales: "Total+Monthly",
        orders: "Full",
        revenueGraph: "Monthly",
        paymentModeChart: true,
        topSellingProducts: 5,
        stockAlerts: "Basic",
        forecasting: false,
      },

      inventory: {
        productCrud: "Full",
        multiImage: true,
        bulkUpload: false,
        categoryManagement: true,
        categoryGraphs: false,
        productLevelPayments: false,
        productOffers: "Shop-level",
        outOfStockAlerts: true,
      },

      orders: {
        orderList: "Full",
        statusTracking: "Full",
        filters: false,
        export: "pdf",
        earnings: "Total+Monthly",
        liveTracking: false,
        historicalData: false,
      },

      shopLive: {
        qrLink: true,
        branding: "Standard",
        filters: "Category",
        cartAndPayment: "UPI + COD",
        orderTracking: "Full",
        ownerReports: false,
      },

      support: {
        customerReply: "Standard",
        adminTicket: "Standard",
        sla: false,
      },

      subscription: {
        upgradePrompt: true,
        renewalAlerts: false,
      },

      supportLabel: "Standard email support",
    },
  },

  {
    id: "growth",
    name: "GROWTH",
    price: 299,
    cycle: "1 Month",
    recommended: true,

    limits: {
      products: 50,
      categories: 25,
      ordersPerMonth: 500,
      imagesPerProduct: 5,
    },

    features: [
      "Advanced Analytics",
      "Product-level Offers",
      "Payment Mode Control",
    ],

    dashboard: {
      sales: "Total + Monthly + Graph",
      orders: "Full + Filters",
      revenueGraph: "Product-wise",
    },

    description: {
      summary: "Best for growing shops with higher order volume.",

      dashboard: {
        sales: "Total+Monthly+Graph",
        orders: "Full+Filters",
        revenueGraph: "Monthly+Product",
        paymentModeChart: "Live+Graph",
        topSellingProducts: 10,
        stockAlerts: "Advanced",
        forecasting: false,
      },

      inventory: {
        productCrud: "Full+Offers",
        multiImage: true,
        bulkUpload: false,
        categoryManagement: true,
        categoryGraphs: true,
        productLevelPayments: true,
        productOffers: "Product-level",
        outOfStockAlerts: "Graph",
      },

      orders: {
        orderList: "Full+Filters",
        statusTracking: "Full",
        filters: true,
        export: "pdf+excel",
        earnings: "Total+Monthly+Graphs",
        liveTracking: true,
        historicalData: true,
      },

      shopLive: {
        qrLink: true,
        branding: "Advanced",
        filters: "Category+Offers",
        cartAndPayment: "UPI+COD+Product-level",
        orderTracking: "Live",
        ownerReports: true,
      },

      support: {
        customerReply: "Priority",
        adminTicket: "Priority",
        sla: false,
      },

      subscription: {
        upgradePrompt: true,
        renewalAlerts: true,
      },

      supportLabel: "Priority support",
    },
  },

  {
    id: "business",
    name: "BUSINESS",
    price: 2999,
    cycle: "1 Year",
    recommended: false,

    limits: {
      products: "unlimited",
      categories: "unlimited",
      ordersPerMonth: "unlimited",
      imagesPerProduct: "unlimited",
    },

    features: [
      "Advanced Analytics & Forecasting",
      "Bulk Uploads",
      "Dedicated Support",
    ],

    dashboard: {
      sales: "Full + Forecasting",
      orders: "Full + Live + Export",
      revenueGraph: "Trends + Forecast",
    },

    description: {
      summary: "For serious businesses & high-volume sellers.",

      dashboard: {
        sales: "Full+Forecasting",
        orders: "Full+Live+Export",
        revenueGraph: "Full+Trends",
        paymentModeChart: "Full+Historical",
        topSellingProducts: "All+Trends",
        stockAlerts: "Advanced+Email",
        forecasting: true,
      },

      inventory: {
        productCrud: "Full+Bulk+Advanced",
        multiImage: true,
        bulkUpload: true,
        categoryManagement: true,
        categoryGraphs: true,
        productLevelPayments: true,
        productOffers: "Shop+Product+Seasonal",
        outOfStockAlerts: "Email+Graph",
      },

      orders: {
        orderList: "Full+Export",
        statusTracking: "Full+Live",
        filters: true,
        export: "pdf+excel+auto",
        earnings: "Forecasting+Product-wise",
        liveTracking: true,
        historicalData: true,
      },

      shopLive: {
        qrLink: true,
        branding: "Custom",
        filters: "Full+Highlights",
        cartAndPayment: "UPI+COD+Offers",
        orderTracking: "Live+Reports",
        ownerReports: true,
      },

      support: {
        customerReply: "Dedicated",
        adminTicket: "Premium",
        sla: true,
      },

      subscription: {
        upgradePrompt: true,
        renewalAlerts: true,
      },

      supportLabel: "Premium / Dedicated support with SLA",
    },
  },
];

export default function PricingSection({
  currentPlanName,
  onPay,
  processingPlan,
  loading
}){
    const T = useOwnerSubscriptionT();
  
  const [loadingPlan, setLoadingPlan] = useState(null)
  const [currentPlan, setCurrentPlan] = useState(null) // from backend later
  const [shopId] = useState(localStorage.getItem("shopCode")) // assuming shopId is stored in localStorage

  useEffect(() => {
    setCurrentPlan(currentPlanName)
  }, [currentPlanName])
  //   const handleUpgrade = async (planName) => {
  //     try {
  //       setProcessingPlan(planName)
  // console.log("Initiating payment for plan:", planName)
  //       setLoading(true)

  //       const formData = new FormData()
  //       formData.append("plan", planName)
  //       //formData.append("shopId", shopId)

  //       const res = await api.post(
  //         `/owner/subscription/pay?plan=${planName.toUpperCase()}`
  //       )

  //       window.location.href = res.data.payment_url


  //     } catch (err) {
  //       console.error("Payment initiation failed", err)
  //       alert("Failed to start payment")
  //     } finally {
  //       setLoading(false)
  //     }
  //   }

  // (The payment result alert is shown by the subscription page, so it appears only once)

  return (
    <section id="plans">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900">
          {T.availablePlans}
        </h2>

        <p className="text-sm text-gray-500">
          {T.choosePlan}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlan
          const isFree = plan.price === 0
          
          return (
            <div
              key={plan.id}
              className={`relative rounded-3xl p-6 border transition-all hover:-translate-y-1
          ${plan.recommended
                  ? "border-blue-500 bg-gradient-to-br from-white to-blue-50 shadow-lg"
                  : "border-gray-200 bg-white"
                }`}
            >
              {plan.recommended && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-blue-600 px-4 py-1 text-xs font-semibold text-white shadow">
                  Recommended
                </span>
              )}

              {isCurrent && (
                <span className="absolute top-3 right-3 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                  Current Plan
                </span>
              )}

              <h3 className="text-lg font-semibold text-gray-900">
                {plan.name}
              </h3>

              <p className="mt-2 text-3xl font-bold text-gray-900">
                {isFree ? "Free" : `₹${plan.price}`}
                {!isFree && (
                  <span className="text-sm font-medium text-gray-500">
                    {" "} / {plan.cycle}
                  </span>
                )}
              </p>

              <ul className="mt-5 space-y-2 text-sm text-gray-700">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-green-500">✔</span>
                    {f}
                  </li>
                ))}
              </ul>
              {plan.dashboard && (
                <div className="mt-4 rounded-2xl border  p-4 text-sm">
                  <p className="mb-3 flex items-center gap-2 font-semibold text-gray-800">
                    Dashboard Access
                  </p>

                  <ul className="space-y-2 text-gray-700">
                    <li className="flex items-center gap-3">
                      <Scale3dIcon className="h-4 w-4 text-blue-600" />
                      <span className="font-medium">Sales</span>
                      <span className="ml-auto text-gray-500">
                        {plan.dashboard.sales}
                      </span>
                    </li>

                    <li className="flex items-center gap-3">
                      <Package className="h-4 w-4 text-green-600" />
                      <span className="font-medium">Orders</span>
                      <span className="ml-auto text-gray-500">
                        {plan.dashboard.orders}
                      </span>
                    </li>

                    <li className="flex items-center gap-3">
                      <SortAscIcon className="h-4 w-4 text-purple-600" />
                      <span className="font-medium">Revenue</span>
                      <span className="ml-auto text-gray-500">
                        {plan.dashboard.revenueGraph}
                      </span>
                    </li>
                  </ul>
                </div>
              )}
              {plan.limits && (
                <div className="mt-4 rounded-2xl border  p-4 text-sm">
                  <p className="mb-3 font-semibold text-gray-800">
                    Usage Limits
                  </p>

                  <ul className="space-y-2 text-gray-700">
                    {Object.entries(plan.limits).map(([key, value]) => (
                      <li
                        key={key}
                        className="flex items-center justify-between"
                      >
                        <span className="capitalize">
                          {key.replace(/([A-Z])/g, " $1")}
                        </span>

                        <span className="font-medium text-gray-600">
                          {value}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}




              <Dialog>
                <DialogTrigger asChild>
                  <button className="text-sm text-blue-600 hover:underline mt-4">
                    View full plan details
                  </button>
                </DialogTrigger>

                <DialogContent className="max-w-lg max-h-[90vh] rounded-3xl p-0 overflow-hidden flex flex-col">

                  {/* Header (Sticky) */}
                  <div className="sticky top-0 z-10 bg-gradient-to-br from-blue-600 to-indigo-800 p-6 text-white">
                    <DialogTitle className="text-xl font-semibold">
                      {plan.name} Plan
                    </DialogTitle>
                    <DialogDescription className="mt-1 text-sm text-blue-100">
                      {plan.description.summary}
                    </DialogDescription>
                  </div>

                  {/* Scrollable Body */}
                  <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm text-gray-700 bg-white">

                    {/* Dashboard */}
                    <div className="rounded-1xl border  p-4">
                      <p className="mb-3 border-b font-semibold text-gray-900 flex items-center gap-2">
                        Dashboard
                      </p>
                      <ul className="space-y-1">
                        <li className="flex justify-between">
                          <span>Sales Overview</span>
                          <span className="font-medium text-gray-600">
                            {plan.description.dashboard.sales}
                          </span>
                        </li>
                        <li className="flex justify-between">
                          <span>Orders Overview</span>
                          <span className="font-medium text-gray-600">
                            {plan.description.dashboard.orders}
                          </span>
                        </li>
                        <li className="flex justify-between">
                          <span>Revenue Graph</span>
                          <span className="font-medium">
                            {plan.description.dashboard.revenueGraph ? "Enabled" : "Not available"}
                          </span>
                        </li>
                        <li className="flex justify-between">
                          <span>Top Products</span>
                          <span className="font-medium">
                            {plan.description.dashboard.topSellingProducts || "—"}
                          </span>
                        </li>
                      </ul>
                    </div>

                    {/* Inventory */}
                    <div className="rounded-1xl border  p-4">
                      <p className="mb-3 border-b font-semibold text-gray-900 flex items-center gap-2">
                        Inventory & Products
                      </p>
                      <ul className="space-y-1">
                        <li className="flex justify-between">
                          <span>Product Management</span>
                          <span className="font-medium">
                            {plan.description.inventory.productCrud}
                          </span>
                        </li>
                        <li className="flex justify-between">
                          <span>Multiple Images</span>
                          <span className="font-medium">
                            {plan.description.inventory.multiImage ? "Yes" : "No"}
                          </span>
                        </li>
                        <li className="flex justify-between">
                          <span>Bulk Upload</span>
                          <span className="font-medium">
                            {plan.description.inventory.bulkUpload ? "Yes" : "No"}
                          </span>
                        </li>
                        <li className="flex justify-between">
                          <span>Offers</span>
                          <span className="font-medium">
                            {plan.description.inventory.productOffers || "—"}
                          </span>
                        </li>
                      </ul>
                    </div>

                    {/* Orders */}
                    <div className="rounded-1xl border  p-4">
                      <p className="mb-3 border-b font-semibold text-gray-900 flex items-center gap-2">
                        Orders & Earnings
                      </p>
                      <ul className="space-y-1">
                        <li className="flex justify-between">
                          <span>Order List</span>
                          <span className="font-medium">
                            {plan.description.orders.orderList}
                          </span>
                        </li>
                        <li className="flex justify-between">
                          <span>Status Tracking</span>
                          <span className="font-medium">
                            {plan.description.orders.statusTracking}
                          </span>
                        </li>
                        <li className="flex justify-between">
                          <span>Exports</span>
                          <span className="font-medium">
                            {plan.description.orders.export}
                          </span>
                        </li>
                        <li className="flex justify-between">
                          <span>Earnings View</span>
                          <span className="font-medium">
                            {plan.description.orders.earnings}
                          </span>
                        </li>
                      </ul>
                    </div>

                    {/* Shop Live */}
                    <div className="rounded-1xl border  p-4">
                      <p className="mb-3 border-b font-semibold text-gray-900 flex items-center gap-2">
                        Shop Live Page
                      </p>
                      <ul className="space-y-1">
                        <li className="flex justify-between">
                          <span>Branding</span>
                          <span className="font-medium">
                            {plan.description.shopLive.branding}
                          </span>
                        </li>
                        <li className="flex justify-between">
                          <span>Filters</span>
                          <span className="font-medium">
                            {plan.description.shopLive.filters}
                          </span>
                        </li>
                        <li className="flex justify-between">
                          <span>Order Tracking</span>
                          <span className="font-medium">
                            {plan.description.shopLive.orderTracking}
                          </span>
                        </li>
                      </ul>
                    </div>

                    {/* Support */}
                    {/* Support Section */}
                    <div className="border-t p-2">
                      <p className="font-semibold mb-2 flex items-center gap-2">
                        Support System
                      </p>

                      <ul className="space-y-1 text-sm">
                        <li className="flex justify-between">
                          Customer Replies:
                          <span className="font-medium ml-1">
                            {plan.description.support.customerReply}
                          </span>
                        </li>

                        <li className="flex justify-between">
                          Admin Tickets:
                          <span className="font-medium ml-1">
                            {plan.description.support.adminTicket ? "Available" : "Not included"}
                          </span>
                        </li>

                        <li className="flex justify-between">
                          SLA:
                          <span className="font-medium ml-1">
                            {plan.description.support.sla ? "Yes" : "No"}
                          </span>
                        </li>
                      </ul>
                    </div>

                    

                  </div>
                 
                 
                </DialogContent>



              </Dialog>

              <Button
                className="mt-6 w-full"
                // Disable ONLY if it's the active plan OR currently processing
                disabled={isCurrent || (processingPlan === plan.id)}
                onClick={() => {
                  // If it's not the current plan and not free, trigger payment
                  if (!isCurrent && !isFree) onPay(plan.id);
                  // If it's the free plan but not current, handle accordingly
                  if (!isCurrent && isFree) 
                    console.log("Navigate to free setup");
                }}
                variant={isCurrent ? "secondary" : "default"}
              >
                {isCurrent
                  ? "Active"
                  : processingPlan === plan.id
                    ? "Redirecting..."
                    : isFree
                      ? "Get Started"
                      : "Upgrade"}
              </Button>
            </div>
          )
        })}
      </div>

    </section>
  )
}
