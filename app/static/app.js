const API_URL = "/api/students";
const form = document.querySelector("#student-form");
const body = document.querySelector("#students-body");
const message = document.querySelector("#message");
const idInput = document.querySelector("#student-id");
const submitButton = document.querySelector("#submit-button");
const cancelButton = document.querySelector("#cancel-button");

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
}

function addCell(row, text, className = "") {
  const cell = document.createElement("td");
  cell.textContent = text;
  if (className) cell.className = className;
  row.appendChild(cell);
  return cell;
}

async function loadStudents() {
  body.replaceChildren();
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error("Could not load student records.");
    const students = await response.json();
    document.querySelector("#student-count").textContent = `${students.length} student${students.length === 1 ? "" : "s"}`;
    if (students.length === 0) {
      const row = document.createElement("tr");
      const cell = addCell(row, "No students have been added yet.", "empty");
      cell.colSpan = 5;
      body.appendChild(row);
      return;
    }
    students.forEach((student) => {
      const row = document.createElement("tr");
      addCell(row, `#${student.id}`);
      const identity = document.createElement("td");
      const name = document.createElement("span");
      name.className = "student-name";
      name.textContent = student.name;
      const email = document.createElement("span");
      email.className = "student-email";
      email.textContent = student.email;
      identity.append(name, email);
      row.appendChild(identity);
      addCell(row, student.department);
      addCell(row, String(student.semester));
      const actions = document.createElement("td");
      const actionGroup = document.createElement("div");
      actionGroup.className = "row-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "small-button";
      edit.textContent = "Edit";
      edit.addEventListener("click", () => startEdit(student));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "small-button delete";
      remove.textContent = "Delete";
      remove.addEventListener("click", () => deleteStudent(student.id));
      actionGroup.append(edit, remove);
      actions.appendChild(actionGroup);
      row.appendChild(actions);
      body.appendChild(row);
    });
  } catch (error) {
    showMessage(error.message, true);
  }
}

function startEdit(student) {
  idInput.value = student.id;
  document.querySelector("#name").value = student.name;
  document.querySelector("#email").value = student.email;
  document.querySelector("#department").value = student.department;
  document.querySelector("#semester").value = student.semester;
  document.querySelector("#form-title").textContent = `Update student #${student.id}`;
  submitButton.textContent = "Save changes";
  cancelButton.classList.remove("hidden");
  document.querySelector("#name").focus();
}

function resetForm() {
  form.reset();
  idInput.value = "";
  document.querySelector("#form-title").textContent = "Add a student";
  submitButton.textContent = "Add student";
  cancelButton.classList.add("hidden");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const student = {
    name: document.querySelector("#name").value.trim(),
    email: document.querySelector("#email").value.trim(),
    department: document.querySelector("#department").value.trim(),
    semester: Number(document.querySelector("#semester").value),
  };
  const id = idInput.value;
  try {
    const response = await fetch(id ? `${API_URL}/${id}` : API_URL, {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(student),
    });
    const result = response.status === 204 ? null : await response.json();
    if (!response.ok) throw new Error(result?.detail || "The request could not be completed.");
    resetForm();
    showMessage(id ? "Student updated successfully." : "Student added successfully.");
    await loadStudents();
  } catch (error) {
    showMessage(error.message, true);
  }
});

async function deleteStudent(id) {
  if (!window.confirm(`Delete student #${id}? This cannot be undone.`)) return;
  try {
    const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.detail || "Could not delete the student.");
    }
    if (idInput.value === String(id)) resetForm();
    showMessage("Student deleted successfully.");
    await loadStudents();
  } catch (error) {
    showMessage(error.message, true);
  }
}

cancelButton.addEventListener("click", resetForm);
loadStudents();
