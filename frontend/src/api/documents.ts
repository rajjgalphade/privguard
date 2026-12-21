import { apiClient } from "./client";
import { Document, SearchResult } from "./types";

export const documentsApi = {
  getDocuments: async (): Promise<Document[]> => {
    const { data } = await apiClient.get<Document[]>("/documents");
    return data;
  },
  uploadDocument: async (file: File): Promise<{ task_id: string; document_id: string; status: string }> => {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await apiClient.post("/documents/process", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },
  searchDocuments: async (query: string): Promise<SearchResult[]> => {
    const { data } = await apiClient.post("/documents/search", { query });
    return data.results;
  },
};
