import OnboardingLayout from "@/components/onboarding/OnboardingLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import api from "@/lib/axios";
import CategorySection from "./CategorySelect";
import { useTranslation } from "react-i18next";

export default function InfoPage() {
  const { t } = useTranslation();

  const navigate = useNavigate();
  const [shopName, setShopName] = useState("");
  const [category, setCategory] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false)

  const handleContinue = async () => {
    setError("");

    // Check the form before sending
    if (!shopName.trim()) {
      setError(t("onboarding.errors.shopNameRequired"));
      return;
    }
    if (!category) {
      setError(t("onboarding.errors.categoryRequired"));
      return;
    }
    // A 10 digit mobile number (a leading +91, 91 or 0 is allowed)
    let digits = whatsapp.replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
    if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    if (digits.length !== 10) {
      setError(t("onboarding.errors.whatsappInvalid"));
      return;
    }

    try {
      setLoading(true)

      // The sign-in cookie is sent automatically; a saved token (older logins) is sent too
      const token = localStorage.getItem("token");

      await api.post(
        "/shop/onboarding/business-info",
        {
          shopName: shopName.trim(),
          category,
          whatsapp: digits,
        },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );

      navigate("/onboarding/address"); // next step
    } catch (err) {
      console.error("API error:", err.response); // debug
      setError(err.response?.data?.message || t("onboarding.errors.submitFailed"));
    } finally {
      setLoading(false)
    }
  };



  return (
    <OnboardingLayout
      step={1}
      title={t("onboarding.info.title")}
      description={t("onboarding.info.description")}
      imageSrc="/on-boarding/info-preview.jpg"
    >

      <div className="space-y-8">

        {/* SHOP NAME */}
        <div className="space-y-1">
          <label className="text-sm font-medium text-gray-700">
            {t("onboarding.info.shopName")}
          </label>
          <Input
            placeholder={t("onboarding.info.shopNamePlaceholder")}
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            className="h-11 rounded-xl"
          />
          <p className="text-xs text-gray-500">
            {t("onboarding.info.shopNameHelp")}
          </p>
        </div>

        {/* CATEGORY */}
        <div className="space-y-1">
          <CategorySection
            value={category}
            onChange={setCategory}
          />
          <p className="text-xs text-gray-500">
            {t("onboarding.info.categoryHelp")}
          </p>
        </div>

        {/* WHATSAPP */}
        <div className="space-y-1">
          <label className="text-sm font-medium text-gray-700">
            {t("onboarding.info.whatsapp")}
          </label>
          <Input
            type="tel"
            placeholder="98xxx xx097"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            className="h-11 rounded-xl"
          />
          <p className="text-xs text-gray-500">
            {t("onboarding.info.whatsappHelp")}
          </p>
        </div>

        {/* CTA */}
        <div className="pt-4">
          <Button
            className="w-full h-12 text-base rounded-xl shadow-lg transition-all
                    disabled:opacity-60"
            onClick={handleContinue}
            disabled={loading}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                {t("onboarding.info.continueLoading")}
              </span>
            ) : (
              t("onboarding.info.continue")
            )}
          </Button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center">
            <p className="text-sm text-red-600 font-medium">
              {error}
            </p>
          </div>
        )}

      </div>
    </OnboardingLayout>

  );
}
