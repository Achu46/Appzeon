from tests.conftest import auth_headers


def test_developer_and_pm_cannot_create_project(client, seeded_users):
    payload = {"name": "Unauthorized Project", "description": "Should fail"}
    dev_resp = client.post(
        "/api/projects",
        headers=auth_headers(seeded_users["dev1"]),
        json=payload,
    )
    assert dev_resp.status_code == 403

    pm_resp = client.post(
        "/api/projects",
        headers=auth_headers(seeded_users["pm1"]),
        json=payload,
    )
    assert pm_resp.status_code == 403


def test_project_crud_and_filtering(client, seeded_users):
    admin_hdrs = auth_headers(seeded_users["admin"])
    pm1 = seeded_users["pm1"]
    dev1 = seeded_users["dev1"]

    # Create
    create_resp = client.post(
        "/api/projects",
        headers=admin_hdrs,
        json={
            "name": "Apollo Platform",
            "description": "Core rewrite",
            "status": "Active",
            "start_date": "2026-01-01",
            "end_date": "2026-06-30",
            "manager_id": pm1.id,
            "developer_ids": [dev1.id],
        },
    )
    assert create_resp.status_code == 201
    project = create_resp.json()
    project_id = project["id"]
    assert project["manager"]["id"] == pm1.id
    assert len(project["developers"]) == 1

    # List + search + filter
    list_resp = client.get(
        "/api/projects?search=Apollo&status=Active",
        headers=auth_headers(pm1),
    )
    assert list_resp.status_code == 200
    assert list_resp.json()["total"] == 1

    # Update
    upd_resp = client.patch(
        f"/api/projects/{project_id}",
        headers=admin_hdrs,
        json={"name": "Apollo Platform v2", "status": "On Hold"},
    )
    assert upd_resp.status_code == 200
    assert upd_resp.json()["name"] == "Apollo Platform v2"
    assert upd_resp.json()["status"] == "On Hold"

    # Delete
    del_resp = client.delete(f"/api/projects/{project_id}", headers=admin_hdrs)
    assert del_resp.status_code == 204
    assert client.get(f"/api/projects/{project_id}", headers=admin_hdrs).status_code == 404


def test_pm_cannot_access_unassigned_project(client, seeded_users):
    admin_hdrs = auth_headers(seeded_users["admin"])
    p_resp = client.post(
        "/api/projects",
        headers=admin_hdrs,
        json={"name": "PM1 Only Project", "manager_id": seeded_users["pm1"].id},
    )
    project_id = p_resp.json()["id"]

    # PM2 cannot view PM1's project
    pm2_resp = client.get(
        f"/api/projects/{project_id}",
        headers=auth_headers(seeded_users["pm2"]),
    )
    assert pm2_resp.status_code == 403
