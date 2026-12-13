export function SkeletonCard({ height = "h-40" }) {
  return (
    <div className={`rounded-3xl bg-gray-100 animate-pulse ${height}`} />
  )
}
