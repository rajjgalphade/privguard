export type AuditStatus = "queued" | "processing" | "completed" | "failed";
export type FindingSeverity = "Critical" | "High" | "Medium" | "Low";
export type FindingStatus = "Open" | "In Progress" | "Resolved" | "Risk Accepted";

export interface Audit {
  id: string;
  name: string;
  target: string;
  targetType: "URL" | "PDF" | "TEXT" | "UPLOAD";
  frameworks: string[];
  status: AuditStatus;
  score?: number;
  breakdown?: Record<string, number>;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface Finding {
  id: string;
  auditId: string;
  title: string;
  act: string;
  requirement: string;
  legalProvision: string;
  description: string;
  severity: FindingSeverity;
  framework: string;
  category: string;
  confidence: number;
  status: FindingStatus;
  evidenceIds: string[];
  evidence: string;
  recommendation: string;
  createdAt: string;
  updatedAt: string;
}





export interface Document {
  id: string;
  name: string;
  type?: string;
  size?: number | string;
  status: string;
  auditId?: string;
  uploadedAt?: string;
  created_at?: string;
}

export interface Evidence {
  id: string;
  audit_id: string;
  domain: string;
  category: string;
  excerpt: string;
  screenshot_url: string;
}

export interface RemediationTask {
  id: string;
  audit_id: string;
  target: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  resolution_guide?: string;
}

export interface SearchResult {
  content: string;
  metadata: any;
}
