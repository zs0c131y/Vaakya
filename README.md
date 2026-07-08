# VAAKYA  
### Explainable Voice AI for Early Autism Screening

VAAKYA is a research-focused, voice-based AI screening assistant designed to support early Autism Spectrum Disorder (ASD) risk assessment in Indian contexts.

The system converts caregiver speech into structured behavioral indicators, maps them to **DSM-5** and **ISAA** criteria, predicts ASD likelihood and severity levels (Level 1–3), and provides transparent explanations using Explainable AI (XAI).

> ⚠️ **Disclaimer:** This system is a preliminary screening aid and does not provide medical diagnosis. Clinical consultation is required for formal evaluation.

---

## 🎯 Objectives

- Develop robust Speech-to-Text (STT) for caregiver narratives  
- Extract behavioral indicators using NLP  
- Map unstructured speech to ISAA & DSM-5 diagnostic criteria  
- Train an explainable ASD risk classifier  
- Generate caregiver-friendly explanations (NLG + TTS)  
- Conduct pilot validation in clinical settings  

---

## 🧠 System Architecture

1. **Voice Input**
2. **Speech-to-Text (STT)**
3. **NLP Behavioral Feature Extraction**
4. **Transformer-based Classification**
5. **Explainable AI (SHAP + LIME)**
6. **Natural Language Response Generation (NLG + TTS)**

---

## 🛠 Tech Stack

**Backend**
- Python
- FastAPI
- PyTorch
- Hugging Face Transformers
- spaCy

**Speech Processing**
- Whisper (fine-tuned ASR)
- Hybrid STT pipeline

**Explainability**
- SHAP
- LIME

**Infrastructure**
- Docker
- AWS / Cloud storage
- DVC (Dataset Version Control)

---

## 🔐 Ethics & Data Governance

- Institutional Ethics Committee (IEC) approvals
- Anonymized transcripts and encrypted storage
- Bias and fairness evaluation
- Limited data retention policies
- Transparent user disclaimers

---

## 📊 Research Contributions

- Speech-based ASD screening framework
- Mapping of caregiver narratives to ISAA criteria
- Explainable AI integration in healthcare screening
- Potential publication of anonymized dataset (subject to consent)

---

## 🚧 Project Status

Research & prototype development phase.

---

## 📁 Project Layout

- `web/` - Next.js application for the public site, screening chat, reviewer dashboard, and administration tools.
- `web/app/` - App routes and API endpoints.
- `web/components/` - Shared React components.
- `web/lib/` - Server and client utilities.
- `web/scripts/` - Local development helpers.
- `data/` - Local research datasets and generated records. This folder is ignored by git.
- `web/logs/` - Local development logs. This folder is ignored by git.

To run the web app locally, use:

```bash
cd web
npm run dev
```

The dev script keeps reloads stable by stopping duplicate local Next.js servers, binding to `127.0.0.1:3000`, and clearing stale `.next` dev output before startup.

For faster restarts without clearing `.next`, use `npm run dev:fast`.

For file-based logs, use `npm run dev:logged`; output is written to ignored files under `web/logs/`.

---

## 🤝 Collaboration

We welcome collaboration with:
- Pediatric clinics  
- Child development researchers  
- AI ethics specialists  
- Public health institutions  

For partnership inquiries, please contact the project team.
