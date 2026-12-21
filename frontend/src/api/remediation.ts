import { apiClient } from "./client";
import { RemediationTask } from "./types";

export const remediationApi = {
  getRemediations: async (): Promise<RemediationTask[]> => {
    const { data } = await apiClient.get<RemediationTask[]>("/remediation");
    return data;
  },
  updateRemediationStatus: async (id: string, status: string): Promise<{ message: string; status: string }> => {
    const { data } = await apiClient.patch(`/remediation/${id}`, { status });
    return data;
  },
};
