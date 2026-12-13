import { useNavigate } from "react-router-dom"

export function LockedCard({
  title,
  message,
  description, // some pages pass the text as "description": accept both names
  icon, // optional round icon at the left (used on the owner home page)
  titleIcon, // optional small icon before the title
}) {
  const navigate = useNavigate()
  const text = message ?? description ?? "Upgrade to unlock this feature"

  return (
    <div className={`locked-card ${icon ? "has-side-icon" : ""} rounded-3xl border border-dashed border-gray-300 
      bg-gray-50 p-6 text-center flex flex-col justify-center gap-3`}>
      {icon && <span className="locked-icon">{icon}</span>}

      <h4 className="locked-title text-sm font-semibold text-gray-700">
        {titleIcon}
        {title}
      </h4>

      <p className="text-xs text-gray-500">
        {text}
      </p>

      <button
        onClick={() => navigate("/dashboard/subscription")}
        className="locked-btn mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
      >
        Upgrade Plan →
      </button>

    </div>
  )
}
