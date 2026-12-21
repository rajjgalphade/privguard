import { apiClient } from "./client";
import { Audit } from "./types";

export const auditsApi = {
  getAudits: async (): Promise<Audit[]> => {
    const { data } = await apiClient.get<any[]>("/audits");
    return data.map((item) => ({
      id: item.id,
      name: `Audit for ${item.url}`,
      target: item.url,
      targetType: item.source_type || "URL",
      frameworks: ["GDPR", "DPDPA 2023", "Dark Patterns"],
      status: item.status,
      score: item.score ?? undefined,
      errorMessage: item.error_message,
      createdAt: item.startedAt,
      updatedAt: item.startedAt,
      completedAt: item.completedAt ?? undefined,
    }));
  },

  getAuditById: async (id: string): Promise<Audit | undefined> => {
    try {
      const { data: item } = await apiClient.get<any>(`/audits/${id}`);
      return {
        id: item.id,
        name: `Audit for ${item.url}`,
        target: item.url,
        targetType: item.source_type || "URL",
        frameworks: ["GDPR", "DPDPA 2023", "Dark Patterns"],
        status: item.status,
        score: item.score ?? undefined,
        breakdown: item.breakdown ?? undefined,
        errorMessage: item.error_message,
        createdAt: item.startedAt,
        updatedAt: item.startedAt,
        completedAt: item.completedAt ?? undefined,
      };
    } catch (e) {
      console.error("Audit fetch failed:", e);
      return undefined;
    }
  },

  startUrlAudit: async (url: string): Promise<Audit> => {
    const { data } = await apiClient.post<any>("/audits", { url });
    return {
      id: data.task_id,
      name: `Audit for ${data.source_uri}`,
      target: data.source_uri,
      targetType: "URL",
      frameworks: ["GDPR", "DPDPA 2023", "Dark Patterns"],
      status: data.status || "processing",
      score: data.overall_risk_score ?? undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  startTextAudit: async (text: string, title = "Pasted Privacy Policy"): Promise<Audit> => {
    const { data } = await apiClient.post<any>("/audits/text", { title, text });
    return {
      id: data.task_id,
      name: `Audit for ${data.source_uri}`,
      target: data.source_uri,
      targetType: "TEXT",
      frameworks: ["GDPR", "DPDPA 2023", "Dark Patterns"],
      status: data.status || "processing",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },

  startFileAudit: async (file: File): Promise<Audit> => {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await apiClient.post<any>("/audits/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return {
      id: data.task_id,
      name: `Audit for ${data.source_uri}`,
      target: data.source_uri,
      targetType: "PDF",
      frameworks: ["GDPR", "DPDPA 2023", "Dark Patterns"],
      status: data.status || "processing",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },
};
