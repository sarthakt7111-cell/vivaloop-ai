import json
import logging
from typing import Any, Dict, Optional, Type
import httpx
from pydantic import BaseModel
from app.core.config import get_settings

logger = logging.getLogger(__name__)


class LLMClient:
    """
    Unified AI Provider interface for VivaLoop.
    Supports OpenAI, Google Gemini, and a deterministic Demo Mode when no API key is set.
    """

    def __init__(self):
        self.settings = get_settings()

    @property
    def provider(self) -> str:
        return self.settings.active_ai_provider

    async def generate_json(
        self,
        system_prompt: str,
        user_prompt: str,
        schema_model: Optional[Type[BaseModel]] = None,
        temperature: float = 0.3,
    ) -> Optional[Dict[str, Any]]:
        """
        Calls the configured LLM provider and returns parsed JSON.
        Returns None if provider is 'demo' or if the upstream call fails, allowing
        callers to gracefully fall back to the structured demo engine.
        """
        provider = self.provider
        if provider == "demo":
            return None

        try:
            if provider == "openai" and self.settings.openai_api_key:
                return await self._call_openai(system_prompt, user_prompt, schema_model, temperature)
            if provider == "gemini" and self.settings.gemini_api_key:
                return await self._call_gemini(system_prompt, user_prompt, temperature)
        except Exception as exc:
            logger.warning("LLM call failed (%s), falling back to demo engine: %s", provider, exc)
            return None
        return None

    async def _call_openai(
        self,
        system_prompt: str,
        user_prompt: str,
        schema_model: Optional[Type[BaseModel]],
        temperature: float,
    ) -> Optional[Dict[str, Any]]:
        schema_hint = ""
        if schema_model is not None:
            schema_hint = f"\n\nReturn valid JSON matching this schema:\n{json.dumps(schema_model.model_json_schema(), indent=2)}"

        payload = {
            "model": self.settings.openai_model,
            "temperature": temperature,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": system_prompt + schema_hint},
                {"role": "user", "content": user_prompt},
            ],
        }
        headers = {
            "Authorization": f"Bearer {self.settings.openai_api_key}",
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post("https://api.openai.com/v1/chat/completions", json=payload, headers=headers)
            resp.raise_for_status()
            data = resp.json()
            content = data["choices"][0]["message"]["content"]
            return json.loads(content)

    async def _call_gemini(
        self,
        system_prompt: str,
        user_prompt: str,
        temperature: float,
    ) -> Optional[Dict[str, Any]]:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.settings.gemini_model}:generateContent?key={self.settings.gemini_api_key}"
        )
        payload = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "temperature": temperature,
                "responseMimeType": "application/json",
            },
        }
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text)


llm_client = LLMClient()

