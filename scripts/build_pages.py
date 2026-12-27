"""Build a versioned Pages artifact without changing the working tree."""

import argparse
from functools import lru_cache
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re
import shutil
from string import Template


def study_content(study):
    if not study:
        return "", "", ""
    intro = f'<p class="ownership">{escape(study["role"])}</p>'
    result = ""
    if study.get("proof"):
        result = f'<section class="measure"><h3>{escape(study["proof"])}</h3>'
        for n, (metric, chart) in enumerate(study.get("charts", {}).items()):
            result += f'<div data-metric="{escape(metric)}"{" hidden" if n else ""}>'
            scale = max(row[1] for row in chart)
            for label, value, unit in chart:
                maximum = int(unit[1:]) if unit.startswith("/") else scale
                number = f"{value:.2f}" if unit == "ms" else str(value)
                result += (f'<div class="bar"><span>{escape(label)}</span>'
                           f'<meter min="0" max="{maximum}" value="{value}" aria-label="{escape(label)}"></meter>'
                           f'<b>{number} {escape(unit)}</b></div>')
            result += "</div>"
        result += f'<p>{escape(study["method"])}</p>'
        for label, url in study.get("evidence", []):
            result += f'<a href="{escape(url)}">{escape(label)} ↗</a>'
        result += "</section>"
    notes = '<dl class="journal">'
    for key, label in [("issue", "The constraint"), ("choice", "The trade-off"), ("next", "What I’d test next")]:
        notes += f'<div><dt>{label}</dt><dd>{escape(study[key])}</dd></div>'
    notes += "</dl>"
    if study.get("source"):
        notes += ('<details class="source"><summary>Under the hood</summary>'
                  f'<div><pre><code>{escape(study["code"])}</code></pre>'
                  f'<p>{escape(study["annotation"])}</p></div>'
                  f'<a href="{escape(study["source"])}">Read the source on GitHub ↗</a>')
        if diagram := study.get("diagram"):
            notes += (f'<a href="assets/{diagram}" target="_blank" rel="noopener">'
                      f'<img loading="lazy" src="assets/{diagram}" alt="Full architecture from the project repository">'
                      'Open full diagram ↗</a>')
        notes += "</details>"
    return intro, result, notes


def project_pages(source: Path, output: Path, version_html) -> None:
    # The data literal is JSON so the static pages and the interactive index
    # can use one catalogue without a runtime fetch or a JS build tool.
    template = Template((source / "scripts/project.html").read_text(encoding="utf-8"))
    script = (output / "projects.js").read_text(encoding="utf-8").strip()
    projects = json.loads(script.removeprefix("const PROJECTS = ").removesuffix(";"))
    studies = json.loads((source / "scripts/studies.json").read_text(encoding="utf-8"))
    keys = list(projects)
    for i, (key, project) in enumerate(projects.items()):
        if not re.fullmatch(r"[a-z0-9-]+", key):
            raise ValueError(f"Invalid project slug: {key}")
        folder = output / "projects" / key
        folder.mkdir(parents=True)
        study = studies.get(key)
        intro, result, notes = study_content(study)
        flow = ""
        for n, (step, detail) in enumerate(project["flow"]):
            label = f"<strong>{escape(step)}</strong><small>{escape(detail)}</small>"
            if study:
                label = f'<button data-step="{escape(study["steps"][n])}">{label}</button>'
            flow += f"<li>{label}</li>"
        links = []
        if "repo" in project:
            links.append(f'<a href="https://github.com/ShashwatSolanki/{escape(project["repo"])}">GitHub ↗</a>')
        if key in {"docksmith", "vedant", "finmate", "aegis", "reconai", "nqueen"}:
            links.append(f'<a href="./#demo-{key}">Try the demo ↓</a>')
        if key in {"docksmith", "vedant", "finmate", "aegis"}:
            links.append(f'<a href="./#note-{key}">Read my notes ↗</a>')
        next_key = keys[(i + 1) % len(keys)]
        page = template.substitute(
            slug=key, name=escape(project["name"]), summary=escape(project["summary"]),
            period=escape(project.get("period", "")), tech=escape(" · ".join(project["tags"])),
            description=escape(project["desc"]), links="".join(links), flow=flow,
            intro=intro, result=result, notes=notes,
            points="".join(f"<li>{escape(item)}</li>" for item in project["points"]),
            next_key=next_key, next_name=escape(projects[next_key]["name"]),
        )
        (folder / "index.html").write_text(version_html(page), encoding="utf-8")


def build(source: Path, output: Path) -> None:
    output.mkdir(parents=True, exist_ok=False)
    shutil.copytree(source / "assets", output / "assets")

    @lru_cache(maxsize=None)
    def version(path: str) -> str:
        file = output / path
        if not file.is_file():
            raise FileNotFoundError(f"Missing portfolio asset: {path}")
        return sha256(file.read_bytes()).hexdigest()[:12]

    # Resolve dependencies before hashing their parents: fonts -> CSS,
    # screenshots -> project data, then all scripts and styles -> HTML.
    for file in source.iterdir():
        if file.suffix not in {".css", ".js"} or not file.is_file():
            continue
        text = file.read_text(encoding="utf-8")
        if file.suffix == ".css":
            text = re.sub(
                r"""(url\(['"]?)(assets/[\w./-]+)(?=['"]?\))""",
                lambda m: f"{m[1]}{m[2]}?v={version(m[2])}",
                text,
            )
        if file.name == "projects.js":
            # Gallery paths are relative to assets/ in portfolio.js.
            text = re.sub(
                r"""(['"])([\w./-]+\.(?:png|jpe?g|gif|svg|webp|avif))\1""",
                lambda m: f"{m[1]}{m[2]}?v={version('assets/' + m[2])}{m[1]}",
                text,
            )
        (output / file.name).write_bytes(text.encode("utf-8"))

    def version_html(html):
        if "assets/portfolio-preview.png" in html:
            html = html.replace("assets/portfolio-preview.png", "assets/portfolio-preview.png?v=" +
                                version("assets/portfolio-preview.png"))
        return re.sub(
            r"""(\b(?:src|href)=)(['"])(assets/[\w./-]+|[\w.-]+\.(?:js|css))\2""",
            lambda m: f"{m[1]}{m[2]}{m[3]}?v={version(m[3])}{m[2]}",
            html,
        )

    html = version_html((source / "index.html").read_text(encoding="utf-8"))
    if (source / "scripts/project.html").exists():
        project_pages(source, output, version_html)
    (output / "index.html").write_bytes(html.encode("utf-8"))
    print(f"Built {output} with {version.cache_info().currsize} versioned assets.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="A new directory for the published site")
    build(Path(__file__).resolve().parents[1], parser.parse_args().output)
