import Header from "@/components/Header"
import RegisterForm from "./RegisterForm"
import Footer from "@/components/Footer"
import { useTranslation } from "react-i18next"

export default function RegisterPage() {
  const {t} = useTranslation()
  return (
    <div className="flex min-h-screen flex-col bg-white">
     


      
      {/* Main Content */}
      <main className="flex flex-1 items-center">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 md:grid-cols-2 px-6 py-12">

          {/* Left Image / Content */}
          <div className="hidden md:flex items-center justify-center p-12">
            <div className="max-w-sm text-center">
              <h2 className="text-3xl font-bold text-gray-900">
                {t("registerPage.headline")}
              </h2>

              <p className="mt-4 text-gray-600">
                {t("registerPage.description")}
              </p>

              <img
                src="/register-img.png"
                alt="Register preview"
                className="mt-8 "
              />
            </div>
          </div>

          {/* Right Form */}
          <div className="flex items-start justify-center md:items-center">
            <RegisterForm />
          </div>

        </div>
      </main>
      <div className="mb-7 pl-5 border-t pt-4 text-xs text-gray-500">
        © Copyright 2025. All Rights Reserved by{" "}
        <span className="font-semibold text-gray-800">Qshopn</span>.
      </div>
     
    </div>
  )
}
