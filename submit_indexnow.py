#!/usr/bin/env python3
"""
Automated IndexNow Submitter for https://ramyachandrachambers.com/
Dynamically reads all canonical URLs from sitemap.xml so submissions stay 100% synced.
"""
import os
import re
import json
import ssl
import urllib.request

HOST = "ramyachandrachambers.com"
KEYS = [
    "4a8f9c2d1e7b304586f0a12e34d56789",
    "8796e635b2be4fbb80453e5cd791ed92"
]

def load_urls_from_sitemap():
    sm_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sitemap.xml")
    with open(sm_path, "r", encoding="utf-8") as f:
        return re.findall(r"<loc>(https://[^<]+)</loc>", f.read())

URL_LIST = load_urls_from_sitemap()

ENDPOINTS = [
    "https://api.indexnow.org/indexnow",
    "https://www.bing.com/indexnow",
    "https://yandex.com/indexnow",
    "https://search.seznam.cz/indexnow"
]

def submit():
    ctx = ssl.create_default_context()
    headers = {
        "Content-Type": "application/json; charset=utf-8",
        "User-Agent": "IndexNowSubmitter/1.0 (ramyachandrachambers.com)"
    }
    for key in KEYS:
        key_location = f"https://{HOST}/{key}.txt"
        payload = {"host": HOST, "key": key, "keyLocation": key_location, "urlList": URL_LIST}
        data = json.dumps(payload).encode("utf-8")
        print(f"\n--- Submitting with Key: {key} ---")
        for endpoint in ENDPOINTS:
            print(f"Submitting {len(URL_LIST)} URLs to {endpoint}...")
            try:
                req = urllib.request.Request(endpoint, data=data, headers=headers, method="POST")
                with urllib.request.urlopen(req, context=ctx, timeout=10) as response:
                    print(f"  Status: {response.getcode()} OK")
            except urllib.error.HTTPError as e:
                print(f"  HTTPError: {e.code} - {e.reason}")
            except Exception as e:
                print(f"  Error: {e}")

if __name__ == "__main__":
    submit()
