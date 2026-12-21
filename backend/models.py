from pydantic import BaseModel, Field
from typing import List
import datetime

class EvidenceChain(BaseModel):
    regulation_version: str = Field(..., description="E.g., 'GDPR (Article 17)' or 'DPDPA 2023 (Section 12)'")
    requirement: str = Field(..., description="The specific requirement from the regulation")
    legal_provision: str = Field(default="", description="Plain-English summary of what that Article/Section states in law")
    source_evidence: str = Field(..., description="The document or URL being audited")
    extracted_clause: str = Field(..., description="The EXACT quoted clause from the text")
    ai_reasoning: str = Field(..., description="Why this clause violates the requirement")
    confidence_score: int = Field(..., description="AI confidence score 0-100")
    recommendation: str = Field(..., description="Actionable recommendation to remediate the gap")
    engine_version: str = Field(default="v1.0-gemini", description="The engine version used")
    timestamp: str = Field(default_factory=lambda: datetime.datetime.utcnow().isoformat())

class ComplianceReport(BaseModel):
    jurisdiction: str = Field(..., description="The jurisdiction this report covers")
    findings: List[EvidenceChain] = Field(default_factory=list, description="List of identified findings with strict evidence chains")
    compliance_score: int = Field(..., description="Score out of 100")

class DarkPatternReport(BaseModel):
    findings: List[EvidenceChain] = Field(default_factory=list, description="List of identified dark patterns with strict evidence chains")
    dark_pattern_score: int = Field(..., description="Score out of 100 representing lack of dark patterns")

class UnifiedAuditReport(BaseModel):
    task_id: str
    source_uri: str
    dpdpa_report: ComplianceReport
    gdpr_report: ComplianceReport
    dark_pattern_report: DarkPatternReport
    overall_risk_score: int = Field(..., description="Unified risk score from 0 to 100")
