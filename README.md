# ⚡ StudySnap AI v2.0

**StudySnap AI** is a lightweight, hackathon-ready study assistant built with **HTML/CSS/JavaScript + Python FastAPI**. Paste lecture notes or textbook summaries, select your desired difficulty and question count, and instantly generate **5–10 MCQs** and **3D interactive Flashcards** with detailed explanations, quiz timers, dark/light themes, and recent quiz history!

---

## 🌟 Key Features

1. **⚡ 5–10 MCQs Generator**: Select exact question count (5, 6, 7, 8, 9, or 10) per notes quiz.
2. **🎯 Difficulty Selector**: Choose between **Easy**, **Medium**, or **Hard** questions.
3. **🎴 Dynamic Flashcards**: Auto-generates interactive 3D flip flashcards (Front: Concept/Question, Back: Answer/Explanation).
4. **⏱️ Optional 5-Min Quiz Timer**: Real-time countdown timer with auto-submit when time expires and warning pulse animations.
5. **📊 Detailed Score Screen**: Visual accuracy percentage ring plus exact breakdown of **Correct**, **Incorrect**, and total score.
6. **💡 Post-Answer Explanations**: Instant visual option feedback (Green for correct, Red for incorrect) with detailed takeaway explanations.
7. **🎯 Retry Incorrect Questions**: 1-click retake session targeting ONLY the questions you missed.
8. **📈 Live Progress Bar**: Track current question index, percent completed, and visual progress bar.
9. **📜 LocalStorage Recent History**: Automatically saves the latest 5 generated quizzes in browser `localStorage` for instant reloading.
10. **🌓 Dark / Light Theme Toggle**: Seamless 1-click theme switching between dark glassmorphism and crisp light modes.
11. **💡 Smart Demo / Fallback Mode**: Operates 100% reliably out-of-the-box even without an AI API key.

---

## 📁 Project Structure

```text
studysnap-ai/
├── backend/
│   └── main.py          # FastAPI application (MCQs, Flashcards, Difficulty engine)
├── frontend/
│   ├── index.html       # Clean responsive HTML5 interface with dark/light theme support
│   ├── style.css        # CSS design system (Glassmorphism, 3D Flashcard flip, theme variables)
│   └── app.js           # Vanilla JS controller (Timer, LocalStorage history, Tab view switcher)
├── .env.example         # Environment template for GEMINI_API_KEY / OPENAI_API_KEY
├── .gitignore           # Git ignore rules for venv & environment files
├── README.md            # Complete documentation & run instructions
└── requirements.txt     # Python backend dependencies
```

---

## 🚀 Quick Start (Windows Setup)

Follow these exact steps in **Windows PowerShell** or Command Prompt to run StudySnap AI:

### Step 1: Open PowerShell and Navigate to the Project

```powershell
cd C:\Users\mprer\.gemini\antigravity\scratch\studysnap-ai
```

### Step 2: Create and Activate Python Virtual Environment

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### Step 3: Install Required Dependencies

```powershell
pip install -r requirements.txt
```

### Step 4: Configure API Key (Optional)

```powershell
Copy-Item .env.example .env
```
Open `.env` and set your key:
```env
GEMINI_API_KEY=AIzaSyYourActualGeminiApiKeyHere
```

> 💡 **Note**: If no key is set, StudySnap AI automatically operates in **Smart Demo Mode**.

---

## 🏃 Running the Server

Start the FastAPI application with Uvicorn:

```powershell
uvicorn backend.main:app --reload --port 8000
```

Once running, open your web browser at:
👉 **[http://localhost:8000](http://localhost:8000)**

---

## 🧪 API Usage Example

Send a `POST` request to test quiz and flashcard generation:

```powershell
Invoke-RestMethod -Uri "http://localhost:8000/api/generate-quiz" -Method Post -ContentType "application/json" -Body '{"notes": "Linear search has O(n) complexity while binary search requires sorted arrays and operates in O(log n) time.", "num_questions": 6, "difficulty": "hard"}'
```

---

## 🛠️ Tech Stack

- **Backend**: Python 3.14+, FastAPI, Uvicorn, Httpx, Pydantic, Python-Dotenv
- **AI Integration**: Google Gemini API / OpenAI API REST endpoints
- **Frontend**: Vanilla JavaScript (ES6+), HTML5, CSS3 Custom Variables (No node_modules required!)
