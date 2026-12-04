from datetime import date, timedelta
from tests.conftest import auth_headers


def _create_project(client, admin_user, pm_user, dev_ids=None):
    resp = client.post(
        "/api/projects",
        headers=auth_headers(admin_user),
        json={
            "name": "Tracker Project",
            "status": "Active",
            "manager_id": pm_user.id,
            "developer_ids": dev_ids or [],
        },
    )
    assert resp.status_code == 201
    return resp.json()["id"]


def test_task_crud_assignment_and_activity_logs(client, seeded_users):
    admin = seeded_users["admin"]
    pm1 = seeded_users["pm1"]
    dev1 = seeded_users["dev1"]
    dev2 = seeded_users["dev2"]

    project_id = _create_project(client, admin, pm1, [dev1.id, dev2.id])

    # PM creates and assigns task to dev1
    create_resp = client.post(
        "/api/tasks",
        headers=auth_headers(pm1),
        json={
            "title": "Build Auth Endpoint",
            "description": "JWT login and register",
            "project_id": project_id,
            "assigned_to": dev1.id,
            "priority": "High",
            "due_date": (date.today() + timedelta(days=5)).isoformat(),
        },
    )
    assert create_resp.status_code == 201
    task = create_resp.json()
    task_id = task["id"]
    assert task["assigned_to"] == dev1.id
    assert task["status"] == "Pending"

    # PM reassigns task to dev2
    reassign_resp = client.patch(
        f"/api/tasks/{task_id}",
        headers=auth_headers(pm1),
        json={"assigned_to": dev2.id, "priority": "Critical"},
    )
    assert reassign_resp.status_code == 200
    assert reassign_resp.json()["assigned_to"] == dev2.id
    assert reassign_resp.json()["priority"] == "Critical"

    # Dev2 updates status to In Progress, then In Review
    s1 = client.patch(
        f"/api/tasks/{task_id}",
        headers=auth_headers(dev2),
        json={"status": "In Progress"},
    )
    assert s1.status_code == 200
    s2 = client.patch(
        f"/api/tasks/{task_id}",
        headers=auth_headers(dev2),
        json={"status": "In Review"},
    )
    assert s2.status_code == 200

    # PM reviews and completes task
    done = client.patch(
        f"/api/tasks/{task_id}",
        headers=auth_headers(pm1),
        json={"status": "Completed"},
    )
    assert done.status_code == 200
    assert done.json()["status"] == "Completed"

    # Verify activity logs recorded creation, assignment changes, and status changes
    logs_resp = client.get(f"/api/tasks/{task_id}/activity", headers=auth_headers(pm1))
    assert logs_resp.status_code == 200
    actions = [log["action"] for log in logs_resp.json()]
    assert "TASK_CREATED" in actions
    assert actions.count("ASSIGNMENT_CHANGED") == 2
    assert actions.count("STATUS_CHANGED") == 3

    # PM deletes task
    del_resp = client.delete(f"/api/tasks/{task_id}", headers=auth_headers(pm1))
    assert del_resp.status_code == 204


def test_developer_cannot_access_another_users_task(client, seeded_users):
    admin = seeded_users["admin"]
    pm1 = seeded_users["pm1"]
    dev1 = seeded_users["dev1"]
    dev2 = seeded_users["dev2"]

    project_id = _create_project(client, admin, pm1, [dev1.id, dev2.id])
    task_resp = client.post(
        "/api/tasks",
        headers=auth_headers(pm1),
        json={
            "title": "Dev2 Private Task",
            "project_id": project_id,
            "assigned_to": dev2.id,
        },
    )
    task_id = task_resp.json()["id"]

    # Dev1 must get 403 on GET, PATCH, comments, and activity
    dev1_hdrs = auth_headers(dev1)
    assert client.get(f"/api/tasks/{task_id}", headers=dev1_hdrs).status_code == 403
    assert (
        client.patch(f"/api/tasks/{task_id}", headers=dev1_hdrs, json={"status": "In Progress"}).status_code
        == 403
    )
    assert (
        client.post(f"/api/tasks/{task_id}/comments", headers=dev1_hdrs, json={"content": "Snooping"}).status_code
        == 403
    )
    assert client.get(f"/api/tasks/{task_id}/activity", headers=dev1_hdrs).status_code == 403


def test_developer_cannot_edit_restricted_fields_or_complete_directly(client, seeded_users):
    admin = seeded_users["admin"]
    pm1 = seeded_users["pm1"]
    dev1 = seeded_users["dev1"]
    project_id = _create_project(client, admin, pm1, [dev1.id])

    task_id = client.post(
        "/api/tasks",
        headers=auth_headers(pm1),
        json={"title": "Restricted Fields", "project_id": project_id, "assigned_to": dev1.id},
    ).json()["id"]

    # Cannot change priority or title
    assert (
        client.patch(
            f"/api/tasks/{task_id}",
            headers=auth_headers(dev1),
            json={"priority": "Critical"},
        ).status_code
        == 403
    )
    # Cannot bypass review to Completed
    assert (
        client.patch(
            f"/api/tasks/{task_id}",
            headers=auth_headers(dev1),
            json={"status": "Completed"},
        ).status_code
        == 403
    )


def test_task_search_filter_sort_overdue_and_dashboards(client, seeded_users):
    admin = seeded_users["admin"]
    pm1 = seeded_users["pm1"]
    dev1 = seeded_users["dev1"]
    dev2 = seeded_users["dev2"]
    project_id = _create_project(client, admin, pm1, [dev1.id, dev2.id])

    yesterday = (date.today() - timedelta(days=1)).isoformat()
    tomorrow = (date.today() + timedelta(days=2)).isoformat()

    t1 = client.post(
        "/api/tasks",
        headers=auth_headers(pm1),
        json={
            "title": "Overdue Alpha",
            "project_id": project_id,
            "assigned_to": dev1.id,
            "priority": "High",
            "due_date": yesterday,
        },
    ).json()
    t2 = client.post(
        "/api/tasks",
        headers=auth_headers(pm1),
        json={
            "title": "Completed Beta",
            "project_id": project_id,
            "assigned_to": dev1.id,
            "priority": "Low",
            "status": "Completed",
            "due_date": yesterday,
        },
    ).json()
    client.post(
        "/api/tasks",
        headers=auth_headers(pm1),
        json={
            "title": "Upcoming Gamma",
            "project_id": project_id,
            "assigned_to": dev2.id,
            "priority": "Medium",
            "due_date": tomorrow,
        },
    )

    assert t1["is_overdue"] is True
    assert t2["is_overdue"] is False

    # Search + filter + sort
    res = client.get(
        "/api/tasks?search=Alpha&priority=High&sort_by=due_date&sort_order=asc",
        headers=auth_headers(dev1),
    )
    assert res.status_code == 200
    assert res.json()["total"] == 1
    assert res.json()["items"][0]["id"] == t1["id"]

    # Comment by dev1 on own task
    c_resp = client.post(
        f"/api/tasks/{t1['id']}/comments",
        headers=auth_headers(dev1),
        json={"content": "Working on the fix now"},
    )
    assert c_resp.status_code == 201
    assert c_resp.json()["author"]["id"] == dev1.id

    # Dashboards aggregation
    admin_dash = client.get("/api/dashboards/admin", headers=auth_headers(admin))
    assert admin_dash.status_code == 200
    ad = admin_dash.json()
    assert ad["total_projects"] == 1
    assert ad["total_tasks"] == 3
    assert ad["completed_tasks"] == 1
    assert ad["overdue_tasks"] == 1

    dev1_dash = client.get("/api/dashboards/developer", headers=auth_headers(dev1))
    assert dev1_dash.status_code == 200
    dd = dev1_dash.json()
    assert dd["total_tasks"] == 2
    assert dd["completed_tasks"] == 1
    assert dd["completion_percentage"] == 50.0

    # Wrong role on admin dashboard -> 403
    assert client.get("/api/dashboards/admin", headers=auth_headers(dev1)).status_code == 403
