# MedBotanica — AI-Powered Herbal Plant Identification App

Capture a photo of a plant leaf on an Android phone and get its name, species, family, region, and medicinal / herbal / Ayurvedic uses.

## Folder Structure

```
MedBotanica/
├── README.md                  ← you are here
├── mobile/                    ← React Native CLI app (Android)
│   ├── src/screens/           ← Splash, Login, Register, Home
│   ├── src/components/        ← LogoutSlider
│   ├── src/config/api.ts      ← backend BASE_URL
│   └── android/
├── server/                    ← FastAPI backend
│   ├── app/routers/           ← auth, predict, users
│   ├── app/services/ml.py     ← plant identification (Gemini 3.5 Flash-Lite + dataset match)
│   ├── app/models/            ← User, Detection (MongoDB / Beanie)
│   └── requirements.txt
├── dataset/
│   ├── images/<Plant>/        ← training images (Aloevera, Castor, Curry, Lemon, Neem, MIX)
│   ├── plants.json            ← metadata for the images above
│   └── contributions/         ← each member's plant JSON
├── ml/
│   ├── notebooks/blip2_finetune.ipynb   ← BLIP-2 fine-tuning (Colab)
│   └── blip-baseline/         ← local BLIP test script (main.py); model weights not in git (~1.8 GB)
└── docs/
    ├── plan.md                ← project plan
    ├── MedBotanica_Abstract.html        ← college abstract
    └── reference/             ← reference abstract (TalkMateAI)
```

The whole folder is one git repository.

## Run

**Server**
```
cd server
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env      (then fill in real values)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Mobile**
```
cd mobile
npm install
npx react-native run-android
```
Set `src/config/api.ts` → `BASE_URL` to your PC's local IP and port 8000.
