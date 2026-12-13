import { useState } from "react"
import { Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function Header() {
  const [open, setOpen] = useState(false);
  const { t, i18n } = useTranslation()

  const changeLanguage = (lang) => {
    localStorage.setItem("lang", lang)
    i18n.changeLanguage(lang)
    setOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b px-5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-screen-xl items-center justify-between px-4">
        {/* Left: Brand */}
        <div className="flex items-left left-0 gap-2">
          <a href="#">
            <img
              src="/qshopn.png"
              alt="Qshopn Logo"
              className="h-12 w-auto"
            />
          </a>
        </div>


        {/* Center: Navigation (Desktop) */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-gray-700 whitespace-nowrap">
          
          <a href="#how-it-works" className="hover:text-gray-900">
            {t("nav.howItWorks")}
          </a>

          <a href="#pricing" className="hover:text-gray-900">
            {t("nav.pricing")}
          </a>

          <a href="#why-qshopn" className="hover:text-gray-900">
            {t("nav.why")}
          </a>

          <a href="#contact" className="hover:text-gray-900">
            {t("nav.contact")}
          </a>
        </nav>

        {/* Right: Actions (Desktop) */}
        <div className="hidden lg:flex items-center gap-4">


          <Link
            to="/login"
            className="text-sm font-medium text-gray-700 hover:text-gray-900"
          >
            {t("auth.signIn")}
          </Link>

          <Link to="/register">
            <Button>
              {t("auth.signUpFree")}
            </Button>
          </Link>


          <div className="flex items-center bg-gray-100 rounded-full p-1 text-sm font-medium shadow-sm">

            <button
              onClick={() => changeLanguage("en")}
              className={`px-2.5 py-1 rounded-full transition-all duration-200 ${i18n.language === "en"
                ? "bg-white text-black shadow"
                : "text-gray-600 hover:text-black"
                }`}
            >
              EN
            </button>

            <button
              onClick={() => changeLanguage("ta")}
              className={`px-2.5 py-1 rounded-full transition-all duration-200 ${i18n.language === "ta"
                ? "bg-white text-black shadow"
                : "text-gray-600 hover:text-black"
                }`}
            >
              தமிழ்
            </button>

          </div>

        </div>

        {/* Mobile Menu Button */}
        {/* Right Side – Mobile Actions */}
        <div className="flex items-center mr-5 gap-3 lg:hidden">
          <Link to="/register">
            <Button size="sm">
              {t("auth.signUpFree")}
            </Button>
          </Link>


          <button
            className="ml-1"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>


      </div>

      {/* Mobile Menu */}
      {open && (
        <div className="lg:hidden border-t bg-white">
          <div className="flex flex-col gap-4 px-4 py-6 text-sm font-medium text-gray-700">

            <a href="#how-it-works" onClick={() => setOpen(false)}>
              {t("nav.howItWorks")}
            </a>
            <a href="#pricing" onClick={() => setOpen(false)}>
              {t("nav.pricing")}
            </a>
            <a href="#why-qshopn" onClick={() => setOpen(false)}>
              {t("nav.why")}
            </a>
            <a href="#contact" onClick={() => setOpen(false)}>
              {t("nav.contact")}
            </a>

            <div className="pt-4 border-t flex flex-col gap-4">

              {/* Language Switch */}
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">
                  {t("common.language")}
                </span>

                <div className="flex items-center bg-gray-100 rounded-full p-1 text-sm font-medium shadow-sm">

                  <button
                    onClick={() => changeLanguage("en")}
                    className={`px-3 py-1 rounded-full transition-all duration-200 ${i18n.language === "en"
                      ? "bg-white text-black shadow"
                      : "text-gray-600 hover:text-black"
                      }`}
                  >
                    EN
                  </button>

                  <button
                    onClick={() => changeLanguage("ta")}
                    className={`px-2.5  py-1 rounded-full transition-all duration-200 ${i18n.language === "ta"
                      ? "bg-white text-black shadow"
                      : "text-gray-600 hover:text-black"
                      }`}
                  >
                    தமிழ்
                  </button>

                </div>
              </div>

              {/* Auth */}
              <Link to="/login" onClick={() => setOpen(false)}>
                {t("auth.signIn")}
              </Link>

              <Link to="/register">
                <Button className="w-full">
                  {t("auth.signUpFree")}
                </Button>
              </Link>

            </div>
          </div>
        </div>
      )}
    </header>
  )
}
