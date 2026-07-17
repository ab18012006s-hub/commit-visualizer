from dotenv import load_dotenv
load_dotenv()

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from git_analyzer import analyze_repository

app = FastAPI(title="Commit Visualizer API")

allowed_origin = os.getenv("ALLOWED_ORIGIN", "*")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[allowed_origin],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


class AnalyzeRequest(BaseModel):
    repo_url: str


@app.post("/api/analyze")
async def analyze(payload: AnalyzeRequest):
    return await analyze_repository(payload.repo_url)


@app.get("/api/health")
async def health():
    return {"status": "ok"}
