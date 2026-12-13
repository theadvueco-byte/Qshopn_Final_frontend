import { useCallback } from "react"
import { useQuery } from "@tanstack/react-query"
import api from "@/lib/axios"
import { queryKeys } from "@/lib/queryKeys"

export default function useFeatures() {
  const { data: features = [], isLoading: loading } = useQuery({
    queryKey: queryKeys.owner.features,
    queryFn: async () => {
      const res = await api.get("/api/subscription/features")
      return res.data?.features || []
    },
  })

  const hasFeature = useCallback(
    (key) => features.includes(key),
    [features]
  )

  return { features, hasFeature, loading }
}
