import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { findingsApi } from "../api/findings";
import { Finding } from "../api/types";

export const useFindings = (auditId?: string, enabled = true) => {
  return useQuery({
    queryKey: ["findings", { auditId }],
    queryFn: () => findingsApi.getFindings(auditId),
    enabled,
  });
};

export const useFinding = (id: string) => {
  return useQuery({
    queryKey: ["findings", id],
    queryFn: () => findingsApi.getFindingById(id),
    enabled: !!id,
  });
};

export const useUpdateFindingStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: Finding["status"] }) => 
      findingsApi.updateFindingStatus(id, status),
    onMutate: async ({ id, status }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["findings"] });

      // Snapshot previous value
      const previousFindings = queryClient.getQueryData(["findings", { auditId: undefined }]);

      // Optimistically update
      queryClient.setQueryData(["findings", { auditId: undefined }], (old: any) => {
        if (!old) return old;
        return old.map((f: Finding) => f.id === id ? { ...f, status } : f);
      });
      
      // Also update the single finding cache if it exists
      queryClient.setQueryData(["findings", id], (old: any) => {
        if (!old) return old;
        return { ...old, status };
      });

      return { previousFindings };
    },
    onError: (err, newTodo, context) => {
      // Rollback on error
      if (context?.previousFindings) {
        queryClient.setQueryData(["findings", { auditId: undefined }], context.previousFindings);
      }
    },
    onSettled: () => {
      // Sync with server once mutation finishes
      queryClient.invalidateQueries({ queryKey: ["findings"] });
    },
  });
};
