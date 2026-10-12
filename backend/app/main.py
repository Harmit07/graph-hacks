import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.db.connection import get_falkordb_client, list_tenant_graphs
from app.db.seed import seed_all_tenants
from app.api.routes import router
from app.api.benchmark import benchmark_router

logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("mnemo")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing Mnemo On-Call Agent System...")
    try:
        client = get_falkordb_client()
        existing = list_tenant_graphs()
        logger.info(f"Connected to FalkorDB. Existing tenant graphs: {existing}")
        if not existing or len(existing) < len(settings.tenant_list):
            logger.info("Seeding initial tenant graphs (acme & globex)...")
            seed_all_tenants()
    except Exception as e:
        logger.error(f"FalkorDB initialization error during startup: {e}")
    yield
    logger.info("Mnemo Backend shutting down.")


app = FastAPI(
    title="Mnemo - FalkorDB Graph Agent Engine",
    description="On-call incident response multi-agent team whose memory and state lives in FalkorDB",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all for hackathon local dev / container convenience
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
app.include_router(benchmark_router)


@app.get("/")
def root():
    return {
        "service": "Mnemo Agent Engine",
        "version": "1.0.0",
        "docs": "/docs",
        "tenants": settings.tenant_list,
        "default_tenant": settings.DEFAULT_TENANT
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.BACKEND_PORT, reload=True)
