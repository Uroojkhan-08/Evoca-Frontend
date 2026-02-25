# EVOCA – Where Every Memory Matters

A compassionate web application for Alzheimer's patients to navigate life with confidence.

---

## 📁 File Structure

```
evoca/
│
├── index.html              ← Main app (single-page with all sections)
│
├── css/
│   └── style.css           ← All styles (variables, layout, components)
│
├── js/
│   └── app.js              ← All logic (navigation, chat, memories, relationships)
│
├── assets/
│   └── images/             ← Profile photos, memory uploads (add your own)
│
└── README.md               ← This file
```

---

## 🚀 How to Run

### Option A – Just open the file
```
Open index.html in any modern browser
```

### Option B – Live Server (recommended for VS Code)
1. Install the **Live Server** extension in VS Code
2. Right-click `index.html` → **Open with Live Server**
3. App opens at `http://127.0.0.1:5500`

---

## 📋 Features

| Section       | Features |
|---------------|----------|
| **Landing**   | Animated hero with fish motif, "Get Started" CTA |
| **Profile**   | User info, medical conditions, stats, memory/people previews |
| **Memories**  | Grid of all memories, search/filter, like/share/view |
| **Add Memory**| Photo upload + face detection simulation, voice recording, form |
| **Relationships** | Interaction history per person, add/edit notes, add new person |
| **ChatBot**   | Context-aware AI chat, suggestion chips, speech recognition |

---

## 🔌 Backend Integration Points

Replace these stubs in `js/app.js`:

```js
// 1. Authentication
// Replace localStorage with JWT + API
persistMemories() → POST /api/memories
loadPersistedData() → GET /api/user/:id

// 2. Face Recognition
// handleUpload() → POST /api/face-detect (send base64 image)

// 3. Chatbot
// getResponse() → POST /api/chat { message, userId }
// Replace static CHATBOT_RESPONSES with Claude/GPT API

// 4. Voice
// toggleVoice() → integrate Whisper or Web Speech API
```

### Suggested Tech Stack
- **Backend**: Node.js + Express or FastAPI
- **Database**: PostgreSQL (relational) or MongoDB
- **AI Chat**: Anthropic Claude API or OpenAI GPT-4
- **Face Recognition**: AWS Rekognition or face-api.js
- **Auth**: Firebase Auth or Auth0
- **File Storage**: AWS S3 or Cloudinary

---

## 🎨 Design System

| Token | Value |
|-------|-------|
| `--brand` | `#c96a2e` (warm amber) |
| `--cream` | `#f8f4ef` (background) |
| `--sidebar-bg` | `#f0ebe3` |
| Font | Inter (Google Fonts) |
| Border Radius | 14px (cards), 8px (inputs) |
| Min touch target | 48px height |

---

## ♿ Accessibility
- All interactive elements are ≥ 48px tall
- High-contrast text on all backgrounds  
- Focus states on all inputs
- Semantic HTML throughout
- Screen-reader friendly labels

---

Built with ❤️ for Alzheimer's patients and their caregivers.
