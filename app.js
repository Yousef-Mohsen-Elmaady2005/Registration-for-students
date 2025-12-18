// --- SPA Navigation ---
const sections = ["home", "register", "book", "history", "calendar", "contact"];

function navigateTo(route) {
  sections.forEach((s) => {
    document.getElementById(s).classList.toggle("hidden", s !== route);
  });

  document.querySelectorAll("nav a").forEach((a) => {
    a.classList.toggle("active", a.dataset.route === route);
  });

  if (route === "calendar") renderCalendar();
  if (route === "book") renderEventsList();
  if (route === "history") renderHistory();
}

document.querySelectorAll("nav a").forEach((a) =>
  a.addEventListener("click", (e) => {
    e.preventDefault();
    navigateTo(a.dataset.route);
  })
);

// --- Local Storage Helpers ---
function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch (e) {
    return null;
  }
}
function save(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

(function initStorage() {
  if (!load("sar_users")) save("sar_users", []);
  if (!load("sar_events")) save("sar_events", []);
})();

// --- Registration ---
const regForm = document.getElementById("registerForm");
regForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const users = load("sar_users") || [];
  const name = document.getElementById("reg_name").value;
  const email = document.getElementById("reg_email").value;
  const pass = document.getElementById("reg_pass").value;
  const role = document.getElementById("reg_role").value;

  if (users.find((u) => u.email === email)) {
    document.getElementById("regMessage").textContent = "Email already exists.";
    return;
  }

  users.push({ id: Date.now(), name, email, pass, role, created: new Date().toISOString() });
  save("sar_users", users);

  document.getElementById("regMessage").textContent = "Registration successful!";
  regForm.reset();
});

// --- File Reading Helper ---
async function readFiles(files) {
  const materials = [];
  for (const f of [...files]) {
    const base64 = await new Promise((res) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.readAsDataURL(f);
    });
    materials.push({ name: f.name, type: f.type, size: f.size, data: base64 });
  }
  return materials;
}

// --- Add Event ---
const eventForm = document.getElementById("eventForm");
eventForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const events = load("sar_events") || [];

  const ev = {
    id: Date.now(),
    name: document.getElementById("ev_name").value,
    type: document.getElementById("ev_type").value,
    location: document.getElementById("ev_location").value,
    datetime: document.getElementById("ev_datetime").value,
    audience: document.getElementById("ev_audience").value,
    desc: document.getElementById("ev_desc").value,
    files: await readFiles(document.getElementById("ev_files").files),
    created: new Date().toISOString(),
  };

  events.push(ev);
  save("sar_events", events);

  document.getElementById("evMessage").textContent = "Event saved.";
  eventForm.reset();
  renderEventsList();
});

// --- Render Event List ---
function renderEventsList() {
  const events = (load("sar_events") || []).sort(
    (a, b) => new Date(a.datetime || a.created) - new Date(b.datetime || b.created)
  );

  const container = document.getElementById("eventsList");
  container.innerHTML = "";

  if (!events.length) {
    container.innerHTML = "<div class='msg'>No events found.</div>";
    return;
  }

  events.forEach((ev) => {
    const div = document.createElement("div");
    div.className = "event";
    div.innerHTML = `
      <div>
        <div style='font-weight:700'>${ev.name}</div>
        <div class='small'>${ev.type || "-"} · ${ev.location || "-"} · ${
      ev.datetime ? new Date(ev.datetime).toLocaleString() : ""
    }</div>
      </div>
      <button class='btn alt' onclick='viewEvent(${ev.id})'>View</button>
    `;
    container.appendChild(div);
  });
}

// --- History ---
function renderHistory() {
  const events = (load("sar_events") || []).sort(
    (a, b) => new Date(b.created) - new Date(a.created)
  );

  const list = document.getElementById("historyList");
  list.innerHTML = "";

  if (!events.length) {
    list.innerHTML = "<div class='msg'>Archive is empty.</div>";
    return;
  }

  events.forEach((ev) => {
    const btn = document.createElement("button");
    btn.className = "btn alt";
    btn.textContent = `${ev.name} — ${
      ev.datetime ? new Date(ev.datetime).toLocaleString() : new Date(ev.created).toLocaleString()
    }`;
    btn.onclick = () => showEventDetails(ev.id);
    list.appendChild(btn);
  });
}

function showEventDetails(id) {
  const ev = (load("sar_events") || []).find((e) => e.id === id);
  const target = document.getElementById("selectedEventDetails");

  if (!ev) {
    target.innerHTML = "Event not found.";
    return;
  }

  let html = `
    <h3>${ev.name}</h3>
    <div class='small'>${ev.type} · ${ev.location} · ${
      ev.datetime ? new Date(ev.datetime).toLocaleString() : ""
    }</div>
    <p>${ev.desc}</p>
  `;

  if (ev.files.length) {
    html += "<h4>Materials</h4><ul>";
    ev.files.forEach((f) => {
      html += `<li><a href='${f.data}' download='${f.name}'>${f.name}</a> — ${
        Math.round(f.size / 1024)
      } KB</li>`;
    });
    html += "</ul>";
  }

  target.innerHTML = html;
  navigateTo("history");
}

function viewEvent(id) {
  showEventDetails(id);
}

// --- Calendar ---
let calDate = new Date();

function changeMonth(delta) {
  calDate.setMonth(calDate.getMonth() + delta);
  renderCalendar();
}

function renderCalendar() {
  const mode = document.getElementById("calMode").value;
  if (mode === "month") return renderMonth();
  if (mode === "week") return renderWeek();
  return renderYear();
}

function renderMonth() {
  const grid = document.getElementById("calendarGrid");
  grid.innerHTML = "";

  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  document.getElementById("calTitle").textContent = `${month + 1}/${year}`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) grid.appendChild(document.createElement("div"));

  const events = load("sar_events") || [];

  for (let d = 1; d <= daysInMonth; d++) {
    const cell = document.createElement("div");
    cell.className = "cal-day";
    cell.innerHTML = `<div class='daynum'>${d}</div>`;

    const dateStr = new Date(year, month, d).toISOString().slice(0, 10);
    const dayEvents = events.filter(ev => {
      if (!ev.datetime) return false;
      return ev.datetime.slice(0, 10) === dateStr;
    });

    dayEvents.forEach(ev => {
      const evDot = document.createElement("div");
      evDot.className = "evdot";
      evDot.textContent = ev.name;
      evDot.title = `${ev.type} - ${ev.location}`;
      evDot.onclick = () => viewEvent(ev.id);
      cell.appendChild(evDot);
    });

    grid.appendChild(cell);
  }
}

function renderWeek() {
  const grid = document.getElementById("calendarGrid");
  grid.innerHTML = "";

  const today = new Date(calDate);
  const dayOfWeek = today.getDay();
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - dayOfWeek);

  document.getElementById("calTitle").textContent = `Week of ${startDate.toLocaleDateString()}`;

  const events = load("sar_events") || [];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Create day headers
  days.forEach(day => {
    const header = document.createElement("div");
    header.className = "cal-day";
    header.style.fontWeight = "bold";
    header.textContent = day;
    grid.appendChild(header);
  });

  // Create day content
  for (let i = 0; i < 7; i++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + i);
    
    const cell = document.createElement("div");
    cell.className = "cal-day";
    cell.innerHTML = `<div class='daynum'>${currentDate.getDate()}</div>`;

    const dateStr = currentDate.toISOString().slice(0, 10);
    const dayEvents = events.filter(ev => {
      if (!ev.datetime) return false;
      return ev.datetime.slice(0, 10) === dateStr;
    });

    dayEvents.forEach(ev => {
      const evDot = document.createElement("div");
      evDot.className = "evdot";
      evDot.textContent = ev.name;
      evDot.title = `${ev.type} - ${ev.location}`;
      evDot.onclick = () => viewEvent(ev.id);
      cell.appendChild(evDot);
    });

    grid.appendChild(cell);
  }
}

function renderYear() {
  const grid = document.getElementById("calendarGrid");
  grid.innerHTML = "";

  const year = calDate.getFullYear();
  document.getElementById("calTitle").textContent = year;

  grid.style.gridTemplateColumns = "repeat(4, 1fr)";

  for (let month = 0; month < 12; month++) {
    const monthCell = document.createElement("div");
    monthCell.className = "cal-day";
    monthCell.style.minHeight = "120px";

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    monthCell.innerHTML = `<div class='daynum'>${monthNames[month]}</div>`;

    const events = load("sar_events") || [];
    const monthEvents = events.filter(ev => {
      if (!ev.datetime) return false;
      const evDate = new Date(ev.datetime);
      return evDate.getFullYear() === year && evDate.getMonth() === month;
    });

    monthEvents.forEach(ev => {
      const evDate = new Date(ev.datetime);
      const evDot = document.createElement("div");
      evDot.className = "evdot";
      evDot.textContent = `${evDate.getDate()}: ${ev.name}`;
      evDot.title = `${ev.type} - ${ev.location}`;
      evDot.onclick = () => viewEvent(ev.id);
      monthCell.appendChild(evDot);
    });

    grid.appendChild(monthCell);
  }
}

// --- Contact Form ---
const contactForm = document.getElementById("contactForm");
contactForm.addEventListener("submit", (e) => {
  e.preventDefault();
  
  const name = document.getElementById("ct_name").value;
  const email = document.getElementById("ct_email").value;
  const message = document.getElementById("ct_msg").value;
  
  document.getElementById("ctMsg").textContent = `Thank you ${name}! Your message has been sent. We'll get back to you at ${email} soon.`;
  contactForm.reset();
});

// Initialize the app
navigateTo("home");