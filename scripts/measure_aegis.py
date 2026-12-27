"""Run with the Aegis requirements installed and the repository path as argv[1]."""

from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import statistics
import subprocess
import sys
import tempfile
import time


def benchmark():
    from fastapi.testclient import TestClient
    from app.main import app
    from app.db.base import engine

    result = {}
    try:
        with TestClient(app) as client:
            account = {"email":"owner@sample.test", "password":"sample-only-123"}
            assert client.post("/api/v1/auth/register", json={
                **account, "tenant_name":"Sample", "full_name":"Sample Owner"
            }).status_code == 201
            token = client.post("/api/v1/auth/login", json=account).json()["access_token"]
            headers = {"Authorization": "Bearer " + token}
            for i in range(10):
                assert client.post("/api/v1/projects", headers=headers,
                                   json={"name":f"Example project {i}"}).status_code == 201

            def read(_):
                start = time.perf_counter_ns()
                response = client.get("/api/v1/projects", headers=headers)
                duration = (time.perf_counter_ns() - start) / 1e6
                if response.status_code != 200 or len(response.json()) != 10:
                    raise RuntimeError("Unexpected project list")
                return duration

            for workers in (1, 4):
                with ThreadPoolExecutor(workers) as pool:
                    list(pool.map(read, range(20)))
                    start = time.perf_counter()
                    times = sorted(pool.map(read, range(200)))
                    elapsed = time.perf_counter() - start
                    result[workers] = {"median_ms": round(statistics.median(times), 2),
                                       "p95_ms": round(times[189], 2),
                                       "requests_per_second": round(len(times) / elapsed, 1)}
    finally:
        engine.dispose()
    return result


if __name__ == "__main__":
    source = Path(sys.argv[1]).resolve()
    revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=source, text=True).strip()
    sys.path.insert(0, str(source))
    with tempfile.TemporaryDirectory() as folder:
        previous = Path.cwd()
        try:
            os.chdir(folder)
            os.environ.update(DATABASE_URL="sqlite:///./sample.db", JWT_SECRET="disposable-local-test")
            subprocess.run([sys.executable, "-B", "-m", "pytest", "-p", "no:cacheprovider", "-q",
                            str(source / "tests/test_api.py")],
                           env=dict(os.environ, PYTHONPATH=str(source)), check=True)
            print(json.dumps({"revision": revision, "runs":benchmark()}, indent=2))
        finally:
            os.chdir(previous)
