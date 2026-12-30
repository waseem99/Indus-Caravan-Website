"""Audit the private English tour snapshot. Never emit itinerary copy or image bytes."""
import base64
import gzip
import json
import re
from pathlib import Path

rows = json.loads(gzip.decompress(base64.b64decode(Path("source.b64").read_bytes())))["rows"]
filters = json.loads(Path("tools/filters.json").read_text())
assert len(rows) == 50
assert sorted(r["data"]["route"] for r in rows) == sorted(filters["all"])
assets = set()
issues = {key: [] for key in ("areas", "themes", "seoDescription")}
fallback = 0
entries = 0
for row in rows:
    data = row["data"]
    assert all(data[key].strip() for key in ("title", "summary", "duration", "season", "inclusions"))
    assert data["itinerary"] and row["images"]
    for key in issues:
        if not data[key]:
            issues[key].append(data["route"])
    expected = {}
    for day in data["itinerary"]:
        route, _, period = day["period"].rpartition(" · ")
        bounds = [int(d) for d in re.findall(r"\d+", period)]
        assert 1 <= len(bounds) <= 2 and bounds[0] == expected.get(route, 1) and bounds[-1] >= bounds[0], data["route"]
        assert day["description"].strip()
        expected[route] = bounds[-1] + 1
        entries += 1
    assert len(expected) == (3 if data["route"] == "/tour/tour25/" else 1)
    for image in row["images"]:
        assert image["src"].startswith("https://www.induscaravan.com/tour/")
        assert image["alt"].strip()
        fallback += int(image["alt"] == data["title"])
        assets.add(image["src"])
assert entries == 259 and len(assets) == 664
print("Checked", len(rows), "routes,", entries, "ordered entries,", len(assets), "image sources.")
print("Photo references with tour title as alt text", fallback)
for key, paths in issues.items():
    print(key, len(paths), "missing")
