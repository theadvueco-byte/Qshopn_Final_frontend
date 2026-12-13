import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import AuthLayout from "./AuthLayout"
import LoginForm from "./LoginForm"
import { useTranslation } from "react-i18next"

export default function LoginPage() {
  const [open, setOpen] = useState(false)
  const { t } = useTranslation()
  return (
    <>
      <AnimatePresence mode="wait">

        {/* CENTER LANDING */}
        {!open && (
          <motion.div
            key="landing"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="flex min-h-[calc(100vh-64px)] items-center justify-center px-6 text-center"
          >
            <div className="max-w-xl">
              <img src="/qshopn.png" className="mx-auto h-16 w-auto" alt="Qshopn" />

              <h1 className="mt-6 text-4xl font-bold text-gray-900">
                {t("landing.headline")}
              </h1>

              <p className="mt-4 text-lg text-gray-600">
                {t("landing.description")}
              </p>

              <Button
                className="mt-8 px-10"
                onClick={() => setOpen(true)}
              >
                {t("landing.loginButton")}
              </Button>
            </div>
          </motion.div>
        )}

        {open && (
          <motion.div
            key="login"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <AuthLayout
              sideTitle={t("authLayout.sideTitle")}
              sideDesc={t("authLayout.sideDesc")}
              sideImage="/login-img.png"
            >
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="w-full max-w-md"
              >
                <LoginForm />

                <div className="mt-10 border-t pt-4 text-center text-xs text-gray-500">
                  © Copyright 2025. All Rights Reserved by{" "}
                  <span className="font-semibold text-gray-800">Qshopn</span>
                </div>
              </motion.div>
            </AuthLayout>
          </motion.div>
        )}


      </AnimatePresence>
    </>
  )
}
