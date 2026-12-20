import json
from pathlib import Path
from urllib.parse import unquote

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .finance import LIMIT, analyze, demo, read
from .questions import LABELS, answer, classify

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])


@app.middleware("http")
async def local(request: Request, next_call):
    res = await next_call(request)
    res.headers["Cache-Control"] = "no-store"
    res.headers["Content-Security-Policy"] = (
        "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"
    )
    return res


@app.get("/example.xlsx")
def example():
    return Response(
        demo(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="Margin-demo.xlsx"'},
    )


def calculate(data, options):
    try:
        records = read(data)
    except ValueError as ex:
        raise HTTPException(422, str(ex)) from ex
    except Exception as ex:
        raise HTTPException(422, "Nie można odczytać arkusza Dane.") from ex
    try:
        report = analyze(records, options.get("month", ""), options.get("dept", ""))
    except ValueError as ex:
        raise HTTPException(422, str(ex)) from ex
    question = options.get("question", "")
    if question:
        if not isinstance(question, str) or len(question) > 350:
            raise HTTPException(422, "Limit 350 znaków.")
        try:
            key = classify(question, options.get("ai") is True)
        except Exception as ex:
            raise HTTPException(
                503, "Sprawdź Ollamę i model qwen2.5:3b lub wybierz tryb Reguły."
            ) from ex
        report.update(answer=answer(report, key), intent=LABELS[key])
    return report


@app.post("/analyze")
async def upload(request: Request):
    header = request.headers.get("x-margin")
    if not header:
        raise HTTPException(403, "Brak nagłówka aplikacji.")
    try:
        options = json.loads(unquote(header))
    except ValueError as ex:
        raise HTTPException(400, "Błędne opcje.") from ex
    if not isinstance(options, dict):
        raise HTTPException(400, "Błędne opcje.")
    data = bytearray()
    async for part in request.stream():
        if len(data) + len(part) > LIMIT:
            raise HTTPException(413, "Limit pliku to 2 MB.")
        data.extend(part)
    return await run_in_threadpool(calculate, bytes(data), options)


app.mount("/", StaticFiles(directory=Path(__file__).parent / "web", html=True))
