"use client";

import React, { useState } from "react";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [report, setReport] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !jobDescription.trim()) return;

    setLoading(true);
    setReport(null);
    setError(null);

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("job_description", jobDescription);

    try {
      const response = await fetch("http://127.0.0.1:8000/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setReport(data.report);
      } else {
        setError(data.detail || "Analysis failed.");
      }
    } catch (err: any) {
      setError(`Network Error: ${err.message}. Backend (port 8000) run aagudha nu check pannunga.`);
    } finally {
      setLoading(false);
    }
  };

  // Extract score percentage
  const extractScore = (text: string): number | null => {
    const match = text.match(/(\d{1,3})\s*(?:%|\/\s*100)/);
    if (match) {
      const val = parseInt(match[1], 10);
      return val <= 100 ? val : null;
    }
    return null;
  };

  // Extract ONLY the Actionable Suggestions section
  const extractSuggestionsOnly = (text: string): string => {
    const match = text.match(/(?:4\.\s*)?(?:ACTIONABLE\s+SUGGESTIONS|IMPROVEMENT\s+SUGGESTIONS|SUGGESTIONS)[\s:]*([\s\S]*)/i);
    if (match && match[1]) {
      return match[1].trim();
    }
    return text;
  };

  // Render clean resume improvements list
  const renderSuggestions = (text: string) => {
    const suggestionsText = extractSuggestionsOnly(text);

    return suggestionsText.split("\n").map((line, idx) => {
      const trimmed = line.replace(/^#+\s*/, "").replace(/^--+$/, "").trim();
      if (!trimmed) return null;

      const formattedLine = trimmed
        .replace(/\*\*(.*?)\*\*/g, '<strong class="text-slate-900 font-semibold">$1</strong>')
        .replace(/\*(.*?)\*/g, '<span class="font-medium text-blue-700">$1</span>');

      // Numbered heading (e.g., "1. Reorganize Technical Skills:")
      if (/^\d+\.\s+/.test(trimmed)) {
        return (
          <div key={idx} className="flex items-start gap-2.5 mt-4 first:mt-0">
            <span className="mt-1.5 h-2 w-2 rounded-full bg-blue-600 shrink-0" />
            <h4
              className="text-sm font-bold text-slate-900"
              dangerouslySetInnerHTML={{ __html: formattedLine }}
            />
          </div>
        );
      }

      // Description under each improvement point
      return (
        <p
          key={idx}
          className="text-sm text-slate-600 leading-relaxed pl-4.5 ml-0.5 mt-1 mb-2"
          dangerouslySetInnerHTML={{ __html: formattedLine }}
        />
      );
    });
  };

  const score = report ? extractScore(report) : null;

  const getScoreBadge = (s: number) => {
    if (s >= 75) return { label: "Strong Match", color: "text-emerald-700 bg-emerald-50 border-emerald-200", bar: "bg-emerald-600" };
    if (s >= 50) return { label: "Moderate Match", color: "text-amber-700 bg-amber-50 border-amber-200", bar: "bg-amber-500" };
    return { label: "Needs Improvement", color: "text-rose-700 bg-rose-50 border-rose-200", bar: "bg-rose-600" };
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
              ATS
            </div>
            <h1 className="text-lg font-bold text-slate-900">AI Resume Matcher</h1>
          </div>
          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
            FastAPI + Gemini AI
          </span>
        </div>
      </header>

      {/* Main Split Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT HALF: Input Section */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-1">Upload & Compare</h2>
            <p className="text-xs text-slate-500 mb-6">
              Add your resume and target job description to check ATS compatibility.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                  Resume (.PDF or .TXT)
                </label>
                <div className="relative border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/70 hover:bg-blue-50/30 rounded-xl p-5 text-center transition cursor-pointer">
                  <input
                    type="file"
                    accept=".pdf,.txt"
                    required
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="text-2xl mb-1.5">📄</div>
                  <p className="text-sm text-slate-600">
                    <span className="text-blue-600 font-semibold">Choose a file</span> or drag it here
                  </p>
                  {file ? (
                    <p className="mt-2 text-xs font-semibold text-emerald-700 bg-emerald-50 inline-block px-2.5 py-1 rounded-md border border-emerald-200">
                      ✓ {file.name}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-400">Max size 5MB</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="jd" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                  Job Description
                </label>
                <textarea
                  id="jd"
                  rows={8}
                  required
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the job role, required skills, and responsibilities here..."
                  className="w-full bg-white border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none rounded-xl p-3.5 text-sm text-slate-800 placeholder-slate-400 transition"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-semibold rounded-xl shadow-sm transition cursor-pointer"
              >
                {loading ? "Analyzing Resume..." : "Check ATS Score"}
              </button>
            </form>
          </div>

          {/* RIGHT HALF: Output Section */}
          <div className="lg:col-span-7 space-y-6">
            {error && (
              <div className="p-4 bg-rose-50 border border-rose-200 border-l-4 border-l-rose-600 rounded-xl text-rose-800 text-sm">
                {error}
              </div>
            )}

            {!report && !loading && !error && (
              <div className="bg-white border border-slate-200 border-dashed rounded-2xl p-12 text-center">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3 text-xl">
                  📊
                </div>
                <h3 className="text-sm font-semibold text-slate-800 mb-1">No Analysis Yet</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Upload your resume and paste the job description on the left to view your ATS score and improvements in your resume.
                </p>
              </div>
            )}

            {loading && (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <div className="h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-700">Analyzing resume...</p>
              </div>
            )}

            {report && (
              <>
                {/* Block 1: ATS Score */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    ATS Match Score
                  </span>
                  <div className="flex items-baseline gap-3 mt-1 mb-4">
                    <span className="text-4xl font-extrabold text-slate-900">
                      {score !== null ? `${score}%` : "Evaluated"}
                    </span>
                    {score !== null && (
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${getScoreBadge(score).color}`}>
                        {getScoreBadge(score).label}
                      </span>
                    )}
                  </div>

                  {score !== null && (
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getScoreBadge(score).bar}`}
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  )}
                </div>

                {/* Block 2: Improvements in Your Resume */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-100">
                    <span className="text-base">✨</span>
                    <h3 className="text-base font-bold text-slate-900">
                      Improvements in Your Resume
                    </h3>
                  </div>
                  <div>{renderSuggestions(report)}</div>
                </div>
              </>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}