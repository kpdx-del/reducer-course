"""Check one landscape sheet from Chimo; optionally render a fresh PDF first."""
import argparse
from collections import Counter
import hashlib
import json
import math
from pathlib import Path
import sys

from pypdf import PdfReader

PAPERS = {"A1": (841, 594), "A3": (420, 297)}


def inspect_pdf(path, paper, thin=.25, thick=.50):
    if not 0 < thin < thick or not math.isfinite(thick):
        raise ValueError("expected finite 0 < thin < thick in mm")
    pdf = PdfReader(path)
    if len(pdf.pages) != 1:
        raise ValueError("supply one single-sheet PDF before merging")
    page = pdf.pages[0]
    unit = float(page.user_unit) * 25.4 / 72
    size = [round(float(v) * unit, 3) for v in (page.cropbox.width, page.cropbox.height)]
    issues = []
    if page.rotation or any(abs(x-y) > .1 for x,y in zip(size, PAPERS[paper])):
        issues.append("PAPER_OR_ROTATION")
    stack, counts = [], Counter()
    pen, scale = 1., 1.
    def mark(name):
        if name not in issues:
            issues.append(name)
    ops = page.get_contents()
    for args, op in (ops.operations if ops is not None else []):
        if op == b"q":
            stack.append((pen, scale))
        elif op == b"Q":
            pen, scale = stack.pop()
        elif op == b"cm":
            a,b,c,d = map(float,args[:4])
            if abs(a*c+b*d) > 1e-7 or abs(math.hypot(a,b)-math.hypot(c,d)) > 1e-7:
                mark("CHECK_NONUNIFORM_TRANSFORM")
            scale *= math.hypot(a,b)
        elif op == b"w":
            pen = float(args[0])
        elif op in (b"S",b"s",b"B",b"B*",b"b",b"b*"):
            counts[round(pen*scale*unit, 4)] += 1
        elif op in (b"Do", b"INLINE IMAGE"):
            mark("CHECK_EMBEDDED_CONTENT")
        elif op == b"gs":
            state = page["/Resources"]["/ExtGState"][args[0]]
            if "/LW" in state:
                pen = float(state["/LW"])
    if stack:
        mark("CHECK_GRAPHICS_STATE")
    for target, label in ((thin, "THIN"), (thick, "THICK")):
        if not any(abs(t-target) <= min(.01, (thick-thin)/3) for t in counts):
            mark("CHECK_" + label + "_PEN")
    return dict(file=path.name, sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                mm=size, expected_mm=[thin, thick], stroke_operations_mm=dict(counts),
                issues=issues, status="review")


def render(chimo, dxf, pdf, paper, k):
    if not math.isfinite(k) or k <= 0 or dxf.suffix.lower() != ".dxf":
        raise ValueError("expected a DXF and a positive model units / paper mm ratio")
    if not (chimo/"scripts"/"render_dxf.py").is_file():
        raise ValueError("use the trusted Chimo root")
    if pdf.exists():
        raise FileExistsError(pdf)
    sys.path.insert(0, str(chimo.resolve()/"scripts"))
    import render_dxf
    original = render_dxf.EngineeringBackend

    class PaperPens(original):
        def get_lineweight(self, properties):
            return properties.lineweight * 72 / 25.4

    try:
        render_dxf.EngineeringBackend = PaperPens
        render_dxf.render_many(dxf, [pdf], paper=paper, scale=1/k, margin=0)
    finally:
        render_dxf.EngineeringBackend = original


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--paper", choices=PAPERS, required=True)
    ap.add_argument("--pdf", type=Path, required=True)
    ap.add_argument("--thin", type=float, default=.25)
    ap.add_argument("--thick", type=float, default=.50)
    ap.add_argument("--dxf", type=Path)
    ap.add_argument("--chimo", type=Path)
    ap.add_argument("--units", type=float)
    args = ap.parse_args()
    if args.pdf.suffix.lower() != ".pdf":
        ap.error("expected a .pdf path")
    flags = [v is not None for v in (args.dxf, args.chimo, args.units)]
    if all(flags):
        render(args.chimo, args.dxf, args.pdf, args.paper, args.units)
    elif any(flags):
        ap.error("to render, pass --dxf, --chimo and --units together")
    report = inspect_pdf(args.pdf, args.paper, args.thin, args.thick)
    print(json.dumps(report, ensure_ascii=True))
    return int(bool(report["issues"]))


if __name__ == "__main__":
    raise SystemExit(main())

