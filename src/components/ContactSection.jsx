import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import WhatsAppQuery from "./WhatsAppQuery"
import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"

export default function ContactSection() {
  // const faqs = [
  //   {
  //     q: "Do customers need to login to place orders?",
  //     a: "No. Customers can browse products and place orders without creating any account or installing an app.",
  //   },
  //   {
  //     q: "Is WhatsApp mandatory to use Qshopn?",
  //     a: "No. WhatsApp is optional and available only in selected plans. Orders can work fully without WhatsApp.",
  //   },
  //   {
  //     q: "Can I control UPI & COD per product?",
  //     a: "Yes. Per-product payment control is available from Starter plan and above.",
  //   },
  //   {
  //     q: "How fast can my shop go live?",
  //     a: "Most shops go live within 10 minutes after setup and verification.",
  //   },
  // ]
  const logos = [
    "/logos/kirana.png",
    "/logos/mobile.png",
    "/logos/clothing.png",
    "/logos/electronics.png",
    "/logos/home.png",
    "/logos/local.png",
  ]
  const { t } = useTranslation()
  const faqs = t("faq.questions", { returnObjects: true })

  return (
    <section id="contact" className="w-full bg-white">
      <div className="mx-auto max-w-7xl px-4 py-24">

        {/* ================= FAQ ================= */}
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold text-gray-900 md:text-4xl">
            {t("faq.title")}
          </h2>
          <p className="mt-4 text-gray-600">
            {t("faq.subtitle")}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          {faqs.map((item, i) => (
            <FaqItem key={i} q={item.q} a={item.a} />
          ))}
        </div>

        {/* ================= CTA ================= */}
        <div className="mt-24 rounded-3xl bg-gray-900 px-6 py-16 text-center text-white">
          <h3 className="text-3xl font-bold">
            {t("contact.ctaTitle")}
          </h3>
          <p className="mx-auto mt-4 max-w-xl text-gray-300">
            {t("contact.ctaDesc")}
          </p>

          <div className="mt-8 flex justify-center">
            <Link to="/register">
              <Button size="lg" className="bg-white text-gray-900 hover:bg-gray-100">
                {t("contact.startShop")}
              </Button>
            </Link>
          </div>
        </div>

        {/* ================= CLIENT STRIP ================= */}
        {/* <div className="mt-24">
          <p className="mb-6 text-center text-sm font-medium text-gray-500">
            {t("contact.businessLine")}
          </p>

          <div className="relative overflow-hidden">
            <div className="flex w-max animate-marquee gap-10">

              
              {logos.map((logo, i) => (
                <div
                  key={i}
                  className="flex h-14 w-36 items-center justify-center rounded-xl border bg-white shadow-sm"
                >
                  <img
                    src={logo}
                    alt="shop activate"
                    className="h-8 object-contain opacity-80"
                  />
                  
                </div>
              ))}

             
               {logos.map((logo, i) => (
                <div
                  key={`dup-${i}`}
                  className="flex h-14 w-36 items-center justify-center rounded-xl border bg-white shadow-sm"
                >
                  <img
                    src={logo}
                    alt="shop activate"
                    className="h-8 object-contain opacity-80"
                  />
                </div>
              ))}

            </div>
          </div>
        </div> */}

        

        {/* ================= QUICK QUERY ================= */}
        <WhatsAppQuery />

      </div>
    </section>
  )
}

/* ================= FAQ ITEM ================= */

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false)

  return (
    <div
      className="rounded-xl border bg-white p-5 cursor-pointer"
      onClick={() => setOpen(!open)}
    >
      <div className="flex items-center justify-between">
        <p className="font-medium text-gray-900">{q}</p>
        <ChevronDown
          className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""
            }`}
        />
      </div>

      {open && (
        <p className="mt-3 text-sm text-gray-600">
          {a}
        </p>
      )}
    </div>
  )
}
