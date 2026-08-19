import logging

from fastapi import FastAPI

from coherence.router import router as coherence_router
from news.router import router as news_router
from news.scheduler import start_internal_scheduler_if_enabled
from resilience.router import router as resilience_router

logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="CVA AI Service",
    description="Service independant d'analyse de coherence (anomalies temporelles et de repartition) pour CVA Platform.",
    version="0.1.0",
)

app.include_router(coherence_router)
app.include_router(news_router)
app.include_router(resilience_router)


@app.on_event("startup")
def _on_startup() -> None:
    start_internal_scheduler_if_enabled()


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
