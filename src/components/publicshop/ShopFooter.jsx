import { Download, Share2, ExternalLink, Instagram, MessageCircle,  Home, ClipboardList, Ticket, MessagesSquareIcon } from "lucide-react";
import { useShop } from "./ShopContext";
import { useEffect, useState } from "react";
import api from "@/lib/axios";
import { FaInstagram, FaShare, FaWhatsapp } from "react-icons/fa"

export default function Footer() {
  const { shop } = useShop();
  const [qrImage, setQrImage] = useState(null)
  const [features, setFeatures] = useState(null);
  const [loadingFeatures, setLoadingFeatures] = useState(true);

  const shopUrl = "https://" + shop.publicCode + ".qshopn.com";
  useEffect(() => {
    if (!shop?.publicCode) return;

    setLoadingFeatures(true);

    api
      .get(`/api/public/${shop.publicCode}/features`)
      .then(res => {
        setFeatures(res.data.features); // ✅ FIX
      })
      .catch(() => {
        setFeatures([]);
      })
      .finally(() => {
        setLoadingFeatures(false);
      });
  }, [shop?.publicCode]);


  const isFeature = (feature) =>
    Array.isArray(features) && features.includes(feature);

  useEffect(() => {
    if (!shop?.publicCode) return;

    const fetchShopData = async () => {
      try {
        const qrRes = await api.get(
          `/api/public/${shop.publicCode}/qr`,
          { responseType: "blob" }
        );
        setQrImage(URL.createObjectURL(qrRes.data));
      } catch (err) {
        console.error("Failed to fetch shop", err);
      }
    };

    fetchShopData();
  }, [shop?.publicCode]);



  return (
    <footer className="bg-gradient-to-b from-gray-950 to-black text-gray-100 pt-8 pb-8 px-6">
      <div
        className="
      max-w-7xl mx-auto
      grid grid-cols-1
      md:ml-5 md:pl-12
      md:grid-cols-2
      lg:mx-auto
      lg:grid-cols-3
      gap-6
      items-start
    "
      >
        {/* LEFT: Branding */}
        <div className="flex flex-col items-center md:items-start space-y-4 order-1">
          {isFeature("BRANDING_BASIC") ? (
            <div className="h-18 w-32 min-w-[48px] overflow-hidden rounded-xl bg-white shadow-sm border">              <img
                src={shop?.shopLogoUrl || "/placeholder-logo.png"}
                alt={shop?.shopName || "Shop Logo"}
                className="h-full w-full object-cover"
              />
            </div>
          ) : null}

          <p className="text-gray-400 text-sm max-w-xs text-center md:text-left leading-relaxed">
            Discover our products, get updates, and stay connected with us!
          </p>

          <div className="flex flex-col items-center md:items-start mt-3">
            <div className="rounded-2xl  shadow-xl ring-1 ">
              {/* <div className="">
                {qrImage ? (
                  <img src={qrImage} alt="Shop QR Code" className="h-32 w-32 md:h-40 md:w-40 rounded-xl" />
                ) : (
                  <div className="h-32 w-32 md:h-40 md:w-40 flex items-center justify-center bg-gray-100 rounded-xl">
                    <p className="text-gray-400">Loading QR...</p>
                  </div>
                )}
              </ div> */}
            </div>
            <p className="text-gray-400 mt-3 text-sm text-center md:text-left">
              Scan to visit our shop
            </p>
          </div>
        </div>

        {/* RIGHT: Actions */}
        <div className="flex flex-col items-center md:items-center md:pt-16 md:mt-6 space-y-4 order-2">
          <h3 className="text-lg font-semibold text-white tracking-wide">
            Share & Save
          </h3>

          {/* SHARE */}
          <div className="flex w-full sm:justify-center">
            <a
              href={shopUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="
        w-full sm:w-60
        flex items-center justify-center gap-2
        px-6 py-3
        transition-all duration-200
        active:scale-95
      "
            >
              <FaShare size={18} />
              <span className="font-medium">Share</span>
            </a>
          </div>

          {/* INSTAGRAM */}
          {isFeature("BRANDING_SOCIAL") ? <div className="flex w-full sm:justify-center">
            <a
              href={shop.instagramId}
              target="_blank"
              rel="noopener noreferrer"
              className="
       
        flex items-center justify-center gap-2
        px-6 py-3 rounded-xl
        
        active:scale-95
      "
            >
              <FaInstagram size={18} className="text-pink-500" />
            </a>
          </div>
            : null}

          {/* WHATSAPP */}
          {isFeature("BRANDING_SOCIAL") ? 
          <div className="flex w-full sm:justify-center">
            <a
              href={`https://wa.me/91${shop.whatsappNumber}?text=${encodeURIComponent(
                "Hi, I’m visiting your shop on AdvueShop and need some assistance."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="
        
        flex items-center justify-center gap-2
        px-6 py-3 rounded-xl
       
        transition-all duration-200
        active:scale-95
      "
            >
              <FaWhatsapp size={18} className="text-green-500" />
            </a>
            </div> : null}
        </div>
       


        {/* CENTER: Shop Details (Tablet goes FULL WIDTH below) */}
        <div
          className="
        flex flex-col rounded-2xl pt-6 shadow-xl gap-4
        order-3
        md:col-span-2
        lg:col-span-1
      "
        >
          <div className="mb-2">
            <p className="font-semibold text-xl">Shop Details</p>
            <p className="text-gray-400 text-sm">
              All the info your customers need
            </p>
          </div>

          <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
            <p className="text-gray-400 font-medium">Shop Name</p>
            <p className="text-orange-400 font-semibold tracking-wide flex items-center gap-2">
              {shop.shopName}
              <span className="
    px-2.5 py-0.5
    text-xs font-semibold
    rounded-full
    bg-grey-500/15
    text-grey-300
    ring-1 ring-grey-500/30
    whitespace-nowrap text-blue-400
  ">
                {shop.category}
              </span>
            </p>

            <p className="text-gray-400 font-medium">Shop Code</p>
            <p className="text-green-400 font-semibold tracking-wide">
              {shop.publicCode}
            </p>

            <p className="text-gray-400 font-medium">Bio</p>
            <p className="text-gray-300 italic">
              {shop.shortBio}
            </p>

            <p className="text-gray-400 font-medium">Owner</p>
            <p className="text-gray-200 font-medium">{shop.ownerName}</p>
            {isFeature("BRANDING_SOCIAL") ? 
            <>
                <p className="text-gray-400 font-medium">Contact Number</p>
                <a
                  href={`tel:${shop.whatsappNumber}`}
                  className="text-gray-200 underline decoration-dotted hover:text-green-400 transition"
                >
                  {shop.whatsappNumber}
                </a>
            </>
            
:null}

            <p className="text-gray-400 font-medium">Address</p>
            <p className="text-gray-300 leading-snug">
              {shop.fullAddress}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Links */}
      <div className="flex flex-wrap justify-center gap-4 pt-4 text-sm">
        <a
          href={`/`}
          className="
      flex items-center gap-2
      px-4 py-2 rounded-lg
      text-gray-400
      hover:text-white
      hover:bg-white/5
      transition
    "
        >
          <Home size={16} />
          <span>Home</span>
        </a>

        <a
          href={`/order-track`}
          className="
      flex items-center gap-2
      px-4 py-2 rounded-lg
      text-gray-400
      hover:text-white
      hover:bg-white/5
      transition
    "
        >
          <ClipboardList size={16} />
          <span>Orders</span>
        </a>

        <a
          href={`/support`}
          className="
      flex items-center gap-2
      px-4 py-2 rounded-lg
      text-gray-400
      hover:text-white
      hover:bg-white/5
      transition
    "
        >
          <MessageCircle size={16} />
          <span>Support</span>
        </a>

        <a
          href={`/support`}
          className="
      flex items-center gap-2
      px-4 py-2 rounded-lg
      text-gray-400
      hover:text-white
      hover:bg-white/5
      transition
    "
        >
          <Ticket size={16} />
          <span>Raise Tickets</span>
        </a>
      </div>


      {/* Bottom */}
      <div className="mt-8 text-center text-gray-500 text-xs">
        &copy; {new Date().getFullYear()} Your Shop. All rights reserved.
      </div>
    </footer>


  );
}
