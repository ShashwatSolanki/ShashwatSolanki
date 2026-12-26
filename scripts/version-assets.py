"""Run before committing CSS or JS changes to refresh the static page's cache keys."""

from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / "index.html"


def version(match):
    path = match["path"]
    blob = subprocess.check_output(
        ["git", "hash-object", "--", path], cwd=ROOT, text=True
    ).strip()
    return f'{match["attr"]}"{path}?v={blob[:10]}"'


if __name__ == "__main__":
    html = PAGE.read_bytes().decode("utf-8")
    updated = re.sub(
        r'(?P<attr>href=|src=)"(?P<path>[\w.-]+\.(?:css|js))(?:\?v=[a-f0-9]+)?"',
        version,
        html,
    )
    if updated != html:
        PAGE.write_bytes(updated.encode("utf-8"))
