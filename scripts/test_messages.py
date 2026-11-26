#!/usr/bin/env python3
"""Notification and messaging test cases covering universal inbox, filtering, and admin broadcasts."""

import sys
from api_client import BycmeClient


def run_messages_tests(base_url: str = "") -> bool:
    """Execute messaging test matrix."""
    admin_client = BycmeClient(base_url)
    anita_client = BycmeClient(base_url)
    kavita_client = BycmeClient(base_url)
    rahim_client = BycmeClient(base_url)
    anon_client = BycmeClient(base_url)
    all_passed = True

    def assert_test(name: str, passed: bool, detail: str = ""):
        nonlocal all_passed
        if not passed:
            all_passed = False
            print(f"  [FAIL] {name}: {detail}")
        else:
            print(f"  [PASS] {name}")

    print("=== Notification & Messaging Test Suite ===")

    # 1. Unauthenticated inbox blocked (401)
    res = anon_client.get("/api/me/messages")
    assert_test("Unauthenticated Inbox Request Blocked (401)", res.status == 401)

    # 2. Unauthenticated admin broadcast blocked (401)
    res = anon_client.post("/api/admin/messages", {"title": "Test", "body": "Test"})
    assert_test("Unauthenticated Admin Message Dispatch Blocked (401)", res.status == 401)

    # 3. Login test actors
    res_admin = admin_client.login("admin@bycme.in", "Admin@Bycme2026")
    assert_test("Admin Login (200 OK)", res_admin.status == 200)

    res_anita = anita_client.login("anita@bycme.in", "Admin@Bycme2026")
    assert_test("Manager (Anita) Login (200 OK)", res_anita.status == 200)

    res_kavita = kavita_client.login("kavita@bycme.in", "Admin@Bycme2026")
    assert_test("Rider (Kavita) Login (200 OK)", res_kavita.status == 200)

    res_rahim = rahim_client.login("rahim@bycme.in", "Admin@Bycme2026")
    assert_test("Rider (Rahim) Login (200 OK)", res_rahim.status == 200)

    # 4. Non-admin forbidden from dispatching admin messages (403)
    res = kavita_client.post("/api/admin/messages", {"title": "Rider Msg", "body": "Unauthorized"})
    assert_test("Rider Cannot Dispatch Admin Message (403)", res.status == 403)

    res = anita_client.post("/api/admin/messages", {"title": "Manager Msg", "body": "Unauthorized"})
    assert_test("Manager Cannot Dispatch Admin Message (403)", res.status == 403)

    # 5. Admin sends targeted notification to Kavita (200 OK)
    res = admin_client.post(
        "/api/admin/messages",
        {
            "recipientId": "rdr-001",
            "title": "Safety Briefing Required",
            "body": "Please complete your quarterly safety check.",
            "category": "system",
        },
    )
    assert_test(
        "Admin Dispatches Targeted Notification to Rider (200 OK)",
        res.status == 200 and isinstance(res.data, list) and len(res.data) == 1 and res.data[0].get("title") == "Safety Briefing Required",
        f"status: {res.status}, data: {res.data}",
    )
    targeted_msg_id = res.data[0]["id"] if res.status == 200 and res.data else None

    # 6. Admin sends broadcast announcement to all users (200 OK)
    res = admin_client.post(
        "/api/admin/messages",
        {
            "title": "Platform Scheduled Maintenance",
            "body": "Platform updates will occur tonight at midnight.",
            "category": "announcement",
        },
    )
    assert_test(
        "Admin Broadcasts Announcement to All Persons (200 OK)",
        res.status == 200 and isinstance(res.data, list) and len(res.data) >= 4,
        f"status: {res.status}, count: {len(res.data) if isinstance(res.data, list) else 0}",
    )

    # 7. Kavita reads inbox (200 OK)
    res = kavita_client.get("/api/me/messages")
    kavita_messages = res.data if res.status == 200 and isinstance(res.data, list) else []
    assert_test(
        "Rider (Kavita) Receives Seed and Dispatched Messages (200 OK)",
        res.status == 200 and len(kavita_messages) >= 3,
        f"status: {res.status}, count: {len(kavita_messages)}",
    )

    # 8. Status filters (unread / read)
    res_unread = kavita_client.get("/api/me/messages?status=unread")
    assert_test(
        "Filter Inbox By Unread Status (200 OK)",
        res_unread.status == 200 and all(not m.get("isRead") for m in res_unread.data),
        f"status: {res_unread.status}, unread: {len(res_unread.data) if isinstance(res_unread.data, list) else 0}",
    )

    # 9. Mark individual message as read
    if targeted_msg_id:
        res = kavita_client.post(f"/api/me/messages/{targeted_msg_id}/read")
        assert_test(
            "Rider Marks Individual Message as Read (200 OK)",
            res.status == 200 and res.data.get("isRead") is True and res.data.get("readAt") is not None,
            f"status: {res.status}, data: {res.data}",
        )

        # 10. Another user (Rahim) cannot mark Kavita's message as read (404)
        res_foreign = rahim_client.post(f"/api/me/messages/{targeted_msg_id}/read")
        assert_test(
            "Foreign Rider Blocked from Marking Another User's Message (404)",
            res_foreign.status == 404,
            f"status: {res_foreign.status}",
        )

    # 11. Mark all messages as read
    res_mark_all = kavita_client.post("/api/me/messages/mark-all-read")
    assert_test(
        "Rider Marks All Remaining Messages as Read (200 OK)",
        res_mark_all.status == 200 and res_mark_all.data.get("success") is True,
        f"status: {res_mark_all.status}, data: {res_mark_all.data}",
    )

    # 12. Verify 0 unread messages remain
    res_verify = kavita_client.get("/api/me/messages?status=unread")
    assert_test(
        "Inbox Unread Folder is Now Empty (0 Count)",
        res_verify.status == 200 and len(res_verify.data) == 0,
        f"status: {res_verify.status}, count: {len(res_verify.data) if isinstance(res_verify.data, list) else -1}",
    )

    return all_passed


if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else ""
    success = run_messages_tests(target)
    sys.exit(0 if success else 1)
