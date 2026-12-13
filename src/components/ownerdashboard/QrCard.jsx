import { jsPDF } from "jspdf"
import { Download, Share2, ExternalLink, Link2, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState, useEffect } from "react"
import api from "@/lib/axios"
import useOwnerDashboardT from "../TranslateOwner/useOwnerDashboardT"

export default function QrCard() {
  const T = useOwnerDashboardT()
  const [showQr, setShowQr] = useState(false)
  const [shop, setShop] = useState(null)
  const [qrImage, setQrImage] = useState(null)
  // const shop = useContext(ShopContext)



  // Load shop info from storage
  useEffect(() => {
    const fetchShopData = async () => {
      const shopCode = localStorage.getItem("shopCode");
      const ownerName = localStorage.getItem("fullName");
      const ownerEmail = localStorage.getItem("email");

      if (!shopCode) return;

      try {
        const res = await api.get("/owner/shop");

        if (res.data?.length) {
          const s = res.data[0];

          setShop({
            name: res.data[0].shopName,
            code: res.data[0].publicCode,       // make sure this is consistent with your PDF
            publicUrl: `https://${res.data[0].publicCode.toLowerCase()}.qshopn.com`, // make sure this is consistent with your PDF
            ownerName: ownerName || "N/A",
            email: ownerEmail || "N/A",
            phone: res.data[0].whatsappNumber || "N/A",
            address: res.data[0].city || "N/A",
            category: res.data[0].category || "N/A",
              logo: res.data[0].shopLogoUrl || null,
          });

        }

        // QR Image
        const qrRes = await api.get(`/owner/shops/${shopCode}/qr`, {
          responseType: "blob",
        });
        setQrImage(URL.createObjectURL(qrRes.data));
      } catch (err) {
        console.error("Failed to fetch shop", err);
      }
    };

    fetchShopData();
  }, []);

  useEffect(() => {
    if (qrImage) {
      setShowQr(true)
    }
  }, [qrImage])

  useEffect(() => {
    if (!showQr) return

    const timer = setTimeout(() => {
      setShowQr(false)
    }, 60 * 1000) // 60 seconds

    return () => clearTimeout(timer)
  }, [showQr])





const handleShare = async () => {
  await navigator.share({
    title: shop.name,
    text: `Visit ${shop.name} on Qshopn`,
    url: shop.publicUrl
  })
}

  //  const handleShare = async () => {
  //   try {
  //     const response = await fetch(shop.logo)
  //     const blob = await response.blob()

  //     const file = new File([blob], "shop-logo.png", { type: blob.type })

  //     if (navigator.share && navigator.canShare({ files: [file] })) {
  //       await navigator.share({
  //         title: shop.name,
  //         text: `Visit ${shop.name} on Qshopn!\n${shop.publicUrl}`,
  //         url: shop.publicUrl,
  //         files: [file],
  //       })
  //     } else {
  //       // fallback
  //       await navigator.share({
  //         title: shop.name,
  //         text: `Visit ${shop.name} on Qshopn!\n${shop.publicUrl}`,
  //         url: shop.publicUrl,
  //       })
  //     }
  //   } catch (err) {
  //     console.error("Share failed:", err)
  //   }
  // }

  const handleDownloadPdf = async () => {
    if (!qrImage || !shop) return;

    const doc = new jsPDF("portrait", "pt", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    /* ---------------- HEADER ---------------- */
    doc.setFillColor("#111827");
    doc.rect(0, 0, pageWidth, 90, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(28);
    doc.setTextColor("#ffffff");
    doc.text(shop.name, pageWidth / 2, 55, { align: "center" });

    /* ---------------- SHOP INFO CARD ---------------- */
    const cardX = 60;
    const cardY = 120;
    const cardW = pageWidth - 120;
    const cardH = 180;

    doc.setFillColor("#f9fafb");
    doc.roundedRect(cardX, cardY, cardW, cardH, 12, 12, "F");

    doc.setFontSize(14);
    doc.setTextColor("#111827");

    const info = [
      ["Owner", shop.ownerName],
      ["Email", shop.email],
      ["Phone", shop.phone],
      ["Address", shop.address],
      ["Category", shop.category],
    ];

    let textY = cardY + 40;
    info.forEach(([label, value]) => {
      doc.setFont("helvetica", "bold");
      doc.text(`${label}:`, cardX + 30, textY);
      doc.setFont("helvetica", "normal");
      doc.text(value || "-", cardX + 150, textY);
      textY += 24;
    });

    /* ---------------- PUBLIC URL ---------------- */
    doc.setFont("helvetica", "bold");
    doc.setTextColor("#2563eb");
    doc.textWithLink(
      shop.publicUrl,
      pageWidth / 2,
      cardY + cardH + 30,
      { align: "center", url: shop.publicUrl }
    );

    /* ---------------- QR CODE SECTION ---------------- */
    const img = new Image();
    img.src = qrImage;

    img.onload = () => {
      const qrSize = 200;
      const qrX = (pageWidth - qrSize) / 2;
      const qrY = cardY + cardH + 60;

      // QR Border
      doc.setDrawColor("#d1d5db");
      doc.roundedRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20, 16, 16);

      doc.addImage(img, "PNG", qrX, qrY, qrSize, qrSize);

      /* ---------------- FOOTER ---------------- */
      doc.setFontSize(10);
      doc.setTextColor("#6b7280");
      doc.text(
        `Powered by Qshopn © ${new Date().getFullYear()}`,
        pageWidth / 2,
        pageHeight - 40,
        { align: "center" }
      );

      doc.save(`${shop.name}-Qshopn.pdf`);
    };
  };

  const downloadQr = () => {
    if (!qrImage) return
    const link = document.createElement("a")
    link.href = qrImage
    link.download = `${shop.name}-QR.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // useEffect(() => {
  //   if (!showQr) return
  //   const timer = setTimeout(() => setShowQr(false), 5 * 60 * 1000)
  //   return () => clearTimeout(timer)
  // }, [showQr])

  return (
    <div className="qs-shop relative rounded-3xl bg-gradient-to-br from-white via-gray-50 to-white  shadow-xl border  p-6 transition-transform duration-300 ">

      {/* Header */}
      <div className="qs-shop-head mb-5 flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-gray-900">
            {T.publicShopTitle}
          </h3>
          <p className="text-sm text-gray-500">
            {T.publicShopDesc}
          </p>
        </div>
        <span className="qs-shop-code inline-flex items-center rounded-full bg-gradient-to-r from-blue-100 via-indigo-100 to-purple-100 px-3 py-1 text-sm font-semibold text-primary">
          {shop?.code}
        </span>
      </div>

      {/* QR CODE */}
      <div className="qs-qr-box relative flex h-60 w-full items-center justify-center rounded-2xl border border-gray-200 bg-gradient-to-br from-gray-50 via-white to-gray-50 shadow-inner">
        {!showQr ? (
          <Button
            variant="outline"
            onClick={() => setShowQr(true)}
            className="flex items-center gap-2"
            disabled={!qrImage}
          >
            {qrImage ? T.showQr : T.loadingQr}
          </Button>
        ) : (
          <div className="flex flex-col items-center gap-3">
            {qrImage && (
              <img
                src={qrImage}
                alt="Shop QR"
                className="h-44 w-44 rounded-xl border p-2 bg-white shadow-lg"
              />
            )}
            <p className="flex items-center gap-1 text-xs text-gray-400 italic">
              <Clock size={14} />
              {T.qrAutoHide}
            </p>
          </div>
        )}
      </div>

      {/* Shop URL */}
      <div className="qs-link no-lift mt-5 flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 shadow-sm">
        <p className="text-xs text-gray-500 uppercase tracking-wide">
          <Link2 size={16} />
          {T.publicShopLink}
        </p>
        <a
          href={shop?.publicUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 break-all text-sm font-medium text-primary hover:text-primary/90 hover:underline transition-colors"
        >
          {shop?.publicUrl}
          <ExternalLink size={14} />
        </a>
      </div>

      {/* ACTIONS */}
      <div className="mt-6 flex flex-col md:flex-row gap-4">
        <Button
          variant="outline"
          className="qs-share flex-1 flex items-center justify-center gap-2 hover:bg-gray-50 transition"
          onClick={handleShare}
        >
          <Share2 size={16} />
          {T.share}
        </Button>

        <Button
          className="qs-download flex-1 flex items-center justify-center gap-2 hover:shadow-lg transition"
          onClick={handleDownloadPdf}
          disabled={!qrImage}
        >
          <Download size={16} />
          {T.downloadPdf}
        </Button>
      </div>
    </div>



  )
}
