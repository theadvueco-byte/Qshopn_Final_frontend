export default function AuthLayout({
  children,
  sideTitle,
  sideDesc,
  sideImage,
}) {
  return (
    <div className="min-h-screen w-full bg-white">
      <div className="mx-auto flex min-h-screen max-w-7xl">

        {/* LEFT — FORM AREA */}
        <div className="flex w-full items-center justify-center px-6 md:w-1/2">
          {children}
        </div>

        {/* RIGHT — IMAGE AREA */}
        <div className="relative hidden md:flex w-1/2 items-center justify-center ">
          <div className="max-w-md text-center">
            <h2 className="text-3xl font-bold text-gray-900">
              {sideTitle}
            </h2>
            
            <img
              src="/login-img.png"
              alt="Preview"
              className=" h-30 w-30 "
            />
            <p className="mt-4 text-gray-600">
              {sideDesc}
            </p>
          </div>
        </div>

      </div>
    </div>
  )
}
