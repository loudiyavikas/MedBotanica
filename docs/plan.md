# MedBotanica — AI-Powered Herbal Plant Identification App: Project Plan

## What We Are Building

A lightweight Android mobile application that lets users capture a photo of any plant leaf and instantly learn its name, scientific species, family, region of origin, and medicinal / herbal / Ayurvedic uses. The backend identifies the plant with an AI vision model, enriches the result from our curated JSON dataset, and returns structured plant information.

---

## Folder Structure

See [../README.md](../README.md) for the full tree. Summary:

| Folder | What it holds |
|--------|---------------|
| `mobile/` | React Native CLI app (Android) |
| `server/` | FastAPI backend |
| `dataset/` | Plant images + `plants.json` |
| `dataset/contributions/` | Each member's plant JSON |
| `ml/` | BLIP-2 notebook + BLIP baseline test script (weights kept out of git) |
| `docs/` | This plan, college abstract, reference abstract |

The whole `MedBotanica/` folder is one git repository. The old per-folder repos were unlinked on 2026-11-30; their `.git` folders are backed up in `d:\Mini Project\_old-git-backup\`.

### Cleanup done (2026-11-30)
- Deleted duplicates: old top-level `medbotanica-new/` (empty stub app), two duplicate `medbotanica-server/` copies, `HomeScreen copy.tsx`, `HomeScreen copy 2.tsx`
- Reorganised everything into one `MedBotanica/` folder (above)
- `rishav.json` (Sep 2025: Amruthaballi, Bamboo, Chili…) and `rishav_batch2.json` (Oct 2025: Tulsi, Ashoka, Taro…) are different data, both kept in `dataset/contributions/`

---

## What We Have That Works

### Mobile App (`mobile/`)
- React Native CLI 0.81.4, TypeScript
- Screens: Splash, Login, Register, Home
- `react-native-image-picker` — camera + gallery selection
- JWT auth flow — login stores token in AsyncStorage
- `HomeScreen` already does: pick image → upload to backend → show result caption
- UI: green gradient theme, LogoutSlider component

### Backend (`server/`)
- FastAPI + MongoDB (Beanie ODM + Motor)
- JWT auth (python-jose, passlib)
- Routers: auth, predict, users
- Models: `User`, `Detection`
- `services/ml.py` — currently a placeholder (returns dummy data, no real model)
- `services/storage.py` — saves uploaded images locally

### Dataset (`dataset/`)
- ~715 images across Aloevera, Castor, Curry, Lemon, Neem, MIX
- JSON per plant with captions + metadata: species, common_name, family, region, source_urls

### ML research (`ml/`)
- `notebooks/blip2_finetune.ipynb` — BLIP-2 (blip2-flan-t5-xl) fine-tuning on Colab
- `blip-baseline/` — fine-tuned BLIP model (~950 MB) + `main.py` local caption test

---

## Technology Upgrade: Replace BLIP with Gemini Vision API

### Why move off BLIP-2?
- Needs a GPU to run — not practical to self-host as a backend
- Fine-tuned on a small dataset → weak accuracy; it produces captions, not structured plant facts

### In use: **Google Gemini 3.5 Flash-Lite** (`gemini-3.5-flash-lite`)
- Free tier (API key from Google AI Studio), Python SDK `google-genai`
- Multimodal — send image + prompt, get structured JSON back
- Strong zero-shot plant identification, no model hosting; 1–3 s per photo in testing
- Returned plant name is matched against our dataset to enrich the result
- Automatic fallback to `gemini-3.1-flash-lite` when the main model is overloaded, rate-limited or retired
- Both models are set in `server/.env` (`GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`), no code change needed
- Why not the full Flash models: on 2026-12-02 `gemini-2.5-flash` was closed to new users and `gemini-3.5/3.6/3.7/3.8-flash` all returned 503 "high demand" on the free tier

### Alternative: **Claude (Anthropic API)**
- Also multimodal, same API-call approach

---

## Target Architecture

```
Android App (React Native)
        │  POST /predict  (multipart image + Bearer token)
        ▼
FastAPI Backend
   ├── Auth router
   └── Predict router
           ├── Save image to uploads/
           ├── Call Gemini Vision API with image + prompt
           ├── Parse response → plant_name
           ├── Look up plant_name in plants_master.json → metadata
           ├── Save Detection record to MongoDB
           └── Return enriched result to app
```

### Gemini Prompt Strategy
```
"You are a botanical expert. Look at this plant leaf image carefully.
Identify the plant and return a JSON object with these fields:
{
  "identified": true/false,
  "common_name": "...",
  "species": "...",
  "family": "...",
  "region": "...",
  "medicinal_uses": ["..."],
  "herbal_uses": ["..."],
  "ayurvedic_uses": ["..."],
  "confidence": "high/medium/low"
}
If the image is not a plant leaf, set identified: false."
```

---

## Development Phases

### Phase 1 — Mini Project (Current Semester)

**Goal:** Working Android app that identifies plants from photos.

1. **Dataset** — merge `dataset/plants.json` + all `dataset/contributions/*.json` into `server/data/plants_master.json` (normalise `source_url` vs `source_urls`, `common_name` vs `common_names`)
2. ~~**Backend** — call Gemini from `server/app/services/ml.py`, enrich from the dataset JSON, return full plant info from `/predict`~~ (done)
3. **Mobile** — add `ResultScreen.tsx` (image, name + species, family + region, medicinal / herbal / Ayurvedic uses, confidence); navigate Home → Result
4. **Polish** — test camera flow on a real Android phone; handle not-a-plant, low confidence, network errors; loading state

**Deliverable:** APK demo-able on an Android phone.

### Phase 2 — Major Project (Next Semester)

- **Dataset:** 50+ species, 10–20 images each, uses verified against Ayurvedic references
- **Features:** scan history per user, offline cache of common plants, plant detail page with sources, browse/search, "not in our database — here is what AI thinks" for low confidence, share result card
- **Infra:** deploy backend (Railway / Render / VPS), Docker Compose for local dev, `.gitignore` for `.env` / `uploads/` / `__pycache__`, `BASE_URL` from env config
- **Stretch:** plant disease detection, community corrections

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Mobile | React Native CLI 0.81.4 (Android) |
| Navigation | React Navigation v7 |
| Camera | react-native-image-picker |
| Backend | FastAPI (Python 3.13) |
| Database | MongoDB + Beanie ODM |
| Auth | JWT (python-jose + passlib) |
| AI Model | Google Gemini 3.5 Flash-Lite (fallback: Gemini 3.1 Flash-Lite) |
| Dataset | Custom JSON (`plants_master.json`) |

---

## Next Tasks

1. ~~Get a Gemini API key from Google AI Studio~~ (done)
2. ~~Recreate `server/.venv`~~ (done)
3. ~~Rewrite `server/app/services/ml.py` with Gemini Vision~~ (done 2026-12-02: `gemini-3.5-flash-lite`, falls back to `gemini-3.1-flash-lite` when overloaded)
4. ~~Test `/predict` with a real leaf image~~ (done: Neem, Aloe, Curry, Castor, Ashwagandha identified; non-plant rejected)
5. ~~Point the mobile app at the real endpoints and build `ResultScreen.tsx`~~ (done; not yet run on a phone)
6. End-to-end test: capture leaf → upload → see result on phone
7. Merge dataset JSON into `plants_master.json`

*Plan updated: 2026-11-30*
