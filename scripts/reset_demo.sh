#!/bin/bash
set -e

echo "🔄 Resetting Mnemo demo state across all tenants..."

# Check if backend is running on port 8000
if curl -s -f "http://localhost:8000/api/health" > /dev/null 2>&1; then
    echo "Triggering API reset endpoint..."
    curl -s -X POST "http://localhost:8000/api/reset-all" | grep -o '"message":"[^"]*"' || echo "Reset invoked."
else
    echo "Backend API not responding on port 8000; executing local DB seed directly..."
    if [ -d ".venv" ]; then
        source .venv/bin/activate
        PYTHONPATH=backend python -m app.db.seed
    elif command -v docker &> /dev/null && docker ps | grep -q "mnemo-backend"; then
        docker exec -it mnemo-backend python -m app.db.seed
    else
        PYTHONPATH=backend python3 -m app.db.seed
    fi
fi

echo "✅ Demo reset complete! Graph state restored to clean initial condition."
