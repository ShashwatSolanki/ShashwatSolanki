"""Run with Python 3.11 on Linux, Go on PATH and a checkout of dock-smith as argv[1]."""

import json
import os
from pathlib import Path
import shutil
import statistics
import subprocess
import sys
import tarfile
import tempfile
import time


def measure(source):
    revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=source, text=True).strip()
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        src = root / "source"
        shutil.copytree(source, src, ignore=shutil.ignore_patterns(".git"))
        if not (src / "go.mod").exists():
            subprocess.run(["go", "mod", "init", "docksmith"], cwd=src, check=True)
        exe = root / "docksmith"
        subprocess.run(["go", "test", "./parser"], cwd=src, check=True)
        subprocess.run(["go", "build", "-o", exe, "."], cwd=src, check=True)
        with tarfile.open(root / "base.tar", "w"):
            pass
        ctx = root / "context"
        ctx.mkdir()
        instructions = ["FROM empty:latest"]
        for i in range(8):
            (ctx / f"part{i}").write_bytes(bytes([i]) * (1024 * 1024))
            instructions.append(f"COPY part{i} /part{i}")
        (ctx / "Docksmithfile").write_text("\n".join(instructions) + "\n")
        times = {"empty": [], "cached": []}
        for trial in range(21):
            with tempfile.TemporaryDirectory(dir=root) as home:
                env = dict(os.environ, HOME=home)
                subprocess.run([exe, "import", "-t", "empty:latest", root / "base.tar"],
                               env=env, cwd=ctx, check=True, stdout=subprocess.DEVNULL)
                for key, label in [("empty", "CACHE MISS"), ("cached", "CACHE HIT")]:
                    start = time.perf_counter_ns()
                    log = subprocess.check_output([exe, "build", "-t", "bench:latest", "."],
                                                  cwd=ctx, env=env, text=True)
                    elapsed = (time.perf_counter_ns() - start) / 1e6
                    if log.count(label) != 8:
                        raise RuntimeError(log)
                    if trial:
                        times[key].append(round(elapsed, 3))
        return {"revision": revision, "go": subprocess.check_output(["go", "version"], text=True).strip(),
                "milliseconds": times, "median": {k: statistics.median(v) for k,v in times.items()}}


if __name__ == "__main__":
    print(json.dumps(measure(Path(sys.argv[1]).resolve()), indent=2))
