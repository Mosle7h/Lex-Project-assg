from tenacity import retry, wait_exponential, stop_after_attempt, retry_if_exception_type
from typing import Any, Literal
import httpx

from aralects.llm_workflows.lesson import generate_lesson_openai
from aralects.config import config
from aralects.errors import UserFacingError


class LLMError(Exception):
    """Raised when LLM generation fails after retries."""


class AIService:
    """Gateway to LLM workflows (lessons, name suggestions, etc.)."""

    # Retry up to 3 times with exponential back-off (1s, 2s, 4s) on any exception.
    @retry(
        wait=wait_exponential(multiplier=1, min=1, max=8),
        stop=stop_after_attempt(3),
        retry=retry_if_exception_type(Exception),
        reraise=True,
    )
    async def _attempt_generate(
        self, concept_name: str, concept_description: str, system_prompt: str | None = None
    ) -> str:
        # Combine name and description for better context
        full_context = f"Concept: {concept_name}\n\nDescription: {concept_description}"
        return await generate_lesson_openai(full_context, system_prompt)

    async def generate_lesson(
        self, concept_name: str, concept_description: str, system_prompt: str | None = None
    ) -> str:
        """Return HTML lesson content from concept name and description with retries and error handling."""
        try:
            return await self._attempt_generate(concept_name, concept_description, system_prompt)
        except Exception as e:  # noqa: BLE001
            # Log error here if logger available
            raise LLMError("Failed to generate lesson after retries") from e

    async def search_graph(self, node_type: Literal["lexeme", "wordform", "subgloss"], search_term: str) -> list[dict]:
        """Proxy search to AI graph service with error handling.

        Returns the raw JSON dict from the AI service (e.g., {"data": [...]})
        or raises a UserFacingError on failure.
        """
        try:
            base_url = str(config.AI_API_BASE_URL)
            headers = {"Content-Type": "application/json"}
            # Attach API key header if configured
            if config.AI_API_KEY:
                headers["X-API-Key"] = config.AI_API_KEY

            async with httpx.AsyncClient(base_url=base_url, timeout=30.0) as client:
                # Use query params to ensure URL-safe search_term
                response = await client.post(
                    "/v1/search",
                    params={"node_type": node_type, "search_term": search_term},
                    headers=headers,
                )
                response.raise_for_status()
        except httpx.TimeoutException:
            raise UserFacingError("AI search timed out. Please try again.")
        except httpx.HTTPStatusError as e:
            try:
                err_json = e.response.json()
                detail = err_json.get("detail") or err_json.get("error") or e.response.text
            except Exception:
                detail = e.response.text
            raise UserFacingError(f"AI search failed ({e.response.status_code}): {detail}")
        except httpx.RequestError:
            raise UserFacingError("Could not reach AI search service. Please try again.")

        try:
            data = response.json()
        except Exception:
            raise UserFacingError("AI search returned an invalid response.")

        if not isinstance(data, dict):
            raise UserFacingError("AI search returned an unexpected response format.")

        return data.get("data", [])

    async def analyze_word(self, word: str) -> list[dict]:
        """Call AI analyze endpoint and return list of analyses.

        Proxies to /v1/analyze with the required auth header.
        """
        try:
            base_url = str(config.AI_API_BASE_URL)
            headers = {"Content-Type": "application/json"}
            if config.AI_API_KEY:
                headers["X-API-Key"] = config.AI_API_KEY

            async with httpx.AsyncClient(base_url=base_url, timeout=30.0) as client:
                response = await client.post(
                    "/v1/analyze",
                    params={"word": word},
                    headers=headers,
                )
                response.raise_for_status()
        except httpx.TimeoutException:
            raise UserFacingError("AI analyze timed out. Please try again.")
        except httpx.HTTPStatusError as e:
            try:
                err_json = e.response.json()
                detail = err_json.get("detail") or err_json.get("error") or e.response.text
            except Exception:
                detail = e.response.text
            raise UserFacingError(f"AI analyze failed ({e.response.status_code}): {detail}")
        except httpx.RequestError:
            raise UserFacingError("Could not reach AI analyze service. Please try again.")

        try:
            data: Any = response.json()
        except Exception:
            raise UserFacingError("AI analyze returned an invalid response.")

        if not isinstance(data, dict):
            raise UserFacingError("AI analyze returned an unexpected response format.")

        result = data["data"]
        if not isinstance(result, list):
            raise UserFacingError("AI analyze returned an unexpected data payload.")
        return result

    async def add_wf_analysis_to_graph(self, analysis: dict, subgloss: str) -> None:
        """Send the selected analysis to the AI graph with the chosen subgloss.

        The analysis dict is forwarded as-is in the JSON body; no mutation.
        """
        try:
            base_url = str(config.AI_API_BASE_URL)
            headers = {"Content-Type": "application/json"}
            if config.AI_API_KEY:
                headers["X-API-Key"] = config.AI_API_KEY

            async with httpx.AsyncClient(base_url=base_url, timeout=30.0) as client:
                response = await client.post(
                    "/v1/add-wf-analysis-to-graph",
                    params={"subgloss": subgloss},
                    json=analysis,
                    headers=headers,
                )
                response.raise_for_status()
        except httpx.TimeoutException:
            raise UserFacingError("AI add wordform timed out. Please try again.")
        except httpx.HTTPStatusError as e:
            try:
                err_json = e.response.json()
                detail = err_json.get("detail") or err_json.get("error") or e.response.text
            except Exception:
                detail = e.response.text
            raise UserFacingError(f"AI add wordform failed ({e.response.status_code}): {detail}")
        except httpx.RequestError:
            raise UserFacingError("Could not reach AI add wordform service. Please try again.")

    # async def suggest_concept_name(self, concept_description: str) -> str:  # simple stub
    #     prompt = f"Generate a concise concept name (3-5 words) for: {concept_description}"
    #     # For now reuse generate_lesson_openai with prompt1 wrapper
    #     return await generate_lesson_openai(prompt)
