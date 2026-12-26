"""Build a versioned Pages artifact without changing the working tree."""

import argparse
from functools import lru_cache
from hashlib import sha256
from pathlib import Path
import re
import shutil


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

    html = (source / "index.html").read_text(encoding="utf-8")
    html = re.sub(
        r"""(\b(?:src|href)=)(['"])(assets/[\w./-]+|[\w.-]+\.(?:js|css))\2""",
        lambda m: f"{m[1]}{m[2]}{m[3]}?v={version(m[3])}{m[2]}",
        html,
    )
    (output / "index.html").write_bytes(html.encode("utf-8"))
    print(f"Built {output} with {version.cache_info().currsize} versioned assets.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="A new directory for the published site")
    build(Path(__file__).resolve().parents[1], parser.parse_args().output)
