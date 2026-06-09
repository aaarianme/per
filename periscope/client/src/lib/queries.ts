import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type {
  SystemStatus,
  DailyBrief,
  Company,
  Signal,
  Assessment,
  ActionItem,
  ActionItemInput,
  TimelineEntry,
  JobPosting,
  Snapshot,
  DiffResult,
  DiscoveryResult,
  CompanyInput,
} from "@periscope/shared";

export interface CompanyDetail {
  company: Company;
  signals: Signal[];
  jobs: JobPosting[];
  assessment: Assessment | null;
  snapshots: Snapshot[];
}

export const useStatus = () =>
  useQuery({
    queryKey: ["/api/status"],
    queryFn: () => api.get<SystemStatus>("/api/status"),
    refetchInterval: 20000,
  });

export const useBrief = () =>
  useQuery({ queryKey: ["/api/brief"], queryFn: () => api.get<DailyBrief>("/api/brief") });

export const useCompanies = () =>
  useQuery({ queryKey: ["/api/companies"], queryFn: () => api.get<Company[]>("/api/companies") });

export const useCompany = (id: number) =>
  useQuery({
    queryKey: ["/api/companies", id],
    queryFn: () => api.get<CompanyDetail>(`/api/companies/${id}`),
    enabled: Number.isFinite(id) && id > 0,
  });

export const useAssessments = () =>
  useQuery({
    queryKey: ["/api/assessments"],
    queryFn: () => api.get<Assessment[]>("/api/assessments"),
  });

export const useTimeline = () =>
  useQuery({
    queryKey: ["/api/timeline"],
    queryFn: () => api.get<TimelineEntry[]>("/api/timeline"),
  });

export const useActions = () =>
  useQuery({ queryKey: ["/api/actions"], queryFn: () => api.get<ActionItem[]>("/api/actions") });

export const useJobs = () =>
  useQuery({ queryKey: ["/api/jobs"], queryFn: () => api.get<JobPosting[]>("/api/jobs") });

export const useDiff = (companyId?: number) =>
  useQuery({
    queryKey: ["/api/diff", companyId],
    queryFn: () => api.get<DiffResult>(`/api/diff?companyId=${companyId}`),
    enabled: !!companyId,
    retry: false,
  });

export function useRunCycle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ ok: boolean }>("/api/run"),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useCreateAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ActionItemInput) => api.post<ActionItem>("/api/actions", input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/actions"] });
      qc.invalidateQueries({ queryKey: ["/api/status"] });
    },
  });
}

export function useUpdateActionStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: ActionItem["status"] }) =>
      api.patch<ActionItem>(`/api/actions/${id}`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/actions"] });
      qc.invalidateQueries({ queryKey: ["/api/status"] });
    },
  });
}

export function useCreateCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CompanyInput) => api.post<Company>("/api/companies", input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/companies"] });
      qc.invalidateQueries({ queryKey: ["/api/status"] });
    },
  });
}

export function useDeleteCompany() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.del<{ deleted: number }>(`/api/companies/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/companies"] });
      qc.invalidateQueries({ queryKey: ["/api/status"] });
    },
  });
}

export function useDiscover() {
  return useMutation({
    mutationFn: (input: string) => api.post<DiscoveryResult>("/api/discover", { input }),
  });
}
