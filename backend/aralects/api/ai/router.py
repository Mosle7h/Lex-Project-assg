from typing import Literal

from fastapi import APIRouter
from fastapi import Depends

from aralects.services.ai_service import AIService
from aralects.response_models import SuccessResponse

router = APIRouter(prefix="/ai", tags=["AI"])


@router.post("/graph-search")
async def graph_search(
    node_type: Literal["lexeme", "wordform", "subgloss"],
    search_term: str,
    ai_service: AIService = Depends(),
) -> SuccessResponse[list[dict]]:
    response = await ai_service.search_graph(node_type, search_term)
    return SuccessResponse(data=response)


@router.post("/analyze")
async def analyze_word(
    word: str,
    ai_service: AIService = Depends(),
) -> SuccessResponse[list[dict]]:
    analyses = await ai_service.analyze_word(word)
    return SuccessResponse(data=analyses)


@router.post("/add-wf-analysis-to-graph")
async def add_wf_analysis_to_graph(
    subgloss: str,
    analysis: dict,
    ai_service: AIService = Depends(),
) -> SuccessResponse[None]:
    await ai_service.add_wf_analysis_to_graph(analysis=analysis, subgloss=subgloss)
    return SuccessResponse(data=None)
