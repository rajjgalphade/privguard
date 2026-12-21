import { Audit, Finding } from "@/api/types";

function sanitizeFilename(input: string): string {
  return input
    .replace(/^https?:\/\//i, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48) || "report";
}

export async function downloadAuditReportPdf(audit: Audit, findings: Finding[]): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxTextWidth = pageWidth - margin * 2;
  let y = 50;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 50) {
      doc.addPage();
      y = 50;
    }
  };

  const writeWrapped = (text: string, fontSize: number, color: [number, number, number], bold = false, indent = 0) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text || "", maxTextWidth - indent);
    const lineHeight = fontSize * 1.4;
    for (const line of lines) {
      ensureSpace(lineHeight + 4);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 84, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text("PrivGuard Compliance Audit Report", margin, 38);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated ${new Date().toLocaleString()}  |  GDPR · DPDPA 2023 · Dark Patterns`, margin, 58);

  y = 110;
  writeWrapped(`Target: ${audit.target}`, 12, [15, 23, 42], true);
  y += 4;
  writeWrapped(
    `Type: ${audit.targetType}   |   Status: ${audit.status.toUpperCase()}   |   Overall Score: ${audit.score != null ? `${audit.score}/100` : "N/A"}`,
    10,
    [71, 85, 105]
  );
  y += 12;

  // Framework Breakdown
  if (audit.breakdown) {
    ensureSpace(70);
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(margin, y, maxTextWidth, 54, 6, 6, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text("Framework Breakdown", margin + 14, y + 20);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    const summaryLine = Object.entries(audit.breakdown)
      .map(([k, v]) => `${k}: ${v}%`)
      .join("      |      ");
    doc.text(summaryLine, margin + 14, y + 40);
    y += 74;
  }

  // Findings Section
  writeWrapped(`Flagged Compliance Findings (${findings.length})`, 13, [15, 23, 42], true);
  y += 8;

  if (findings.length === 0) {
    writeWrapped("No compliance violations were flagged for this audit.", 10, [100, 116, 139]);
  } else {
    findings.forEach((f, idx) => {
      ensureSpace(120);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y, pageWidth - margin, y);
      y += 14;

      writeWrapped(`${idx + 1}. [${f.severity.toUpperCase()}] ${f.act} — ${f.requirement}`, 11, [30, 64, 175], true);
      y += 4;
      writeWrapped(`What the Act States: ${f.legalProvision}`, 9.5, [51, 65, 85]);
      y += 3;
      writeWrapped(`Why Flagged: ${f.description}`, 9.5, [15, 23, 42]);
      y += 3;
      writeWrapped(`Quoted Evidence: "${f.evidence}"`, 9, [71, 85, 105], false, 8);
      y += 3;
      writeWrapped(`Recommended Fix: ${f.recommendation}`, 9.5, [21, 128, 61]);
      y += 10;
    });
  }

  doc.save(`PrivGuard_Audit_${sanitizeFilename(audit.target)}.pdf`);
}

export async function downloadSummaryReportPdf(
  audits: Audit[],
  findings: Finding[],
  workspaceName: string
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxTextWidth = pageWidth - margin * 2;
  let y = 50;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 50) {
      doc.addPage();
      y = 50;
    }
  };

  const completed = audits.filter((a) => a.status === "completed");
  const scored = completed.filter((a) => a.score != null);
  const avgScore = scored.length > 0 ? Math.round(scored.reduce((acc, a) => acc + (a.score || 0), 0) / scored.length) : 0;
  const criticalCount = findings.filter((f) => f.severity === "Critical").length;

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 84, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text("PrivGuard Executive Compliance Summary", margin, 38);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text(`Workspace: ${workspaceName}  |  Generated ${new Date().toLocaleDateString()}`, margin, 58);

  y = 112;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, maxTextWidth, 56, 6, 6, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Completed Audits: ${completed.length}      |      Avg Score: ${avgScore}/100      |      Total Violations: ${findings.length}      |      Critical: ${criticalCount}`,
    margin + 14,
    y + 33
  );
  y += 80;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text("Historical Audit Ledger", margin, y);
  y += 18;

  if (completed.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text("No completed audits available.", margin, y);
  } else {
    completed.forEach((audit, idx) => {
      ensureSpace(36);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y, pageWidth - margin, y);
      y += 16;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      const targetText = doc.splitTextToSize(`${idx + 1}. ${audit.target}`, maxTextWidth - 130)[0];
      doc.text(targetText, margin, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      const dateStr = new Date(audit.completedAt || audit.createdAt).toLocaleDateString();
      const scoreStr = audit.score != null ? `${audit.score}/100` : "N/A";
      doc.text(`${dateStr}  |  Score: ${scoreStr}`, pageWidth - margin - 135, y);
      y += 14;
    });
  }

  doc.save("PrivGuard_Executive_Compliance_Summary.pdf");
}
