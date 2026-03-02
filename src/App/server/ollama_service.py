import httpx
import json
import logging
from typing import AsyncGenerator, Dict, Any, List

logger = logging.getLogger(__name__)

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "llama3.2:1b"

class OllamaService:
    def __init__(self):
        self.model = MODEL_NAME

    async def generate_response(self, prompt: str, system_prompt: str = None, context: List[int] = None, format: str = None) -> Dict[Any, Any]:
        """Generate a complete response from Ollama (non-streaming)"""
        payload = {
            "model": self.model,
            "prompt": prompt,
            "stream": False
        }
        if system_prompt:
            payload["system"] = system_prompt
        if context:
            payload["context"] = context
        if format:
            payload["format"] = format
            
        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                response = await client.post(OLLAMA_URL, json=payload)
                response.raise_for_status()
                return response.json()
            except Exception as e:
                logger.error(f"Error calling Ollama: {e}")
                return {"error": str(e), "response": ""}

    async def generate_stream(self, prompt: str, system_prompt: str = None, context: List[int] = None) -> AsyncGenerator[str, None]:
        """Generate a streaming response from Ollama"""
        payload = {
            "model": self.model,
            "prompt": prompt,
            "stream": True
        }
        if system_prompt:
            payload["system"] = system_prompt
        if context:
            payload["context"] = context

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                async with client.stream("POST", OLLAMA_URL, json=payload) as response:
                    response.raise_for_status()
                    async for chunk in response.aiter_text():
                        if chunk:
                            try:
                                data = json.loads(chunk)
                                if "response" in data:
                                    yield data["response"]
                            except json.JSONDecodeError:
                                pass
            except Exception as e:
                logger.error(f"Error streaming from Ollama: {e}")
                yield f"\n[Error: {str(e)}]"

ollama_service = OllamaService()
