from app.models import UserRole
from tests.conftest import auth_headers


def test_public_register_creates_developer_only(client):
    resp = client.post(
        "/api/auth/register",
        json={
            "name": "New Dev",
            "email": "newdev@example.com",
            "password": "Secret123!",
            "role": "Admin",  # extra field must be ignored; public register always creates Developer
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["access_token"]
    assert data["user"]["email"] == "newdev@example.com"
    assert data["user"]["role"] == UserRole.DEVELOPER.value

    # Duplicate email fails with 409
    dup = client.post(
        "/api/auth/register",
        json={"name": "Dup", "email": "newdev@example.com", "password": "Secret123!"},
    )
    assert dup.status_code == 409


def test_login_success_and_wrong_password(client, seeded_users):
    ok = client.post(
        "/api/auth/login",
        json={"email": "dev1@test.com", "password": "Password123!"},
    )
    assert ok.status_code == 200
    token = ok.json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "dev1@test.com"

    bad = client.post(
        "/api/auth/login",
        json={"email": "dev1@test.com", "password": "WrongPassword!"},
    )
    assert bad.status_code == 401


def test_invalid_input_returns_422(client, seeded_users):
    # Invalid email and short password
    resp = client.post(
        "/api/auth/register",
        json={"name": "A", "email": "not-an-email", "password": "123"},
    )
    assert resp.status_code == 422
    assert "errors" in resp.json()

    # Invalid project dates (end_date < start_date)
    bad_proj = client.post(
        "/api/projects",
        headers=auth_headers(seeded_users["admin"]),
        json={
            "name": "Date Bug Project",
            "start_date": "2026-05-10",
            "end_date": "2026-05-01",
        },
    )
    assert bad_proj.status_code == 422


def test_admin_user_management_and_rbac(client, seeded_users):
    # Developer cannot access /api/users
    dev_resp = client.get("/api/users", headers=auth_headers(seeded_users["dev1"]))
    assert dev_resp.status_code == 403

    # Admin can create a PM user
    create_resp = client.post(
        "/api/users",
        headers=auth_headers(seeded_users["admin"]),
        json={
            "name": "Created PM",
            "email": "createdpm@test.com",
            "password": "Password123!",
            "role": "Project Manager",
        },
    )
    assert create_resp.status_code == 201
    assert create_resp.json()["role"] == "Project Manager"

    # Admin can list and filter users
    list_resp = client.get(
        "/api/users?role=Project%20Manager",
        headers=auth_headers(seeded_users["admin"]),
    )
    assert list_resp.status_code == 200
    assert list_resp.json()["total"] >= 3


def test_admin_can_delete_user_with_comments_tasks_and_projects(client, seeded_users):
    admin_hdrs = auth_headers(seeded_users["admin"])
    pm1 = seeded_users["pm1"]
    dev1 = seeded_users["dev1"]

    proj = client.post(
        "/api/projects",
        headers=admin_hdrs,
        json={"name": "Cleanup Project", "manager_id": pm1.id, "developer_ids": [dev1.id]},
    ).json()

    task = client.post(
        "/api/tasks",
        headers=auth_headers(pm1),
        json={"title": "Task With Comment", "project_id": proj["id"], "assigned_to": dev1.id},
    ).json()

    comment_resp = client.post(
        f"/api/tasks/{task['id']}/comments",
        headers=auth_headers(dev1),
        json={"content": "Comment before user deletion"},
    )
    assert comment_resp.status_code == 201

    del_dev = client.delete(f"/api/users/{dev1.id}", headers=admin_hdrs)
    assert del_dev.status_code == 204
    assert client.get(f"/api/users/{dev1.id}", headers=admin_hdrs).status_code == 404


def test_profile_avatar_requires_base64_data_url(client, seeded_users):
    dev_hdrs = auth_headers(seeded_users["dev1"])
    valid_b64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

    ok = client.patch("/api/auth/me", headers=dev_hdrs, json={"avatar_url": valid_b64})
    assert ok.status_code == 200
    assert ok.json()["avatar_url"] == valid_b64

    bad = client.patch(
        "/api/auth/me",
        headers=dev_hdrs,
        json={"avatar_url": "https://example.com/avatar.png"},
    )
    assert bad.status_code == 422
