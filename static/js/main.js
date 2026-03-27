/* ── StudentTrack – main.js ─────────────────────────────────────────────────
   Handles all CRUD operations via Fetch API calls to the Flask backend.
   No external libraries needed — plain vanilla JavaScript.
   ──────────────────────────────────────────────────────────────────────────── */

const API = "/api/students";

// DOM references
const form        = document.getElementById("student-form");
const editIdInput = document.getElementById("edit-id");
const submitBtn   = document.getElementById("submit-btn");
const clearBtn    = document.getElementById("clear-btn");
const tableBody   = document.getElementById("table-body");
const searchInput = document.getElementById("search-input");
const countTitle  = document.getElementById("record-count-title");
const formHeading = document.getElementById("form-heading");
const toast       = document.getElementById("toast");

let toastTimer = null;

// ── Toast helper ─────────────────────────────────────────────────────────────
function showToast(message, type = "success") {
  toast.textContent = message;
  toast.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = "toast hidden"; }, 3500);
}

// ── Field helpers ─────────────────────────────────────────────────────────────
function getField(id)   { return document.getElementById(id); }
function clearError(id) { document.getElementById(`err-${id}`).textContent = ""; }
function setError(id, msg) { document.getElementById(`err-${id}`).textContent = msg; }

function getFormData() {
  return {
    full_name:  getField("full_name").value.trim(),
    roll_no:    getField("roll_no").value.trim(),
    department: getField("department").value,
    email:      getField("email").value.trim(),
    phone:      getField("phone").value.trim(),
    year:       getField("year").value
  };
}

function clearForm() {
  ["full_name","roll_no","department","email","phone","year"].forEach(id => {
    getField(id).value = "";
    clearError(id);
  });
  editIdInput.value = "";
  submitBtn.textContent = "💾 Save Student";
  formHeading.innerHTML = '<span class="plus-icon">+</span> Add New Student';
  // Remove editing highlight from table
  document.querySelectorAll(".editing-row").forEach(r => r.classList.remove("editing-row"));
}

// ── Validation ────────────────────────────────────────────────────────────────
function validate(data) {
  let valid = true;
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!data.full_name)  { setError("full_name",  "Full name is required.");     valid = false; }
  if (!data.roll_no)    { setError("roll_no",    "Roll number is required.");    valid = false; }
  if (!data.department) { setError("department", "Please select a department."); valid = false; }
  if (!data.email)      { setError("email",      "Email is required.");          valid = false; }
  else if (!emailRe.test(data.email)) { setError("email", "Enter a valid email."); valid = false; }
  if (!data.year)       { setError("year",       "Please select a year.");       valid = false; }

  return valid;
}

// ── Load students from API ────────────────────────────────────────────────────
async function loadStudents(search = "") {
  const url = search ? `${API}?search=${encodeURIComponent(search)}` : API;
  try {
    const res  = await fetch(url);
    const json = await res.json();
    renderTable(json.data, json.count);
  } catch {
    tableBody.innerHTML = `<tr><td colspan="8" class="empty-row">Could not connect to server.</td></tr>`;
  }
}

// ── Render table ──────────────────────────────────────────────────────────────
function renderTable(students, count) {
  countTitle.innerHTML =
    `&#128203; All Students <span style="color:#718096;font-weight:400">(${count} record${count !== 1 ? "s" : ""})</span>`;

  if (!students || students.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="8" class="empty-row">No students found.</td></tr>`;
    return;
  }

  const currentEditId = editIdInput.value;

  tableBody.innerHTML = students.map(s => {
    const isEditing = String(s.id) === String(currentEditId);
    return `
      <tr class="${isEditing ? "editing-row" : ""}" id="row-${s.id}">
        <td>#${s.id}</td>
        <td>
          ${escapeHtml(s.full_name)}
          ${isEditing ? `<span class="editing-badge">editing</span>` : ""}
        </td>
        <td>${escapeHtml(s.roll_no)}</td>
        <td>${escapeHtml(s.department)}</td>
        <td>${escapeHtml(s.email)}</td>
        <td>${escapeHtml(s.phone || "—")}</td>
        <td>${escapeHtml(s.year)}</td>
        <td>
          <div class="actions-cell">
            <button class="btn btn-edit"   onclick="editStudent(${s.id})">&#9998; Edit</button>
            <button class="btn btn-delete" onclick="deleteStudent(${s.id}, '${escapeHtml(s.full_name)}')">&#128465; Delete</button>
          </div>
        </td>
      </tr>`;
  }).join("");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── Submit form (Add or Update) ───────────────────────────────────────────────
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  ["full_name","roll_no","department","email","year"].forEach(clearError);

  const data = getFormData();
  if (!validate(data)) return;

  const id     = editIdInput.value;
  const method = id ? "PUT" : "POST";
  const url    = id ? `${API}/${id}` : API;

  try {
    const res  = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const json = await res.json();

    if (json.success) {
      showToast(json.message, "success");
      clearForm();
      loadStudents(searchInput.value);
    } else {
      showToast(json.message, "error");
    }
  } catch {
    showToast("Network error. Is the server running?", "error");
  }
});

// ── Edit button ───────────────────────────────────────────────────────────────
async function editStudent(id) {
  try {
    const res  = await fetch(API);
    const json = await res.json();
    const s    = json.data.find(x => x.id === id);
    if (!s) { showToast("Student not found.", "error"); return; }

    getField("full_name").value  = s.full_name;
    getField("roll_no").value    = s.roll_no;
    getField("department").value = s.department;
    getField("email").value      = s.email;
    getField("phone").value      = s.phone || "";
    getField("year").value       = s.year;
    editIdInput.value            = s.id;

    submitBtn.textContent = "&#9998; Update Student";
    formHeading.innerHTML = `<span class="plus-icon">&#9998;</span> Edit Student`;

    // Scroll to form smoothly
    document.getElementById("form-card").scrollIntoView({ behavior: "smooth" });

    // Re-render to show editing badge
    loadStudents(searchInput.value);
  } catch {
    showToast("Failed to load student data.", "error");
  }
}

// ── Delete button ─────────────────────────────────────────────────────────────
async function deleteStudent(id, name) {
  if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
  try {
    const res  = await fetch(`${API}/${id}`, { method: "DELETE" });
    const json = await res.json();
    if (json.success) {
      showToast(json.message, "success");
      if (String(editIdInput.value) === String(id)) clearForm();
      loadStudents(searchInput.value);
    } else {
      showToast(json.message, "error");
    }
  } catch {
    showToast("Network error. Is the server running?", "error");
  }
}

// ── Clear button ──────────────────────────────────────────────────────────────
clearBtn.addEventListener("click", () => {
  clearForm();
  loadStudents(searchInput.value);
});

// ── Search ────────────────────────────────────────────────────────────────────
let searchTimer = null;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadStudents(searchInput.value.trim()), 300);
});

// ── Initial load ──────────────────────────────────────────────────────────────
loadStudents();
