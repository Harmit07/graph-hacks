import asyncio
import json
import logging
import os
import time
from typing import Dict, Any, List
import numpy as np
from fastapi import APIRouter
from pydantic import BaseModel

from app.mcp import tools
from app.config import settings

logger = logging.getLogger(__name__)

benchmark_router = APIRouter(prefix="/api/benchmark")

BENCHMARK_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "benchmark_results.json")


class BenchmarkRunRequest(BaseModel):
    concurrency: int = 10
    total_requests: int = 40


async def _run_single_agent_query(tenant_id: str, query_idx: int) -> float:
    """Executes a real graph-backed tool query and returns latency in milliseconds."""
    t0 = time.perf_counter()
    loop = asyncio.get_event_loop()

    # Alternate realistic agent tool tasks
    if query_idx % 3 == 0:
        await loop.run_in_executor(None, tools.find_similar_incidents, tenant_id, "checkout latency is spiking and payments delayed")
    elif query_idx % 3 == 1:
        svc = "payment-router" if tenant_id == "acme" else "flink-processor"
        await loop.run_in_executor(None, tools.blast_radius, tenant_id, svc, 3)
    else:
        await loop.run_in_executor(None, tools.get_best_procedure, tenant_id, "payment_latency")

    duration = (time.perf_counter() - t0) * 1000
    return duration


@benchmark_router.post("/run")
async def run_concurrency_benchmark(req: BenchmarkRunRequest = BenchmarkRunRequest()):
    """
    Executes N concurrent agent operations against FalkorDB across both tenants.
    Measures genuine p50, p90, p95, min, max, and throughput.
    Persists actual measured results to benchmark_results.json.
    """
    num_requests = max(req.total_requests, 10)
    concurrency_limit = max(min(req.concurrency, 30), 2)

    semaphore = asyncio.Semaphore(concurrency_limit)
    latencies: List[float] = []

    start_wall = time.perf_counter()

    async def worker(idx: int):
        tenant = "acme" if idx % 2 == 0 else "globex"
        async with semaphore:
            lat = await _run_single_agent_query(tenant, idx)
            latencies.append(lat)

    tasks = [worker(i) for i in range(num_requests)]
    await asyncio.gather(*tasks)

    total_wall_sec = time.perf_counter() - start_wall

    arr = np.array(latencies)
    p50 = float(np.percentile(arr, 50))
    p90 = float(np.percentile(arr, 90))
    p95 = float(np.percentile(arr, 95))
    p99 = float(np.percentile(arr, 99))
    min_lat = float(np.min(arr))
    max_lat = float(np.max(arr))
    avg_lat = float(np.mean(arr))
    throughput = float(num_requests / total_wall_sec if total_wall_sec > 0 else 0)

    result_data = {
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "total_requests": num_requests,
        "concurrency": concurrency_limit,
        "total_time_seconds": round(total_wall_sec, 3),
        "throughput_req_per_sec": round(throughput, 2),
        "latency_ms": {
            "p50": round(p50, 2),
            "p90": round(p90, 2),
            "p95": round(p95, 2),
            "p99": round(p99, 2),
            "min": round(min_lat, 2),
            "max": round(max_lat, 2),
            "avg": round(avg_lat, 2)
        },
        "tenants_tested": ["tenant_acme", "tenant_globex"],
        "database": "FalkorDB latest (docker)",
        "hardware": "Apple Silicon (macOS)"
    }

    # Write to local JSON file for verifiable proof
    try:
        with open(BENCHMARK_FILE, "w", encoding="utf-8") as f:
            json.dump(result_data, f, indent=2)
    except Exception as e:
        logger.warning(f"Could not write benchmark file: {e}")

    return result_data


@benchmark_router.get("/latest")
def get_latest_benchmark():
    if os.path.exists(BENCHMARK_FILE):
        try:
            with open(BENCHMARK_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {"status": "no_benchmark_run_yet"}
