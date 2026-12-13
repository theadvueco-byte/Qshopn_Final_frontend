

export default function StatCard({ title, value }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all duration-300 ">

      {/* Gradient Accent Top Bar */}
      <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-indigo-500 to-blue-500" />

      {/* Content */}
      <div className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
          {title}
        </p>

        <h3 className="text-2xl font-bold text-gray-900">
          {value}
        </h3>
      </div>

      {/* Soft Background Glow */}
      <div className="absolute -right-6 -bottom-6 h-24 w-24 rounded-full bg-indigo-100 opacity-20 blur-2xl group-hover:opacity-40 transition" />

    </div>
  )
}