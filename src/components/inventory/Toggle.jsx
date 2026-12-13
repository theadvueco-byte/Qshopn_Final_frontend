import { useState } from "react"

export default function Togle({ label, value, onChange }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer select-none">

      <button
        type="button"
        onClick={() => onChange(!value)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full
          transition-colors duration-300
          ${value ? "bg-primary" : "bg-gray-300"}
        `}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow
            transition-transform duration-300
            ${value ? "translate-x-6" : "translate-x-1"}
          `}
        />
      </button>

      <span className="text-sm font-medium text-gray-700">
        {label}
      </span>
    </label>
  )
}

