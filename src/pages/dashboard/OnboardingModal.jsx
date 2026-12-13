import api from "@/lib/axios";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
// const slides = [
//   {
//     title: "Dashboard Overview",
//     description: "See a complete snapshot of your business.",
//     images: [
//       {
//         src: "/features/launch/overview.png",
//         points: [
//           "Get a complete overview of sales and revenue",
//           "View key performance indicators at a glance"
//         ]
//       },
//       {
//         src: "/features/launch/alert.png",
//         points: [
//           "Receive real-time business alerts",
//           "Stay updated with important performance notifications"
//         ]
//       }
//     ]
//   },
//   {
//     title: "Product Management",
//     description: "Control and organize your product catalog.",
//     images: [
//       {
//         src: "/features/launch/product-add.png",
//         points: [
//           "Add new products with detailed information",
//           "Edit product details anytime"
//         ]
//       },
//       {
//         src: "/features/launch/festival-offer.png",
//         points: [
//           "Create special festival and promotional offers",
//           "Apply discounts to boost seasonal sales"
//         ]
//       },
//       {
//         src: "/features/launch/cate-add.png",
//         points: [
//           "Create and manage product categories",
//           "Organize items for better customer browsing"
//         ]
//       }
//     ]
//   },
//   {
//     title: "Orders Handling",
//     description: "Manage and track every order efficiently.",
//     images: [
//       {
//         src: "/features/launch/order-tabs.png",
//         points: [
//           "Filter orders by status (New, Paid, Completed, etc.)",
//           "Quickly navigate between order tabs"
//         ]
//       },
//       {
//         src: "/features/launch/order-whatsapp.png",
//         points: [
//           "Contact customers directly via WhatsApp",
//           "Send instant order updates"
//         ]
//       },
//       {
//         src: "/features/launch/order-cancel.png",
//         points: [
//           "Cancel or update order status easily",
//           "Maintain clear order history records"
//         ]
//       }
//     ]
//   },
//   {
//     title: "Customer & Leads",
//     description: "Understand and grow your customer base.",
//     images: [
//       {
//         src: "/features/launch/orders-report.png",
//         points: [
//           "Generate detailed monthly order reports",
//           "Receive automated reports via email"
//         ]
//       },
//       {
//         src: "/features/launch/order-tracking.png",
//         points: [
//           "Provide live tracking for customer orders",
//           "Monitor delivery progress in real time"
//         ]
//       },
//       {
//         src: "/features/launch/shop-details.png",
//         points: [
//           "Update shop details anytime",
//           "Manage business information easily"
//         ]
//       }
//     ]
//   }
// ];


export default function OnboardingModel({ onFinish }) {
  const { t, i18n } = useTranslation();
  const [current, setCurrent] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const slides = t("onboardingSlides", { returnObjects: true });
  const sections = t("onboardingTerms.sections", { returnObjects: true })
  const next = () => {
    if (current < slides.length) {
      setCurrent(current + 1);
    }
  };

  const prev = () => {
    if (current > 0) {
      setCurrent(current - 1);
    }
  };


  const skipToTerms = () => {
    setCurrent(slides.length); // Jump to Terms slide
  };

  const [canProceed, setCanProceed] = useState(false);
  const contentRef = useRef(null);
  const handleScroll = () => {
    const el = contentRef.current;
    if (!el) return;

    const isAtBottom =
      el.scrollTop + el.clientHeight >= el.scrollHeight - 5;

    if (isAtBottom) {
      setCanProceed(true);
    }
  };
  useEffect(() => {
    setCanProceed(false);


    if (contentRef.current) {
      const el = contentRef.current;
      if (el.scrollHeight <= el.clientHeight) {
        setCanProceed(true);
      }
    }

  }, [current]);

  const completeTour = async () => {
    try {
      setLoading(true)
      await api.put("/shop/onboarding/status", {
        onboardingCompleted: true,
      });
    } catch (err) {
      console.error("Error updating onboarding status:", err);
    } finally {
      setLoading(false)
    }
    
  };

  const complete = async () => {
    await completeTour();
    onFinish();
  };



  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">

      <div className="bg-white w-[95%] md:w-[900px] max-h-[90vh] rounded-2xl shadow-2xl flex flex-col">

        {/* Header */}
        <div className="p-6 border-b flex justify-between items-center">
          <h2 className="text-xl font-bold">
            {t("onboardingModel.welcome")}
          </h2>

          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                const next = i18n.language === "en" ? "ta" : "en"
                i18n.changeLanguage(next)
                // Remember the choice, like the other language buttons do
                localStorage.setItem("lang", next)
              }}
              className="text-sm px-3 py-1 border rounded-full hover:bg-gray-100"
            >
              {i18n.language === "en" ? "தமிழ்" : "EN"}
            </button>
            {current < slides.length && (
              <button
                onClick={skipToTerms}
                className="text-sm p-2  text-gray-600 hover:underline"
              >
                {t("onboardingModel.skip")}
              </button>
            )}

            <span className="text-gray-500">
              {current + 1} / {slides.length + 1}
            </span>
          </div>
        </div>


        {/* Content */}
        <div
          ref={contentRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-6"
        >

          {/* Normal Slides */}
          {current < slides.length ? (
            <>
              <h3 className="text-2xl font-semibold mb-2">
                {slides[current].title}
              </h3>

              <p className="text-gray-600 mb-6">
                {slides[current].description}
              </p>

              {/* 3 Images */}
              {/* Zig-Zag Images */}
              <div className="space-y-12">
                {slides[current].images.map((item, i) => (
                  <div
                    key={i}
                    className={`flex flex-col md:flex-row items-center gap-6 ${i % 2 !== 0 ? "md:flex-row-reverse" : ""
                      }`}
                  >
                    {/* Image */}
                    <div className="md:w-1/2 flex justify-center">
                      <div className="w-full max-w-[420px] 
                  aspect-[4/3] md:aspect-video 
                  rounded-xl overflow-hidden shadow-lg bg-gray-100">
                        <img
                          src={item.src}
                          alt="feature"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>



                    {/* Explanation */}
                    <div className="md:w-1/2">
                      <h4 className="text-lg font-semibold mb-3">
                        {t("onboardingModel.highlights")}
                      </h4>

                      <ul className="space-y-2">
                        {item.points.map((point, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-gray-600"
                          >
                            <span className="text-green-600 mt-1">✔</span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>

            </>
          ) : (
            /* Final Slide - Terms */
            <div className="max-w-4xl mx-auto px-6 py-6 text-gray-700">
                <h1 className="text-4xl font-bold mb-6">{t("onboardingTerms.title")}</h1>

              <p className="mb-6">
                  {t("onboardingTerms.effectiveDate")}
              </p>

              <p className="mb-6">
                {t("onboardingTerms.intro")}
              </p>

                {Object.values(sections).map((section, i) => (

                  <div key={i}>

                    <h2 className="text-2xl font-semibold mt-8 mb-3">
                      {section.title}
                    </h2>

                    {section.content && (
                      <p>{section.content}</p>
                    )}

                    {section.points && (
                      <ul className="list-disc ml-6">
                        {section.points.map((point, index) => (
                          <li key={index}>{point}</li>
                        ))}
                      </ul>
                    )}

                  </div>

                ))}
                <div className="mt-10 p-4 border rounded-lg bg-gray-50">
                  <p className="font-medium">
                    {t("onboardingTerms.acknowledge")}
                  </p>
                </div>
              <div className="flex items-center mt-5 gap-2">
                <input
                  id="accept-terms"
                  type="checkbox"
                  checked={accepted}
                  onChange={() => setAccepted(!accepted)}
                />
                <label htmlFor="accept-terms" className="cursor-pointer">
                  {t("onboardingModel.accept")}
                </label>
              </div>

            </div>


          )}

        </div>

        {/* Footer */}
        <div className="p-6 border-t flex justify-between">

          <button
            onClick={prev}
            disabled={current === 0}
            className="px-4 py-2 bg-gray-200 rounded disabled:opacity-50"
          >
            {t("onboardingModel.back")}
          </button>

          {current < slides.length ? (
            <button
              onClick={next}
              disabled={!canProceed}
              className={`px-6 py-2 rounded-lg transition ${canProceed
                ? "bg-blue-600 text-white"
                : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
            >
              {t("onboardingModel.next")}
            </button>

          ) : (
            <button
              onClick={complete}
              disabled={!accepted}
              className={`px-6 py-2 rounded ${accepted
                ? "bg-blue-600 text-white"
                : "bg-gray-300 text-gray-500"
                }`}
            >
              {loading ? t("onboardingModel.loading") : t("onboardingModel.enterDashboard")}
            </button>
          )}

        </div>
      </div>
    </div>
  );
}
