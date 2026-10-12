#!/bin/bash
set -e

echo "⚡ Running Mnemo multi-tenant concurrency benchmark..."
if [ -d ".venv" ]; then
    source .venv/bin/activate
    PYTHONPATH=backend python -m app.api.benchmark
elif command -v docker &> /dev/null && docker ps | grep -q "mnemo-backend"; then
    docker exec -it mnemo-backend python -m app.api.benchmark
else
    PYTHONPATH=backend python3 -m app.api.benchmark
fi

echo "📊 Results saved to benchmark_results.json"
