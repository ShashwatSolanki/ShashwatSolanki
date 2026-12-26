const PROJECTS = {
  "vedant": {
    "name": "Vedant",
    "period": "Jul – Aug 2025",
    "category": ["Geospatial"],
    "summary": "Terrain visibility and rooftop solar analysis at ISRO",
    "desc": "A hill can block the view of a valley just behind it. I built a viewshed tool for Vedant that answers a simple question: from a given height, how much of the surrounding terrain can you see?",
    "points": [
      "I sampled the terrain in batches along rays from the observer. Green shows what is visible, red what lies behind an obstruction.",
      "Drawing a path on the map produces an elevation profile and slope measurements.",
      "The rooftop tool tracks shadows over the course of a day to estimate how much sunlight reaches a building."
    ],
    "tags": ["CesiumJS","Vue.js","Highcharts","Electron"],
    "images": ["vedant-4.png","vedant-3.png","vedant-2.png","vedant.png"],
    "captions": [
      "Viewshed from a height of 10 m over a 500 m radius",
      "Rooftop solar exposure on a 3D building model",
      "Rooftop area in sunlight throughout the day",
      "Vedant’s globe and development console"
    ],
    "flow": [
      ["Map selection","Observer & radius"],
      ["Terrain samples","Batched rays"],
      ["Visibility test","First obstruction"],
      ["CesiumJS","Viewshed overlay"]
    ]
  },
  "docksmith": {
    "name": "Docksmith",
    "period": "Mar – Apr 2026",
    "category": ["Systems"],
    "summary": "A container image builder and runtime written in Go",
    "desc": "Two builds can start with identical files and still produce different layer hashes. The culprit can be as small as a timestamp inside a tar archive. My part of Docksmith covered the build file parser, reproducible archives and the Linux runtime.",
    "points": [
      "The parser retains the original instruction and line number so a failed build can point to the offending line.",
      "I sorted paths and normalized timestamps and ownership so unchanged layers produce the same SHA-256 hash. The builder can then reuse the cached layer.",
      "The runtime assembles the filesystem from layers and runs commands in a child process with Linux namespaces and chroot."
    ],
    "tags": ["Go","Linux","Namespaces","Filesystems"],
    "repo": "dock-smith",
    "flow": [
      ["Docksmithfile","Parser"],
      ["Build steps","COPY / RUN"],
      ["Layer cache","Normalized tar"],
      ["Linux runtime","Isolated process"]
    ]
  },
  "reconai": {
    "name": "ReconAI",
    "category": ["AI","Backend"],
    "summary": "Matching payments to settlements and investigating exceptions",
    "desc": "I kept the matching step rule-based. Only the remaining exceptions go to an AI agent for investigation, and the agent cannot directly change the financial records.",
    "points": [
      "A 100-record test set produced 96 matches and four exceptions.",
      "The investigation view shows the difference between expected and settled amounts, including partial and duplicate payments.",
      "The system records each decision and routes cases that fail its confidence or risk checks to a reviewer."
    ],
    "tags": ["Python","FastAPI","LLMs"],
    "repo": "reconai",
    "images": ["recon-ai-1.png","recon-ai-3.png","recon-ai-4.png","recon-ai-2.png"],
    "flow": [
      ["Payments","Settlement feed"],
      ["Rules engine","Exact matches"],
      ["Exceptions","AI investigation"],
      ["Risk checks","Reviewer & log"]
    ]
  },
  "aegis": {
    "name": "Aegis",
    "period": "Apr – Aug 2026",
    "category": ["Backend"],
    "summary": "Project management for teams sharing one database",
    "desc": "In Aegis, two companies share a database schema without sharing their projects. Each request carries the identity of the organization all the way to the database query.",
    "points": [
      "I used JWT authentication with refresh token rotation. Role checks distinguish administrators, project managers and team members within each organization.",
      "The React dashboard shows tasks, comments and project activity.",
      "PostgreSQL transactions keep task updates consistent. An audit log records changes, and soft deletion preserves the underlying records."
    ],
    "tags": ["FastAPI","PostgreSQL","React","SQLAlchemy"],
    "repo": "multi-tenant-saas-backend",
    "images": ["aegis-1.png","aegis-2.png","aegis-3.png"],
    "flow": [
      ["React","Dashboard"],
      ["FastAPI","JWT & role"],
      ["SQLAlchemy","Tenant filter"],
      ["PostgreSQL","Data & audit log"]
    ]
  },
  "finmate": {
    "name": "FinMate",
    "period": "Aug 2025 – Present",
    "category": ["AI","Backend"],
    "summary": "A personal finance assistant with three specialist agents",
    "desc": "A request for a budget needs a different answer from a request for an invoice. FinMate routes the conversation to one of three agents and retrieves the relevant financial context from earlier sessions.",
    "points": [
      "I turned 58,524 financial records into 4,500 instruction examples and fine-tuned Qwen2.5-1.5B-Instruct with QLoRA. The run reached 92.9% token accuracy and a final training loss of 0.281.",
      "MiniLM embeddings and cosine similarity retrieve the five most relevant records from PostgreSQL to carry context across sessions.",
      "The agents plan budgets, analyze investments using live market data from yfinance and generate PDF invoices. Users can preview a bank CSV in chat before importing it."
    ],
    "tags": ["FastAPI","Qwen2.5","QLoRA","RAG","PostgreSQL","React"],
    "repo": "finmate",
    "images": ["finmate-2.png","finmate-3.png","finmate.jpeg"],
    "flow": [
      ["Chat","User request"],
      ["Router","Agent selection"],
      ["Retrieval","MiniLM & records"],
      ["Specialist","Contextual reply"]
    ]
  },
  "ridam": {
    "name": "RIDaM",
    "period": "Jun 2025",
    "category": ["Geospatial","Backend"],
    "summary": "A satellite imagery catalogue for ISRO",
    "desc": "I built a web interface for registering satellite datasets and finding them again. Teams can search by metadata, edit records in place and check whether new imagery is arriving as expected.",
    "points": [
      "The registration flow separates dataset metadata, product settings and pyramid configuration.",
      "I designed the PostgreSQL schema and indexes to speed up searches across raster imagery from multiple sources.",
      "Highcharts shows daily entries over the last 30 days and how the datasets are distributed across pools."
    ],
    "tags": ["Node.js","PostgreSQL","Vue.js","Highcharts"],
    "images": ["ridam.png","ridam-2.png","ridam-3.png","ridam-4.png"],
    "flow": [
      ["Registration","Raster metadata"],
      ["Node.js","Dataset API"],
      ["PostgreSQL","Indexed catalogue"],
      ["Vue.js","Search & charts"]
    ]
  },
  "behavior": {
    "name": "Anomaly detection",
    "category": ["AI"],
    "summary": "Explaining unusual account activity to security analysts",
    "desc": "An alert is most useful when an analyst can tell why it fired. This dashboard pairs each flagged session with the factors that contributed to its classification.",
    "points": [
      "XGBoost classifies sessions using behavioral features.",
      "SHAP highlights which features influenced the decision.",
      "For new accounts with little history, rules produce alerts in the same format."
    ],
    "tags": ["Python","XGBoost","SHAP","FastAPI","Streamlit"],
    "repo": "AI-Behavioral-Anomaly-Detection",
    "images": ["ai_anamoly-1.png","ai_anamoly-2.png","ai_anamoly-3.png","ai_anamoly4.png"],
    "flow": [
      ["Session","Activity signals"],
      ["Classifier","XGBoost or rules"],
      ["Explanation","SHAP or rule hit"],
      ["Streamlit","Analyst review"]
    ]
  },
  "aireel": {
    "name": "AI Reel Generator",
    "category": ["AI"],
    "summary": "Narrated videos from PDFs and slide decks",
    "desc": "I built a pipeline that turns a presentation or PDF into a short vertical video, from extracting the text to rendering the final clip.",
    "points": [
      "Gemini turns the extracted document text into a short narration script.",
      "ElevenLabs generates the voiceover and FFmpeg renders the video."
    ],
    "tags": ["TypeScript","Gemini","ElevenLabs","FFmpeg"],
    "repo": "ai_reel_generator",
    "images": ["aireel.png","aireel-2.png"],
    "flow": [
      ["PDF or slides","Text extraction"],
      ["Gemini","Narration script"],
      ["ElevenLabs","Voice track"],
      ["FFmpeg","Vertical video"]
    ]
  },
  "dribbl": {
    "name": "Dribbl",
    "category": ["Backend"],
    "summary": "A WebSocket chat prototype",
    "desc": "I used two different connections for two different jobs: HTTP for account actions, and a persistent WebSocket for live messages.",
    "points": [
      "Express handles registration and login with PostgreSQL for user accounts.",
      "The WebSocket server relays messages to connected browsers."
    ],
    "tags": ["React","Node.js","WebSockets","PostgreSQL"],
    "repo": "Dribbl",
    "flow": [
      ["React","Sign in"],
      ["Express","HTTP & accounts"],
      ["WebSocket","Live messages"],
      ["Browsers","Connected peers"]
    ]
  },
  "kernel": {
    "name": "Linux Kernel Module",
    "category": ["Systems"],
    "summary": "Thread creation and memory allocation in the kernel",
    "desc": "A small experiment in how Linux starts threads and manages memory in kernel space.",
    "points": [
      "Three kernel threads each allocate 1 KB and log their process ID and memory address.",
      "Each thread releases its allocation before exit. Unloading the module cleans up the threads."
    ],
    "tags": ["C","Linux","Kernel threads"],
    "repo": "Kernel-Module-for-Process-Creation-and-Memory-Allocation",
    "flow": [
      ["Module load","Start threads"],
      ["3 threads","Allocate 1 KB each"],
      ["Kernel log","PID & address"],
      ["Cleanup","Free memory"]
    ]
  },
  "nqueen": {
    "name": "N-Queen Solver",
    "category": ["Systems"],
    "summary": "Watching a backtracking algorithm solve a chessboard",
    "desc": "In this first-semester group project, we visualized how to place queens on a chessboard without any two attacking each other.",
    "points": [
      "Choose a board size to see how the number of solutions changes.",
      "When a placement blocks all remaining moves, the solver backtracks and tries another square."
    ],
    "tags": ["Python","Backtracking","Visualization"],
    "repo": "Python-mini-project",
    "images": ["nqueen.png","nqueen-2.png"],
    "flow": [
      ["Chessboard","Choose size"],
      ["Place queen","Check diagonals"],
      ["Search","Recurse or undo"],
      ["Visualization","Valid layouts"]
    ]
  },
  "ecommerce": {
    "name": "E-Commerce Platform",
    "category": ["Systems"],
    "summary": "A command-line shopping cart in C",
    "desc": "A grocery shop that runs in the terminal. I used the project to practice working with data structures in C.",
    "points": [
      "Customers browse products, check out and review previous invoices.",
      "Administrators add products and update inventory."
    ],
    "tags": ["C","Data structures"],
    "repo": "E-Commerce-Platform",
    "flow": [
      ["Admin","Update inventory"],
      ["Catalogue","Browse products"],
      ["Cart","Checkout"],
      ["Invoices","Order history"]
    ]
  }
};
