#!/usr/bin/env python3
"""Role revocation and permission boundary test cases (feat016)."""

import sys
from api_client import BycmeClient


def run_revoke_roles_tests(base_url: str = "") -> bool:
    """Execute role revocation test matrix."""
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

    print("=== Role Revocation Test Suite (feat016) ===")

    # 1. Unauthenticated requests blocked (401)
    res = anon_client.request("POST", "/api/persons/rdr-001/roles/Rider/revoke")
    assert_test("Unauthenticated Revoke Role Blocked (401)", res.status == 401)

    # 2. Login actors
    res_admin = admin_client.login("admin@bycme.in", "Admin@Bycme2026")
    assert_test("Admin Login (200 OK)", res_admin.status == 200)

    res_anita = anita_client.login("anita@bycme.in", "Admin@Bycme2026")
    assert_test("Manager (Anita) Login (200 OK)", res_anita.status == 200)

    res_kavita = kavita_client.login("kavita@bycme.in", "Admin@Bycme2026")
    assert_test("Rider (Kavita) Login (200 OK)", res_kavita.status == 200)

    res_rahim = rahim_client.login("rahim@bycme.in", "Admin@Bycme2026")
    assert_test("Rider (Rahim) Login (200 OK)", res_rahim.status == 200)

    # 3. Rider cannot revoke any roles (403)
    res = kavita_client.request("POST", "/api/persons/rdr-002/roles/Rider/revoke")
    assert_test("Rider Cannot Revoke Roles (403)", res.status == 403)

    # Manager cannot revoke Manager role (403)
    res = anita_client.request("POST", "/api/persons/mgr-002/roles/Manager/revoke")
    assert_test("Manager Cannot Revoke Manager Role (403)", res.status == 403)

    # 4. Admin self-revocation blocked (400)
    admin_id = res_admin.data["user"]["id"] if res_admin.ok and isinstance(res_admin.data, dict) else "admin-001"
    res = admin_client.request("POST", f"/api/persons/{admin_id}/roles/Admin/revoke")
    assert_test(
        "Admin Self-Revocation Blocked (400)",
        res.status == 400 and "Cannot revoke your own Admin role" in str(res.data),
        f"status: {res.status}, data: {res.data}",
    )

    # 5. Manager cannot revoke rider from unmanaged hub (403)
    # Anita manages prk-gw-gate1; Rahim belongs to prk-gw-gate2
    res = anita_client.request("POST", "/api/persons/rdr-002/roles/Rider/revoke")
    assert_test("Manager Cannot Revoke Rider From Unmanaged Hub (403)", res.status == 403)

    # 6. Active cycle checkout safeguard check
    # Kavita has active checkout (seeded in seed-007-checkouts.sql)
    res = admin_client.request("POST", "/api/persons/rdr-001/roles/Rider/revoke")
    assert_test(
        "Revoke Rider With Active Checkout Blocked (400)",
        res.status == 400 and "active cycle checkout" in str(res.data).lower(),
        f"status: {res.status}, data: {res.data}",
    )

    res = anita_client.request("POST", "/api/persons/rdr-001/roles/Rider/revoke")
    assert_test(
        "Manager Revoke Rider With Active Checkout Blocked (400)",
        res.status == 400 and "active cycle checkout" in str(res.data).lower(),
        f"status: {res.status}, data: {res.data}",
    )

    # 7. Admin revokes Rider role for Rahim (who has no active checkout)
    res = admin_client.request("POST", "/api/persons/rdr-002/roles/Rider/revoke")
    assert_test(
        "Admin Revokes Rider Role Successfully (200 OK)",
        res.status == 200 and "Rider" not in res.data.get("roles", []),
        f"status: {res.status}, data: {res.data}",
    )

    # 8. Verify Rahim received automated role revocation notification
    res_rahim_msgs = rahim_client.get("/api/me/messages")
    assert_test(
        "Revoked User Receives Automated Explanatory Notification",
        res_rahim_msgs.status == 200
        and any(
            m.get("category") == "role" and "revoked" in m.get("title", "").lower()
            for m in (res_rahim_msgs.data or [])
        ),
        f"status: {res_rahim_msgs.status}, count: {len(res_rahim_msgs.data) if isinstance(res_rahim_msgs.data, list) else 0}",
    )

    # 9. Verify Rahim profile has no Rider role
    res_rahim_profile = rahim_client.get("/api/auth/me")
    assert_test(
        "Revoked Rider Session Profile Has No Rider Role",
        res_rahim_profile.status == 200
        and "Rider" not in res_rahim_profile.data.get("roles", []),
        f"data: {res_rahim_profile.data}",
    )

    # 10. Return Kavita's cycle, then Manager Anita revokes Kavita's rider access
    res_chk = kavita_client.get("/api/me/active-checkout")
    active_co_id = res_chk.data.get("activeCheckout", {}).get("id") if res_chk.ok and isinstance(res_chk.data, dict) else None
    if active_co_id:
        res_return = kavita_client.post(f"/api/checkouts/{active_co_id}/return", {"condition": "Working"})
        assert_test("Kavita Returns Active Cycle Checkout (200 OK)", res_return.status == 200)

    # Now Anita revokes Kavita from Gate 1 via unified endpoint
    res = anita_client.request("POST", "/api/persons/rdr-001/roles/Rider/revoke")
    assert_test(
        "Manager Revokes Rider Access Successfully After Return (200 OK)",
        res.status == 200 and "Rider" not in res.data.get("roles", []),
        f"status: {res.status}, data: {res.data}",
    )

    # 11. Verify Kavita removed from Gate 1 riders roster and parkingId cleared
    res_kavita_profile = kavita_client.get("/api/auth/me")
    assert_test(
        "Kavita Parking Assignment Cleared in Profile",
        res_kavita_profile.status == 200
        and res_kavita_profile.data.get("parkingId") is None,
        f"data: {res_kavita_profile.data}",
    )

    res_gate1_riders = anita_client.get("/api/me/parkings/prk-gw-gate1/riders")
    assert_test(
        "Kavita Removed From Managed Hub Roster",
        res_gate1_riders.status == 200
        and not any(r.get("personEmail") == "kavita@bycme.in" for r in (res_gate1_riders.data or [])),
        f"data: {res_gate1_riders.data}",
    )

    # 12. Admin revokes Manager role from Anita
    res = admin_client.request("POST", "/api/persons/mgr-001/roles/Manager/revoke")
    assert_test(
        "Admin Revokes Manager Role Successfully (200 OK)",
        res.status == 200 and "Manager" not in res.data.get("roles", []),
        f"status: {res.status}, data: {res.data}",
    )

    # Anita can no longer list managed parkings (403 Forbidden)
    res_anita_parkings = anita_client.get("/api/me/parkings")
    assert_test("Revoked Manager Denied Access to Manager Workspace (403)", res_anita_parkings.status == 403)

    return all_passed


if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else ""
    success = run_revoke_roles_tests(target)
    sys.exit(0 if success else 1)
