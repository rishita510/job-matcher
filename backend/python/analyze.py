import sys, json
from typing import List
import pdfplumber
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# --- (Optional) simple skill check ---
DEFAULT_SKILLS = [
    "python", "sql", "machine learning", "deep learning", "react",
    "node", "java", "communication", "data analysis", "tensorflow",
]

def extract_text_from_pdf(path: str) -> str:
    text = ""
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text() or ""
            text += page_text + "\n"
    return text

def compute_similarity(resume_text: str, jd_text: str) -> float:
    vec = TfidfVectorizer(stop_words="english")
    X = vec.fit_transform([resume_text, jd_text])
    sim = cosine_similarity(X[0], X[1])[0][0]
    return float(sim)

def find_skills(text: str, skills: List[str]):
    lower = text.lower()
    present = []
    for s in skills:
        if s.lower() in lower:
            present.append(s)
    return present

def main():
    raw = sys.stdin.read()
    data = json.loads(raw)
    resume_path = data.get("resume_path")
    jd_text = data.get("jd_text", "")

    resume_text = extract_text_from_pdf(resume_path)
    score = compute_similarity(resume_text, jd_text)

    resume_sk = find_skills(resume_text, DEFAULT_SKILLS)
    jd_sk = find_skills(jd_text, DEFAULT_SKILLS)

    result = {
        "score": round(score * 100, 2),
        "matched_skills": sorted(list(set(resume_sk) & set(jd_sk))),
        "missing_skills": sorted(list(set(jd_sk) - set(resume_sk))),
        "extracted_resume_preview": resume_text[:500]
    }
    print(json.dumps(result))

if __name__ == "__main__":
    main()
