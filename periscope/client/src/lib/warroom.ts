import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type { Signal } from "@periscope/shared";

export { useCompanies, useAssessments } from "./queries";

/** Map of companyId -> signal count, derived from /api/signals. */
export function useSignalsByCompany(): Record<number, number> {
  const { data } = useQuery({
    queryKey: ["/api/signals", "all"],
    queryFn: () => api.get<Signal[]>("/api/signals?limit=1000"),
  });
  const counts: Record<number, number> = {};
  for (const s of data ?? []) counts[s.companyId] = (counts[s.companyId] ?? 0) + 1;
  return counts;
}
