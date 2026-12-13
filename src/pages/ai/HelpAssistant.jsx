import { DatabaseBackup, MessageCircleQuestionMarkIcon, RotateCwSquareIcon, StepBackIcon, X, XOctagonIcon } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

const FEATURES = {

  "/owner/home": {
    title: "Dashboard Home",
    features: [
      {
        title: "Sales Cards",
        short: "Quick overview of total sales performance.",
        image: "/features/home/home-sales.png",
        steps: [

          "Check Sales Cards at the top section",
          "Review total sales, today sales and growth",
        ],
      },
      {
        title: "Order Cards",
        short: "View summary of total and pending orders.",
        image: "/features/home/home-orders.png",
        steps: [

          "Locate Order Summary section",
          "Monitor total, completed and pending orders",
        ],
      },
      {
        title: "Subscription Card",
        short: "Displays current subscription plan details.",
        image: "/features/home/home-subscription.png",
        steps: [

          "Find Subscription Card",
          "it was the quick summary of your current plan and limits",
          "Click Manage Plan to upgrade or renew",
        ],
      },
      {
        title: "Revenue Graph",
        short: "Visual representation of earnings over time.",
        image: "/features/home/home-revenue.png",
        steps: [
          "Scroll to Revenue Graph section",
          "Select weekly or monthly view or yearly view",
          "Analyze revenue trends",
        ],
      },
      {
        title: "Order Graph",
        short: "Track order trends visually.",
        image: "/features/home/home-orders-graph.png",
        steps: [
          "Locate Order Graph",
          "Choose daily or weekly view or yearly view",
          "Compare daily/weekly order trends",
        ],
      },
      {
        title: "Payment Mode Pie",
        short: "Shows payment distribution by method.",
        image: "/features/home/home-payment-pie.png",
        steps: [
          "Find Payment Mode Pie Chart",
          "View percentage breakdown",
          "Analyze preferred payment methods",
        ],
      },
      {
        title: "Stock Alerts",
        short: "Get notified about low stock products.",
        image: "/features/home/home-stock-alerts.png",
        steps: [
          "Check Stock Alerts section",
          "Identify low stock items",
          "also view to full list of what are low stock in inventory page",
          "update to stock in inventory page",
        ],
      },
      {
        title: "Top Selling Products",
        short: "Displays best-performing products.",
        image: "/features/home/home-top-selling.png",
        steps: [
          "Locate Top Selling section",
          "Review top products",
          "Analyze sales performance",
        ],
      },

    ],
  },
  "/dashboard/inventory": {
    title: "Inventory",
    features: [
      {
        title: "Product & Category Management Usage",
        short: "Manage products and organize them by categories.",
        image: "/features/inventory/product-category.png",
        steps: [

          "Create categories using Category Creator",
          "Assign products to categories while adding",
          "Save changes",
          "check out the usage of you plan limits",
          "limits are based on your subscription plan, check your subscription card in dashboard home to see your limits and usage",
        ],
      },

      {
        title: "Category-wise Stock Graph",
        short: "Visualize stock distribution per category.",
        image: "/features/inventory/category-stock-graph.png",
        steps: [
          "Scroll to Category Stock Graph section",
          "View stock comparison per category",
          "Analyze which category needs restocking",
          "check out the category-wise stock details in inventory page",
        ],
      },
      {
        title: "Sales vs Stock Graph",
        short: "Compare product sales against available stock.",
        image: "/features/inventory/sales-vs-stock.png",
        steps: [
          "Open Sales vs Stock Graph",
          "Select weekly or monthly view or yearly view",
          "it zip zap of sales and stock, if sales are more than stock it means you are selling more than what you have, if stock is more than sales it means you have more stock than what you are selling",
          "Analyze high-selling low-stock items",
        ],
      },
      {
        title: "Category Creator",
        short: "Create and manage product categories.",
        image: "/features/inventory/category-creator.png",
        steps: [
          "Click Create Category",
          "Enter category name",
          "Save category",
          "click to edit or delete category",
          "while creating or editing product, select category from dropdown",
        ],
      },

      {
        title: "COD / UPI Selection",
        short: "Enable or disable payment methods per product.",
        image: "/features/inventory/payment-selection.png",
        steps: [
          "Edit product",
          "Select COD, UPI or both",
          "to control which payment method you want to allow for that product",
          "Save changes",
        ],
      },
      {
        title: "Multi-Image Upload",
        short: "Upload multiple images for each product.",
        image: "/features/inventory/multi-image.png",
        steps: [
          "While adding product, click Upload Images",
          "Select multiple images",
          "Preview images",
          " To visialize your product better in store",
          "Save product",
        ],
      },

      {
        title: "Product-Specific Offers",
        short: "Apply offers like Diwali or Pongal to specific products.",
        image: "/features/inventory/product-offer.png",
        steps: [
          "Edit product",
          "Enable Offer option",
          "make sure you have created offer in offer creator section",
          "make sure to select the offer you want to apply on that product",
          "Set discount percentage or price",
          "Save changes",
        ],
      },
      {
        title: "Shop-wide Festival Offers",
        short: "Create global offers like Diwali or Pongal Sale.",
        image: "/features/inventory/festival-offer.png",
        steps: [
          "Go to Offer Creator section",
          "Create new festival offer",
          "Apply to selected categories or all products",
          "Save and activate offer",
        ],
      },
    ],
  },
  "/dashboard/earnings": {
    title: "Earnings",
    features: [
      {
        title: "Total & Monthly Earnings",
        short: "View overall and monthly revenue summary.",
        image: "/features/earning/total-earnings.png",
        steps: [
          "Open Earnings page",
          "View Total Earnings at the top",
          "Check Monthly Earnings breakdown",
        ],
      },

      {
        title: "Revenue Overview Graph",
        short: "Analyze revenue trends visually.",
        image: "/features/earning/revenue-overview.png",
        steps: [
          "Scroll to Revenue Overview graph",
          "Select date range",
          "Analyze revenue growth pattern",
        ],
      },
      {
        title: "Live Order Status",
        short: "Monitor real-time order status updates.",
        image: "/features/earning/live-status.png",
        steps: [
          "Open Earnings page",
          "View Order Status section",
          "This is live tracking to show up where exactly your order is in the flow, from new to completed",
          "Track live updates of order progress",
        ],
      },
      {
        title: "Payment Mode Graph",
        short: "Visual breakdown of payment methods used.",
        image: "/features/earning/payment-mode.png",
        steps: [
          "Locate Payment Mode Graph",
          "View percentage of COD, UPI, etc.",
          "make sure to check the payment method breakdown to analyze which payment method is preferred by your customers, this will help you to plan your cash flow and inventory better",
          "Analyze preferred payment method",
        ],
      },
      {
        title: "Top Selling Products Graph",
        short: "See best-performing products by revenue.",
        image: "/features/earning/top-selling-products.png",
        steps: [
          "Scroll to Top Selling Products section",
          "View product ranking",
          "make sure to check the top selling products in earnings page as well, because it is based on revenue contribution, not just quantity sold, so you can analyze which products are bringing more revenue to your business",
          "Analyze revenue contribution per product",
        ],
      },
      {
        title: "Orders List Details",
        short: "Detailed table of all orders.",
        image: "/features/earning/order-list.png",
        steps: [
          "Scroll to Orders List section",
          "View order summary table",
          "filter orders by status using tabs",
          "View Order ID, Date, Time, Customer, Payment, Amount and Status",
        ],
      },
      {
        title: "WhatsApp Customer Chat",
        short: "Contact customer directly via WhatsApp.",
        image: "/features/earning/whatsapp-chat.png",
        steps: [
          "Open Orders List",
          "Click WhatsApp icon next to customer number",
          "This will open WhatsApp chat with customer number pre-filled",
          "You can directly chat with customer for any query or update regarding their order",
          "any message you send will be outside of the system, it is direct communication between you and your customer, so make sure to keep the conversation professional and related to the order or your products",
          "Chat with customer directly",
        ],
      },

      {
        title: "Export PDF & Excel Reports",
        short: "Download earnings and order data.",
        image: "/features/earning/export-report.png",
        steps: [
          "Click Export button",
          "Select PDF or Excel format",
          "to easily share your earnings report with your accountant or for your own record keeping, you can export the report in PDF format for a well-formatted document or in Excel format if you want to do further analysis or keep it in your spreadsheets",
          "Download report to device",
        ],
      },
    ],
  },
  "/dashboard/settings": {
    title: "Settings",
    features: [


      {
        title: "Shop Main Details",
        short: "Edit shop name and business categories.",
        image: "/features/settings/shop-details.png",
        steps: [
          "Navigate to Settings",
          "Open Shop Details section",
          "Edit shop name",
          "Update business information",
          "Select or update categories",
          "Click Save",
        ],
      },
      {
        title: "Shop Active / Inactive",
        short: "Enable or disable your shop visibility.",
        image: "/features/settings/shop-status.png",
        steps: [
          "Go to Settings page",
          "Locate Shop Status toggle",
          "inactive means your shop will not be visible to customers and they won't be able to place orders until you reactivate it, you can use this feature if you want to temporarily close your shop for any reason, like during holidays or maintenance",
          "Switch to Active or Inactive",
          "Confirm changes",
        ],
      },
      {
        title: "Branding Settings",
        short: "Customize your shop branding and social profile.",
        image: "/features/settings/branding.png",
        steps: [
          "Open Settings",
          "Go to Branding section",
          "Upload shop logo",
          "make sure to upload a clear and professional logo that represents your brand, this will help you to create a strong brand identity and make your shop more recognizable to customers",
          "Add Instagram account link",
          "Edit shop bio",
          "Click Save Changes",
        ],
      },

      {
        title: "Delete Account",
        short: "Permanently delete your account and shop.",
        image: "/features/settings/delete-account.png",
        steps: [
          "Open Settings",
          "Scroll to Account Delete section",
          "Click Delete Account",
          "make sure to read the warning carefully, deleting your account will permanently remove all your shop data, products, orders and you won't be able to recover it, so use this option only if you are sure that you want to completely remove your shop from our platform",
          "Confirm deletion",
        ],
      },
    ],
  },
  "/dashboard/subscription": {
    title: "Subscription",
    features: [


      {
        title: "Download Invoice",
        short: "Download subscription payment invoice.",
        image: "/features/subscription/download-invoice.png",
        steps: [
          "Go to Payment History",
          "Select desired transaction",
          "This will show you the details of that transaction, including the amount paid, date of payment, payment method and the subscription plan it is associated with",
          "validate the transaction details to ensure it is the correct payment you want to download the invoice for, this is important for your record keeping and for any future reference regarding your subscription payments",
          "Click Download Invoice",
        ],
      },

      {
        title: "Plan Feature Details",
        short: "See features included in each plan.",
        image: "/features/subscription/plan-features.png",
        steps: [
          "Click on a specific plan",
          "It show up the detailed feature list of that plan, including the limits on products, orders, users, support and any additional benefits that come with that plan, this will help you to understand what you are getting with each subscription tier and make an informed decision when upgrading or renewing your plan",
          "View feature list (limits, analytics, support, etc.)",
          "Compare with current plan",
        ],
      },



    ],
  },
  "/dashboard/support": {
    title: "Support",
    features: [
      {
        title: "Customer Queries Management",
        short: "View and respond to customer questions instantly.",
        steps: [
          "Open Support page",
          "Stay on the Customer Queries tab",
          "Find the query under Open Tickets",
          "Read the customer message",
          "Click Reply",
        ],
      },
      {
        title: "Reply and Resolve a Query",
        short: "Answer a customer and mark the query as solved.",
        steps: [
          "Click Reply on a customer query",
          "Choose the ticket status: In Progress or Resolved",
          "Type your response in the Your Response box",
          "Click Submit Response",
          "The query moves to Closed Tickets when it is Resolved",
        ],
      },
      {
        title: "Raise Admin Support Ticket",
        short: "Contact admin team for technical or system issues.",
        steps: [
          "Go to Support page",
          "Open the Admin Support tab",
          "Select the issue type (Complaint, Query, Refund or Suggestion)",
          "Describe your problem in detail",
          "Click Submit Ticket",
        ],
      },
      {
        title: "Track Ticket Status",
        short: "Monitor progress of raised support tickets.",
        steps: [
          "Open Support page",
          "Open the Admin Support tab",
          "Find your ticket under Open Tickets or Closed Tickets",
          "Read the admin's response once it is given",
        ],
      },
      {
        title: "Priority Support for Subscription Users",
        short: "Premium plans get priority support.",
        steps: [
          "Subscribe to a plan that includes priority support",
          "Open the Support page",
          "The page shows 'Priority Support' for your plan",
          "Raise a ticket as usual",
        ],
      },
    ],
  },

  "/dashboard/orders": {
    title: "Orders Management",
    features: [
      {
        title: "Order Tabs & Status Filtering",
        short: "Filter orders based on status.",
        image: "/features/order/order-tabs.png",
        steps: [
          "Open Orders page",
          "Use status tabs: ALL, NEW, PAID, PAYMENT, VERIFIED, CONFIRMED, OUT FOR DELIVERY, COMPLETED, CANCELLED, REFUND",
          "Click any tab to filter orders",
          "View orders specific to that status",
          "This helps you to focus on orders that require your attention, for example, you can click on NEW tab to see all new orders that have been placed and need to be processed, or click on PAID tab to see all orders that have been paid and are waiting for verification, this way you can efficiently manage your order workflow and ensure timely processing of customer orders",
        ],
      },
      {
        title: "Monthly Order Usage",
        short: "Track monthly order volume and usage.",
        image: "/features/order/monthly-usage.png",
        steps: [
          "Go to Orders page",
          "View Monthly Orders Usage section at top",
          "Analyze total orders placed this month",
          "This section provides you with a quick overview of how many orders you have received in the current month, it helps you to track your order volume and compare it with previous months to identify trends and growth patterns in your business, you can use this information to plan your inventory, staffing and marketing strategies accordingly",
        ],
      },
      {
        title: "View Full Order Details",
        short: "Expand order to see full customer and product details.",
        image: "/features/order/order-expand.png",
        steps: [
          "Open Orders page",
          "Click on any Order ID",
          "This will expand the order to show complete details including customer information, product list, payment details and order timeline, this feature allows you to have a comprehensive view of each order and helps you to manage customer interactions and order processing more effectively",
          "View customer details, product list, payment info, and order timeline",
        ],
      },
      {
        title: "Direct WhatsApp Contact",
        short: "Contact customer directly via WhatsApp.",
        image: "/features/order/order-whatsapp.png",
        steps: [
          "Open any order",
          "Click WhatsApp icon near customer number",
          "This will open WhatsApp chat with customer's number pre-filled, allowing you to communicate directly with the customer for any queries, updates or issues related to their order, this direct communication can help you to provide better customer service and resolve any concerns quickly",
          "Chat directly with customer",
        ],
      },
      {
        title: "View UPI Payment Screenshot",
        short: "Check payment proof for UPI orders.",
        image: "/features/order/upi-proof.png",
        steps: [
          "Go to PAID tab",
          "Open UPI order",
          "Click 'View Payment Screenshot'",
          "Verify transaction proof",
        ],
      },
      {
        title: "Order Flow Management",
        short: "Move order through status stages.",
        image: "/features/order/order_flow.png",
        steps: [
          "Open order",
          "Click 'Mark as Verified' or next stage button",
          "Move order from NEW → VERIFIED → CONFIRMED → OUT FOR DELIVERY → COMPLETED",
        ],
      },

      {
        title: "Cancel Order with Reason",
        short: "Cancel order and notify customer with reason.",
        image: "/features/order/order-cancel.png",
        steps: [
          "Open order",
          "Click 'Cancel Order'",
          "Enter cancellation reason",
          "Send cancellation message to customer",
          "Order moves to CANCELLED tab",
        ],
      },

    ],
  },


};

const FAQ = {
  "/owner/home": [
    {
      q: " why some fetures are not visible in my dashboard home?",
      a: "Dashboard Home features are based on your subscription plan. Some features may be hidden if they are not included in your current plan.",
    },
    {
      q: "How do I view my total sales?",
      a: "Open Dashboard Home → Check Sales Card at the top section for total sales overview.",
    },
    {
      q: "How do I check total revenue?",
      a: "Open Dashboard Home → View the Sales Card at the top section to see total revenue.",
    },
    {
      q: "How can I see today's sales?",
      a: "Check the Sales Card → It shows daily sales along with total sales.",
    },
    {
      q: "Where can I view total orders?",
      a: "Go to Dashboard Home → Order Cards section displays total and pending orders.",
    },
    {
      q: "How do I check pending orders?",
      a: "Open Order Cards → View the pending orders count.",
    },
    {
      q: "How can I analyze revenue trends?",
      a: "Scroll to the Revenue Graph → Select date range to analyze revenue performance.",
    },
    {
      q: "Can I filter revenue by week or month or year?",
      a: "Yes, use the  filter option available above the Revenue Graph.",
    },
    {
      q: "How do I track order trends?",
      a: "Go to Order Graph section → View daily or weekly order trends visually.",
    },
    {
      q: "What does Payment Mode Pie show?",
      a: "It displays the percentage distribution of payment methods such as Cash, UPI, Card, etc.",
    },
    {
      q: "How do I check my subscription plan?",
      a: "Find the Subscription Card on Dashboard Home → It shows your current plan details.",
    },
    {
      q: "How can I upgrade my subscription?",
      a: "Click on Manage Plan in Subscription Card → Choose new plan and confirm.",
    },
    {
      q: "Where do I see low stock products?",
      a: "Scroll to Stock Alerts section → It lists products with low quantity.",
    },
    {
      q: "How do I update stock from alerts?",
      a: "Click the product in Stock Alerts → Update stock from Inventory page.",
    },
    {
      q: "How can I view top-selling products?",
      a: "Check the Top Selling section → It shows best-performing products based on sales.",
    },
    {
      q: "Can I see recent orders from dashboard?",
      a: "Yes, scroll to Order View section → Click any order to preview details (read-only).",
    },
    {
      q: "Can I edit orders from dashboard?",
      a: "No, Order View on Dashboard is read-only. To modify orders, go to Orders page.",
    },
    {
      q: "Why is my revenue graph empty?",
      a: "If there are no sales for selected date range, the graph may appear empty.",
    },
    {
      q: "Why is my stock alert not showing?",
      a: "Stock Alerts appear only when product quantity falls below the minimum threshold.",
    },
    {
      q: "How often does dashboard data refresh?",
      a: "Dashboard data updates automatically based on real-time or latest saved transactions.",
    }
  ],

  "/dashboard/inventory": [
    {
      q: "How do I create a new product?",
      a: "Inventory → Click Add Product → Enter details → Select category → Save.",
    },
    {
      q: "How do I create a new category?",
      a: "Inventory → Click Category Creator → Enter category name → Save.",
    },
    {
      q: "How can I assign category to product?",
      a: "While creating or editing product, select category from dropdown.",
    },
    {
      q: "How do I upload multiple images for product?",
      a: "Click Upload Images while adding product → Select multiple files → Save.",
    },
    {
      q: "How do I enable COD or UPI for a product?",
      a: "Edit product → Choose COD, UPI or both → Save.",
    },
    {
      q: "Can I allow only COD for a product?",
      a: "Yes, while editing product select only COD option.",
    },
    {
      q: "How do I update stock quantity?",
      a: "Inventory → Select product → Click Edit → Change stock → Update.",
    },
    {
      q: "How do I delete a product?",
      a: "Click Delete button next to product → Confirm deletion.",
    },
    {
      q: "How do I check out of stock products?",
      a: "Inventory Dashboard shows Out of Stock Alert count at top.",
    },
    {
      q: "How does Category-wise Stock Graph work?",
      a: "It displays available stock distribution grouped by category.",
    },
    {
      q: "What is Sales vs Stock Graph?",
      a: "It compares how much product is sold versus remaining stock.",
    },
    {
      q: "How do I create a Diwali or Pongal offer?",
      a: "Go to Offer Creator → Create new festival offer → Apply to products.",
    },
    {
      q: "Can I apply offer to only one product?",
      a: "Yes, edit product → Enable product-specific offer → Set discount.",
    },
    {
      q: "Why is my product not visible in store?",
      a: "Check if product is active and has stock available.",
    },
    {
      q: "Why is stock alert not showing?",
      a: "Stock alert appears only when quantity reaches low threshold.",
    },
  ],

  "/dashboard/orders": [
    {
      q: "How do I view all orders?",
      a: "Go to Orders page → Click ALL tab to view every order.",
    },
    {
      q: "How do I filter orders by status?",
      a: "Use status tabs like NEW, PAID, VERIFIED, CONFIRMED, OUT FOR DELIVERY, COMPLETED, CANCELLED, REFUND.",
    },
    {
      q: "How do I check monthly order usage?",
      a: "Monthly usage summary is displayed at the top of Orders page.",
    },
    {
      q: "How do I view full order details?",
      a: "Click any Order ID to expand and view full details.",
    },
    {
      q: "How can I contact customer directly?",
      a: "Open order → Click WhatsApp icon next to customer number.",
    },
    {
      q: "How do I verify UPI payment?",
      a: "Go to PAID tab → Open UPI order → Click View Payment Screenshot.",
    },
    {
      q: "How do I move order to next status?",
      a: "Open order → Click the next stage button like Verify, Confirm or Out for Delivery.",
    },
    {
      q: "How do I mark an order as completed?",
      a: "Open order in OUT FOR DELIVERY tab → Click Mark as Completed.",
    },
    {
      q: "How do I cancel an order?",
      a: "Open order → Click Cancel → Enter reason → Confirm cancellation.",
    },
    {
      q: "Can I send cancellation reason to customer?",
      a: "Yes, cancellation message is sent via WhatsApp or system notification.",
    },
    {
      q: "Where can I see refunded orders?",
      a: "Open REFUND tab to view all refunded orders.",
    },
    {
      q: "Why is order not moving to next tab?",
      a: "Order must be marked to next stage manually using status buttons.",
    },
    {
      q: "Can I edit order details?",
      a: "Order details are viewable. Editing depends on system permissions.",
    }
  ],

  "/dashboard/earnings": [
    {
      q: "How do I check total earnings?",
      a: "Open Earnings page → View Total Earnings card at the top.",
    },
    {
      q: "How can I see monthly earnings?",
      a: "Monthly earnings are displayed below Total Earnings section.",
    },
    {
      q: "How do I filter earnings by date?",
      a: "Use the date range filter available at the top of the page.",
    },
    {
      q: "How do I view total orders?",
      a: "Check the Total Orders summary on Earnings page.",
    },
    {
      q: "How does Revenue Overview graph work?",
      a: "It shows revenue trend based on selected date range.",
    },
    {
      q: "What is Live Order Status?",
      a: "It displays real-time status of ongoing orders.",
    },
    {
      q: "How do I check payment method breakdown?",
      a: "View Payment Mode Graph to see COD, UPI and other payment distribution.",
    },
    {
      q: "How do I find top selling products?",
      a: "Scroll to Top Selling Products graph section.",
    },
    {
      q: "How can I contact customer via WhatsApp?",
      a: "In Orders List → Click WhatsApp icon next to customer number.",
    },
    {
      q: "How do I view full order details?",
      a: "Click Order ID in Orders List → View complete order breakdown.",
    },
    {
      q: "How do I export earnings report?",
      a: "Click Export → Select PDF or Excel → Download file.",
    },
    {
      q: "Why is my revenue graph empty?",
      a: "If there are no orders for selected date range, graph may appear empty.",
    },
    {
      q: "Why is order status not updating?",
      a: "Order status updates when system receives latest order activity.",
    },
    {
      q: "Can I edit orders from Earnings page?",
      a: "Earnings page allows viewing orders. To modify orders, use Orders page.",
    }
  ],

  "/dashboard/subscription": [
    {
      q: "How do I check my current subscription plan?",
      a: "Go to Subscription page → View Subscription Overview section.",
    },
    {
      q: "How do I check my subscription expiry date?",
      a: "Subscription page → Check Due Date section.",
    },
    {
      q: "How to upgrade my plan?",
      a: "Subscription → Plans section → Select new plan → Complete payment.",
    },
    {
      q: "How to downgrade my plan?",
      a: "Go to Plans section → Select lower plan → Confirm change.",
    },
    {
      q: "How do I download subscription invoice?",
      a: "Subscription → Payment History → Select transaction → Download Invoice.",
    },
    {
      q: "Where can I see plan features?",
      a: "Go to Plans section → Click specific plan → View feature details.",
    },
    {
      q: "Can I change my subscription anytime?",
      a: "Yes, you can upgrade or downgrade anytime from Plans section.",
    },
    {
      q: "How do I check payment history?",
      a: "Subscription → Scroll to Payment History section.",
    },
    {
      q: "What payment methods are supported?",
      a: "Supported payment methods are shown during checkout (UPI, Card, etc.).",
    },
    {
      q: "Why is my subscription inactive?",
      a: "Subscription may become inactive if payment fails or plan expires.",
    },
    {
      q: "What happens if I don’t renew?",
      a: "Your account features may be limited after subscription expiry.",
    },
    {
      q: "Will I receive renewal reminders?",
      a: "Yes, reminder notifications are sent before due date.",
    },
    {
      q: "How do I update payment method?",
      a: "Go to Subscription → Payment Details → Update method (if enabled).",
    }
  ],

  "/dashboard/settings": [
    {
      q: "How do I change my password?",
      a: "Settings → Security → Change Password → Enter new password → Update.",
    },
    {
      q: "How do I update my account details?",
      a: "Settings → Account Details → Edit information → Save Changes.",
    },
    {
      q: "How do I change my shop name?",
      a: "Settings → Shop Details → Edit shop name → Save.",
    },
    {
      q: "How do I update shop categories?",
      a: "Settings → Shop Details → Select or change categories → Save.",
    },
    {
      q: "How do I make my shop inactive?",
      a: "Settings → Toggle Shop Status to Inactive.",
    },
    {
      q: "What happens if I set shop to inactive?",
      a: "Customers will not be able to view or place orders until reactivated.",
    },
    {
      q: "How do I update my shop logo?",
      a: "Settings → Branding → Upload new logo → Save Changes.",
    },
    {
      q: "How do I add Instagram account to my shop?",
      a: "Settings → Branding → Enter Instagram link → Save.",
    },
    {
      q: "How do I edit shop bio?",
      a: "Settings → Branding → Edit bio → Save.",
    },
    {
      q: "How do I update shop policies?",
      a: "Settings → Policies → Edit return/refund/privacy policy → Save.",
    },
    {
      q: "How do I delete my account?",
      a: "Settings → Delete Account → Confirm deletion.",
    },
    {
      q: "Will deleting account remove all data?",
      a: "Yes, deleting account permanently removes shop data, products and orders.",
    },
    {
      q: "Can I recover my account after deletion?",
      a: "No, account deletion is permanent and cannot be undone.",
    }
  ],

  "/dashboard/support": [
    {
      q: "How do I respond to customer queries?",
      a: "Support → Customer Queries → Click Reply on the query → Type your response → Submit Response.",
    },
    {
      q: "How do I close a customer query?",
      a: "Click Reply on the query → set the status to Resolved → Type your response → Submit Response. The query moves to Closed Tickets.",
    },
    {
      q: "How to raise a support ticket to admin?",
      a: "Support → Admin Support tab → Select the issue type → Describe the issue → Submit Ticket.",
    },
    {
      q: "How can I track my support ticket status?",
      a: "Support → Admin Support tab → Look under Open Tickets or Closed Tickets.",
    },
    {
      q: "What does ticket status mean?",
      a: "In Progress means the ticket is being worked on, Resolved means the issue is completed.",
    },
    {
      q: "Do subscription users get priority support?",
      a: "Plans that include priority support show 'Priority Support' on the Support page; other plans show 'Standard Support'.",
    },
    {
      q: "Why is my ticket not resolved yet?",
      a: "Tickets are handled based on priority and issue complexity.",
    },
  ],
  
  "/": [
    // Browsing & Searching
    {
      q: "How do I browse products?",
      a: "Use the category menu or search bar to explore products. Click on a product to view details."
    },
    {
      q: "How do I search for a specific product?",
      a: "Type the product name or keyword in the search bar at the top of the page and press Enter."
    },
    {
      q: "How do I filter products?",
      a: "Use filters like price, category, and ratings on the product listing page to narrow down your search."
    },
    {
      q: "How can I check if a product supports COD or UPI?",
      a: "Select the product you want, then look for COD or UPI symbols under the price and description section."
    },

    // Cart & Checkout
    {
      q: "How do I add products to the cart?",
      a: "Open the product page → Click 'Add to Cart' → Product will be added to your cart."
    },
    {
      q: "How do I update product quantities in my cart?",
      a: "Open your cart → Use the plus/minus buttons next to each product → Click 'Update Cart'."
    },
    {
      q: "Why is the COD option not available for some products?",
      a: "Some products do not support Cash on Delivery due to shop policies or restrictions. Check the product details for available payment options."
    },
    {
      q: "I added multiple products to the cart, but COD is unavailable. Why?",
      a: "If even one product in your cart does not support COD, the COD option will not appear at checkout. Remove any non-COD product if you want to pay with COD."
    },
    {
      q: "How do I place an order?",
      a: "Open your cart → Click 'Checkout' → Enter shipping details → Choose payment method → Click 'Place Order'."
    },
    {
      q: "How do I know if my order was successful?",
      a: "After placing your order, a confirmation message will appear, and you'll receive an email with your order details."
    },

    // Payment Issues
    {
      q: "I placed an order via UPI but haven't uploaded the payment screenshot. What should I do?",
      a: "Go to 'My Orders' → Select the order → Click 'Upload Payment Screenshot' → Follow instructions to upload your proof of payment."
    },

    // Order Tracking
    {
      q: "How can I track my order?",
      a: "Go to 'My Orders' → Select your order → Click 'Track Order' → Enter your email and order ID to view live status updates."
    },
    {
      q: "How do I check the status of my order?",
      a: "Open 'My Orders' → Select your order → View current status and updates."
    },
    {
      q: "Where can I see my order ID and details?",
      a: "Check your email for the order confirmation or view the order confirmation page after placing your order."
    },

    // Cancellations
    {
      q: "Can I cancel an order?",
      a: "Open 'My Orders' → Select your order → Click 'Cancel Order' (if allowed by shop policy)."
    },
    {
      q: "I placed an order by mistake. How do I cancel it?",
      a: "Open 'My Orders' → Select your order → Click 'Cancel Order' (if allowed by shop policy)."
    },

    // Returns & Refunds
    {
      q: "How do I request a return or refund?",
      a: "Open 'Support Ticket' → Select 'Return/Refund Request' → Provide order details and reason → Submit request. The shop will review and respond accordingly."
    },

    // Customer Support
    {
      q: "How do I contact the shop for order-related queries?",
      a: "Open 'Support Ticket' → Select 'Order Inquiry' → Describe your issue → Submit ticket. The shop will respond through the support system."
    }
  ]
};



const HelpAssistant = () => {
  const location = useLocation();
  const [mode, setMode] = useState("closed");
  const [currentFeature, setCurrentFeature] = useState(null);
  const [animate, setAnimate] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState(null);
  const [popupImage, setPopupImage] = useState(null);


  // First time auto open tour
  // useEffect(() => {
  //   const tourDone = localStorage.getItem("tourDone");
  //   if (!tourDone) {
  //     setMode("tour");
  //   }
  // }, []);

  // Detect current page feature
  useEffect(() => {
    const path = location.pathname;
    setCurrentFeature(FEATURES[path] || null);
  }, [location.pathname]);

  // Smooth animation trigger
  useEffect(() => {
    if (mode !== "closed") {
      setTimeout(() => setAnimate(true), 10);
    } else {
      setAnimate(false);
    }
  }, [mode]);

  const finishTour = () => {
    localStorage.setItem("tourDone", "true");
    setMode("menu");
  };

  const restartTour = () => {
    localStorage.removeItem("tourDone");
    setMode("tour");
  };

  const closePanel = () => {
    setAnimate(false);
    setTimeout(() => setMode("closed"), 200);
  };
  const currentFAQ = FAQ[location.pathname] || [];


  return (
    <>
      {/* Floating Button */}
      {mode === "closed" && (
        <div className="fixed bottom-[14px] right-3 md:bottom-6 md:right-12 z-50">
          <button
            onClick={() => setMode("menu")}
            className="bg-gradient-to-r from-blue-300 to-blue-600 
               text-white 
               p-3 md:p-4 
               rounded-full 
               shadow-2xl 
               hover:scale-105 
               transition-all duration-300"
          >
            <MessageCircleQuestionMarkIcon className="w-5 h-5 md:w-6 md:h-6" />
          </button>
        </div>
      )}

      {/* Overlay */}
      {mode !== "closed" && (
        <div
          onClick={closePanel}
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40"
        />
      )}

      {/* Panel */}
      {mode !== "closed" && (
        <div
          className={`
    fixed z-50 flex flex-col
    bg-white/95 backdrop-blur-xl shadow-2xl
    transition-all duration-300

    /* MOBILE HEIGHT CONTROL */
    inset-x-0 bottom-0 w-full 
    ${mode === "faq" || mode === "feature" ? "h-[75vh]" : "h-[30vh]"} 
    rounded-t-3xl

    /* DESKTOP */
    md:bottom-6 md:right-6 md:inset-auto 
    md:w-96 md:max-h-[80vh] 
    md:h-auto
    md:rounded-2xl

    ${animate
              ? "translate-y-0 opacity-100"
              : "translate-y-full md:translate-y-10 opacity-0"
            }
  `}
        >

          {/* HEADER */}
          <div className="flex justify-between items-center p-6 pb-3 border-b">
            <h3 className="font-semibold text-lg">Support Assistant</h3>
            <button onClick={closePanel}>
              <XOctagonIcon className="w-5 h-5 text-gray-400 hover:text-red-500" />
            </button>
          </div>

          {/* SCROLLABLE CONTENT */}
          <div className="flex-1 overflow-y-auto p-6 pt-4">
            {/* MENU MODE */}
            {mode === "menu" && (
              <div className="space-y-3">
                <p className="text-sm text-gray-500">
                  You're on <span className="font-semibold">{location.pathname}</span>
                </p>

                {currentFeature && (
                  <button
                    onClick={() => setMode("feature")}
                    className="w-full bg-gray-100 hover:bg-gray-200 py-2 rounded-xl transition"
                  >
                    About This Page
                  </button>
                )}

                <button
                  onClick={() => setMode("faq")}
                  className="w-full bg-gray-100 hover:bg-gray-200 py-2 rounded-xl transition"
                >
                  FAQs
                </button>


              </div>
            )}

            {/* FEATURE MODE */}
            {mode === "feature" && currentFeature && (
              <>
                {!selectedFeature ? (
                  <>
                    <h4 className="font-semibold text-lg mb-4">
                      {currentFeature.title} Features
                    </h4>

                    <div className="space-y-4">
                      {currentFeature.features.map((feature, i) => (
                        <div
                          key={i}
                          onClick={() => setSelectedFeature(feature)}
                          className="bg-gray-100 p-3 rounded-xl cursor-pointer hover:shadow-md transition"
                        >
                          {feature.image && (
                            <img
                              src={feature.image}
                              alt={feature.title}
                              className="w-full h-38 object-cover rounded-lg mb-2"
                            />
                          )}
                          <h5 className="font-semibold text-sm">
                            {feature.title}
                          </h5>
                          <p className="text-gray-600 text-xs mt-1">
                            {feature.short}
                          </p>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => setMode("menu")}
                      className="mt-5 w-full bg-gray-200 py-2 rounded-xl hover:bg-gray-300 transition"
                    >
                      ⬅ Back
                    </button>
                  </>
                ) : (
                  <>
                    {/* FULL VIEW */}
                    <h4 className="font-semibold  text-lg mb-3">
                      {selectedFeature.title}
                    </h4>

                    {selectedFeature.image && (
                      <img
                        src={selectedFeature.image}
                        alt={selectedFeature.title}
                        className="w-full h-70 object-cover rounded-lg mb-3 cursor-pointer"
                        onClick={() => setPopupImage(selectedFeature.image)}
                      />
                    )}


                    <div className="space-y-2 text-sm text-gray-700">
                      {selectedFeature.steps.map((step, index) => (
                        <div
                          key={index}
                          className="flex items-start bg-gray-100 p-2 rounded-lg"
                        >
                          <span className="font-semibold mr-2">
                            Step {index + 1}:
                          </span>
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => setSelectedFeature(null)}
                      className="mt-5 w-full bg-gray-200 py-2 rounded-xl hover:bg-gray-300 transition"
                    >
                      ⬅ Back to Features
                    </button>
                  </>
                )}
              </>
            )}


            {/* FAQ MODE */}
            {mode === "faq" && (
              <>
                <h4 className="font-semibold mb-3">
                  {currentFeature?.title || "Page"} FAQs
                </h4>

                {currentFAQ.length > 0 ? (
                  <div className="space-y-4 text-sm">
                    {currentFAQ.map((item, i) => (
                      <div key={i} className="bg-gray-100 p-3 rounded-xl">
                        <p className="font-medium">{item.q}</p>
                        <p className="text-gray-600 mt-1">{item.a}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">
                    No FAQs available for this page.
                  </p>
                )}

                <button
                  onClick={() => setMode("menu")}
                  className="mt-5 w-full bg-gray-200 py-2 rounded-xl hover:bg-gray-300 transition"
                >
                  ⬅ Back
                </button>
              </>
            )}
          </div>



        </div>
      )}
      {popupImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50"
          onClick={() => setPopupImage(null)} // close on background click
        >
          <img
            src={popupImage}
            alt="Full view"
            className="max-h-[90%] max-w-[90%] object-contain rounded-lg shadow-lg"
          />
        </div>
      )}
    </>
  );
};

export default HelpAssistant;
