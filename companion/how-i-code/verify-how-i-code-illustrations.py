#!/usr/bin/env python3
"""Check both variants' plotted observations exactly, and verify data coordinates."""
import argparse, json, pathlib, xml.etree.ElementTree as ET, math
p=argparse.ArgumentParser();p.add_argument("data",type=pathlib.Path);p.add_argument("--assets",type=pathlib.Path,default=pathlib.Path(__file__).parent/"src/components/how-i-code/editorial");a=p.parse_args()
d=json.loads(a.data.read_text()); ns={"s":"http://www.w3.org/2000/svg"}
obs={(g["key"],o["task"]):o["seconds"] for g in d["groups"] for o in g["observations"]}
paid={g["key"]:(g["mean"],g["cost"]) for g in d["groups"] if g["cost"] is not None}
for variant in ("wide","narrow"):
    nodes=ET.parse(a.assets/f"latency-{variant}.svg").findall(".//s:circle[@data-seconds]",ns)
    read={(e.attrib["data-workflow"],e.attrib["data-task"]):float(e.attrib["data-seconds"]) for e in nodes}
    assert len(nodes)==36 and read==obs
    left,right=(177,636) if variant=="wide" else (10,340)
    for e in nodes:
        x=left+(right-left)*float(e.attrib["data-seconds"])/110
        assert math.isclose(float(e.attrib["cx"]),x,abs_tol=.006)
    nodes=ET.parse(a.assets/f"cost-{variant}.svg").findall(".//s:circle[@data-cost]",ns)
    read={e.attrib["data-workflow"]:(float(e.attrib["data-mean"]),float(e.attrib["data-cost"])) for e in nodes}
    assert len(nodes)==5 and read==paid
    left,right,top,bottom=(52,695,32,274) if variant=="wide" else (37,337,35,297)
    for e in nodes:
        m,c=read[e.attrib["data-workflow"]]
        assert math.isclose(float(e.attrib["cx"]),left+(right-left)*m/85,abs_tol=.006)
        assert math.isclose(float(e.attrib["cy"]),bottom-(bottom-top)*c*100/2.1,abs_tol=.006)
for name in ("stack","delegation","latency","cost"):
    for variant in ("wide","narrow"):
        root=ET.parse(a.assets/f"{name}-{variant}.svg").getroot()
        assert root.find("s:title",ns) is not None and root.find("s:desc",ns) is not None
print("Verified 36 latency points and 5 cost points in each responsive variant; 8 valid accessible SVGs.")
