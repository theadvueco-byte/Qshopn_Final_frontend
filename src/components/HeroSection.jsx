import { Button } from "@/components/ui/button"
import { QrCode, Smartphone, UserX } from "lucide-react"
import { Link } from "react-router-dom"
import { useTranslation } from "react-i18next"

export default function HeroSection() {

  const { t, i18n } = useTranslation()
  return (
    <section className="w-full bg-white">
      <div className="mx-auto max-w-7xl px-4 pb-20 md:pt-12">

        {/* Top announcement */}
        <div className="mb-8 flex justify-center">
          <span className="rounded-full border bg-gray-50 px-4 py-1.5 text-sm font-medium text-primary">
            {t("hero.announcement")}
          </span>
        </div>

        <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-2">

          {/* Left Content */}
          <div>
            <h1 className="text-3xl font-bold leading-tight text-gray-900 sm:text-4xl md:text-5xl">
              {t("hero.titleLine1")}
              <br />
              {t("hero.titleLine2")}
            </h1>

            <p className="mt-6 max-w-xl text-lg text-gray-600">
              {t("hero.description")}
            </p>

            <div
              className={`mt-7 flex gap-3 ${i18n.language === "ta"
                  ? "flex-col"
                  : "flex-col sm:flex-row sm:gap-4"
                }`}
            >
              <Link to="/register">
                <Button size="lg" className="w-full sm:w-auto">
                  {t("hero.createShop")}
                </Button>
              </Link>

              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                <a href="#how-it-works">
                  {t("hero.howItWorks")}
                </a>
              </Button>
            </div>
          </div>

          {/* Right Image */}
          <div className="relative flex justify-center md:justify-end">
            <div className="w-72 md:w-[420px] lg:w-[560px]">
              <div className="overflow-hidden rounded-2xl">

                <div className="flex items-center justify-center 
                      h-[320px] 
                      md:h-[420px] 
                      lg:h-[560px] 
                      xl:h-[640px]">
                  <img
                    src="/launch/hero_img.png"
                    alt="Hero"
                    className="w-full h-full object-cover"
                  />
                </div>

              </div>
            </div>
          </div>

        </div>

        {/* Bottom Highlights */}
        <div className="mt-16 grid grid-cols-1 gap-6 border-t pt-10 md:grid-cols-3">

          <div className="flex items-center gap-3">
            <Smartphone className="h-6 w-6 text-primary" />
            <p className="text-sm font-medium text-gray-700">
              {t("hero.noApp")}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <UserX className="h-6 w-6 text-primary" />
            <p className="text-sm font-medium text-gray-700">
              {t("hero.noLogin")}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <QrCode className="h-6 w-6 text-primary" />
            <p className="text-sm font-medium text-gray-700">
              {t("hero.qrShop")}
            </p>
          </div>

        </div>

      </div>
    </section>
  )
}