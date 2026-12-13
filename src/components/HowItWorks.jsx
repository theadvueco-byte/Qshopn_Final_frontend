import {
  UserPlus,
  Settings,
  QrCode,
  ShoppingBag,
  BarChart3,
  MessageCircle
} from "lucide-react"
import { useTranslation } from "react-i18next"

export default function HowItWorks() {

  const { t } = useTranslation()

  return (
    <section id="how-it-works" className="w-full bg-white">
      <div className="mx-auto max-w-7xl px-4 py-20">

        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-gray-900 md:text-4xl">
            {t("how.title")}
          </h2>

          <p className="mt-4 text-gray-600">
            {t("how.subtitle")}
          </p>
        </div>

        {/* Steps */}
        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">

          <Step
            icon={<UserPlus />}
            title={t("how.steps.account.title")}
            desc={t("how.steps.account.desc")}
          />

          <Step
            icon={<Settings />}
            title={t("how.steps.setup.title")}
            desc={t("how.steps.setup.desc")}
          />

          <Step
            icon={<QrCode />}
            title={t("how.steps.share.title")}
            desc={t("how.steps.share.desc")}
          />

          <Step
            icon={<ShoppingBag />}
            title={t("how.steps.order.title")}
            desc={t("how.steps.order.desc")}
          />

          <Step
            icon={<BarChart3 />}
            title={t("how.steps.analytics.title")}
            desc={t("how.steps.analytics.desc")}
          />

          <Step
            icon={<MessageCircle />}
            title={t("how.steps.chat.title")}
            desc={t("how.steps.chat.desc")}
          />

        </div>
      </div>
    </section>
  )
}

function Step({ icon, title, desc }) {
  return (
    <div className="rounded-2xl border bg-white p-6 transition hover:shadow-md">
      <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {icon}
      </div>

      <h3 className="text-lg font-semibold text-gray-900">
        {title}
      </h3>

      <p className="mt-2 text-sm text-gray-600">
        {desc}
      </p>
    </div>
  )
}