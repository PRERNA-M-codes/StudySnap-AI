import os
import json
import re
import random
from typing import List, Optional
from pathlib import Path

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
import httpx
from dotenv import load_dotenv

# Load environment variables from .env file if available
load_dotenv()

app = FastAPI(
    title="StudySnap AI API",
    description="Backend API for generating 5-10 MCQs and flashcards from study notes with difficulty settings.",
    version="2.0.0"
)

# Enable CORS for development & cross-origin access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Base directory paths
BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"


# --- Data Models ---
class QuizRequest(BaseModel):
    notes: str = Field(..., min_length=10, description="The study notes text to generate quiz from.")
    num_questions: int = Field(default=5, ge=1, le=10, description="Number of MCQs to generate (1-10).")
    difficulty: str = Field(default="medium", description="Difficulty level: easy, medium, or hard.")


class QuestionItem(BaseModel):
    question: str
    options: List[str]
    answer_index: int
    explanation: str


class FlashcardItem(BaseModel):
    front: str
    back: str


class QuizResponse(BaseModel):
    mode: str  # "ai" or "demo"
    questions: List[QuestionItem]
    flashcards: List[FlashcardItem]
    message: str


class HealthResponse(BaseModel):
    status: str
    mode: str
    has_api_key: bool
    service: str


# --- Helper Functions ---
def clean_json_response(text: str) -> str:
    """Extract raw JSON text from model responses that might contain markdown fences."""
    text = text.strip()
    match = re.search(r"```(?:json)?\s*(.*?)\s*```", text, re.DOTALL)
    if match:
        return match.group(1).strip()
    return text


def generate_fallback_quiz(notes: str, count: int = 5, difficulty: str = "medium"):
    """
    Fallback engine for Demo Mode.
    Extracts sentences & key terms to construct MCQs and Flashcards.
    Ensures 100% reliable demo execution without needing an AI API key.
    """
    cleaned = re.sub(r'\s+', ' ', notes).strip()
    sentences = [s.strip() for s in re.split(r'[.!?]+', cleaned) if len(s.strip()) > 15]

    questions = []
    flashcards = []
    
    distractor_pool = [
        "It acts as a primary energy catalyst in cellular activities.",
        "It was established during the mid-20th century industrial expansion.",
        "It represents a linear algorithmic complexity of O(n log n).",
        "It reduces system friction and optimizes resource allocation.",
        "It facilitates cross-boundary data synchronization.",
        "It is governed by the principles of thermal equilibrium.",
        "It provides structural support across all component layers.",
        "It minimizes execution latency in high-throughput environments."
    ]

    prefix_by_difficulty = {
        "easy": "Direct Recall: ",
        "medium": "Concept Check: ",
        "hard": "Critical Analysis: "
    }
    q_prefix = prefix_by_difficulty.get(difficulty.lower(), "Concept Check: ")

    for i in range(count):
        if sentences:
            sentence = sentences[i % len(sentences)]
            words = [w for w in sentence.split() if len(w) > 4 and w.isalpha()]
            target_word = words[i % len(words)] if words else f"Concept {i+1}"
            
            q_text = f"{q_prefix}Which statement correctly describes '{target_word}' based on your notes?"
            
            correct_opt = sentence.strip()
            if not correct_opt.endswith('.'):
                correct_opt += '.'
                
            distractors = random.sample(distractor_pool, 3)
            options = [correct_opt] + distractors
            random.shuffle(options)
            
            correct_idx = options.index(correct_opt)
            explanation = f"Directly based on your note passage: \"{sentence}\""

            fc_front = f"What is the key takeaway regarding '{target_word}'?"
            fc_back = sentence
            
        else:
            q_text = f"{q_prefix}What is the primary subject matter in Section #{i+1} of your notes?"
            options = [
                f"Core principle: {notes[:35]}...",
                "An unrelated secondary principle.",
                "A historical background exception.",
                "A non-standard operational theoretical model."
            ]
            correct_idx = 0
            explanation = "Reflects the primary subject matter in your provided notes."
            fc_front = f"Key Concept #{i+1}"
            fc_back = notes[:60] + "..."

        questions.append(QuestionItem(
            question=q_text,
            options=options,
            answer_index=correct_idx,
            explanation=explanation
        ))

        flashcards.append(FlashcardItem(
            front=fc_front,
            back=fc_back
        ))

    return questions[:count], flashcards[:count]


async def call_gemini_api(api_key: str, notes: str, count: int, difficulty: str):
    """Call Google Gemini API using httpx REST client."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
    
    prompt = f"""You are an expert AI tutor. Generate a study package based strictly on the provided study notes.

STUDY NOTES:
{notes}

PARAMETERS:
- Number of MCQs: {count}
- Target Difficulty Level: {difficulty.upper()} (Easy = straightforward recall; Medium = understanding concepts; Hard = analytical application)

REQUIREMENTS:
1. Generate exactly {count} MCQs matching the {difficulty} difficulty level.
2. Provide exactly 4 distinct options per question.
3. Specify `answer_index` (0-based integer: 0 for 1st option, 1 for 2nd, etc.).
4. Provide a clear 1-2 sentence `explanation` for why the answer is correct.
5. Generate a corresponding array of {count} flashcards (`front` question/term, `back` answer/explanation).
6. Return ONLY a valid JSON object matching this exact schema:

{{
  "questions": [
    {{
      "question": "Question text?",
      "options": ["Opt A", "Opt B", "Opt C", "Opt D"],
      "answer_index": 0,
      "explanation": "Why Opt A is correct."
    }}
  ],
  "flashcards": [
    {{
      "front": "Key term or concept question?",
      "back": "Clear definition or answer explanation."
    }}
  ]
}}
"""

    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json"
        }
    }

    async with httpx.AsyncClient(timeout=25.0) as client:
        response = await client.post(url, json=payload)
        response.raise_for_status()
        data = response.json()

        raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
        cleaned_json = clean_json_response(raw_text)
        parsed_data = json.loads(cleaned_json)

        questions = [
            QuestionItem(
                question=item["question"],
                options=item["options"],
                answer_index=int(item["answer_index"]),
                explanation=item.get("explanation", "Correct based on your notes.")
            ) for item in parsed_data.get("questions", [])[:count]
        ]

        flashcards = [
            FlashcardItem(
                front=item["front"],
                back=item["back"]
            ) for item in parsed_data.get("flashcards", [])[:count]
        ]

        return questions, flashcards


async def call_openai_api(api_key: str, notes: str, count: int, difficulty: str):
    """Call OpenAI API as alternative provider using httpx REST client."""
    url = "https://api.openai.com/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    prompt = f"""Generate {count} {difficulty.upper()} difficulty MCQs and {count} flashcards from these notes.
Notes: {notes}
Return JSON object:
{{
  "questions": [
    {{"question": "string", "options": ["str1", "str2", "str3", "str4"], "answer_index": 0, "explanation": "string"}}
  ],
  "flashcards": [
    {{"front": "string", "back": "string"}}
  ]
}}"""

    payload = {
        "model": "gpt-3.5-turbo",
        "messages": [
            {"role": "system", "content": "You output strictly valid JSON matching the requested schema."},
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.2
    }

    async with httpx.AsyncClient(timeout=25.0) as client:
        response = await client.post(url, headers=headers, json=payload)
        response.raise_for_status()
        data = response.json()
        raw_text = data["choices"][0]["message"]["content"]
        cleaned_json = clean_json_response(raw_text)
        parsed_data = json.loads(cleaned_json)

        questions = [
            QuestionItem(
                question=item["question"],
                options=item["options"],
                answer_index=int(item["answer_index"]),
                explanation=item.get("explanation", "Correct based on notes.")
            ) for item in parsed_data.get("questions", [])[:count]
        ]

        flashcards = [
            FlashcardItem(
                front=item["front"],
                back=item["back"]
            ) for item in parsed_data.get("flashcards", [])[:count]
        ]

        return questions, flashcards


# --- API Routes ---

@app.get("/api/health", response_model=HealthResponse)
async def health_check():
    """Returns API health, configured mode, and key detection status."""
    gemini_key = os.getenv("GEMINI_API_KEY")
    openai_key = os.getenv("OPENAI_API_KEY")
    
    has_key = bool((gemini_key and gemini_key != "your_gemini_api_key_here") or 
                   (openai_key and openai_key != "your_openai_api_key_here"))
    mode = "ai" if has_key else "demo"
    
    return HealthResponse(
        status="active",
        mode=mode,
        has_api_key=has_key,
        service="StudySnap AI Service v2.0"
    )


@app.post("/api/generate-quiz", response_model=QuizResponse)
async def generate_quiz(payload: QuizRequest):
    """Generates 5-10 MCQs and flashcards based on notes and difficulty."""
    notes = payload.notes.strip()
    if not notes or len(notes) < 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide at least 10 characters of notes to generate a quiz."
        )

    count = payload.num_questions
    difficulty = payload.difficulty.lower()
    if difficulty not in ["easy", "medium", "hard"]:
        difficulty = "medium"

    gemini_key = os.getenv("GEMINI_API_KEY")
    openai_key = os.getenv("OPENAI_API_KEY")

    # Try AI generation first if valid API key is present
    if gemini_key and gemini_key != "your_gemini_api_key_here":
        try:
            questions, flashcards = await call_gemini_api(gemini_key, notes, count, difficulty)
            if questions:
                return QuizResponse(
                    mode="ai",
                    questions=questions,
                    flashcards=flashcards,
                    message=f"Generated {len(questions)} {difficulty.capitalize()} MCQs & Flashcards using Gemini AI!"
                )
        except Exception as err:
            print(f"[AI Service Warning] Gemini API call failed ({err}). Switching to Demo Mode.")
            
    elif openai_key and openai_key != "your_openai_api_key_here":
        try:
            questions, flashcards = await call_openai_api(openai_key, notes, count, difficulty)
            if questions:
                return QuizResponse(
                    mode="ai",
                    questions=questions,
                    flashcards=flashcards,
                    message=f"Generated {len(questions)} {difficulty.capitalize()} MCQs & Flashcards using OpenAI!"
                )
        except Exception as err:
            print(f"[AI Service Warning] OpenAI API call failed ({err}). Switching to Demo Mode.")

    # Fallback / Demo Mode (Ensures 100% operational uptime without an API key)
    demo_questions, demo_flashcards = generate_fallback_quiz(notes, count, difficulty)
    return QuizResponse(
        mode="demo",
        questions=demo_questions,
        flashcards=demo_flashcards,
        message=f"Generated {len(demo_questions)} {difficulty.capitalize()} MCQs & Flashcards in Smart Demo Mode."
    )


# --- Serve Frontend Static Files at Root '/' ---
# Mounting static files at root allows serving index.html, style.css, app.js directly at http://localhost:8000/
if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
