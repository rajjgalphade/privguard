import { useQuery } from "@tanstack/react-query";
import { remediationApi } from "../api/remediation";

export const useRemediationTasks = () => {
  return useQuery({
    queryKey: ["remediation"],
    queryFn: () => remediationApi.getRemediations(),
  });
};
