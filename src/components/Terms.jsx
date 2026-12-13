import { useTranslation } from "react-i18next"

export default function Terms() {
  const { t } = useTranslation()
  const sections = t("terms.sections", { returnObjects: true })

  return (
    <div className="min-h-screen bg-white p-10">
      <a href="/" className="mb-6 inline-block text-sm font-medium text-primary hover:underline">
        {t("terms.backHome")}
      </a>

      <h1 className="text-3xl font-bold mb-6">{t("terms.title")}</h1>

      <p className="mb-4">{t("terms.intro")}</p>

      {sections.map((s) => (
        <div key={s.h}>
          <h2 className="text-xl font-semibold mt-6 mb-2">{s.h}</h2>
          <p className="mb-4">{s.p}</p>
        </div>
      ))}

      <p className="mt-8 text-sm text-gray-500">
        {t("terms.updated")}
      </p>
    </div>
  )
}