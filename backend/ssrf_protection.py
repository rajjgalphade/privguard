import ipaddress
import os
import socket
from urllib.parse import urlparse

BLOCKED_METADATA_HOSTS = {
    "169.254.169.254",
    "169.254.169.253",
    "metadata.google.internal",
    "metadata.azure.internal",
    "metadata",
    "localhost",
}


def _is_forbidden_ip(ip_obj: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.ipv4_mapped is not None:
        if _is_forbidden_ip(ip_obj.ipv4_mapped):
            return True
    if (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    ):
        return True
    # Block Carrier-Grade NAT (100.64.0.0/10)
    if isinstance(ip_obj, ipaddress.IPv4Address):
        if ip_obj in ipaddress.ip_network("100.64.0.0/10"):
            return True
    return False


def is_safe_url(url: str) -> bool:
    """
    Validates a URL against Server-Side Request Forgery (SSRF).
    Blocks localhost, private/reserved/CGNAT/IPv6-mapped IP ranges, cloud metadata endpoints,
    embedded credentials, and non-HTTP(S) schemes.
    """
    allow_local_dev = os.getenv("ALLOW_LOCAL_DEV", "false").lower() == "true"

    try:
        parsed_url = urlparse(url)
        if parsed_url.scheme not in ("http", "https"):
            return False
        if parsed_url.username or parsed_url.password:
            return False

        hostname = (parsed_url.hostname or "").strip().lower().rstrip(".")
        if not hostname:
            return False

        if allow_local_dev and hostname in ("localhost", "127.0.0.1", "::1"):
            return True

        if hostname in BLOCKED_METADATA_HOSTS or hostname.endswith(".internal"):
            return False

        if not allow_local_dev and parsed_url.port and parsed_url.port not in (80, 443):
            return False

        # If literal IP, validate directly before DNS lookup
        try:
            literal_ip = ipaddress.ip_address(hostname)
            if _is_forbidden_ip(literal_ip):
                return allow_local_dev
            return True
        except ValueError:
            pass

        # Resolve ALL IPv4 + IPv6 DNS records and fail if any returned IP is forbidden
        try:
            addr_infos = socket.getaddrinfo(hostname, None, type=socket.SOCK_STREAM)
        except socket.gaierror:
            return False

        if not addr_infos:
            return False

        for info in addr_infos:
            ip_raw = info[4][0].split("%")[0]
            ip_obj = ipaddress.ip_address(ip_raw)
            if _is_forbidden_ip(ip_obj):
                return False

        return True
    except Exception:
        return False
