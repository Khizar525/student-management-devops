"""API tests for the required student CRUD operations."""


def sample_student(**overrides):
    student = {
        "name": "Ayesha Khan",
        "email": "ayesha@example.com",
        "department": "Software Engineering",
        "semester": 7,
    }
    student.update(overrides)
    return student


def test_create_student_returns_created_record(client):
    response = client.post("/api/students", json=sample_student())
    assert response.status_code == 201
    assert response.json()["name"] == "Ayesha Khan"
    assert response.json()["semester"] == 7
    assert "id" in response.json()


def test_list_students_returns_saved_records(client):
    client.post("/api/students", json=sample_student())
    response = client.get("/api/students")
    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["email"] == "ayesha@example.com"


def test_get_missing_student_returns_404(client):
    response = client.get("/api/students/999")
    assert response.status_code == 404
    assert response.json()["detail"] == "Student not found."


def test_update_student_changes_requested_fields(client):
    created = client.post("/api/students", json=sample_student()).json()
    response = client.put(f"/api/students/{created['id']}", json={"semester": 8})
    assert response.status_code == 200
    assert response.json()["semester"] == 8
    assert response.json()["name"] == "Ayesha Khan"


def test_delete_student_removes_record(client):
    created = client.post("/api/students", json=sample_student()).json()
    response = client.delete(f"/api/students/{created['id']}")
    assert response.status_code == 204
    assert client.get(f"/api/students/{created['id']}").status_code == 404


def test_invalid_semester_is_rejected(client):
    response = client.post("/api/students", json=sample_student(semester=9))
    assert response.status_code == 422


def test_health_endpoint_reports_healthy(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_homepage_serves_student_dashboard(client):
    response = client.get("/")
    assert response.status_code == 200
    assert "Student Management" in response.text
