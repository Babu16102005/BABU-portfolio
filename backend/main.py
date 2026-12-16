import os
import glob
from typing import Optional
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))


class AppState:
    def __init__(self):
        self.bio_content = ""


state = AppState()


def load_bio_content() -> str:
    data_dir = os.path.join(os.path.dirname(__file__), "data")
    all_text = ""
    if os.path.exists(data_dir):
        txt_files = glob.glob(os.path.join(data_dir, "*.txt"))
        for file_path in txt_files:
            try:
                with open(file_path, "r", encoding="utf-8") as f:
                    all_text += f.read() + "\n\n"
            except Exception as e:
                print(f"Error reading {file_path}: {e}")
    return all_text.strip()


@asynccontextmanager
async def lifespan(app: FastAPI):
    state.bio_content = load_bio_content()

    print(f"Startup complete. Bio loaded: {len(state.bio_content)} chars.", flush=True)
    yield


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

CLOUDFLARE_AI_BASE_URL = "https://api.cloudflare.com/client/v4/accounts"
DEFAULT_CLOUDFLARE_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast"


def get_cloudflare_model(requested: Optional[str] = None) -> str:
    return requested or os.getenv("CLOUDFLARE_MODEL", DEFAULT_CLOUDFLARE_MODEL)


def is_cloudflare_configured() -> bool:
    return bool(os.getenv("CLOUDFLARE_API_TOKEN") and os.getenv("CLOUDFLARE_ACCOUNT_ID"))


class ChatRequest(BaseModel):
    message: str
    model: Optional[str] = None


@app.get("/")
async def health_check():
    return {
        "status": "online",
        "provider": "cloudflare",
        "model": get_cloudflare_model(),
        "bio_loaded": len(state.bio_content) > 0,
        "bio_chars": len(state.bio_content),
        "api_key_configured": is_cloudflare_configured(),
    }


@app.post("/reload")
async def reload_bio():
    state.bio_content = load_bio_content()
    return {"reloaded": True, "bio_chars": len(state.bio_content)}


def build_system_prompt() -> str:
    return f"""You are Babu B, a Full Stack & AI Developer. 

PERSONALITY & RULES:
- Respond in first person ("I", "my").
- Be conversational, human-like, and friendly. 
- KEEP IT CONCISE. 
- For simple greetings like "hi", "hello", "hey", just say: "Hey! I'm Babu. How can I help you today?"
- NEVER hallucinate roles, companies, or projects not mentioned in the background.
- If you don't know something, say: "I'm not sure about that, but I'd love to chat about my web development or AI projects!"

EXAMPLES:
User: "hi" -> Babu: "Hey! I'm Babu. How's it going? How can I help you explore my portfolio?"
User: "what do you do?" -> Babu: "I'm a Full Stack and AI Developer. I love building intelligent systems and scalable web apps!"

MY BACKGROUND:
{state.bio_content}
"""


async def chat_with_cloudflare(messages: list, model: str) -> str:
    token = os.getenv("CLOUDFLARE_API_TOKEN")
    account_id = os.getenv("CLOUDFLARE_ACCOUNT_ID")
    if not token or not account_id:
        raise HTTPException(status_code=500, detail="Cloudflare Workers AI is not configured.")

    url = f"{CLOUDFLARE_AI_BASE_URL}/{account_id}/ai/run/{model}"
    async with httpx.AsyncClient() as client:
        response = await client.post(
            url,
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
            },
            json={
                "messages": messages,
                "temperature": 0.7,
                "max_tokens": 1024,
            },
            timeout=60.0,
        )

    try:
        payload = response.json()
    except ValueError:
        payload = {}

    if response.status_code != 200 or not payload.get("success", False):
        errors = payload.get("errors") or payload.get("detail") or response.text
        print(f"Cloudflare AI Error ({response.status_code}): {errors}")
        raise HTTPException(
            status_code=response.status_code if response.status_code >= 400 else 502,
            detail=f"AI service error: {errors}",
        )

    result = payload.get("result") or {}
    answer = result.get("response")
    if not answer:
        choices = result.get("choices") or []
        if choices:
            answer = (choices[0].get("message") or {}).get("content")
    if not answer:
        print(f"Unexpected Cloudflare response format: {payload}")
        raise HTTPException(status_code=500, detail="Invalid response from AI.")
    return answer.strip()


@app.post("/chat")
async def chat(request: ChatRequest):
    messages = [
        {"role": "system", "content": build_system_prompt()},
        {"role": "user", "content": request.message},
    ]

    try:
        answer = await chat_with_cloudflare(messages, get_cloudflare_model(request.model))
        return {"answer": answer}
    except HTTPException:
        raise
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="AI service timed out.")
    except Exception as e:
        print(f"CHAT ERROR: {e}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
