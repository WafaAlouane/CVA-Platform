"""Resume + classification des news collectees.

Utilise le LLM (Claude API, cle NEWS_LLM_API_KEY) si configure ; retombe
sinon sur une heuristique par mots-cles. Ne leve jamais d'exception
bloquante : tout echec (cle absente, LLM indisponible, reponse
inexploitable) degrade vers le fallback mots-cles (titre brut tronque,
tag AUTRE).
"""
import logging
from typing import Optional

from .config import settings
from .fetcher import RawNewsItem

logger = logging.getLogger(__name__)

CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "PRIX_MARCHE": [
        "price", "eua", "allowance price", "auction", "carbon price",
        "prix", "marche du carbone", "cotation",
    ],
    "REGLEMENTATION": [
        "regulation", "directive", "commission", "policy", "law", "cbam",
        "compliance", "reglement", "legislation", "statement",
    ],
    "RAPPORT_SCIENTIFIQUE": [
        "report", "study", "research", "ipcc", "scientists", "findings",
        "rapport", "etude", "science",
    ],
}

SECTOR_KEYWORDS: dict[str, list[str]] = {
    "Energy": ["energy", "power plant", "electricity", "fuel", "oil", "gas", "coal"],
    "IPPU": ["industrial", "cement", "steel", "chemical", "manufacturing"],
    "Agriculture": ["agriculture", "farming", "livestock", "crop"],
    "LULUCF": ["forest", "land use", "deforestation", "afforestation"],
    "Waste": ["waste", "landfill", "recycling"],
}


class SummaryResult:
    def __init__(self, summary: str, category: str, ipcc_sector_id: Optional[int]):
        self.summary = summary
        self.category = category
        self.ipcc_sector_id = ipcc_sector_id


def summarize_and_classify(item: RawNewsItem, ipcc_sectors: dict[str, int]) -> SummaryResult:
    if settings.news_llm_api_key:
        try:
            return _summarize_with_llm(item, ipcc_sectors)
        except Exception:
            logger.exception(
                "Echec du resume LLM pour '%s' - repli sur la classification par mots-cles",
                item["title"],
            )

    return _summarize_with_keywords(item, ipcc_sectors)


def _summarize_with_llm(item: RawNewsItem, ipcc_sectors: dict[str, int]) -> SummaryResult:
    import anthropic

    client = anthropic.Anthropic(api_key=settings.news_llm_api_key)
    sector_names = ", ".join(ipcc_sectors.keys()) or "aucun"
    prompt = (
        "Tu resumes une actualite sur le marche du carbone / climat en 2 a 3 phrases, "
        "en francais. Puis tu classes l'article dans une categorie parmi : "
        "PRIX_MARCHE, REGLEMENTATION, RAPPORT_SCIENTIFIQUE, AUTRE. Si l'article "
        f"mentionne clairement un secteur parmi [{sector_names}], indique-le, sinon "
        "indique 'null'.\n\n"
        f"Titre: {item['title']}\n"
        f"Extrait: {item['raw_excerpt'][:800]}\n\n"
        "Reponds STRICTEMENT selon ce format:\n"
        "RESUME: <resume>\n"
        "CATEGORIE: <categorie>\n"
        "SECTEUR: <secteur ou null>"
    )
    response = client.messages.create(
        model=settings.news_llm_model,
        max_tokens=400,
        messages=[{"role": "user", "content": prompt}],
    )
    text = "".join(block.text for block in response.content if hasattr(block, "text"))
    return _parse_llm_response(text, ipcc_sectors)


def _parse_llm_response(text: str, ipcc_sectors: dict[str, int]) -> SummaryResult:
    summary = ""
    category = "AUTRE"
    sector_name: Optional[str] = None

    for line in text.splitlines():
        upper = line.upper()
        if upper.startswith("RESUME:"):
            summary = line.split(":", 1)[1].strip()
        elif upper.startswith("CATEGORIE:"):
            candidate = line.split(":", 1)[1].strip().upper()
            if candidate == "AUTRE" or candidate in CATEGORY_KEYWORDS:
                category = candidate
        elif upper.startswith("SECTEUR:"):
            sector_name = line.split(":", 1)[1].strip()

    if not summary:
        raise ValueError("Reponse LLM sans resume exploitable")

    sector_id = None
    if sector_name and sector_name.lower() != "null":
        sector_id = ipcc_sectors.get(sector_name)

    return SummaryResult(summary=summary, category=category, ipcc_sector_id=sector_id)


def _summarize_with_keywords(item: RawNewsItem, ipcc_sectors: dict[str, int]) -> SummaryResult:
    text = f"{item['title']} {item['raw_excerpt']}".lower()

    category = "AUTRE"
    for cat, keywords in CATEGORY_KEYWORDS.items():
        if any(kw in text for kw in keywords):
            category = cat
            break

    sector_id = None
    for sector_name, keywords in SECTOR_KEYWORDS.items():
        if any(kw in text for kw in keywords):
            sector_id = ipcc_sectors.get(sector_name)
            if sector_id:
                break

    fallback_summary = item["title"].strip()
    if len(fallback_summary) > 200:
        fallback_summary = fallback_summary[:197] + "..."

    return SummaryResult(summary=fallback_summary, category=category, ipcc_sector_id=sector_id)
