import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

export default function OnboardingLayout({ step, title, description, imageSrc, children }) {
  const { i18n } = useTranslation(); // 🔹 translation hook

  // Steps can be translated too
  const stepsEn = ["Info", "Address", "Branding", "Location", "UPI Verify"];
  const stepsTa = ["தகவல்", "முகவரி", "பிராண்டிங்", "இடம்", "UPI உறுதிப்படுத்தல்"];
  const steps = i18n.language === "ta" ? stepsTa : stepsEn;

  const stepRefs = useRef([]);

  // Auto scroll current step into view on mobile
  useEffect(() => {
    if (stepRefs.current[step - 1]) {
      stepRefs.current[step - 1].scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [step]);

  // Language toggle function
  const toggleLanguage = () => {
    const newLang = i18n.language === "en" ? "ta" : "en";
    i18n.changeLanguage(newLang);
    localStorage.setItem("lang", newLang); // persist choice
  };

  return (
    <div className="min-h-screen bg-gradient-to-br flex flex-col justify-center">

      {/* Container */}
      <div className="mx-auto max-w-6xl px-6 py-8 md:py-12 w-full">

        {/* Top Header */}
        <div className="mb-8 flex items-center justify-between">
          <img src="/qshopn.png" alt="Qshopn" className="h-14" />

          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">
              {i18n.language === "ta" ? `படி ${step} / ${steps.length}` : `Step ${step} of ${steps.length}`}
            </span>

            {/* 🔹 Language toggle button */}
            <button
              onClick={toggleLanguage}
              className="px-3 py-1 rounded-full border border-gray-300 text-sm font-medium hover:bg-gray-100 transition"
            >
              {i18n.language === "en" ? "தமிழ்" : "EN"}
            </button>
          </div>
        </div>

        {/* Stepper */}
        <div className="mb-8 md:mb-10">
          <div className="flex items-center gap-4 md:gap-6 overflow-x-auto no-scrollbar">
            {steps.map((s, i) => (
              <div
                key={s}
                ref={(el) => (stepRefs.current[i] = el)}
                className="flex items-center gap-2 md:gap-3"
              >
                <div
                  className={`h-9 w-9 rounded-full flex items-center justify-center text-sm font-semibold transition
                    ${i + 1 <= step
                      ? "bg-primary text-white shadow"
                      : "bg-gray-200 text-gray-500"}`}
                >
                  {i + 1}
                </div>
                <span className="hidden md:block text-sm font-medium text-gray-700">{s}</span>
                {i < steps.length - 1 && <div className="h-[2px] w-10 bg-gray-300 rounded-full" />}
              </div>
            ))}
          </div>
        </div>

        {/* Main Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 mt-12 rounded-2xl bg-white p-6 md:p-10 shadow-lg">

          {/* Left */}
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{title}</h1>
            <p className="mt-2 text-gray-600">{description}</p>

            <div className="mt-6 md:mt-8">{children}</div>
          </div>

          {/* Right */}
          <div className="hidden md:flex items-center justify-center rounded-xl bg-gray-50 border">
            <img
              src={imageSrc}
              alt="Onboarding preview"
              className="max-w-md max-h-[420px] w-auto h-auto object-contain"
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-8 border-t pt-4 mb-5 text-center text-xs text-gray-500 bg-white">
        {i18n.language === "ta"
          ? "© பதிப்புரிமை 2025. அனைத்து உரிமைகளும் Qshopn க்கு பாதுகாக்கப்பட்டவை."
          : "© Copyright 2025. All Rights Reserved by Qshopn."}
      </footer>
    </div>
  );
}