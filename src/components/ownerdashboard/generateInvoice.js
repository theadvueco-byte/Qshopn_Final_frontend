import jsPDF from "jspdf";
export const generateInvoicePDF = ({ shop, plan, invoice }) => {
  if (!shop || !plan || !invoice) return alert("Invoice data not ready");

  const doc = new jsPDF("portrait", "pt", "a4");
  const margin = 40;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  let cursorY = 40;

  /* ---------- HELPERS ---------- */

  const drawFooter = () => {
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text(
      `Powered by Qshopn © ${new Date().getFullYear()}`,
      pageWidth / 2,
      pageHeight - 25,
      { align: "center" }
    );
  };

  const drawHeader = () => {
    doc.setFillColor(17, 24, 39); // Dark premium header
    doc.rect(0, 0, pageWidth, 90, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(24);
    doc.setTextColor(255);
    doc.text("Subscription Invoice", pageWidth / 2, 45, { align: "center" });

    doc.setFontSize(11);
    doc.setTextColor(200);
    doc.text(
      `Invoice Date: ${new Date(invoice.date).toLocaleDateString()}`,
      pageWidth / 2,
      68,
      { align: "center" }
    );

    cursorY = 120;
  };

  const drawSectionCard = (title) => {
    doc.setFillColor(245, 247, 250);
    doc.roundedRect(margin - 10, cursorY - 10, pageWidth - margin * 2 + 20, 24, 6, 6, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(33);
    doc.text(title, margin, cursorY + 6);

    cursorY += 30;
  };

  const drawKeyValue = (label, value) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(80);
    doc.text(label, margin, cursorY);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(20);
    doc.text(String(value), margin + 150, cursorY);

    cursorY += 18;
  };

  const drawDivider = () => {
    doc.setDrawColor(220);
    doc.line(margin, cursorY, pageWidth - margin, cursorY);
    cursorY += 20;
  };

  /* ---------- START ---------- */

  drawHeader();

  // BILLED TO
  drawSectionCard("Billed To");
  drawKeyValue("Shop Name", shop[0].shopName);
  drawKeyValue("Shop Code", shop[0].publicCode);
  drawKeyValue(
    "Address",
    `${shop[0].area}, ${shop[0].city} - ${shop[0].pincode}`
  );
  drawKeyValue("Phone", shop[0].whatsappNumber);

  drawDivider();

  // PLAN DETAILS
  drawSectionCard("Subscription Plan");
  drawKeyValue("Plan", plan.name);
  drawKeyValue("Status", plan.status);
  drawKeyValue("Start Date", plan.startDate);
  drawKeyValue("Expiry Date", plan.expiryDate);
  drawKeyValue("Billing Cycle", plan.billingCycle);

  drawDivider();

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };


  // PAYMENT DETAILS
  drawSectionCard("Payment Details");
  drawKeyValue("Invoice No", invoice.invoice);
  drawKeyValue(
    "Date & Time of Payment",
    formatDateTime(invoice.date)
  );
  drawKeyValue("Payment Method", invoice.payment);
  drawKeyValue("Payment Status", invoice.status);

  cursorY += 10;

  // POSITION AMOUNT JUST ABOVE FOOTER
  const amountBoxY = pageHeight - 120;

  // AMOUNT HIGHLIGHT
  doc.setFillColor(17, 24, 39);
  doc.roundedRect(
    margin,
    amountBoxY,
    pageWidth - margin * 2,
    50,
    8,
    8,
    "F"
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255);
  doc.text("Total Amount Paid", margin + 20, amountBoxY + 32);

  doc.setFontSize(18);
  doc.text(
    `INR ${invoice.amount.toFixed(2)}`,
    pageWidth - margin - 20,
    amountBoxY + 34,
    { align: "right" }
  );


  drawFooter();

  // SAVE PDF
  doc.save(`Invoice-${invoice.invoice}.pdf`);
};


