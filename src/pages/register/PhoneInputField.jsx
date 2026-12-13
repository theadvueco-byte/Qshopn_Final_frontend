import PhoneInput from "react-phone-input-2"
import "react-phone-input-2/lib/style.css"

export default function PhoneInputField({ label, value, onChange, error }) {
  return (
    <div className="mb-4">
      <label className="mb-1 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <PhoneInput
        country={"in"} // Default country code
        value={value}
        onChange={onChange}
        enableSearch
        inputStyle={{
          width: "100%",
          borderRadius: "0.5rem",
          height: "2.5rem",
          border: error ? "1px solid #ef4444" : "1px solid #d1d5db", // red-500 / gray-300
          paddingLeft: "3.5rem",
          fontSize: "0.875rem", // text-sm
        }}
        buttonStyle={{
          borderRadius: "0.5rem 0 0 0.5rem",
          border: error ? "1px solid #ef4444" : "1px solid #d1d5db",
          height: "2.5rem",
        }}
        dropdownStyle={{
          borderRadius: "0.5rem",
          border: "1px solid #d1d5db",
        }}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}
