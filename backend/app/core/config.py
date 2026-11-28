from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "VivaLoop API"
    app_version: str = "1.0.0"

    database_url: str = ""
    jwt_secret_key: str = "vivaloop-dev-secret-key-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7  # 7 days

    ai_provider: str = "auto"  # auto | openai | gemini | demo
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"

    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""

    frontend_url: str = "http://localhost:3000"
    max_upload_size_mb: int = 15

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def active_ai_provider(self) -> str:
        if self.ai_provider != "auto":
            return self.ai_provider
        if self.openai_api_key:
            return "openai"
        if self.gemini_api_key:
            return "gemini"
        return "demo"


@lru_cache
def get_settings() -> Settings:
    return Settings()

