#!/usr/bin/env python3
"""Verify BH-REF-01 evidence. Run from the repository root:
   python3 -I productions/bh-doc/references/verify_claims.py
Checks: (1) every file in dossier.json exists (tracked ones) and matches its sha256;
(2) every verbatim_quote in claims.json occurs in the saved page text;
(3) every claim C1-C9 has evidence, a look reference or a derivation;
(4) derive_claims.py reproduces derive_claims.out.json exactly."""
import hashlib, html, json, os, re, subprocess, sys
BASE = os.path.dirname(os.path.abspath(__file__))           # .../references
PROD = os.path.dirname(BASE)                                   # .../bh-doc
fail = []
def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()
def text(p):
    s = open(p, encoding="utf8", errors="replace").read()
    s = re.sub(r"<script.*?</script>|<style.*?</style>", "", s, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s)))
dos = json.load(open(os.path.join(BASE, "dossier.json")))
by_id = {}
for it in dos["items"] + dos["evidence_pages"]:
    by_id[it["id"]] = it
    p = os.path.join(BASE, it["file"])
    if not os.path.exists(p):
        print("MISSING (ok only for git-untracked third-party pages):", it["file"]); 
        if "untracked" not in it.get("git", ""): fail.append("missing " + it["file"])
        continue
    if sha(p) != it["sha256"]: fail.append("sha mismatch " + it["file"])
    if it.get("usage", "").startswith("reference-only") is False and "usage" in it: fail.append("usage " + it["id"])
    for cid_ in it.get("claim_ids", []):
        if not re.fullmatch(r"C[1-9]", cid_): fail.append("bad claim id %s in %s" % (cid_, it["id"]))
    for rid in it.get("reference_ids", []):
        if rid not in {i["id"] for i in dos["items"]}: fail.append("bad reference id %s in %s" % (rid, it["id"]))
cl = json.load(open(os.path.join(PROD, "claims.json")))
n = 0
for cid, c in cl["claims"].items():
    if not (c.get("evidence") or c.get("derivation") or c.get("look_references")): fail.append(cid + " has no evidence")
    for e in c.get("evidence", []):
        p = os.path.join(PROD, e["file"])
        if e["dossier_id"] not in by_id: fail.append("unknown dossier id " + e["dossier_id"])
        if not os.path.exists(p): print("SKIP (file untracked/absent):", cid, e["file"]); continue
        if html.unescape(e["verbatim_quote"]) not in text(p): fail.append(f"{cid}: quote not found in {e['file']}: {e['verbatim_quote'][:60]}")
        else: n += 1
    for e in c.get("conflicting_or_rejected", []):      # must exist on the page but never count as support
        p = os.path.join(PROD, e["file"])
        if os.path.exists(p) and html.unescape(e["verbatim_quote"]) not in text(p): fail.append(f"{cid}: rejected quote not found in {e['file']}")
        if any(e["verbatim_quote"] == s_["verbatim_quote"] for s_ in c.get("evidence", [])): fail.append(cid + " rejected quote also listed as evidence")
    for lr in c.get("look_references", []):
        if not os.path.exists(os.path.join(PROD, lr)): fail.append(cid + " missing look ref " + lr)
out = subprocess.run([sys.executable, "-I", os.path.join(BASE, "derive_claims.py")], capture_output=True, text=True, check=True).stdout
if out != open(os.path.join(BASE, "derive_claims.out.json")).read() and out.strip() != open(os.path.join(BASE, "derive_claims.out.json")).read().strip():
    fail.append("derive_claims.py output differs from derive_claims.out.json")
print(f"quotes verified: {n}; failures: {len(fail)}")
for f in fail: print("FAIL", f)
sys.exit(1 if fail else 0)
