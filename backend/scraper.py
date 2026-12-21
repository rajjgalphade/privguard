import os
import urllib.parse
import httpx
from lxml import html as lxml_html
from ssrf_protection import is_safe_url

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None

PRIVACY_KEYWORDS = ["privacy", "gdpr", "dpdp", "dpa", "cookie", "legal", "terms"]
NEGATIVE_KEYWORDS = ["blog", "careers", "jobs", "about", "contact", "login", "signup"]


def calculate_relevance_score(url: str, text: str) -> int:
    score = 0
    url_lower = url.lower()
    text_lower = text.lower()

    for kw in PRIVACY_KEYWORDS:
        if kw in url_lower:
            score += 5
        if kw in text_lower:
            score += 2

    for kw in NEGATIVE_KEYWORDS:
        if kw in url_lower:
            score -= 5

    return score


def _extract_text_and_links(raw_html: str, base_url: str) -> tuple[str, list[str]]:
    doc = lxml_html.fromstring(raw_html)
    for bad in doc.xpath("//script|//style|//noscript|//svg"):
        bad.drop_tree()
    text = " ".join(doc.xpath("//body//text()") or doc.xpath("//text()"))
    cleaned = "\n".join(line.strip() for line in text.splitlines() if line.strip())

    links: list[str] = []
    for href in doc.xpath("//a/@href"):
        if not href:
            continue
        abs_url = urllib.parse.urljoin(base_url, href).split("#")[0]
        if abs_url.startswith("http"):
            links.append(abs_url)
    return cleaned, links


def _crawl_http_fallback(start_url: str, max_depth: int = 2, max_pages: int = 6) -> str:
    """Lightweight SSRF-safe HTTP crawler when Chromium/Playwright is unavailable."""
    visited: set[str] = set()
    queue: list[tuple[str, int]] = [(start_url, 0)]
    extracted_texts: list[str] = []
    last_error: str | None = None
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Upgrade-Insecure-Requests": "1",
    }

    with httpx.Client(follow_redirects=True, timeout=15.0, headers=headers) as client:
        while queue and len(visited) < max_pages:
            current_url, depth = queue.pop(0)
            if current_url in visited or depth > max_depth or not is_safe_url(current_url):
                continue

            visited.add(current_url)
            try:
                resp = client.get(current_url)
                final_url = str(resp.url)
                if not is_safe_url(final_url):
                    last_error = "Redirected URL failed SSRF security validation."
                    continue
                if resp.status_code in (401, 403, 429):
                    last_error = (
                        f"Target site returned HTTP {resp.status_code} (bot protection or access restriction). "
                        "Use New Audit -> Paste Policy Text or Upload Document (.pdf/.txt) instead."
                    )
                    continue
                if resp.status_code >= 400:
                    last_error = f"Target site returned HTTP {resp.status_code}."
                    continue
                if "text/html" not in resp.headers.get("content-type", "") and "text/plain" not in resp.headers.get("content-type", ""):
                    last_error = "Target URL did not return readable HTML or plain text."
                    continue

                if "text/plain" in resp.headers.get("content-type", ""):
                    text_content, hrefs = resp.text.strip(), []
                else:
                    text_content, hrefs = _extract_text_and_links(resp.text, final_url)

                if depth > 0 and calculate_relevance_score(final_url, "") < 3:
                    continue

                if text_content:
                    extracted_texts.append(f"--- SOURCE: {final_url} ---\n{text_content}\n")

                if depth < max_depth:
                    for clean_url in hrefs:
                        if is_safe_url(clean_url) and clean_url not in visited and calculate_relevance_score(clean_url, "") >= 3:
                            queue.append((clean_url, depth + 1))
            except httpx.TimeoutException:
                last_error = (
                    "Target website timed out (likely blocking automated requests with WAF/anti-bot protection). "
                    "Copy the Privacy Policy text or upload its PDF via New Audit -> Paste Policy Text or Upload Document."
                )
                continue
            except Exception as exc:
                last_error = f"Could not fetch target URL ({type(exc).__name__})."
                continue

    joined = "\n\n".join(extracted_texts)
    if not joined and last_error and os.getenv("ALLOW_LOCAL_DEV", "false").lower() != "true":
        raise ValueError(last_error)
    return joined


def crawl_privacy_policies(start_url: str, max_depth: int = 2) -> str:
    """
    Crawls a URL for privacy-relevant links up to max_depth.
    Includes strict SSRF protection, Playwright primary crawl, and lightweight HTTP fallback.
    """
    if not is_safe_url(start_url):
        raise ValueError(f"URL {start_url} failed SSRF security checks.")

    visited: set[str] = set()
    queue: list[tuple[str, int]] = [(start_url, 0)]
    extracted_texts: list[str] = []

    if sync_playwright is not None:
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(headless=True)
                context = browser.new_context(
                    user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
                )
                page = context.new_page()

                while queue and len(visited) < 8:
                    current_url, depth = queue.pop(0)

                    if current_url in visited or depth > max_depth:
                        continue

                    visited.add(current_url)
                    page.goto(current_url, wait_until="domcontentloaded", timeout=30000)
                    text_content = page.evaluate("document.body.innerText")

                    if depth > 0 and calculate_relevance_score(current_url, "") < 3:
                        continue

                    extracted_texts.append(f"--- SOURCE: {current_url} ---\n{text_content}\n")

                    if depth < max_depth:
                        hrefs = page.evaluate(
                            "() => Array.from(document.querySelectorAll('a')).map(a => a.href)"
                        )
                        for href in hrefs:
                            if href and href.startswith("http"):
                                clean_url = href.split("#")[0]
                                if is_safe_url(clean_url) and clean_url not in visited:
                                    queue.append((clean_url, depth + 1))

                browser.close()
                if extracted_texts:
                    return "\n\n".join(extracted_texts)
        except Exception as e:
            print(f"Playwright scrape fallback triggered: {e}")

    http_result = _crawl_http_fallback(start_url, max_depth=max_depth)
    if http_result:
        return http_result

    if os.getenv("ALLOW_LOCAL_DEV", "false").lower() == "true":
        return "This is a simulated privacy policy because scraping failed. We collect all your data. We share it with unnamed third-party marketing affiliates. By using this site, you waive all rights. We do not have a Data Protection Officer. We store data indefinitely. We do not support data deletion requests."
    return ""
