import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    FALKORDB_HOST: str = "localhost"
    FALKORDB_PORT: int = 6379
    FALKORDB_PASSWORD: str = ""

    DEFAULT_TENANT: str = "acme"
    TENANTS: str = "acme,globex"

    MOCK_LLM: bool = True
    OPENROUTER_API_KEY: str = ""
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    ANTHROPIC_API_KEY: str = ""
    LLM_MODEL: str = "meta-llama/llama-3.3-70b-instruct:free"

    USE_VECTOR_SEARCH: bool = True
    EMBEDDING_MODEL: str = "BAAI/bge-small-en-v1.5"

    BACKEND_PORT: int = 8000
    FRONTEND_PORT: int = 3000
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:5173"
    LOG_LEVEL: str = "INFO"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def tenant_list(self) -> List[str]:
        return [t.strip() for t in self.TENANTS.split(",") if t.strip()]

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    def graph_name_for_tenant(self, tenant_id: str) -> str:
        clean_tenant = tenant_id.strip().lower()
        if not clean_tenant.startswith("tenant_"):
            return f"tenant_{clean_tenant}"
        return clean_tenant


settings = Settings()
