#!/usr/bin/env python3
"""Remove the duplicate first TOC entry from the docx.

Structure produced by docx-js + add_toc_placeholders.py:
  <w:p> fldChar begin / instrText / separate / <w:hyperlink _Toc1>Entry1</w:hyperlink> </w:p>
  <w:p> Entry1 plain placeholder with page number </w:p>   <- script-injected
  ... 11 more plain entries ...
The hyperlink copy renders next to the placeholder copy, duplicating the first
entry. Fix: delete the <w:hyperlink> element from the first paragraph, keeping
the field begin/instrText/separate markers intact.
"""
import re
import shutil
import sys
import zipfile

path = sys.argv[1] if len(sys.argv) > 1 else "/home/z/my-project/download/BenefitBridge_Security_Report.docx"

with zipfile.ZipFile(path) as z:
    xml = z.read("word/document.xml").decode("utf-8")

sep = xml.find('w:fldCharType="separate"')
if sep == -1:
    print("no TOC field found")
    sys.exit(1)

# hyperlink elements after the separate marker, in document order
hyper_re = re.compile(r'<w:hyperlink\b[^>]*w:anchor="_Toc\d+"[^>]*>.*?</w:hyperlink>', re.DOTALL)
m = hyper_re.search(xml, sep)
if not m:
    print("no hyperlink entry found — nothing to do")
    sys.exit(0)

frag = m.group(0)
if "PAGEREF" not in frag:
    print("first hyperlink has no PAGEREF — unexpected, aborting")
    sys.exit(1)

xml = xml[: m.start()] + xml[m.end():]

tmp = path + ".tmp"
with zipfile.ZipFile(path) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        if item.filename == "word/document.xml":
            zout.writestr(item, xml)
        else:
            zout.writestr(item, zin.read(item.filename))
shutil.move(tmp, path)

# verify: exactly one visible '1. Executive Summary' inside the field region
with zipfile.ZipFile(path) as z:
    xml2 = z.read("word/document.xml").decode("utf-8")
b = xml2.find('w:fldCharType="begin"')
e = xml2.rfind('w:fldCharType="end"')
count = re.findall(r"<w:t[^>]*>1\. Executive Summary</w:t>", xml2[b:e])
print(f"done — visible '1. Executive Summary' entries in TOC field: {len(count)}")
sys.exit(0 if len(count) == 1 else 1)
