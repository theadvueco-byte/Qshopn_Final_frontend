import { jsPDF } from "jspdf"

export function exportOrdersPDF({
  orders = [],
  fromDate,
  toDate,
  stripCountryCode,
}) {
  if (!orders.length) return

  const OwnerName = localStorage.getItem("fullName") || "Owner"
  const shopCode = localStorage.getItem("shopCode") || "SHOP"

  const doc = new jsPDF("portrait", "pt", "a4")

  const marginX = 40
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  let cursorY = 40

  const headers = [
    "Order ID",
    "Date",
    "Time",
    "Customer",
    "Phone",
    "Payment",
    "Amount",
    "Status",
  ]

  const colWidths = [60, 65, 55, 90, 85, 65, 60, 70]

  /* ---------------- Status Map ---------------- */
  const STATUS_MAP = {
    NEW: { code: "NE", color: [55, 65, 81] },
    PAID: { code: "PAD", color: [29, 78, 216] },
    PAYMENT_VERIFIED: { code: "PV", color: [161, 98, 7] },
    CONFIRMED: { code: "CND", color: [14, 116, 144] },
    OUT_FOR_DELIVERY: { code: "OD", color: [194, 65, 12] },
    COMPLETED: { code: "COM", color: [21, 128, 61] },
    CANCELLED: { code: "CAN", color: [185, 28, 28] },
    REFUND: { code: "REF", color: [126, 34, 206] },
  }

  /* ---------------- Footer ---------------- */
  const drawFooter = (pageNum, totalPages) => {
    doc.setFontSize(9)
    doc.setTextColor(150)
    doc.text(
      `Powered by Qshopn • ${new Date().getFullYear()}`,
      pageWidth / 2,
      pageHeight - 25,
      { align: "center" }
    )
    doc.text(
      `Page ${pageNum} of ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 25,
      { align: "right" }
    )
  }

  /* ---------------- Header ---------------- */
  const drawHeader = () => {
    const OwnerName = localStorage.getItem("fullName") || "Owner"
    const shopCode = localStorage.getItem("shopCode") || "SHOP"

    // Background
    doc.setFillColor(17, 24, 39)
    doc.rect(0, 0, pageWidth, 90, "F")

    // Left side: Title
    doc.setFont("helvetica", "bold")
    doc.setFontSize(22)
    doc.setTextColor(255)
    doc.text("Orders Report", marginX, 45)

    doc.setFont("helvetica", "normal")
    doc.setFontSize(11)
    doc.setTextColor(209, 213, 219)
    doc.text(`Date Range: ${fromDate} – ${toDate}`, marginX, 65)

    // Right side: Owner + Shop Code
    doc.setFont("helvetica", "bold")
    doc.setFontSize(12)
    doc.setTextColor(209, 213, 219)

    const rightText = `${OwnerName} | ${shopCode}`
    doc.text(rightText, pageWidth - marginX, 45, { align: "right" })

    cursorY = 120
  }


  /* ---------------- Table Header ---------------- */
  const drawTableHeader = () => {
    doc.setFillColor(243, 244, 246)
    doc.roundedRect(
      marginX - 5,
      cursorY - 18,
      pageWidth - marginX * 2 + 10,
      28,
      6,
      6,
      "F"
    )

    doc.setFont("helvetica", "bold")
    doc.setFontSize(11)
    doc.setTextColor(55)

    let x = marginX
    headers.forEach((h, i) => {
      doc.text(h, x, cursorY)
      x += colWidths[i]
    })

    cursorY += 32
    doc.setFont("helvetica", "normal")
  }

  /* ---------------- Summary Section ---------------- */
  const drawSummary = () => {
    const totalOrders = orders.length
    const totalRevenue = orders.reduce((sum, o) => sum + o.amount, 0)
    const statusCounts = {}
    orders.forEach((o) => {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1
    })

    doc.setFont("helvetica", "bold")
    doc.setFontSize(12)
    doc.setTextColor(33)
    doc.text(`Summary`, marginX, cursorY)
    cursorY += 18

    // Table-style alignment for totals
    const labelX = marginX            // left column
    const valueX = pageWidth - marginX // right column

    doc.setFont("helvetica", "normal")
    doc.setFontSize(10.5)
    doc.setTextColor(33)

    // Total Orders row
    doc.text("Total Orders:", labelX, cursorY)
    doc.text(`${totalOrders}`, valueX, cursorY, { align: "right" })
    cursorY += 16

    // Total Revenue row
    doc.text("Total Revenue:", labelX, cursorY)
    doc.text(`INR ${totalRevenue}`, valueX, cursorY, { align: "right" })
    cursorY += 20


    // Full Status Summary with Colors
    doc.setFont("helvetica", "bold")
    doc.setFontSize(11)
    doc.text("Status Summary:", marginX, cursorY)
    cursorY += 18

    let statusX = marginX
    Object.keys(statusCounts).forEach((key) => {
      const count = statusCounts[key]
      const statusConfig = STATUS_MAP[key] || { color: [107, 114, 128] } // fallback gray

      doc.setTextColor(...statusConfig.color)
      doc.setFont("helvetica", "bold")
      const text = `${key.replace(/_/g, " ")}: ${count}`
      doc.text(text, statusX, cursorY)

      // Move X for next status, wrap if needed
      statusX += doc.getTextWidth(text) + 20
      if (statusX > pageWidth - marginX) {
        statusX = marginX
        cursorY += 18
      }
    })

    doc.setFont("helvetica", "normal")
    cursorY += 32

  }

  /* ---------------- Pagination Calculation ---------------- */
  const totalPages = Math.ceil(
    (orders.length * 28 + cursorY + 50) / pageHeight
  )

  let currentPage = 1

  /* ---------------- Start Drawing ---------------- */
  drawHeader()
  drawSummary()
  drawTableHeader()

  orders.forEach((o, index) => {
    // Zebra rows
    if (index % 2 === 0) {
      doc.setFillColor(249, 250, 251)
      doc.rect(marginX - 5, cursorY - 16, pageWidth - marginX * 2 + 10, 26, "F")
    }

    let x = marginX
    doc.setFontSize(10.5)
    doc.setTextColor(33)

    doc.text(`#${o.id}`, x, cursorY)
    x += colWidths[0]
    doc.text(o.date, x, cursorY)
    x += colWidths[1]
    doc.text(o.time, x, cursorY)
    x += colWidths[2]

    // Customer Name (capitalize first letters)
    const customerName = o.customer
      ? o.customer
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase())
      : ""
    doc.text(customerName, x, cursorY)
    x += colWidths[3]

    doc.text(stripCountryCode(o.waNumber), x, cursorY)
    x += colWidths[4]
    doc.text(o.payment, x + colWidths[5] / 2, cursorY, { align: "center" })
    x += colWidths[5]

    doc.text(`INR ${o.amount}`, x + colWidths[6] - 5, cursorY, { align: "right" })
    x += colWidths[6]

    // Status code + color
    const statusConfig = STATUS_MAP[o.status] || {
      code: o.status?.slice(0, 2) || "--",
      color: [107, 114, 128],
    }
    doc.setTextColor(...statusConfig.color)
    doc.setFont("helvetica", "bold")
    doc.text(statusConfig.code, x + colWidths[7] / 2, cursorY, { align: "center" })
    doc.setFont("helvetica", "normal")

    cursorY += 28

    // Page break
    if (cursorY > pageHeight - 60) {
      drawFooter(currentPage, totalPages)
      doc.addPage()
      currentPage += 1
      cursorY = 50
      drawTableHeader()
    }
  })

  drawFooter(currentPage, totalPages)
  doc.save("orders-report.pdf")
}
