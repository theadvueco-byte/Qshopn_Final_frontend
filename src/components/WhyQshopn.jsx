import { useTranslation } from "react-i18next"

export default function WhyQshopn() {

  const { t } = useTranslation()

  return (
    <section id="why-qshopn" className="w-full bg-white">
      <div className="mx-auto max-w-7xl px-4 py-24">

        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-gray-900 md:text-4xl">
            {t("why.title")}
          </h2>

          <p className="mt-4 text-gray-600">
            {t("why.subtitle")}
          </p>
        </div>

        {/* Block 1 */}
        <div className="mt-20 grid items-center gap-12 md:grid-cols-2">
          <div className="flex justify-center">
            <div className="h-76 w-80 rounded-2xl border bg-gray-50 flex items-center justify-center">
              <img src="/launch/whyqshop.png" alt="Online Shop Preview" className="h-full w-full object-cover rounded-2xl" />
            </div>
          </div>

          <div>
            <h3 className="text-2xl font-semibold text-gray-900">
              {t("why.block1.title")}
            </h3>

            <p className="mt-4 text-gray-600 leading-relaxed">
              {t("why.block1.desc")}
            </p>
          </div>
        </div>

        {/* Block 2 */}
        <div className="mt-20 grid items-center gap-12 md:grid-cols-2">

          <div className="order-2 md:order-1">
            <h3 className="text-2xl font-semibold text-gray-900">
              {t("why.block2.title")}
            </h3>

            <p className="mt-4 text-gray-600 leading-relaxed">
              {t("why.block2.desc")}
            </p>
          </div>

          <div className="order-1 md:order-2 flex justify-center">
            <div className="h-76 w-80 rounded-2xl border bg-gray-50 flex items-center justify-center">
              <img src="/launch/instrut.png" alt="Customer Browsing Products" className="h-full w-full object-cover rounded-2xl" />
            </div>
          </div>

        </div>

        {/* Block 3 */}
        <div className="mt-20 grid items-center gap-12 md:grid-cols-2">

          <div className="flex justify-center">
            <div className="h-76 w-80 rounded-2xl border bg-gray-50 flex items-center justify-center">
              <img src="/launch/feature.png" alt="Owner Dashboard" className="h-full w-full object-cover rounded-2xl" />
            </div>
          </div>

          <div>
            <h3 className="text-2xl font-semibold text-gray-900">
              {t("why.block3.title")}
            </h3>

            <p className="mt-4 text-gray-600 leading-relaxed">
              {t("why.block3.desc")}
            </p>
          </div>

        </div>

      </div>
    </section>
  )
}