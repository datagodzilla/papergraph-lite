"""Draw a small bar chart from a JSON spec as an SVG and a 2x PNG.

The diagram kit (anthropic-doc-visuals) has no chart type, so the coach uses this
script for recorded numbers (outcomes per run, coverage before and after).

Usage:
    python3 bar_chart.py 00_IMAGES/coach-<topic>/fig-<n>-<name>.chart.json

Spec fields:
    title       str, required
    yLabel      str, required
    yMax        int, required (top of the axis; ticks every 1 up to 10, else every yMax/10)
    categories  list[str], required ("\\n" breaks a label onto two lines)
    series      list of 1 or 2 {name, values}; a legend is drawn only for 2
    line        optional {value, label}: a dashed reference line, such as a gate
    source      optional str, printed under the chart

Writes <spec stem>.svg and <spec stem>.png beside the spec (PNG needs rsvg-convert).
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path
from xml.sax.saxutils import escape

INK = "#141413"
SURFACE = "#FAF9F5"
COLORS = ["#B5694B", "#3A73B8"]  # clay, blue: passes the dataviz CVD and contrast checks
FONT = 'font-family="Helvetica, Arial, sans-serif"'


def text(x: float, y: float, s: str, size: int = 13, anchor: str = "middle", extra: str = "") -> str:
    return f'<text x="{x:.1f}" y="{y:.1f}" {FONT} font-size="{size}" fill="{INK}" text-anchor="{anchor}" {extra}>{escape(s)}</text>'


def build(spec: dict) -> str:
    cats: list[str] = spec["categories"]
    series: list[dict] = spec["series"]
    if not 1 <= len(series) <= 2:
        raise ValueError("series must have 1 or 2 entries")
    for s in series:
        if len(s["values"]) != len(cats):
            raise ValueError(f"series {s['name']!r} needs {len(cats)} values")
    y_max = spec["yMax"]
    step = 1 if y_max <= 10 else max(1, round(y_max / 10))

    width = max(720, 170 * len(cats) + 80)
    left, right, top = 64, width - 20, 70 if len(series) == 2 else 52
    plot_bottom = 440
    height = plot_bottom + 70 + (24 if spec.get("source") else 0)

    def y_of(v: float) -> float:
        return plot_bottom - (plot_bottom - top) * v / y_max

    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
        f'<rect width="{width}" height="{height}" fill="{SURFACE}"/>',
        text(width / 2, 26, spec["title"], size=17),
    ]
    if len(series) == 2:
        widths = [18 + 7.2 * len(s["name"]) for s in series]
        lx = width / 2 - (sum(widths) + 32) / 2
        for i, s in enumerate(series):
            out.append(f'<rect x="{lx:.1f}" y="40" width="12" height="12" rx="2" fill="{COLORS[i]}"/>')
            out.append(text(lx + 18, 51, s["name"], anchor="start"))
            lx += widths[i] + 32

    for v in range(0, y_max + 1, step):
        y = y_of(v)
        out.append(f'<path d="M{left},{y:.1f} L{right},{y:.1f}" stroke="#E6E3DA" stroke-width="1"/>')
        out.append(text(left - 10, y + 4.5, str(v), anchor="end"))
    out.append(f'<path d="M{left},{plot_bottom} L{right},{plot_bottom}" stroke="{INK}" stroke-width="1.5"/>')
    out.append(text(18, (top + plot_bottom) / 2, spec["yLabel"], size=14,
                    extra=f'transform="rotate(-90 18 {(top + plot_bottom) / 2:.1f})"'))

    slot = (right - left) / len(cats)
    bar_w = min(100, slot * 0.6 / len(series))
    for ci, cat in enumerate(cats):
        cx = left + slot * (ci + 0.5)
        x0 = cx - bar_w * len(series) / 2
        for si, s in enumerate(series):
            v = s["values"][ci]
            x = x0 + si * bar_w + (2 if si else 0)
            y = y_of(v)
            out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{bar_w - 2:.1f}" height="{plot_bottom - y:.1f}" rx="4" fill="{COLORS[si]}"/>')
            out.append(text(x + (bar_w - 2) / 2, y - 7, f"{v:g}"))
        for li, part in enumerate(cat.split("\n")):
            out.append(text(cx, plot_bottom + 22 + 16 * li, part))

    line = spec.get("line")
    if line:
        y = y_of(line["value"])
        out.append(f'<path d="M{left},{y:.1f} L{right},{y:.1f}" stroke="{INK}" stroke-width="1.5" stroke-dasharray="6,4"/>')
        out.append(text(right, y - 8, line["label"], anchor="end"))

    if spec.get("source"):
        out.append(text(left, height - 12, spec["source"], size=12, anchor="start"))
    out.append("</svg>")
    return "\n".join(out)


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print(__doc__)
        return 2
    spec_path = Path(argv[1])
    spec = json.loads(spec_path.read_text())
    stem = spec_path.name.removesuffix(".json").removesuffix(".chart")
    svg_path = spec_path.with_name(stem + ".svg")
    png_path = spec_path.with_name(stem + ".png")
    svg_path.write_text(build(spec))
    subprocess.run(["rsvg-convert", "-z", "2", str(svg_path), "-o", str(png_path)], check=True)
    print(f"wrote {svg_path} and {png_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
