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


def project_pages(source: Path, output: Path, version_html) -> None:
    # The data literal is JSON so the static pages and the interactive index
    # can use one catalogue without a runtime fetch or a JS build tool.
    template = Template((source / "scripts/project.html").read_text(encoding="utf-8"))
    script = (output / "projects.js").read_text(encoding="utf-8").strip()
    projects = json.loads(script.removeprefix("const PROJECTS = ").removesuffix(";"))
    keys = list(projects)
    for i, (key, project) in enumerate(projects.items()):
        if not re.fullmatch(r"[a-z0-9-]+", key):
            raise ValueError(f"Invalid project slug: {key}")
        folder = output / "projects" / key
        folder.mkdir(parents=True)
        flow = "".join(
            f"<li><strong>{escape(step)}</strong><small>{escape(detail)}</small></li>"
            for step, detail in project["flow"]
        )
        links = []
        if "repo" in project:
            links.append(f'<a href="https://github.com/ShashwatSolanki/{escape(project["repo"])}">GitHub ↗</a>')
        if key in {"docksmith", "vedant", "finmate", "aegis", "reconai", "nqueen"}:
            links.append(f'<a href="./#demo-{key}">Try the demo ↓</a>')
        if key in {"docksmith", "vedant", "finmate"}:
            links.append(f'<a href="./#note-{key}">Read my notes ↗</a>')
        next_key = keys[(i + 1) % len(keys)]
        page = template.substitute(
            slug=key, name=escape(project["name"]), summary=escape(project["summary"]),
            period=escape(project.get("period", "")), tech=escape(" · ".join(project["tags"])),
            description=escape(project["desc"]), links="".join(links), flow=flow,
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
