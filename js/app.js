/* ════════════════════════════════════════════════════════════
   EVOCA — Frontend Application Logic
   Fully integrated with FastAPI backend at /api/v1
   ════════════════════════════════════════════════════════════ */

// ─────────────────────────────────────────────────────────────
// CONFIG — change BASE_URL if your backend runs elsewhere
// ─────────────────────────────────────────────────────────────
const BASE_URL = "http://localhost:8000/api/v1";

// ─────────────────────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────────────────────
let AUTH_TOKEN    = localStorage.getItem("evoca_token") || null;
let CURRENT_USER  = JSON.parse(localStorage.getItem("evoca_user") || "null");
let currentPage   = "profile";
let memoriesStore = [];
let peopleStore   = [];
let chatSessionId = null;
let voiceRecording = false;
let chatVoice      = false;

// ─────────────────────────────────────────────────────────────
// API HELPER — wraps every fetch call
// ─────────────────────────────────────────────────────────────
async function api(method, path, body = null, isForm = false) {
  const headers = {};
  if (AUTH_TOKEN) headers["Authorization"] = `Bearer ${AUTH_TOKEN}`;
  if (!isForm && body) headers["Content-Type"] = "application/json";

  const opts = { method, headers };
  if (body) opts.body = isForm ? body : JSON.stringify(body);

  try {
    const res = await fetch(`${BASE_URL}${path}`, opts);
    if (res.status === 401) {
      // Token expired — force logout
      logout();
      return null;
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(`⚠️ ${err.detail || "Something went wrong"}`);
      return null;
    }
    if (res.status === 204) return true;
    return await res.json();
  } catch (e) {
    showToast("⚠️ Cannot reach server. Is the backend running?");
    return null;
  }
}

// ─────────────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────────────
async function showAuthModal() {
  openModal(`
    <div class="auth-tabs">
      <button class="auth-tab active" onclick="switchAuthTab('login')">Sign In</button>
      <button class="auth-tab" onclick="switchAuthTab('register')">Register</button>
    </div>

    <!-- LOGIN -->
    <div id="auth-login">
      <div class="form-row" style="margin-top:20px">
        <label>Email</label>
        <input type="email" id="login-email" placeholder="tejas@example.com" />
      </div>
      <div class="form-row">
        <label>Password</label>
        <input type="password" id="login-password" placeholder="••••••••" />
      </div>
      <button class="btn-primary filled" style="width:100%;margin-top:16px" onclick="doLogin()">
        Sign In →
      </button>
      <p style="text-align:center;margin-top:12px;font-size:13px;color:#666">
        No account? <a onclick="switchAuthTab('register')" style="color:#c96a2e;cursor:pointer">Register</a>
      </p>
    </div>

    <!-- REGISTER -->
    <div id="auth-register" style="display:none">
      <div class="form-row" style="margin-top:20px">
        <label>Full Name</label>
        <input type="text" id="reg-name" placeholder="Tejas Srikanth" />
      </div>
      <div class="form-row">
        <label>Email</label>
        <input type="email" id="reg-email" placeholder="tejas@example.com" />
      </div>
      <div class="form-row">
        <label>Password</label>
        <input type="password" id="reg-password" placeholder="min 8 characters" />
      </div>
      <div class="form-row">
        <label>City (optional)</label>
        <input type="text" id="reg-city" placeholder="San Francisco" />
      </div>
      <button class="btn-primary filled" style="width:100%;margin-top:16px" onclick="doRegister()">
        Create Account →
      </button>
    </div>
  `);
}

function switchAuthTab(tab) {
  document.querySelectorAll(".auth-tab").forEach(t =>
    t.classList.toggle("active", t.textContent.toLowerCase().includes(tab))
  );
  document.getElementById("auth-login").style.display    = tab === "login"    ? "block" : "none";
  document.getElementById("auth-register").style.display = tab === "register" ? "block" : "none";
}

async function doLogin() {
  const email    = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  if (!email || !password) { showToast("⚠️ Enter email and password"); return; }

  showToast("🔄 Signing in…");
  const data = await api("POST", "/auth/login", { email, password });
  if (!data) return;

  AUTH_TOKEN   = data.access_token;
  CURRENT_USER = { id: data.user_id, full_name: data.full_name };
  localStorage.setItem("evoca_token", AUTH_TOKEN);
  localStorage.setItem("evoca_user",  JSON.stringify(CURRENT_USER));

  closeModal();
  enterApp();
}

async function doRegister() {
  const full_name = document.getElementById("reg-name").value.trim();
  const email     = document.getElementById("reg-email").value.trim();
  const password  = document.getElementById("reg-password").value;
  const city      = document.getElementById("reg-city").value.trim();

  if (!full_name || !email || !password) {
    showToast("⚠️ Name, email and password are required");
    return;
  }
  if (password.length < 8) { showToast("⚠️ Password must be at least 8 characters"); return; }

  showToast("🔄 Creating account…");
  const data = await api("POST", "/auth/register", { full_name, email, password, city });
  if (!data) return;

  AUTH_TOKEN   = data.access_token;
  CURRENT_USER = { id: data.user_id, full_name: data.full_name };
  localStorage.setItem("evoca_token", AUTH_TOKEN);
  localStorage.setItem("evoca_user",  JSON.stringify(CURRENT_USER));

  closeModal();
  showToast("✅ Account created! Welcome to EVOCA.");
  enterApp();
}

function logout() {
  AUTH_TOKEN   = null;
  CURRENT_USER = null;
  localStorage.removeItem("evoca_token");
  localStorage.removeItem("evoca_user");
  document.getElementById("app-shell").classList.remove("active");
  document.getElementById("landing-page").classList.add("active");
  showToast("👋 Signed out");
}

// ─────────────────────────────────────────────────────────────
// NAVIGATION
// ─────────────────────────────────────────────────────────────
function enterApp() {
  if (!AUTH_TOKEN) { showAuthModal(); return; }

  document.getElementById("landing-page").classList.remove("active");
  document.getElementById("app-shell").classList.add("active");

  // Update avatar initials
  if (CURRENT_USER) {
    const initials = CURRENT_USER.full_name.split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase();
    document.querySelector(".avatar-circle").textContent = initials;
  }

  navigate("profile");
}

function navigate(page) {
  currentPage = page;

  document.querySelectorAll(".nav-item").forEach(el =>
    el.classList.toggle("active", el.dataset.page === page)
  );
  document.querySelectorAll(".content-page").forEach(el =>
    el.classList.remove("active")
  );

  const target = document.getElementById("page-" + page);
  if (target) target.classList.add("active");

  // Load data from backend on navigation
  if (page === "profile")        loadProfile();
  if (page === "memories")       loadMemories();
  if (page === "relationships")  loadPeople();
  if (page === "chatbot")        loadChatHistory();
}

// ─────────────────────────────────────────────────────────────
// PROFILE — GET /profile
// ─────────────────────────────────────────────────────────────
async function loadProfile() {
  const data = await api("GET", "/profile");
  if (!data) return;

  CURRENT_USER = data;

  // Update name and bio
  const nameEl = document.querySelector(".profile-info h2");
  const roleEl = document.querySelector(".profile-info .role");
  if (nameEl) nameEl.textContent = data.full_name;
  if (roleEl) roleEl.textContent = data.bio || "EVOCA patient";

  // Update contact
  const contacts = document.querySelectorAll(".contact-details p");
  if (contacts[0]) contacts[0].innerHTML = `<strong>Email:</strong> ${data.email}`;
  if (contacts[1]) contacts[1].innerHTML = `<strong>Phone:</strong> ${data.phone || "Not set"}`;

  // Avatar initials
  const initials = data.full_name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
  document.querySelectorAll(".profile-avatar-lg, .avatar-circle").forEach(el =>
    el.textContent = initials
  );

  // Medical conditions
  renderMedicalConditions(data.medical_conditions || []);

  // Stats
  const stats = document.querySelectorAll(".stat-number");
  if (stats[0]) stats[0].textContent = memoriesStore.length || "…";
  if (stats[1]) stats[1].textContent = peopleStore.length  || "…";

  // Preview sections
  await loadMemoriesPreview();
  await loadPeoplePreview();
}

function renderMedicalConditions(conditions) {
  const colors = ["red","orange","yellow","blue","purple"];
  const list = document.querySelector(".medical-list");
  if (!list || !conditions.length) return;

  list.innerHTML = conditions.map((c, i) => `
    <li>
      <span class="med-dot ${colors[i % colors.length]}"></span>
      <strong>${c.name}</strong>${c.severity ? ` (${c.severity})` : ""}${c.notes ? ` — ${c.notes}` : ""}
    </li>
  `).join("");
}

async function loadMemoriesPreview() {
  const data = await api("GET", "/memories?page=1&page_size=3");
  if (!data) return;
  memoriesStore = data.items || [];

  const grid = document.querySelector(".memory-grid-3");
  if (!grid) return;

  const GRADIENTS = [
    "linear-gradient(135deg,#6a0572,#c062d4,#e8a87c)",
    "linear-gradient(135deg,#1a2a6c,#b21f1f,#fdbb2d)",
    "linear-gradient(135deg,#c9d6ff,#a18cd1,#667eea)",
  ];
  const EMOJIS = ["🌴","🎓","⛰️","👨‍👩‍👧‍👦","🏙️","🎉"];

  grid.innerHTML = memoriesStore.slice(0,3).map((m, i) => `
    <div class="memory-card" onclick="navigate('memories')">
      <div class="memory-thumb" style="background:${GRADIENTS[i % GRADIENTS.length]}">
        ${m.photo_url
          ? `<img src="http://localhost:8000${m.photo_url}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`
          : `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:52px;opacity:.7">${EMOJIS[i]}</div>`}
      </div>
      <div class="memory-body">
        <h4>${m.title}</h4>
        <p>${m.description || m.photo_summary || ""}</p>
      </div>
    </div>
  `).join("") || "<p style='color:#aaa;padding:16px'>No memories yet. Add your first one!</p>";

  const stat = document.querySelectorAll(".stat-number")[0];
  if (stat) stat.textContent = data.total;
}

async function loadPeoplePreview() {
  const data = await api("GET", "/people");
  if (!data) return;
  peopleStore = data;

  const row = document.querySelector(".people-row");
  if (!row) return;

  row.innerHTML = peopleStore.slice(0,5).map(p => {
    const initials = p.full_name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
    return `
      <div class="person-chip" onclick="navigate('relationships')">
        <div class="person-avatar">${p.photo_url
          ? `<img src="http://localhost:8000${p.photo_url}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">`
          : initials}</div>
        <div><strong>${p.full_name}</strong><span>${p.relationship_type}</span></div>
      </div>
    `;
  }).join("") || "<p style='color:#aaa'>No people added yet.</p>";

  const stat = document.querySelectorAll(".stat-number")[1];
  if (stat) stat.textContent = peopleStore.length;
}

// ─────────────────────────────────────────────────────────────
// MEMORIES — GET /memories  +  POST /memories  +  DELETE
// ─────────────────────────────────────────────────────────────
const GRADIENTS = [
  "linear-gradient(135deg,#6a0572,#c062d4,#e8a87c)",
  "linear-gradient(135deg,#1a2a6c,#b21f1f,#fdbb2d)",
  "linear-gradient(135deg,#c9d6ff,#a18cd1,#667eea)",
  "linear-gradient(135deg,#a8edea,#fed6e3)",
  "linear-gradient(135deg,#f7971e,#ffd200)",
  "linear-gradient(135deg,#f953c6,#b91d73)",
  "linear-gradient(135deg,#83a4d4,#b6fbff)",
  "linear-gradient(135deg,#134e5e,#71b280)",
  "linear-gradient(135deg,#f5a623,#f76b1c)",
];
const EMOJIS = ["🌴","🎓","⛰️","👨‍👩‍👧‍👦","🏙️","🎉","💍","🏕️","🎨","⭐","🌟","🏆"];

async function loadMemories(query = "") {
  showGridSkeleton();
  let url = "/memories?page=1&page_size=24";
  if (query) url = `/memories/search/semantic?q=${encodeURIComponent(query)}&n=20`;

  const data = await api("GET", url);
  if (!data) return;

  memoriesStore = query ? data.map(r => r.memory) : (data.items || []);
  renderMemories(memoriesStore);
}

function showGridSkeleton() {
  const grid = document.getElementById("memories-grid");
  if (!grid) return;
  grid.innerHTML = Array(6).fill(`
    <div class="memory-card" style="opacity:.4">
      <div class="memory-thumb" style="background:#e0e0e0"></div>
      <div class="memory-body">
        <div style="background:#e0e0e0;height:14px;border-radius:4px;margin-bottom:8px"></div>
        <div style="background:#e0e0e0;height:10px;border-radius:4px;width:70%"></div>
      </div>
    </div>
  `).join("");
}

function renderMemories(list) {
  const grid = document.getElementById("memories-grid");
  if (!grid) return;

  if (!list.length) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:60px;color:#aaa">
        <div style="font-size:48px;margin-bottom:16px">🕐</div>
        <p style="font-size:18px;font-weight:600;margin-bottom:8px">No memories yet</p>
        <p>Start by adding your first memory!</p>
        <button class="btn-primary filled" style="margin-top:20px" onclick="navigate('add-memory')">+ Add Memory</button>
      </div>`;
    return;
  }

  grid.innerHTML = list.map((m, i) => {
    const gradient = GRADIENTS[i % GRADIENTS.length];
    const emoji    = EMOJIS[i % EMOJIS.length];
    const desc     = m.description || m.photo_summary || m.voice_transcript || "";
    const dateStr  = m.memory_date || m.created_at || "";
    const status   = m.processing_status;

    return `
    <div class="memory-card" data-id="${m.id}">
      <div class="memory-thumb" style="background:${gradient}">
        ${m.photo_url
          ? `<img src="http://localhost:8000${m.photo_url}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.85">`
          : `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:52px;opacity:.7">${emoji}</div>`}
        ${status === "pending" || status === "processing"
          ? `<div style="position:absolute;top:8px;right:8px;background:rgba(0,0,0,.6);color:#fff;font-size:11px;padding:3px 8px;border-radius:20px">⏳ Processing…</div>`
          : ""}
      </div>
      <div class="memory-body">
        <h4>${m.title}</h4>
        <p>${desc.slice(0, 120)}${desc.length > 120 ? "…" : ""}</p>
        <p style="font-size:11px;color:#b0b0b0;margin-top:6px">${formatDate(dateStr)}</p>
      </div>
      <div class="memory-actions">
        <button onclick="viewMemory('${m.id}')">👁 VIEW</button>
        <button onclick="shareMemory('${m.id}')">↗ SHARE</button>
        <button onclick="deleteMemory('${m.id}')" style="color:#e74c3c">🗑 DELETE</button>
      </div>
    </div>`;
  }).join("");
}

function filterMemories(query) {
  if (!query.trim()) {
    loadMemories();
    return;
  }
  // Debounce
  clearTimeout(filterMemories._t);
  filterMemories._t = setTimeout(() => loadMemories(query), 400);
}

async function viewMemory(id) {
  const data = await api("GET", `/memories/${id}`);
  if (!data) return;

  const desc = data.description || "";
  const summary = data.photo_summary ? `<div style="background:#f8f4ef;border-radius:8px;padding:12px;margin-top:12px;font-size:13px;color:#555"><strong>📸 AI Summary:</strong> ${data.photo_summary}</div>` : "";
  const transcript = data.voice_transcript ? `<div style="background:#e8f5e9;border-radius:8px;padding:12px;margin-top:10px;font-size:13px;color:#2e7d32"><strong>🎙️ Voice Note:</strong> ${data.voice_transcript}</div>` : "";
  const people = (data.detected_person_ids || []).length ? `<p style="margin-top:12px;font-size:13px;color:#666"><strong>People detected:</strong> ${data.detected_person_ids.join(", ")}</p>` : "";

  openModal(`
    <h2 style="margin-bottom:4px">${data.title}</h2>
    <p style="color:#999;font-size:13px;margin-bottom:16px">${formatDate(data.memory_date || data.created_at)}</p>
    ${data.photo_url
      ? `<img src="http://localhost:8000${data.photo_url}" style="width:100%;border-radius:10px;max-height:240px;object-fit:cover;margin-bottom:16px">`
      : `<div style="height:160px;background:${GRADIENTS[0]};border-radius:10px;margin-bottom:16px;display:flex;align-items:center;justify-content:center;font-size:64px">🌟</div>`}
    <p style="line-height:1.7">${desc}</p>
    ${summary}${transcript}${people}
    <div style="display:flex;gap:10px;margin-top:20px">
      <button class="btn-primary filled" onclick="closeModal()">Close</button>
      <button class="btn-secondary" onclick="deleteMemory('${data.id}');closeModal()">🗑 Delete</button>
    </div>
  `);
}

async function shareMemory(id) {
  const m = memoriesStore.find(x => x.id === id);
  if (navigator.share && m) {
    navigator.share({ title: m.title, text: m.description || m.photo_summary || "" }).catch(() => {});
  } else {
    showToast("📋 Link copied to clipboard!");
  }
}

async function deleteMemory(id) {
  if (!confirm("Delete this memory? This cannot be undone.")) return;
  const res = await api("DELETE", `/memories/${id}`);
  if (res) {
    memoriesStore = memoriesStore.filter(m => m.id !== id);
    renderMemories(memoriesStore);
    showToast("🗑 Memory deleted.");
  }
}

// ─────────────────────────────────────────────────────────────
// ADD MEMORY — POST /memories/upload  (photo + audio + text)
// ─────────────────────────────────────────────────────────────
function triggerUpload() {
  document.getElementById("photo-input").click();
}

function handleUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const preview = document.getElementById("upload-preview");
    preview.innerHTML = `<img src="${e.target.result}" style="width:100%;border-radius:10px;max-height:260px;object-fit:cover">`;
    preview.classList.remove("hidden");

    // Show face detection simulation
    const faceResult = document.getElementById("face-result");
    faceResult.innerHTML = "🔍 Analyzing photo…";
    faceResult.classList.remove("hidden");
    faceResult.style.background = "#fff3cd";
    faceResult.style.borderColor = "#ffc107";
    faceResult.style.color = "#856404";

    setTimeout(() => {
      faceResult.innerHTML = "✅ Backend will run face detection + AI description when you save.";
      faceResult.style.background = "#e8f5e9";
      faceResult.style.borderColor = "#a5d6a7";
      faceResult.style.color = "#2e7d32";
    }, 1500);
  };
  reader.readAsDataURL(file);
}

function toggleVoice() {
  const btn    = document.getElementById("voice-btn");
  const status = document.getElementById("voice-status");
  voiceRecording = !voiceRecording;

  if (voiceRecording) {
    btn.textContent = "⏹ Stop Recording";
    btn.classList.add("recording");
    status.textContent = "🔴 Recording…";

    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      window._voiceRec = new SR();
      window._voiceRec.continuous = true;
      window._voiceRec.interimResults = true;
      window._voiceRec.onresult = (e) => {
        const transcript = Array.from(e.results).map(r => r[0].transcript).join(" ");
        const ta = document.getElementById("memory-desc");
        if (ta) ta.value = transcript;
      };
      window._voiceRec.start();
    }
  } else {
    btn.textContent = "🎙️ Record Voice Note";
    btn.classList.remove("recording");
    status.textContent = "✅ Saved!";
    if (window._voiceRec) { window._voiceRec.stop(); window._voiceRec = null; }
    setTimeout(() => { status.textContent = ""; }, 3000);
  }
}

async function saveMemory() {
  const title = document.getElementById("memory-title").value.trim();
  const desc  = document.getElementById("memory-desc").value.trim();
  const date  = document.getElementById("memory-date").value;
  const photo = document.getElementById("photo-input").files[0];

  if (!title) { showToast("⚠️ Please enter a title"); return; }

  showToast("⏳ Saving memory…");

  let result;

  if (photo) {
    // Use multipart upload — triggers full AI pipeline (Qwen + face detection)
    const form = new FormData();
    form.append("title",       title);
    form.append("description", desc);
    if (date) form.append("memory_date", new Date(date).toISOString());
    form.append("photo", photo);

    // Attach audio blob if voice recording was captured
    if (window._audioBlob) {
      form.append("audio", window._audioBlob, "voice.webm");
      window._audioBlob = null;
    }

    result = await api("POST", "/memories/upload", form, true);
  } else {
    // Text-only memory
    const body = { title, description: desc };
    if (date) body.memory_date = new Date(date).toISOString();
    result = await api("POST", "/memories", body);
  }

  if (!result) return;

  showToast("✅ Memory saved! AI processing in background…");

  // Reset form
  ["memory-title","memory-desc","memory-date"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  document.getElementById("photo-input").value = "";
  document.getElementById("upload-preview").classList.add("hidden");
  document.getElementById("face-result").classList.add("hidden");

  setTimeout(() => navigate("memories"), 700);
}

// ─────────────────────────────────────────────────────────────
// PEOPLE — GET/POST/PATCH/DELETE /people
// ─────────────────────────────────────────────────────────────
async function loadPeople() {
  const data = await api("GET", "/people");
  if (!data) return;
  peopleStore = data;
  renderRelationships(peopleStore);
}

function renderRelationships(list) {
  const el = document.getElementById("relationships-list");
  if (!el) return;

  if (!list.length) {
    el.innerHTML = `
      <div style="text-align:center;padding:60px;color:#aaa">
        <div style="font-size:48px;margin-bottom:16px">👥</div>
        <p style="font-size:18px;font-weight:600;margin-bottom:8px">No people added yet</p>
        <button class="btn-primary filled" onclick="showAddPersonModal()">+ Add First Person</button>
      </div>`;
    return;
  }

  el.innerHTML = list.map(p => {
    const initials = p.full_name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();
    const interactions = (p.interactions || []).slice(0,3);

    return `
    <div class="relationship-card">
      <div class="rel-header">
        <div class="rel-person">
          <div class="rel-avatar">
            ${p.photo_url
              ? `<img src="http://localhost:8000${p.photo_url}" style="width:100%;height:100%;border-radius:50%;object-fit:cover">`
              : initials}
          </div>
          <div>
            <h3>${p.full_name}</h3>
            <p>${p.relationship_type}${p.phone ? ` · ${p.phone}` : ""}</p>
          </div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="edit-btn" onclick="uploadPersonPhoto('${p.id}')" title="Add face photo">📷</button>
          <button class="edit-btn" onclick="editPerson('${p.id}')">✏️</button>
          <button class="edit-btn" onclick="deletePerson('${p.id}')" style="color:#e74c3c">🗑</button>
        </div>
      </div>
      ${p.bio ? `<p style="font-size:13px;color:#666;margin-bottom:14px;padding-bottom:14px;border-bottom:1px solid #f0f0f0">${p.bio}</p>` : ""}
      <div class="interactions">
        ${interactions.map(i => `
          <div class="interaction">
            <div class="interaction-date">${formatDate(i.date)} · ${i.topic}</div>
            <div class="interaction-text">${i.notes || i.text || ""}</div>
          </div>
        `).join("") || `<p style="color:#aaa;font-size:13px">No interactions logged yet.</p>`}
      </div>
      <button class="link-btn" onclick="addInteraction('${p.id}', '${escapeAttr(p.full_name)}')">+ Log interaction</button>
    </div>`;
  }).join("");
}

function showAddPersonModal() {
  openModal(`
    <h2>➕ Add Person</h2>
    <div class="modal-form">
      <div class="form-row">
        <label>Full Name *</label>
        <input type="text" id="new-name" placeholder="e.g. John Doe" />
      </div>
      <div class="form-row">
        <label>Relationship *</label>
        <select id="new-relation">
          <option value="close friend">Close Friend</option>
          <option value="spouse">Spouse / Partner</option>
          <option value="son">Son</option>
          <option value="daughter">Daughter</option>
          <option value="sibling">Sibling</option>
          <option value="caregiver">Caregiver</option>
          <option value="doctor">Doctor</option>
          <option value="neighbor">Neighbor</option>
          <option value="colleague">Colleague</option>
        </select>
      </div>
      <div class="form-row">
        <label>Bio / Description</label>
        <textarea id="new-bio" rows="2" placeholder="A short description of this person…"></textarea>
      </div>
      <div class="form-row">
        <label>Phone</label>
        <input type="tel" id="new-phone" placeholder="+1-234-567-8900" />
      </div>
      <div class="form-row">
        <label>First interaction note (optional)</label>
        <input type="text" id="new-note-topic" placeholder="Topic" />
        <textarea id="new-note" rows="2" placeholder="What did you talk about?" style="margin-top:8px"></textarea>
      </div>
      <button class="btn-primary filled" onclick="addPerson()" style="margin-top:12px;width:100%">Save Person</button>
    </div>
  `);
}

async function addPerson() {
  const full_name          = document.getElementById("new-name").value.trim();
  const relationship_type  = document.getElementById("new-relation").value;
  const bio                = document.getElementById("new-bio").value.trim();
  const phone              = document.getElementById("new-phone").value.trim();
  const noteTopic          = document.getElementById("new-note-topic").value.trim();
  const noteText           = document.getElementById("new-note").value.trim();

  if (!full_name) { showToast("⚠️ Name is required"); return; }

  const body = {
    full_name, relationship_type, bio, phone,
    interactions: noteText
      ? [{ date: new Date().toISOString().split("T")[0], topic: noteTopic || "Note", notes: noteText }]
      : []
  };

  const data = await api("POST", "/people", body);
  if (!data) return;

  peopleStore.unshift(data);
  closeModal();
  renderRelationships(peopleStore);
  showToast(`✅ ${full_name} added!`);
}

async function editPerson(id) {
  const p = peopleStore.find(x => x.id === id);
  if (!p) return;

  openModal(`
    <h2>✏️ Edit ${p.full_name}</h2>
    <div class="modal-form">
      <div class="form-row">
        <label>Bio</label>
        <textarea id="edit-bio" rows="2">${p.bio || ""}</textarea>
      </div>
      <div class="form-row">
        <label>Phone</label>
        <input type="tel" id="edit-phone" value="${p.phone || ""}" />
      </div>
      <button class="btn-primary filled" onclick="savePerson('${id}')" style="margin-top:12px;width:100%">Save Changes</button>
    </div>
  `);
}

async function savePerson(id) {
  const bio   = document.getElementById("edit-bio").value.trim();
  const phone = document.getElementById("edit-phone").value.trim();

  const data = await api("PATCH", `/people/${id}`, { bio, phone });
  if (!data) return;

  const idx = peopleStore.findIndex(p => p.id === id);
  if (idx > -1) peopleStore[idx] = data;
  closeModal();
  renderRelationships(peopleStore);
  showToast("✅ Updated!");
}

async function deletePerson(id) {
  const p = peopleStore.find(x => x.id === id);
  if (!confirm(`Remove ${p?.full_name} from your network?`)) return;

  const res = await api("DELETE", `/people/${id}`);
  if (res) {
    peopleStore = peopleStore.filter(p => p.id !== id);
    renderRelationships(peopleStore);
    showToast("🗑 Person removed.");
  }
}

function addInteraction(id, name) {
  openModal(`
    <h2>💬 Log Interaction with ${name}</h2>
    <div class="modal-form">
      <div class="form-row">
        <label>Topic</label>
        <input type="text" id="int-topic" placeholder="e.g. Vacation Plans" />
      </div>
      <div class="form-row">
        <label>Notes</label>
        <textarea id="int-notes" rows="3" placeholder="What did you talk about?"></textarea>
      </div>
      <button class="btn-primary filled" onclick="saveInteraction('${id}')" style="margin-top:12px;width:100%">Save Interaction</button>
    </div>
  `);
}

async function saveInteraction(id) {
  const topic = document.getElementById("int-topic").value.trim();
  const notes = document.getElementById("int-notes").value.trim();
  if (!notes) { showToast("⚠️ Please add a note"); return; }

  const body = {
    date:  new Date().toISOString().split("T")[0],
    topic: topic || "Note",
    notes,
  };

  const data = await api("POST", `/people/${id}/interactions`, body);
  if (!data) return;

  const idx = peopleStore.findIndex(p => p.id === id);
  if (idx > -1) peopleStore[idx] = data;
  closeModal();
  renderRelationships(peopleStore);
  showToast("✅ Interaction logged!");
}

function uploadPersonPhoto(personId) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    showToast("⏳ Uploading face photo…");
    const form = new FormData();
    form.append("photo", file);

    const data = await api("POST", `/people/${personId}/photo`, form, true);
    if (!data) return;

    const idx = peopleStore.findIndex(p => p.id === personId);
    if (idx > -1) peopleStore[idx] = data;
    renderRelationships(peopleStore);
    showToast("✅ Face photo uploaded! Recognition enabled.");
  };
  input.click();
}

// ─────────────────────────────────────────────────────────────
// CHATBOT — POST /chat  +  GET /chat/history
// ─────────────────────────────────────────────────────────────
async function loadChatHistory() {
  const msgs = document.getElementById("chat-messages");
  if (!msgs) return;

  const data = await api("GET", "/chat/history?limit=30");
  if (!data || !data.messages.length) return;

  // Clear default bubble
  msgs.innerHTML = "";

  data.messages.forEach(m => {
    if (m.role === "user") {
      appendUserBubble(m.content, false);
    } else if (m.role === "assistant") {
      appendBotBubble(m.content, false);
    }
  });
  msgs.scrollTop = msgs.scrollHeight;
  // Hide suggestions once there's history
  if (data.messages.length > 0) {
    document.getElementById("chat-suggestions").style.display = "none";
  }
}

function handleChatKey(e) {
  if (e.key === "Enter") sendChat();
}

function sendSuggestion(text) {
  document.getElementById("chat-input").value = text;
  sendChat();
}

async function sendChat() {
  const input = document.getElementById("chat-input");
  const msg   = input.value.trim();
  if (!msg) return;

  input.value = "";
  appendUserBubble(msg);
  appendTyping();

  // Hide suggestion chips
  document.getElementById("chat-suggestions").style.display = "none";

  const body = { message: msg };
  if (chatSessionId) body.session_id = chatSessionId;

  const data = await api("POST", "/chat", body);
  removeTyping();

  if (!data) {
    appendBotBubble("⚠️ I couldn't connect to the server. Please try again.");
    return;
  }

  chatSessionId = data.session_id;
  appendBotBubble(data.content);

  // Show context sources if available
  if (data.context_chunks && data.context_chunks.length > 0) {
    const sources = data.context_chunks.map(c => c.source).join(", ");
    console.log(`[EVOCA] Used context: ${sources}`);
  }
}

async function clearChatHistory() {
  if (!confirm("Clear all chat history?")) return;
  const res = await api("DELETE", "/chat/history");
  if (!res) return;
  document.getElementById("chat-messages").innerHTML = `
    <div class="chat-bubble bot-bubble">
      <div class="bubble-avatar">MA</div>
      <div class="bubble-content">Chat history cleared. Ask me anything 😊</div>
    </div>`;
  document.getElementById("chat-suggestions").style.display = "flex";
  chatSessionId = null;
  showToast("🗑 Chat history cleared.");
}

function appendUserBubble(text, scroll = true) {
  const msgs = document.getElementById("chat-messages");
  const initials = CURRENT_USER?.full_name?.split(" ").map(w=>w[0]).join("").slice(0,2) || "U";
  const div = document.createElement("div");
  div.className = "chat-bubble user-bubble";
  div.innerHTML = `<div class="bubble-avatar" style="background:#222">${initials}</div><div class="bubble-content">${escapeHtml(text)}</div>`;
  msgs.appendChild(div);
  if (scroll) msgs.scrollTop = msgs.scrollHeight;
}

function appendBotBubble(text, scroll = true) {
  const msgs = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.className = "chat-bubble bot-bubble";
  div.innerHTML = `<div class="bubble-avatar">ev</div><div class="bubble-content">${markdownToHtml(text)}</div>`;
  msgs.appendChild(div);
  if (scroll) msgs.scrollTop = msgs.scrollHeight;
}

function appendTyping() {
  const msgs = document.getElementById("chat-messages");
  const div  = document.createElement("div");
  div.className = "chat-bubble bot-bubble";
  div.id = "typing-indicator";
  div.innerHTML = `<div class="bubble-avatar">ev</div><div class="bubble-content typing-indicator"><span></span><span></span><span></span></div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function removeTyping() {
  const t = document.getElementById("typing-indicator");
  if (t) t.remove();
}

function toggleChatVoice() {
  chatVoice = !chatVoice;
  const btn = document.querySelector(".mic-btn");

  if (chatVoice && ("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    window._chatRec = new SR();
    window._chatRec.onresult = (e) => {
      const t = e.results[0][0].transcript;
      document.getElementById("chat-input").value = t;
      chatVoice = false;
      btn.style.background = "";
      if (window._chatRec) { window._chatRec.stop(); window._chatRec = null; }
      setTimeout(sendChat, 300);
    };
    window._chatRec.start();
    btn.style.background = "#fde8e8";
    showToast("🎙️ Listening…");
  } else {
    chatVoice = false;
    btn.style.background = "";
    if (window._chatRec) { window._chatRec.stop(); window._chatRec = null; }
  }
}

// ─────────────────────────────────────────────────────────────
// MEDICAL MODAL
// ─────────────────────────────────────────────────────────────
async function showMedicalModal() {
  const data = await api("GET", "/profile");
  if (!data) return;

  const conditions = (data.medical_conditions || []);
  const medications = (data.medications || []);

  openModal(`
    <h2>🏥 Medical Information</h2>
    <h3 style="font-size:15px;margin:20px 0 10px">Conditions</h3>
    ${conditions.length
      ? `<ul class="medical-list" style="gap:12px">
          ${conditions.map((c,i) => {
            const colors = ["red","orange","yellow","blue"];
            return `<li><span class="med-dot ${colors[i%colors.length]}"></span>
              <div><strong>${c.name}</strong>${c.severity ? ` (${c.severity})` : ""}<br>
              <small style="color:#666">${c.notes || ""}</small></div></li>`;
          }).join("")}
        </ul>`
      : `<p style="color:#aaa;font-size:13px">No conditions recorded.</p>`}

    ${medications.length ? `
    <h3 style="font-size:15px;margin:20px 0 10px">Medications</h3>
    <ul class="medical-list" style="gap:12px">
      ${medications.map(m => `
        <li><span class="med-dot blue"></span>
          <div><strong>${m.name}</strong> — ${m.dose || ""} ${m.frequency || ""}</div></li>
      `).join("")}
    </ul>` : ""}

    <button class="btn-outline" style="margin-top:20px" onclick="editMedical()">✏️ Edit Medical Info</button>
  `);
}

function editMedical() {
  closeModal();
  // Navigate to profile edit — simplified: just show a toast for now
  showToast("💡 Use PATCH /api/v1/profile to update medical info via API.");
}

// ─────────────────────────────────────────────────────────────
// MODAL
// ─────────────────────────────────────────────────────────────
function openModal(html) {
  document.getElementById("modal-content").innerHTML = html;
  document.getElementById("modal-overlay").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modal-overlay").classList.add("hidden");
}

function showDemo() {
  openModal(`
    <h2>🎬 EVOCA Architecture</h2>
    <p style="color:#666;margin-bottom:16px">How your memories are processed:</p>
    <div style="background:#f8f4ef;border-radius:10px;padding:20px;font-size:13px;line-height:2">
      📸 Photo → <strong>OpenCV Face Detection</strong> → Who's in the photo?<br>
      📸 Photo → <strong>Qwen VL</strong> → What's happening in the photo?<br>
      🎙️ Voice → <strong>Whisper</strong> → Transcribe to text<br>
      📝 All text → <strong>OpenAI Embedding</strong> → Store in IrisDB<br>
      💬 Chat → <strong>IrisDB retrieval</strong> + <strong>GPT-4o</strong> → Answer
    </div>
    <p style="font-size:12px;color:#999;margin-top:16px">Backend: FastAPI + PostgreSQL + Redis + Celery</p>
  `);
}

// ─────────────────────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────────────────────
let _toastTimer;
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => t.classList.remove("show"), 3500);
}

// ─────────────────────────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric", month: "long", day: "numeric"
    });
  } catch { return dateStr; }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;")
    .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function escapeAttr(str) {
  return String(str).replace(/'/g, "\\'");
}

function markdownToHtml(text) {
  return String(text)
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n• /g, "<br>• ")
    .replace(/\n\n/g, "<br><br>")
    .replace(/\n/g, "<br>");
}

// ─────────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  // Add auth styles inline
  const style = document.createElement("style");
  style.textContent = `
    .auth-tabs { display:flex; gap:0; border-bottom:2px solid #f0f0f0; margin-bottom:4px; }
    .auth-tab  { flex:1; padding:12px; background:none; border:none; font-size:15px;
                 font-weight:600; color:#aaa; cursor:pointer; transition:all .2s; }
    .auth-tab.active { color:#c96a2e; border-bottom:2px solid #c96a2e; margin-bottom:-2px; }
    .btn-primary.filled { background:#c96a2e; border-color:#c96a2e; color:#fff; }
    .btn-primary.filled:hover { background:#a0521f; border-color:#a0521f; }
  `;
  document.head.appendChild(style);

  // Show landing page
  document.getElementById("landing-page").classList.add("active");

  // If already logged in, update landing CTA
  if (AUTH_TOKEN) {
    const ctaBtn = document.querySelector(".btn-cta, .btn-primary");
    if (ctaBtn) ctaBtn.textContent = "Continue →";
  }
});
