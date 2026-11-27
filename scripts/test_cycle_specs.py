#!/usr/bin/env python3
"""Cycle master specifications, donor tracking, and cycle notes test cases (feat017)."""

import sys
from api_client import BycmeClient


def run_cycle_specs_tests(base_url: str = "") -> bool:
    """Execute cycle specs, donor tracking, and notes test matrix."""
    admin_client = BycmeClient(base_url)
    vikram_client = BycmeClient(base_url)
    kavita_client = BycmeClient(base_url)
    anon_client = BycmeClient(base_url)
    all_passed = True

    def assert_test(name: str, passed: bool, detail: str = ""):
        nonlocal all_passed
        if not passed:
            all_passed = False
            print(f"  [FAIL] {name}: {detail}")
        else:
            print(f"  [PASS] {name}")

    print("=== Cycle Master Specs & Notes Test Suite (feat017) ===")

    # 1. Login actors
    res_admin = admin_client.login("admin@bycme.in", "Admin@Bycme2026")
    assert_test("Admin Login (200 OK)", res_admin.status == 200)

    res_vikram = vikram_client.login("vikram@bycme.in", "Admin@Bycme2026")
    assert_test("Manager (Vikram) Login (200 OK)", res_vikram.status == 200)

    res_kavita = kavita_client.login("kavita@bycme.in", "Admin@Bycme2026")
    assert_test("Rider (Kavita) Login (200 OK)", res_kavita.status == 200)

    # 2. Manager creates a bicycle with Step-Through (U-Frame) and donor details
    parking_id = "prk-gw-clubhouse"
    cycles_list = vikram_client.get(f"/api/parkings/{parking_id}/cycles").data
    existing_locks = {c.get("lockCode") for c in (cycles_list if isinstance(cycles_list, list) else [])}
    chosen_lock = "9871"
    for cand in ["9871", "9872", "9873", "9874", "9875", "9876", "9877", "9878"]:
        if cand not in existing_locks:
            chosen_lock = cand
            break

    create_payload = {
        "brand": "Hero",
        "cycleModel": "Lectro Low-Step",
        "colour": "Teal Blue",
        "status": "Working",
        "lockCode": chosen_lock,
        "frameType": "Step-Through",
        "frameSize": "S",
        "gearType": "Single-Speed",
        "frameSerial": "SN-HERO-LT01-2026",
        "donorName": "Sunita Narain",
        "donorPhone": "+91 9811122233",
        "donorDate": "2026-04-15",
        "donorNotes": "Donated in honor of clean mobility initiative",
    }
    res_create = vikram_client.request("POST", f"/api/parkings/{parking_id}/cycles", create_payload)
    assert_test(
        "Manager Registers Step-Through Cycle With Specs & Donor (201 Created)",
        res_create.status == 201 and res_create.data.get("frameType") == "Step-Through",
        f"status: {res_create.status}, data: {res_create.data}",
    )

    cycle_id = res_create.data.get("id") if res_create.ok and isinstance(res_create.data, dict) else ""
    public_cycle_id = res_create.data.get("publicCycleId") if res_create.ok and isinstance(res_create.data, dict) else ""
    qr_code = res_create.data.get("qrCode") if res_create.ok and isinstance(res_create.data, dict) else ""

    # 3. Manager verifies all spec and donor fields are returned
    assert_test(
        "Manager Views Full Specs & Private Donor Details",
        res_create.data.get("frameSize") == "S"
        and res_create.data.get("gearType") == "Single-Speed"
        and res_create.data.get("frameSerial") == "SN-HERO-LT01-2026"
        and res_create.data.get("donorName") == "Sunita Narain"
        and res_create.data.get("donorPhone") == "+91 9811122233"
        and res_create.data.get("donorNotes") == "Donated in honor of clean mobility initiative",
        f"data: {res_create.data}",
    )

    # 4. Privacy Boundary: Rider looks up cycle via public identifier
    res_rider_lookup = kavita_client.get(f"/api/cycles/lookup/{public_cycle_id}")
    assert_test(
        "Rider Lookup Successful (200 OK)",
        res_rider_lookup.status == 200,
        f"status: {res_rider_lookup.status}",
    )
    rider_data = res_rider_lookup.data if isinstance(res_rider_lookup.data, dict) else {}
    assert_test(
        "Rider Sees Public Specs: Step-Through, Size S, Single-Speed, Donor Name",
        rider_data.get("frameType") == "Step-Through"
        and rider_data.get("frameSize") == "S"
        and rider_data.get("gearType") == "Single-Speed"
        and rider_data.get("donorName") == "Sunita Narain",
        f"data: {rider_data}",
    )
    assert_test(
        "Rider Concealment: Frame Serial and Donor Phone/Date/Notes Redacted",
        rider_data.get("frameSerial") is None
        and rider_data.get("donorPhone") is None
        and rider_data.get("donorDate") is None
        and rider_data.get("donorNotes") is None,
        f"data: {rider_data}",
    )

    # 5. Anonymous visitor lookup concealment
    res_anon_lookup = anon_client.get(f"/api/cycles/lookup/{qr_code}")
    anon_data = res_anon_lookup.data if isinstance(res_anon_lookup.data, dict) else {}
    assert_test(
        "Anonymous Visitor Concealment: Private Specs Redacted",
        res_anon_lookup.status == 200
        and anon_data.get("frameSerial") is None
        and anon_data.get("donorPhone") is None
        and anon_data.get("donorNotes") is None,
        f"data: {anon_data}",
    )

    # 6. Update bicycle specs via PUT /api/cycles/{id}
    res_update = vikram_client.request(
        "PUT",
        f"/api/cycles/{cycle_id}",
        {
            "frameSize": "M",
            "gearType": "Geared",
            "donorNotes": "Updated donor certificate verified",
        },
    )
    assert_test(
        "Manager Updates Cycle Specs (200 OK)",
        res_update.status == 200
        and res_update.data.get("frameSize") == "M"
        and res_update.data.get("gearType") == "Geared"
        and res_update.data.get("donorNotes") == "Updated donor certificate verified",
        f"status: {res_update.status}, data: {res_update.data}",
    )

    # 7. Cycle Notes Security: Unauthenticated and Rider access blocked
    res_note_anon = anon_client.request("POST", f"/api/cycles/{cycle_id}/notes", {"note": "Test note"})
    assert_test("Unauthenticated Cycle Note Creation Blocked (401)", res_note_anon.status == 401)

    res_note_rider = kavita_client.request("POST", f"/api/cycles/{cycle_id}/notes", {"note": "Test note"})
    assert_test("Rider Cycle Note Creation Blocked (403)", res_note_rider.status == 403)

    res_list_notes_rider = kavita_client.get(f"/api/cycles/{cycle_id}/notes")
    assert_test("Rider Listing Cycle Notes Blocked (403)", res_list_notes_rider.status == 403)

    # 8. Note validation: Empty note content rejected
    res_empty_note = vikram_client.request("POST", f"/api/cycles/{cycle_id}/notes", {"note": "   "})
    assert_test("Empty Note Content Rejected (400)", res_empty_note.status == 400)

    # 9. Manager logs maintenance note
    res_mgr_note = vikram_client.request(
        "POST",
        f"/api/cycles/{cycle_id}/notes",
        {
            "category": "maintenance",
            "note": "Adjusted low-step saddle height and lubricated drivetrain.",
        },
    )
    assert_test(
        "Manager Creates Maintenance Note (201 Created)",
        res_mgr_note.status == 201
        and res_mgr_note.data.get("category") == "maintenance"
        and "Adjusted low-step saddle height" in res_mgr_note.data.get("note", ""),
        f"status: {res_mgr_note.status}, data: {res_mgr_note.data}",
    )

    # 10. Admin logs inspection/damage note
    res_admin_note = admin_client.request(
        "POST",
        f"/api/cycles/{cycle_id}/notes",
        {
            "category": "damage",
            "note": "Minor scratch on bottom bracket during stand transit.",
        },
    )
    assert_test(
        "Admin Creates Damage Note (201 Created)",
        res_admin_note.status == 201
        and res_admin_note.data.get("category") == "damage",
        f"status: {res_admin_note.status}, data: {res_admin_note.data}",
    )

    # 11. Manager retrieves chronological notes log
    res_notes = vikram_client.get(f"/api/cycles/{cycle_id}/notes")
    categories = [n.get("category") for n in res_notes.data] if isinstance(res_notes.data, list) else []
    assert_test(
        "Manager Lists Notes History (200 OK)",
        res_notes.status == 200
        and isinstance(res_notes.data, list)
        and len(res_notes.data) >= 2
        and "damage" in categories
        and "maintenance" in categories,
        f"status: {res_notes.status}, count: {len(res_notes.data) if isinstance(res_notes.data, list) else 0}, categories: {categories}",
    )

    return all_passed


if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else ""
    success = run_cycle_specs_tests(target)
    sys.exit(0 if success else 1)
