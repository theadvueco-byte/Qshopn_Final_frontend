import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { useTranslation } from "react-i18next"

export default function Footer() {
  const [open, setOpen] = useState(false)
  const { t } = useTranslation()
  const companyLinks = t("footer.companyLinks", { returnObjects: true })
  const accountLinks = t("footer.accountLinks", { returnObjects: true })
  const legalLinks = t("footer.legalLinks", { returnObjects: true })
  // const companyLinks = [
  //   { name: "Getting Started", href: "#" },
  //   { name: "How it Works?", href: "#how-it-works" },
  //   { name: "Pricing", href: "#pricing" },
  //   { name: "Blogs", href: "#" },
  // ]

  // const accountLinks = [
  //   { name: "Login", href: "/login" },
  //   { name: "Register", href: "/register" },
  //   { name: "Contact Us", href: "#contact" },
  //   { name: "Customer Support", href: "#" },
  // ]

  // const legalLinks = [
    
  //   { name: "Terms and Conditions", href: "/terms" },
  //   { name: "Privacy Policy", href: "/privacy" },
  //   { name: "Refund Policy", href: "/refund" },
  // ]

  return (
    <footer className="bg-white text-gray-700 border-t">
      <div className="mx-auto max-w-7xl px-4 py-14">

        {/* Main wrapper */}
        <div className="md:flex md:justify-between md:gap-12">

          {/* LEFT — always visible */}
          <div className="flex flex-col justify-between md:max-w-sm">

            <div>
              <img
                src="/qshopn.png"
                alt="Qshopn Logo"
                className="h-16 w-auto"
              />

              <p className="mt-3 text-sm text-gray-600">
                {t("footer.description")}
              </p>
            </div>



            {/* Copyright */}
            <div className="mt-10 border-t pt-4 text-xs text-gray-500">
              {t("footer.copyright")}{" "}
              <span className="font-semibold text-gray-800">Qshopn</span>.
            </div>
          </div>
          {/* Mobile toggle button */}
          <button
            onClick={() => setOpen(!open)}
            className="mt-6 flex w-full items-center justify-between px-4 py-3 text-sm font-medium md:hidden"
          >
            {t("footer.explore")}
            <ChevronDown
              className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
            />
          </button>

          {/* RIGHT — links */}
          <div
            className={`
              mt-8 grid grid-cols-1 gap-8 overflow-hidden transition-all duration-300
              ${open ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"}
              md:mt-0 md:grid md:max-h-none md:grid-cols-3 md:opacity-100
            `}
          >

            {/* Company */}
            <div>
              <h4 className="mb-3 font-semibold text-gray-900">{t("footer.company")}</h4>
              <ul className="space-y-2 text-sm">
                {companyLinks.map(link => (
                  <li key={link.name}>
                    <a href={link.href} className="hover:text-primary">
                      {link.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Account */}
            <div>
              <h4 className="mb-3 font-semibold text-gray-900">{t("footer.account")}</h4>
              <ul className="space-y-2 text-sm">
                {accountLinks.map(link => (
                  <li key={link.name}>
                    <a href={link.href} className="hover:text-primary">
                      {link.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h4 className="mb-3 font-semibold text-gray-900">{t("footer.legal")}</h4>
              <ul className="space-y-2 text-sm">
                {legalLinks.map(link => (
                  <li key={link.name}>
                    <a href={link.href} className="hover:text-primary">
                      {link.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

          </div>
        </div>
      </div>
    </footer>
  )
}
