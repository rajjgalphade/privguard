import { apiClient } from "./client";
import { Finding } from "./types";

function mapFinding(item: any, fallbackAuditId?: string): Finding {
  const act = item.type || "Compliance Finding";
  const requirement = item.requirement || act;
  return {
    id: item.id,
    auditId: fallbackAuditId || item.audit_id || "unknown",
    title: requirement !== act ? `${act} — ${requirement}` : act,
    act,
    requirement,
    legalProvision: item.legal_provision || "Relevant regulatory transparency, consent, or data-subject rights obligation.",
    description: item.description || "No description provided",
    severity: item.severity || "Medium",
    framework: item.framework || act,
    category: "Privacy",
    confidence: item.confidence ?? 90,
    status: item.status === "resolved" ? "Resolved" : item.status === "in_progress" ? "In Progress" : "Open",
    evidenceIds: [],
    evidence: item.evidence || "Not found in policy",
    recommendation: item.recommendation || "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export const findingsApi = {
  getFindings: async (auditId?: string): Promise<Finding[]> => {
    const params: Record<string, string | number> = { limit: 500 };
    if (auditId) params.audit_id = auditId;
    const { data } = await apiClient.get<any[]>("/findings", { params });
    return data.map((item) => mapFinding(item, auditId));
  },

  getFindingById: async (id: string): Promise<Finding | undefined> => {
    try {
      const { data } = await apiClient.get<any>(`/findings/${id}`);
      return mapFinding(data);
    } catch {
      return undefined;
    }
  },

  updateFindingStatus: async (id: string, status: Finding["status"]): Promise<Finding> => {
    const backendStatus = status === "Resolved" ? "resolved" : status === "In Progress" ? "in_progress" : "open";
    await apiClient.patch(`/remediation/${id}`, { status: backendStatus });
    const updated = await findingsApi.getFindingById(id);
    if (updated) return updated;
    return {
      id,
      auditId: "unknown",
      title: "Finding",
      act: "Compliance",
      requirement: "Compliance",
      legalProvision: "",
      description: "",
      severity: "Medium",
      framework: "General",
      category: "Privacy",
      confidence: 90,
      status,
      evidenceIds: [],
      evidence: "",
      recommendation: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  },
};
