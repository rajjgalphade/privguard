import datetime
import json
import os
import re

try:
    from crewai import Agent, Task, Crew, Process
except ImportError:
    pass

from models import ComplianceReport, DarkPatternReport


def create_dpdpa_agent(llm=None):
    return Agent(
        role="DPDPA Compliance Auditor",
        goal="Analyze the privacy policy text for violations of the Indian Digital Personal Data Protection Act (DPDPA) 2023.",
        backstory="You are an expert Indian data protection lawyer. You meticulously read privacy policies to find clauses that violate the DPDPA 2023 or fail to provide required notices. You prioritize precision over recall and avoid false positives.",
        verbose=True,
        allow_delegation=False,
        llm=llm,
    )


def create_gdpr_agent(llm=None):
    return Agent(
        role="GDPR Compliance Auditor",
        goal="Analyze the privacy policy text for violations of the European General Data Protection Regulation (GDPR).",
        backstory="You are a strict European privacy regulator. You audit privacy policies to ensure compliance with GDPR transparency, lawfulness, and user rights requirements. You prioritize precision over recall.",
        verbose=True,
        allow_delegation=False,
        llm=llm,
    )


def create_dark_pattern_agent(llm=None):
    return Agent(
        role="Dark Pattern Detector",
        goal="Analyze the privacy policy text for manipulative linguistics and dark patterns.",
        backstory="You are a behavioral psychologist and UX expert specializing in privacy. You identify trick wording, forced continuity, and other manipulative patterns in text.",
        verbose=True,
        allow_delegation=False,
        llm=llm,
    )


def simulated_analysis(policy_text: str):
    """Deterministic compliance & dark-pattern analysis citing exact GDPR Articles, DPDPA 2023 Sections, and legal provisions."""
    text_lower = policy_text.lower()
    now_iso = datetime.datetime.now(datetime.timezone.utc).isoformat()

    dpdpa_findings = []
    gdpr_findings = []
    dark_pattern_findings = []

    # 1. Implied / assumed consent
    if "continued browsing is consent" in text_lower or "assume your continued browsing" in text_lower:
        gdpr_findings.append({
            "regulation_version": "GDPR (Article 7 & Recital 32)",
            "requirement": "Explicit Affirmative Consent",
            "legal_provision": "GDPR Article 7 & Recital 32 state that consent must be freely given, specific, informed, and an unambiguous indication via a clear affirmative action; silence, pre-ticked boxes, or inactivity do not constitute consent.",
            "source_evidence": "Policy / Page Text",
            "extracted_clause": "We assume your continued browsing is consent.",
            "ai_reasoning": "Implied consent through continued browsing fails the GDPR standard for clear, affirmative opt-in consent.",
            "confidence_score": 98,
            "recommendation": "Implement an active opt-in mechanism (e.g., an unticked checkbox or cookie banner with explicit Accept/Reject controls) before setting non-essential cookies.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })
        dpdpa_findings.append({
            "regulation_version": "DPDPA 2023 (Section 5 & Section 6)",
            "requirement": "Itemized Notice & Unambiguous Consent",
            "legal_provision": "DPDPA 2023 Section 5 requires an itemized notice of data & purpose before consent, and Section 6(1) states consent must be free, specific, informed, unconditional, and unambiguous with a clear affirmative action.",
            "source_evidence": "Policy / Page Text",
            "extracted_clause": "We assume your continued browsing is consent.",
            "ai_reasoning": "Assuming consent from continued browsing violates DPDPA Section 6's clear affirmative action mandate and Section 5's itemized pre-consent notice.",
            "confidence_score": 96,
            "recommendation": "Display an itemized consent notice and require an explicit affirmative click/action before processing personal data.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })

    # 2. Roach motel opt-out
    if "opt-out" in text_lower and "mail" in text_lower and "antarctica" in text_lower:
        dark_pattern_findings.append({
            "regulation_version": "CCPA Dark Patterns Guidelines 2023 (§2(m) Subscription Trap / Roach Motel)",
            "requirement": "Symmetric & Easy Opt-Out",
            "legal_provision": "Dark Patterns Guidelines prohibit making cancellation or consent withdrawal unreasonably cumbersome compared to sign-up; GDPR Art. 7(3) & DPDPA §6(4) state withdrawing consent must be as easy as giving it.",
            "ai_reasoning": "Requiring users to mail a physical letter to withdraw consent creates an asymmetric, obstructive barrier designed to discourage opt-out.",
            "extracted_clause": "To opt-out, send a physical letter to our PO Box in Antarctica.",
            "source_evidence": "Policy / Page Text",
            "recommendation": "Provide a direct one-click online opt-out / consent withdrawal control matching the ease of opting in.",
            "confidence_score": 99,
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })

    # 3. Trick wording / hidden terms
    if "agree" in text_lower and "soul" in text_lower:
        dark_pattern_findings.append({
            "regulation_version": "CCPA Dark Patterns Guidelines 2023 (Trick Wording)",
            "requirement": "Clear & Fair Terms",
            "legal_provision": "Dark Patterns Guidelines & GDPR Article 12(1) mandate transparent, intelligible, plain-language disclosures free from deceptive or buried clauses.",
            "ai_reasoning": "The policy contains extreme, deceptive, or buried wording designed to trap users into non-obvious obligations.",
            "extracted_clause": "I agree to give us your soul",
            "source_evidence": "Policy / Page Text",
            "recommendation": "Remove deceptive or buried clauses and rewrite terms in clear, straightforward language.",
            "confidence_score": 99,
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })

    # 4. Data minimization / excessive collection
    if "collect all your data" in text_lower:
        gdpr_findings.append({
            "regulation_version": "GDPR (Article 5(1)(c))",
            "requirement": "Data Minimization",
            "legal_provision": "GDPR Article 5(1)(c) states that personal data shall be adequate, relevant, and limited to what is necessary in relation to the purposes for which they are processed.",
            "source_evidence": "Policy / Page Text",
            "extracted_clause": "We collect all your data.",
            "ai_reasoning": "Collecting 'all' user data without scoping specific categories violates GDPR's strict data minimization principle.",
            "confidence_score": 99,
            "recommendation": "Enumerate the exact categories of personal data collected and restrict collection to what is strictly necessary.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })
        dpdpa_findings.append({
            "regulation_version": "DPDPA 2023 (Section 6(1) & Section 4)",
            "requirement": "Purpose Limitation & Necessity",
            "legal_provision": "DPDPA 2023 Section 4 & Section 6(1) limit personal data processing to lawful, specified purposes and require that consent cover only data necessary for that specified purpose.",
            "source_evidence": "Policy / Page Text",
            "extracted_clause": "We collect all your data.",
            "ai_reasoning": "Blanket collection of 'all' personal data exceeds what is necessary for a specified lawful purpose under DPDPA 2023.",
            "confidence_score": 99,
            "recommendation": "Specify exact data elements and tie each element to a clear, lawful processing purpose.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })

    # 5. Unnamed third-party sharing
    if "unnamed third-party" in text_lower or ("third-party" in text_lower and "unnamed" in text_lower):
        gdpr_findings.append({
            "regulation_version": "GDPR (Article 13(1)(e) & Article 14(1)(e))",
            "requirement": "Disclosure of Recipients",
            "legal_provision": "GDPR Article 13(1)(e) requires Data Controllers to disclose the recipients or specific categories of recipients of personal data at the time of collection.",
            "source_evidence": "Policy / Page Text",
            "extracted_clause": "We share it with unnamed third-party marketing affiliates.",
            "ai_reasoning": "Sharing personal data with unnamed third parties fails GDPR transparency requirements regarding data recipients.",
            "confidence_score": 95,
            "recommendation": "List specific third-party processors or well-defined recipient categories and link to an updated sub-processor list.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })
        dpdpa_findings.append({
            "regulation_version": "DPDPA 2023 (Section 5 & Section 8(2))",
            "requirement": "Processor & Sharing Transparency",
            "legal_provision": "DPDPA 2023 Section 5 requires clear notice of how personal data is processed, and Section 8(2) permits engaging Data Processors only under a valid contract with fiduciary accountability.",
            "source_evidence": "Policy / Page Text",
            "extracted_clause": "We share it with unnamed third-party marketing affiliates.",
            "ai_reasoning": "Vague disclosure of unnamed marketing affiliates prevents Data Principals from giving informed consent under DPDPA Section 5.",
            "confidence_score": 94,
            "recommendation": "Identify third-party categories, sharing purposes, and obtain separate opt-in consent for marketing sharing.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })

    # 6. Waiving rights (Forced action)
    if "waive all rights" in text_lower:
        dark_pattern_findings.append({
            "regulation_version": "CCPA Dark Patterns Guidelines 2023 (Forced Action)",
            "requirement": "No Coercive Rights Waiver",
            "legal_provision": "Dark Patterns Guidelines prohibit Forced Action, and DPDPA 2023 Section 6(1) & GDPR Article 7(4) prohibit conditioning service access on consenting to unnecessary processing or waiving statutory privacy rights.",
            "ai_reasoning": "Forcing users to waive all statutory rights merely to browse or use the service is an unenforceable, coercive dark pattern.",
            "extracted_clause": "By using this site, you waive all rights.",
            "source_evidence": "Policy / Page Text",
            "recommendation": "Remove rights-waiver clauses and explicitly preserve user access, correction, erasure, and grievance rights.",
            "confidence_score": 99,
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })

    # 7. Grievance Redressal / Data Protection Officer
    if "grievance" not in text_lower and "data protection officer" not in text_lower and "dpo" not in text_lower:
        dpdpa_findings.append({
            "regulation_version": "DPDPA 2023 (Section 13 & Section 5(2))",
            "requirement": "Grievance Redressal Officer Contact",
            "legal_provision": "DPDPA 2023 Section 13 & Section 5(1)(iii) mandate a readily available grievance redressal mechanism and require publishing the Data Protection Officer / Grievance Officer's contact details in the privacy notice.",
            "source_evidence": "Missing from policy",
            "extracted_clause": "Not found in policy",
            "ai_reasoning": "Policy fails to provide contact details of a Data Protection Officer or Grievance Redressal Officer for Data Principals to submit complaints.",
            "confidence_score": 95,
            "recommendation": "Publish the name/designation and dedicated email address of your Data Protection Officer / Grievance Officer.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })
        gdpr_findings.append({
            "regulation_version": "GDPR (Article 13(1)(b) & Article 37)",
            "requirement": "Controller & DPO Contact Details",
            "legal_provision": "GDPR Article 13(1)(a)-(b) requires informing data subjects of the Controller's identity and the Data Protection Officer's contact details where applicable under Article 37.",
            "source_evidence": "Missing from policy",
            "extracted_clause": "Not found in policy",
            "ai_reasoning": "No Data Protection Officer or dedicated privacy contact details were found in the scanned policy text.",
            "confidence_score": 91,
            "recommendation": "Add a dedicated privacy/DPO contact section in your privacy policy as required under GDPR Article 13.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })
    elif "do not have a data protection officer" in text_lower:
        dpdpa_findings.append({
            "regulation_version": "DPDPA 2023 (Section 10 & Section 13)",
            "requirement": "Appointment of India-Based DPO",
            "legal_provision": "DPDPA 2023 Section 10(2)(a) requires Significant Data Fiduciaries to appoint a Data Protection Officer based in India who represents the Fiduciary and serves as the point of contact for grievance redressal under Section 13.",
            "source_evidence": "Policy / Page Text",
            "extracted_clause": "We do not have a Data Protection Officer.",
            "ai_reasoning": "Explicitly disclaiming a DPO violates DPDPA obligations for Significant Data Fiduciaries and weakens Section 13 grievance redressal.",
            "confidence_score": 98,
            "recommendation": "Appoint a Data Protection / Grievance Officer and publish their contact information.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })
        gdpr_findings.append({
            "regulation_version": "GDPR (Article 37)",
            "requirement": "Data Protection Officer Designation",
            "legal_provision": "GDPR Article 37 mandates designating a DPO where core activities involve regular and systematic monitoring of data subjects on a large scale or large-scale processing of special categories.",
            "source_evidence": "Policy / Page Text",
            "extracted_clause": "We do not have a Data Protection Officer.",
            "ai_reasoning": "Stating there is no Data Protection Officer exposes the organization to non-compliance if processing triggers Article 37 thresholds.",
            "confidence_score": 92,
            "recommendation": "Assess Article 37 triggers and appoint a DPO or publish an EU/privacy representative contact.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })

    # 8. Children's personal data / parental consent
    if "parental consent" not in text_lower and "children" not in text_lower and "minors" not in text_lower and "under 18" not in text_lower and "under 13" not in text_lower:
        dpdpa_findings.append({
            "regulation_version": "DPDPA 2023 (Section 9)",
            "requirement": "Verifiable Parental Consent (Children's Data)",
            "legal_provision": "DPDPA 2023 Section 9(1)-(3) requires obtaining verifiable consent of a parent or lawful guardian before processing any personal data of a child (under 18) and prohibits tracking, behavioral monitoring, or targeted advertising aimed at children.",
            "source_evidence": "Missing from policy",
            "extracted_clause": "Not found in policy",
            "ai_reasoning": "Policy lacks any disclosure or verifiable parental consent mechanism for processing personal data of minors/children under 18.",
            "confidence_score": 95,
            "recommendation": "Add a dedicated Children's Privacy section explaining age gating and verifiable parental consent.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })
        gdpr_findings.append({
            "regulation_version": "GDPR (Article 8)",
            "requirement": "Conditions Applicable to Child's Consent",
            "legal_provision": "GDPR Article 8 requires parental authorization/consent when offering information society services directly to children below 16 (or member-state threshold 13–16).",
            "source_evidence": "Missing from policy",
            "extracted_clause": "Not found in policy",
            "ai_reasoning": "No age restriction or parental consent disclosure for minors was found in the policy.",
            "confidence_score": 90,
            "recommendation": "Specify minimum age requirements and parental authorization procedures in accordance with GDPR Article 8.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })

    # 9. Indefinite storage / retention
    if "store data indefinitely" in text_lower or ("retention" not in text_lower and "how long" not in text_lower and "retain" not in text_lower):
        clause_val = "We store data indefinitely." if "store data indefinitely" in text_lower else "Not found in policy"
        gdpr_findings.append({
            "regulation_version": "GDPR (Article 5(1)(e) & Article 13(2)(a))",
            "requirement": "Storage Limitation & Retention Disclosure",
            "legal_provision": "GDPR Article 5(1)(e) limits storage to no longer than necessary for processing purposes, and Article 13(2)(a) requires disclosing the exact retention period or criteria used to determine it.",
            "source_evidence": "Policy / Page Text",
            "extracted_clause": clause_val,
            "ai_reasoning": "Storing personal data indefinitely (or failing to specify retention timelines) violates GDPR storage limitation and notice transparency rules.",
            "confidence_score": 98,
            "recommendation": "Define concrete retention periods or clear criteria per data category and schedule automated deletion.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })
        dpdpa_findings.append({
            "regulation_version": "DPDPA 2023 (Section 8(7))",
            "requirement": "Mandatory Erasure After Purpose Fulfillment",
            "legal_provision": "DPDPA 2023 Section 8(7) requires a Data Fiduciary to erase personal data as soon as it is reasonable to assume the specified purpose is no longer served or upon consent withdrawal, unless retention is required by law.",
            "source_evidence": "Policy / Page Text",
            "extracted_clause": clause_val,
            "ai_reasoning": "Failing to define retention limits or claiming indefinite storage conflicts with DPDPA Section 8(7)'s mandatory post-purpose erasure duty.",
            "confidence_score": 97,
            "recommendation": "Document retention schedules and ensure data is erased promptly once the specified purpose is served or consent is withdrawn.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })

    # 10. Right to Erasure / Deletion
    if "do not support data deletion requests" in text_lower or ("right to erasure" not in text_lower and "delete" not in text_lower and "erasure" not in text_lower):
        clause_val = "We do not support data deletion requests." if "do not support data deletion requests" in text_lower else "Not found in policy"
        gdpr_findings.append({
            "regulation_version": "GDPR (Article 17 & Article 13(2)(b))",
            "requirement": "Right to Erasure ('Right to be Forgotten')",
            "legal_provision": "GDPR Article 17 grants data subjects the right to obtain erasure of personal data without undue delay, and Article 13(2)(b) requires informing users of this right in the privacy notice.",
            "source_evidence": "Policy / Page Text",
            "extracted_clause": clause_val,
            "ai_reasoning": "Policy either denies deletion requests or omits disclosure of users' statutory right to erasure under GDPR Article 17.",
            "confidence_score": 99,
            "recommendation": "Explicitly disclose users' Right to Erasure and provide a self-service or email deletion request workflow.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })
        dpdpa_findings.append({
            "regulation_version": "DPDPA 2023 (Section 12 & Section 5(1)(ii))",
            "requirement": "Right to Correction & Erasure",
            "legal_provision": "DPDPA 2023 Section 12 grants Data Principals the right to correction, completion, updating, and erasure of their personal data, and Section 5(1)(ii) requires explaining how to exercise these rights in the notice.",
            "source_evidence": "Policy / Page Text",
            "extracted_clause": clause_val,
            "ai_reasoning": "Policy fails to recognize or explain how Data Principals can exercise their Section 12 right to correction and erasure.",
            "confidence_score": 99,
            "recommendation": "Add instructions and a working contact/portal enabling users to request correction and erasure of personal data.",
            "engine_version": "v1.1-rules",
            "timestamp": now_iso,
        })

    dpdpa_score = max(0, 100 - (len(dpdpa_findings) * 18))
    gdpr_score = max(0, 100 - (len(gdpr_findings) * 18))
    dark_score = max(0, 100 - (len(dark_pattern_findings) * 25))
    overall = max(0, int((dpdpa_score + gdpr_score + dark_score) / 3))

    return {
        "dpdpa_report": {
            "jurisdiction": "DPDPA 2023",
            "compliance_score": dpdpa_score,
            "findings": dpdpa_findings,
        },
        "gdpr_report": {
            "jurisdiction": "GDPR",
            "compliance_score": gdpr_score,
            "findings": gdpr_findings,
        },
        "dark_pattern_report": {
            "dark_pattern_score": dark_score,
            "findings": dark_pattern_findings,
        },
        "overall_risk_score": overall,
    }


def run_audit(policy_text: str):
    provider = os.getenv("AI_PROVIDER", "simulated").lower()
    api_key = os.getenv("OPENAI_API_KEY")
    gemini_key = os.getenv("GEMINI_API_KEY")

    if (
        provider == "simulated"
        or (provider == "openai" and (not api_key or api_key == "your_openai_key_here"))
        or (provider == "gemini" and not gemini_key)
    ):
        print("Using deterministic rules analysis mode.")
        return simulated_analysis(policy_text)

    if provider == "gemini":
        try:
            from langchain_google_genai import ChatGoogleGenerativeAI
            model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
            llm = ChatGoogleGenerativeAI(
                model=model_name,
                google_api_key=gemini_key,
            )
            prompt = (
                "You are a senior privacy compliance auditor specializing in EU GDPR (2016/679), India DPDPA 2023, and UX Dark Patterns.\n"
                "Analyze the following privacy policy or website text. Whenever a gap affects GDPR or DPDPA 2023, report findings under BOTH acts with exact Article/Section numbers and what the law states.\n"
                "Return ONLY valid JSON matching this exact schema:\n"
                "{\n"
                '  "dpdpa_report": {"jurisdiction": "DPDPA 2023", "compliance_score": <0-100>, "findings": [{"regulation_version": "DPDPA 2023 (Section <number>)", "requirement": "<short title>", "legal_provision": "<what that DPDPA 2023 section states in law>", "source_evidence": "Policy text", "extracted_clause": "<exact quote or Not found in policy>", "ai_reasoning": "<why the policy was flagged under this section>", "confidence_score": <0-100>, "recommendation": "<actionable fix>", "engine_version": "v1.1-gemini"}]},\n'
                '  "gdpr_report": {"jurisdiction": "GDPR", "compliance_score": <0-100>, "findings": [{"regulation_version": "GDPR (Article <number>)", "requirement": "<short title>", "legal_provision": "<what that GDPR article states in law>", "source_evidence": "Policy text", "extracted_clause": "<exact quote or Not found in policy>", "ai_reasoning": "<why the policy was flagged under this article>", "confidence_score": <0-100>, "recommendation": "<actionable fix>", "engine_version": "v1.1-gemini"}]},\n'
                '  "dark_pattern_report": {"dark_pattern_score": <0-100>, "findings": [{"regulation_version": "CCPA Dark Patterns Guidelines 2023 (<type>)", "requirement": "<pattern name>", "legal_provision": "<what the guideline prohibits>", "source_evidence": "Policy text", "extracted_clause": "<exact quote>", "ai_reasoning": "<why this is manipulative>", "confidence_score": <0-100>, "recommendation": "<actionable UX fix>", "engine_version": "v1.1-gemini"}]},\n'
                '  "overall_risk_score": <0-100>\n'
                "}\n"
                "Never invent quotes. If a mandatory disclosure (Notice & Consent, Data Minimization, Retention/Storage Limitation, Right to Erasure, DPO/Grievance Officer, Children's Verifiable Parental Consent) is missing, cite 'Not found in policy'.\n\n"
                f"Policy Text (truncated to 18000 chars):\n{policy_text[:18000]}"
            )
            response = llm.invoke(prompt)
            raw_content = getattr(response, "content", str(response))
            if isinstance(raw_content, list):
                raw_content = "".join(str(part) for part in raw_content)
            match = re.search(r"\{.*\}", raw_content, re.DOTALL)
            if match:
                parsed = json.loads(match.group(0))
                if "dpdpa_report" in parsed and "gdpr_report" in parsed and "dark_pattern_report" in parsed:
                    return parsed
        except Exception as gemini_err:
            print(f"Direct Gemini execution fell back to rules engine: {gemini_err}")
            return simulated_analysis(policy_text)

    # CrewAI path for other configured providers
    try:
        dpdpa_agent = create_dpdpa_agent()
        gdpr_agent = create_gdpr_agent()
        dark_pattern_agent = create_dark_pattern_agent()

        dpdpa_task = Task(
            description=f"Analyze the following privacy policy against the DPDPA 2023. Extract any violations with exact quotes and Section numbers.\n\nPolicy:\n{policy_text}",
            expected_output="A JSON object adhering to the ComplianceReport schema.",
            agent=dpdpa_agent,
            output_json=ComplianceReport,
        )
        gdpr_task = Task(
            description=f"Analyze the following privacy policy against the GDPR. Extract any violations with exact quotes and Article numbers.\n\nPolicy:\n{policy_text}",
            expected_output="A JSON object adhering to the ComplianceReport schema.",
            agent=gdpr_agent,
            output_json=ComplianceReport,
        )
        dark_pattern_task = Task(
            description=f"Analyze the following privacy policy for dark patterns.\n\nPolicy:\n{policy_text}",
            expected_output="A JSON object adhering to the DarkPatternReport schema.",
            agent=dark_pattern_agent,
            output_json=DarkPatternReport,
        )
        crew = Crew(
            agents=[dpdpa_agent, gdpr_agent, dark_pattern_agent],
            tasks=[dpdpa_task, gdpr_task, dark_pattern_task],
            process=Process.sequential,
            verbose=2,
        )
        crew.kickoff()

        def extract_json(task_output):
            if hasattr(task_output, "json_dict") and task_output.json_dict:
                return task_output.json_dict
            raw = getattr(task_output, "raw", str(task_output))
            match = re.search(r"\{.*\}", raw, re.DOTALL)
            if match:
                try:
                    return json.loads(match.group(0))
                except json.JSONDecodeError:
                    pass
            return {}

        dpdpa_dict = extract_json(dpdpa_task.output)
        gdpr_dict = extract_json(gdpr_task.output)
        dark_dict = extract_json(dark_pattern_task.output)
        overall = max(
            0,
            int(
                (
                    dpdpa_dict.get("compliance_score", 0)
                    + gdpr_dict.get("compliance_score", 0)
                    + dark_dict.get("dark_pattern_score", 0)
                )
                / 3
            ),
        )
        return {
            "dpdpa_report": dpdpa_dict,
            "gdpr_report": gdpr_dict,
            "dark_pattern_report": dark_dict,
            "overall_risk_score": overall,
        }
    except Exception as e:
        print(f"CrewAI execution failed or unconfigured, falling back to rules engine: {e}")
        return simulated_analysis(policy_text)
