#!/bin/bash
set -e

echo "🌱 Seeding FalkorDB multi-tenant graphs (tenant_acme & tenant_globex)..."
if [ -d ".venv" ]; then
    source .venv/bin/activate
    PYTHONPATH=backend python -m app.db.seed
elif command -v docker &> /dev/null && docker ps | grep -q "mnemo-backend"; then
    docker exec -it mnemo-backend python -m app.db.seed
else
    PYTHONPATH=backend python3 -m app.db.seed
fi

echo "✅ Seeding complete!"
