import pytest
from unittest.mock import patch
from ssrf_protection import is_safe_url

@pytest.fixture(autouse=True)
def mock_dns():
    with patch('socket.gethostbyname') as mock_gethostbyname:
        def side_effect(hostname):
            if "google.com" in hostname or "google.co.uk" in hostname or "example.com" in hostname or "bbc.co.uk" in hostname:
                return "142.250.190.46" # Safe external IP
            if "localhost" in hostname:
                return "127.0.0.1"
            raise Exception("gaierror")
        mock_gethostbyname.side_effect = side_effect
        yield

def test_safe_urls():
    # Safe external URLs
    assert is_safe_url("https://www.google.com") == True
    assert is_safe_url("http://www.google.com/privacy-policy") == True
    assert is_safe_url("https://www.google.co.uk/path?q=1") == True

def test_unsafe_urls():
    # Localhost / Loopback
    assert is_safe_url("http://localhost:8080") == False
    assert is_safe_url("http://127.0.0.1/admin") == False
    assert is_safe_url("http://0.0.0.0") == False
    assert is_safe_url("http://[::1]") == False
    
    # Internal Network
    assert is_safe_url("http://192.168.1.1") == False
    assert is_safe_url("http://10.20.30.40") == False
    
    # Cloud Metadata endpoints (AWS/GCP)
    assert is_safe_url("http://169.254.169.254/latest/meta-data/") == False
    
    # File scheme (Local File Inclusion)
    assert is_safe_url("file:///etc/passwd") == False
    assert is_safe_url("ftp://server.local") == False
    
    # Unresolvable or invalid URLs
    assert is_safe_url("http://this-domain-surely-does-not-exist-12345.com") == False
