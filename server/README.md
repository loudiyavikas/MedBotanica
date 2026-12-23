medbotanica-server/
├── app/
│   ├── main.py
│   ├── db.py
│   ├── core/
│   │   ├── config.py
│   │   └── security.py
│   ├── models/
│   │   ├── user.py
│   │   └── detection.py
│   ├── routers/
│   │   ├── auth.py
│   │   ├── users.py
│   │   └── predict.py
│   ├── services/
│   │   ├── storage.py
│   │   └── ml.py
│   └── utils/
│       └── validators.py
├── requirements.txt
├── .env.example
├── Dockerfile
└── README.md