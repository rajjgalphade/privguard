import { apiClient } from "./client";
import { Evidence } from "./types";

export const evidenceApi = {
  getEvidence: async (): Promise<Evidence[]> => {
    const { data } = await apiClient.get<Evidence[]>("/evidence");
    return data;
  },
};
