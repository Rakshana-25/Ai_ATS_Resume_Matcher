import os
import time
import tempfile
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai

# Load environment variables from .env file
load_dotenv()

app = FastAPI(title="AI ATS Resume Matcher API")

# Allow Next.js frontend (http://localhost:3000) to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Gemini Client
api_key = os.environ.get("GEMINI_API_KEY")
if not api_key:
    raise RuntimeError("GEMINI_API_KEY environment variable is not set in .env file.")

client = genai.Client(api_key=api_key)

# Primary and fallback models to handle 503 high-demand spikes automatically
MODELS_TO_TRY = ["gemini-3.5-flash", "gemini-3.5-flash-lite"]

def generate_with_fallback(contents_payload):
    """Attempts generation across fallback models with retry logic for 503 errors."""
    last_error = None
    for model_name in MODELS_TO_TRY:
        for attempt in range(2):
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=contents_payload
                )
                return response.text
            except Exception as e:
                last_error = e
                if "503" in str(e) or "UNAVAILABLE" in str(e):
                    time.sleep(2)
                    continue
                raise e
    raise last_error

@app.get("/")
async def health_check():
    """Health check endpoint to verify backend is running."""
    return {"status": "FastAPI ATS Backend is running"}

@app.post("/analyze")
async def analyze_resume(
    resume: UploadFile = File(...),
    job_description: str = Form(...)
):
    """Receives resume file and job description, evaluates match via Gemini API."""
    filename = resume.filename.lower()
    if not (filename.endswith(".pdf") or filename.endswith(".txt")):
        raise HTTPException(status_code=400, detail="Only .pdf and .txt files are supported.")

    prompt = f"""
    You are an expert Technical Recruiter and Applicant Tracking System (ATS).
    Compare the provided Resume against the Job Description below and generate a structured evaluation report.

    Use these exact sections:
    1. ATS MATCH SCORE: (Percentage from 0% to 100% with a brief 1-sentence justification)
    2. MATCHING STRENGTHS: (Bullet points of aligned skills and experience)
    3. MISSING KEYWORDS & SKILL GAPS: (Important JD requirements missing from the resume)
    4. ACTIONABLE SUGGESTIONS: (Specific edits to improve the match score)

    Job Description:
    {job_description}
    """

    temp_file_path = None
    uploaded_gemini_doc = None

    try:
        file_bytes = await resume.read()

        if filename.endswith(".pdf"):
            with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
                tmp.write(file_bytes)
                temp_file_path = tmp.name

            uploaded_gemini_doc = client.files.upload(file=temp_file_path)
            contents_payload = [uploaded_gemini_doc, prompt]
        else:
            resume_text = file_bytes.decode("utf-8")
            contents_payload = f"{prompt}\n\nResume Content:\n{resume_text}"

        report_text = generate_with_fallback(contents_payload)
        return {"report": report_text}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI Analysis failed: {str(e)}")

    finally:
        if temp_file_path and os.path.exists(temp_file_path):
            os.remove(temp_file_path)
        if uploaded_gemini_doc:
            try:
                client.files.delete(name=uploaded_gemini_doc.name)
            except Exception:
                pass