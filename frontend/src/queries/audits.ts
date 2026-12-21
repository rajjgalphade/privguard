import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { auditsApi } from "../api/audits";

export const useAudits = () => {
  return useQuery({
    queryKey: ["audits"],
    queryFn: () => auditsApi.getAudits(),
  });
};

export const useAudit = (id: string) => {
  return useQuery({
    queryKey: ["audits", id],
    queryFn: () => auditsApi.getAuditById(id),
    enabled: !!id,
    // Poll every 3 seconds if status is processing or queued
    refetchInterval: (query) => {
      const status = query.state?.data?.status;
      return status === "queued" || status === "processing" ? 3000 : false;
    }
  });
};

export const useStartAudit = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (url: string) => auditsApi.startUrlAudit(url),
    onSuccess: (newAudit) => {
      // Optimistically add to list
      queryClient.setQueryData(["audits"], (old: any) => [newAudit, ...(old || [])]);
      // Invalidate to refetch fresh data later
      queryClient.invalidateQueries({ queryKey: ["audits"] });
    },
  });
};
