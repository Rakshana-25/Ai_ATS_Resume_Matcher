# AI ATS Resume Matcher

An AI-powered Applicant Tracking System (ATS) Resume Matcher built with **Next.js**, **FastAPI**, and **Google Gemini AI**. Upload a resume (`.pdf` or `.txt`) and compare it against a job description to get an instant ATS match score and actionable resume improvements.

## Tech Stack
- **Frontend:** Next.js, TypeScript, Tailwind CSS
- **Backend:** Python, FastAPI, Uvicorn
- **AI Model:** Google Gemini API

## How to Run Locally

### 1. Backend Setup
```bash
cd backend
python -m venv venv
venv/Scripts/activate   # On Windows
pip install -r requirements.txt