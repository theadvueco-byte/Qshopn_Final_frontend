import { Check } from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"

export default function PricingSection() {
  const { t } = useTranslation()
  const list = (key) => t(key, { returnObjects: true })

  // The plan names follow the owner dashboard (Free Trial, Retail, Growth, Business)
  const plans = [
    {
      key: "freeTrial",
      title: t("pricing.freeTrial.title"),
      badge: t("pricing.freeTrial.badge"),
      price: "₹0",
      duration: t("pricing.freeTrial.duration"),
      features: list("pricing.freeTrial.features"),
    },
    {
      key: "retail",
      title: t("pricing.retail.title"),
      subtitle: t("pricing.retail.subtitle"),
      price: "₹199",
      duration: t("pricing.retail.duration"),
      features: list("pricing.retail.features"),
    },
    {
      key: "growth",
      title: t("pricing.growth.title"),
      subtitle: t("pricing.growth.subtitle"),
      badge: t("pricing.growth.badge"),
      highlight: true,
      price: "₹299",
      duration: t("pricing.growth.duration"),
      features: list("pricing.growth.features"),
    },
    {
      key: "business",
      title: t("pricing.business.title"),
      subtitle: t("pricing.business.subtitle"),
      badge: t("pricing.business.badge"),
      price: "₹2999",
      duration: t("pricing.business.duration"),
      features: list("pricing.business.features"),
      footer: t("pricing.business.footer"),
    },
  ]

  return (
    <section id="pricing" className="w-full bg-white">
      <div className="mx-auto max-w-7xl px-4 py-24">

        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-gray-900 md:text-4xl">
            {t("pricing.title")}
          </h2>
          <p className="mt-4 text-gray-600">
            {t("pricing.subtitle")}
          </p>
        </div>

        {/* Plans Wrapper */}
        <div
          className="
    mt-16 pt-6
    flex gap-6 overflow-x-auto overflow-y-visible pb-6
    snap-x snap-mandatory
    md:grid md:grid-cols-4 md:gap-8 md:overflow-visible
    no-scrollbar
  "
        >
          {plans.map(({ key, ...plan }) => (
            <div key={key} className="snap-center shrink-0 min-w-[85%] md:min-w-0">
              <Plan {...plan} cta={t("pricing.getStarted")} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------- */
/* PLAN CARD */
/* ---------------------------------- */

function Plan({
  title,
  subtitle,
  price,
  duration,
  features,
  badge,
  footer,
  highlight,
  cta,
}) {
  return (
    <div
      className={`relative overflow-visible flex h-full flex-col rounded-2xl border bg-white p-6 ${highlight ? "ring-2 ring-primary shadow-lg" : ""
        }`}
    >

      {/* Badge */}
      {badge && (
        <span className="
  absolute
  -top-2 md:-top-3
  left-6
  rounded-full
  bg-primary
  px-3 py-1
  text-xs font-semibold text-white
">
          {badge}
        </span>
      )}

      {/* Header */}
      <div className="min-h-[90px]">
        <h3 className="text-xl font-semibold text-gray-900">{title}</h3>
        {subtitle && (
          <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
        )}
      </div>

      {/* Price */}
      <div className="mt-2 flex items-end gap-1">
        <span className="text-3xl font-bold text-gray-900">{price}</span>
        <span className="text-sm text-gray-500">{duration}</span>
      </div>

      {/* CTA: takes the visitor to registration */}
      <div className="mt-6">
        <Link to="/register">
          <Button className="w-full">{cta}</Button>
        </Link>
      </div>

      {/* Features */}
      <div className="mt-6 min-h-[220px]">
        <ul className="space-y-2 text-sm text-gray-700">
          {features.map((f, i) => (
            <li key={i} className="flex gap-2">
              <Check className="mt-0.5 h-4 w-4 text-green-600" />
              {f}
            </li>
          ))}
        </ul>
      </div>

      {/* Footer */}
      {footer && (
        <p className="mt-auto pt-4 text-center text-sm font-medium text-primary">
          {footer}
        </p>
      )}
    </div>
  )
}