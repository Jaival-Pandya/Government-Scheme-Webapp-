#!/usr/bin/env python3
"""Post-process BenefitBridge_Deployment_Guide.docx:
remove the duplicated cached first line inside the TOC field paragraph.

The docx-js TableOfContents field paragraph carries a first text run
("1. System Overview") that renders as a duplicate of the first injected
placeholder entry below it. We delete that text run (keep the field chars)
so the TOC shows each heading exactly once.
"""
import re
import shutil
import zipfile
import os

DOCX = "/home/z/my-project/download/BenefitBridge_Deployment_Guide.docx"
TMP = "/tmp/docx-patch"

shutil.rmtree(TMP, ignore_errors=True)
os.makedirs(TMP)
with zipfile.ZipFile(DOCX) as z:
    z.extractall(TMP)

doc_path = os.path.join(TMP, "word", "document.xml")
xml = open(doc_path, encoding="utf-8").read()

# The TOC field paragraph: contains fldChar begin + instrText TOC + separate,
# followed by a plain text run (the cached first entry) and a PAGEREF field.
# Find paragraphs styled TOC1/TOC2/TOC3 that contain fldCharType="begin" AND instrText TOC
paras = list(re.finditer(
    r'<w:p\b[^>]*>(?:(?!</w:p>).)*?fldCharType="begin"(?:(?!</w:p>).)*?<w:instrText[^>]*>\s*TOC(?:(?!</w:p>).)*?</w:p>',
    xml, re.S))
print(f"TOC field paragraphs found: {len(paras)}")
if len(paras) != 1:
    raise SystemExit("Unexpected structure: expected exactly 1 TOC field paragraph")

p = paras[0].group(0)
# Within this paragraph, remove plain <w:t> text runs that are NOT instrText.
# Those runs render as the duplicated cached line. Keep runs with fldChar/instrText/tab.
runs = re.findall(r'<w:r\b.*?</w:r>', p, re.S)
removed = 0
for r in runs:
    has_fld = 'fldChar' in r
    has_instr = 'instrText' in r
    has_text = re.search(r'<w:t[^>]*>([^<]*)</w:t>', r)
    if not has_fld and not has_instr and has_text and has_text.group(1).strip():
        p = p.replace(r, "", 1)
        removed += 1
print(f"removed {removed} cached text run(s)")

if removed:
    xml = xml[:paras[0].start()] + p + xml[paras[0].end():]
    open(doc_path, "w", encoding="utf-8").write(xml)

# Re-zip
out = DOCX
new = out + ".new"
with zipfile.ZipFile(new, "w", zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk(TMP):
        for f in files:
            full = os.path.join(root, f)
            rel = os.path.relpath(full, TMP)
            z.write(full, rel)
os.replace(new, out)
print("patched:", out)
