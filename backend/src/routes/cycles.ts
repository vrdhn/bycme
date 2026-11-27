/**
 * Cycles fleet and catalog lookup endpoints.
 */

import { Env } from "../types";
import { jsonResponse } from "../utils/response";
import { generateCompactToken } from "../utils/crypto";
import { formatCycle } from "../utils/formatters";
import { authenticateRequest } from "../middleware/auth";

/**
 * Endpoint: GET /api/parkings/{id}/cycles
 * Auth: Bearer token (Manager only)
 * Description: List cycles stationed at parking stand.
 */
export async function handleListParkingCycles(
  request: Request,
  env: Env,
  parkingId: string
): Promise<Response> {
  const caller = await authenticateRequest(request, env);
  if (!caller) {
    return jsonResponse({ error: "Missing or invalid authorization token" }, 401);
  }
  if (!caller.roles.includes("Manager")) {
    return jsonResponse({ error: "Forbidden: Manager role required" }, 403);
  }

  const isManager = await env.DB.prepare(
    "SELECT id FROM parking_managers WHERE parking_id = ? AND person_id = ?"
  )
    .bind(parkingId, caller.id)
    .first();
  if (!isManager) {
    return jsonResponse({ error: "Forbidden: Not manager of this parking lot" }, 403);
  }

  const res = await env.DB.prepare(
    "SELECT c.id, c.public_cycle_id, c.parking_id, c.company, c.model, c.colour, c.status, " +
      "c.lock_code, c.qr_code, c.created_at, c.updated_at, " +
      "c.frame_type, c.frame_size, c.frame_serial, c.gear_type, " +
      "c.donor_name, c.donor_phone, c.donor_date, c.donor_notes, " +
      "p.name as parking_name, ci.name as city_name " +
      "FROM cycles c " +
      "LEFT JOIN parkings p ON c.parking_id = p.id " +
      "LEFT JOIN buildings b ON p.building_id = b.id " +
      "LEFT JOIN cities ci ON b.city_id = ci.id " +
      "WHERE c.parking_id = ? " +
      "ORDER BY c.public_cycle_id"
  )
    .bind(parkingId)
    .all<any>();

  const formatted = (res.results || []).map((row) =>
    formatCycle(row, "https://bycme-staging.pages.dev")
  );
  return jsonResponse(formatted);
}

/**
 * Endpoint: POST /api/parkings/{id}/cycles
 * Auth: Bearer token (Manager only)
 * Description: Register new cycle to parking stand (auto-generates cycle ID, validates numeric lock code).
 */
export async function handleCreateCycle(
  request: Request,
  env: Env,
  parkingId: string
): Promise<Response> {
  const caller = await authenticateRequest(request, env);
  if (!caller) {
    return jsonResponse({ error: "Missing or invalid authorization token" }, 401);
  }
  if (!caller.roles.includes("Manager")) {
    return jsonResponse({ error: "Forbidden: Manager role required" }, 403);
  }

  const isManager = await env.DB.prepare(
    "SELECT id FROM parking_managers WHERE parking_id = ? AND person_id = ?"
  )
    .bind(parkingId, caller.id)
    .first();
  if (!isManager) {
    return jsonResponse({ error: "Forbidden: Not manager of this parking lot" }, 403);
  }

  const body = (await request.json()) as {
    publicCycleId?: string;
    brand?: string;
    cycleModel?: string;
    colour?: string;
    status?: string;
    lockCode?: string;
    qrCode?: string;
    frameType?: string;
    frameSize?: string;
    frameSerial?: string;
    gearType?: string;
    donorName?: string;
    donorPhone?: string;
    donorDate?: string;
    donorNotes?: string;
  };

  if (
    !body.brand?.trim() ||
    !body.cycleModel?.trim() ||
    !body.colour?.trim() ||
    !body.lockCode?.trim()
  ) {
    return jsonResponse(
      { error: "brand, cycleModel, colour, and lockCode are required" },
      400
    );
  }

  const lockCode = body.lockCode.trim();
  if (!/^\d+$/.test(lockCode)) {
    return jsonResponse(
      { error: "Combination lock code must contain numbers only" },
      400
    );
  }

  const frameType = body.frameType === "Step-Through" ? "Step-Through" : "Step-Over";
  const frameSize = ["S", "M", "L", "Kids"].includes(body.frameSize || "") ? body.frameSize : "M";
  const gearType = body.gearType === "Geared" ? "Geared" : "Single-Speed";
  const frameSerial = body.frameSerial?.trim() || null;
  const donorName = body.donorName?.trim() || null;
  const donorPhone = body.donorPhone?.trim() || null;
  const donorDate = body.donorDate?.trim() || null;
  const donorNotes = body.donorNotes?.trim() || null;

  const locInfo = await env.DB.prepare(
    "SELECT c.name as city_name FROM parkings p " +
      "JOIN buildings b ON p.building_id = b.id " +
      "JOIN cities c ON b.city_id = c.id " +
      "WHERE p.id = ?"
  )
    .bind(parkingId)
    .first<{ city_name: string }>();

  const prefix = locInfo?.city_name
    ? locInfo.city_name.slice(0, 3).toUpperCase()
    : "CYC";

  const explicitPublicId = body.publicCycleId?.trim().toUpperCase();
  if (explicitPublicId) {
    const existingId = await env.DB.prepare(
      "SELECT id FROM cycles WHERE LOWER(public_cycle_id) = LOWER(?)"
    )
      .bind(explicitPublicId)
      .first();
    if (existingId) {
      return jsonResponse({ error: `Cycle with ID '${explicitPublicId}' already exists` }, 400);
    }
  }

  const explicitQr = body.qrCode?.trim();
  if (explicitQr) {
    const existingQr = await env.DB.prepare("SELECT id FROM cycles WHERE qr_code = ?")
      .bind(explicitQr)
      .first();
    if (existingQr) {
      return jsonResponse({ error: "Cycle with this QR code already exists" }, 400);
    }
  }

  const dupLock = await env.DB.prepare(
    "SELECT public_cycle_id FROM cycles WHERE parking_id = ? AND lock_code = ?"
  )
    .bind(parkingId, lockCode)
    .first<{ public_cycle_id: string }>();
  if (dupLock) {
    return jsonResponse(
      { error: `Lock code '${lockCode}' is already in use by cycle ${dupLock.public_cycle_id} in this hub` },
      400
    );
  }

  const id = `cyc-${crypto.randomUUID().slice(0, 8)}`;
  const status =
    body.status === "Puncture" || body.status === "Broken" ? body.status : "Working";

  const maxAttempts = explicitPublicId ? 1 : 5;
  let inserted = false;
  let assignedPublicId = explicitPublicId || "";
  let assignedQr = explicitQr || "";
  let lastAttemptSeq = 0;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (!explicitPublicId) {
      const existingCycles = await env.DB.prepare(
        "SELECT public_cycle_id FROM cycles WHERE public_cycle_id LIKE ?"
      )
        .bind(`${prefix}-%`)
        .all<{ public_cycle_id: string }>();

      let maxSeq = 0;
      for (const row of existingCycles.results || []) {
        const parts = row.public_cycle_id.split("-");
        if (parts.length >= 2) {
          const num = parseInt(parts[1], 10);
          if (!isNaN(num) && num > maxSeq) {
            maxSeq = num;
          }
        }
      }
      let candSeq = maxSeq + 1;
      if (attempt > 0 && candSeq <= lastAttemptSeq) {
        candSeq = lastAttemptSeq + 1;
      }
      lastAttemptSeq = candSeq;
      assignedPublicId = `${prefix}-${String(candSeq).padStart(3, "0")}`;
    }

    if (!explicitQr) {
      assignedQr = generateCompactToken();
    }

    try {
      await env.DB.prepare(
        "INSERT INTO cycles (id, public_cycle_id, parking_id, company, model, colour, status, lock_code, qr_code, " +
          "frame_type, frame_size, frame_serial, gear_type, donor_name, donor_phone, donor_date, donor_notes) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      )
        .bind(
          id,
          assignedPublicId,
          parkingId,
          body.brand.trim(),
          body.cycleModel.trim(),
          body.colour.trim(),
          status,
          body.lockCode.trim(),
          assignedQr,
          frameType,
          frameSize,
          frameSerial,
          gearType,
          donorName,
          donorPhone,
          donorDate,
          donorNotes
        )
        .run();

      inserted = true;
      break;
    } catch (err: any) {
      const errMsg = String(err?.message || "");
      if (explicitPublicId || (!errMsg.includes("UNIQUE constraint failed") && !errMsg.includes("constraint"))) {
        throw err;
      }
    }
  }

  if (!inserted) {
    return jsonResponse({ error: "Failed to allocate unique cycle identifier. Please retry." }, 500);
  }

  const created = await env.DB.prepare(
    "SELECT c.id, c.public_cycle_id, c.parking_id, c.company, c.model, c.colour, c.status, " +
      "c.lock_code, c.qr_code, c.created_at, c.updated_at, " +
      "c.frame_type, c.frame_size, c.frame_serial, c.gear_type, " +
      "c.donor_name, c.donor_phone, c.donor_date, c.donor_notes, " +
      "p.name as parking_name, ci.name as city_name " +
      "FROM cycles c " +
      "LEFT JOIN parkings p ON c.parking_id = p.id " +
      "LEFT JOIN buildings b ON p.building_id = b.id " +
      "LEFT JOIN cities ci ON b.city_id = ci.id " +
      "WHERE c.id = ?"
  )
    .bind(id)
    .first<any>();

  return jsonResponse(formatCycle(created, "https://bycme-staging.pages.dev"), 201);
}

/**
 * Endpoint: PUT /api/cycles/{id}
 * Auth: Bearer token (Manager only)
 * Description: Update cycle status, combination lock code, QR code, or metadata (validates numeric lock code).
 */
export async function handleUpdateCycle(
  request: Request,
  env: Env,
  cycleId: string
): Promise<Response> {
  const caller = await authenticateRequest(request, env);
  if (!caller) {
    return jsonResponse({ error: "Missing or invalid authorization token" }, 401);
  }
  if (!caller.roles.includes("Manager")) {
    return jsonResponse({ error: "Forbidden: Manager role required" }, 403);
  }

  const existing = await env.DB.prepare("SELECT * FROM cycles WHERE id = ?")
    .bind(cycleId)
    .first<any>();

  if (!existing) {
    return jsonResponse({ error: "Cycle not found" }, 404);
  }

  const isManager = await env.DB.prepare(
    "SELECT id FROM parking_managers WHERE parking_id = ? AND person_id = ?"
  )
    .bind(existing.parking_id, caller.id)
    .first();
  if (!isManager) {
    return jsonResponse({ error: "Forbidden: Not manager of this cycle's parking lot" }, 403);
  }

  const body = (await request.json()) as {
    brand?: string;
    cycleModel?: string;
    colour?: string;
    status?: string;
    lockCode?: string;
    qrCode?: string;
    parkingId?: string;
    frameType?: string;
    frameSize?: string;
    frameSerial?: string;
    gearType?: string;
    donorName?: string;
    donorPhone?: string;
    donorDate?: string;
    donorNotes?: string;
  };

  const newCompany = body.brand !== undefined ? body.brand.trim() : existing.company;
  const newModel = body.cycleModel !== undefined ? body.cycleModel.trim() : existing.model;
  const newColour = body.colour !== undefined ? body.colour.trim() : existing.colour;
  const newStatus =
    body.status === "Working" || body.status === "Puncture" || body.status === "Broken"
      ? body.status
      : existing.status;
  const newLockCode = body.lockCode !== undefined ? body.lockCode.trim() : existing.lock_code;
  if (body.lockCode !== undefined && !/^\d+$/.test(newLockCode)) {
    return jsonResponse(
      { error: "Combination lock code must contain numbers only" },
      400
    );
  }
  const newQrCode = body.qrCode !== undefined ? body.qrCode.trim() : existing.qr_code;
  const newParkingId = body.parkingId !== undefined ? body.parkingId : existing.parking_id;

  const newFrameType =
    body.frameType !== undefined
      ? body.frameType === "Step-Through"
        ? "Step-Through"
        : "Step-Over"
      : existing.frame_type;
  const newFrameSize =
    body.frameSize !== undefined
      ? ["S", "M", "L", "Kids"].includes(body.frameSize)
        ? body.frameSize
        : existing.frame_size
      : existing.frame_size;
  const newGearType =
    body.gearType !== undefined
      ? body.gearType === "Geared"
        ? "Geared"
        : "Single-Speed"
      : existing.gear_type;
  const newFrameSerial =
    body.frameSerial !== undefined
      ? body.frameSerial?.trim() || null
      : existing.frame_serial;
  const newDonorName =
    body.donorName !== undefined
      ? body.donorName?.trim() || null
      : existing.donor_name;
  const newDonorPhone =
    body.donorPhone !== undefined
      ? body.donorPhone?.trim() || null
      : existing.donor_phone;
  const newDonorDate =
    body.donorDate !== undefined
      ? body.donorDate?.trim() || null
      : existing.donor_date;
  const newDonorNotes =
    body.donorNotes !== undefined
      ? body.donorNotes?.trim() || null
      : existing.donor_notes;

  if (newQrCode !== existing.qr_code) {
    const dupQr = await env.DB.prepare("SELECT id FROM cycles WHERE qr_code = ? AND id != ?")
      .bind(newQrCode, cycleId)
      .first();
    if (dupQr) {
      return jsonResponse({ error: "Cycle with this QR code already exists" }, 400);
    }
  }

  const dupLock = await env.DB.prepare(
    "SELECT public_cycle_id FROM cycles WHERE parking_id = ? AND lock_code = ? AND id != ?"
  )
    .bind(newParkingId, newLockCode, cycleId)
    .first<{ public_cycle_id: string }>();
  if (dupLock) {
    return jsonResponse(
      { error: `Lock code '${newLockCode}' is already in use by cycle ${dupLock.public_cycle_id} in this hub` },
      400
    );
  }

  await env.DB.prepare(
    "UPDATE cycles SET company = ?, model = ?, colour = ?, status = ?, lock_code = ?, qr_code = ?, parking_id = ?, " +
      "frame_type = ?, frame_size = ?, frame_serial = ?, gear_type = ?, donor_name = ?, donor_phone = ?, donor_date = ?, donor_notes = ?, " +
      "updated_at = datetime('now') WHERE id = ?"
  )
    .bind(
      newCompany,
      newModel,
      newColour,
      newStatus,
      newLockCode,
      newQrCode,
      newParkingId,
      newFrameType,
      newFrameSize,
      newFrameSerial,
      newGearType,
      newDonorName,
      newDonorPhone,
      newDonorDate,
      newDonorNotes,
      cycleId
    )
    .run();

  const updated = await env.DB.prepare(
    "SELECT c.id, c.public_cycle_id, c.parking_id, c.company, c.model, c.colour, c.status, " +
      "c.lock_code, c.qr_code, c.created_at, c.updated_at, " +
      "c.frame_type, c.frame_size, c.frame_serial, c.gear_type, " +
      "c.donor_name, c.donor_phone, c.donor_date, c.donor_notes, " +
      "p.name as parking_name, ci.name as city_name " +
      "FROM cycles c " +
      "LEFT JOIN parkings p ON c.parking_id = p.id " +
      "LEFT JOIN buildings b ON p.building_id = b.id " +
      "LEFT JOIN cities ci ON b.city_id = ci.id " +
      "WHERE c.id = ?"
  )
    .bind(cycleId)
    .first<any>();

  return jsonResponse(formatCycle(updated, "https://bycme-staging.pages.dev"));
}

/**
 * Endpoint: GET /api/cycles/lookup/{identifier}
 * Auth: Optional Bearer token (Reveals lock code only to authorized rider/manager/admin)
 * Description: Look up bicycle details by publicCycleId or QR token.
 */
export async function handleLookupCycle(
  request: Request,
  env: Env,
  identifier: string
): Promise<Response> {
  const caller = await authenticateRequest(request, env);

  const row = await env.DB.prepare(
    "SELECT c.id, c.public_cycle_id, c.parking_id, c.company, c.model, c.colour, c.status, " +
      "c.lock_code, c.qr_code, c.created_at, c.updated_at, " +
      "c.frame_type, c.frame_size, c.frame_serial, c.gear_type, " +
      "c.donor_name, c.donor_phone, c.donor_date, c.donor_notes, " +
      "p.name as parking_name, ci.name as city_name, " +
      "co.id as active_co_id, co.person_id as active_rider_id " +
      "FROM cycles c " +
      "LEFT JOIN parkings p ON c.parking_id = p.id " +
      "LEFT JOIN buildings b ON p.building_id = b.id " +
      "LEFT JOIN cities ci ON b.city_id = ci.id " +
      "LEFT JOIN cycle_checkouts co ON c.id = co.cycle_id AND co.status = 'active' " +
      "WHERE LOWER(c.public_cycle_id) = LOWER(?) OR c.qr_code = ?"
  )
    .bind(identifier, identifier)
    .first<any>();

  if (!row) {
    return jsonResponse({ error: "Cycle not found" }, 404);
  }

  let canViewLockCode = false;
  let isCheckedOutByMe = false;
  let canViewPrivateSpecs = false;
  if (caller) {
    if (row.active_rider_id === caller.id) {
      canViewLockCode = true;
      isCheckedOutByMe = true;
    }
    if (caller.roles.includes("Admin")) {
      canViewLockCode = true;
      canViewPrivateSpecs = true;
    } else if (caller.roles.includes("Manager")) {
      const isMgr = await env.DB.prepare(
        "SELECT id FROM parking_managers WHERE parking_id = ? AND person_id = ?"
      )
        .bind(row.parking_id, caller.id)
        .first();
      if (isMgr) {
        canViewLockCode = true;
        canViewPrivateSpecs = true;
      }
    }
  }

  const isAvailable = !row.active_co_id && row.status === "Working";

  return jsonResponse(
    formatCycle(
      row,
      "https://bycme-staging.pages.dev",
      canViewLockCode,
      isAvailable,
      isCheckedOutByMe,
      canViewPrivateSpecs
    )
  );
}

/**
 * Endpoint: GET /api/cycles/{id}/notes
 * Auth: Bearer token (Manager or Admin)
 * Description: List chronological cycle notes for maintenance/inspection.
 */
export async function handleListCycleNotes(
  request: Request,
  env: Env,
  cycleId: string
): Promise<Response> {
  const caller = await authenticateRequest(request, env);
  if (!caller) {
    return jsonResponse({ error: "Missing or invalid authorization token" }, 401);
  }

  const cycle = await env.DB.prepare("SELECT parking_id FROM cycles WHERE id = ?")
    .bind(cycleId)
    .first<{ parking_id: string }>();
  if (!cycle) {
    return jsonResponse({ error: "Cycle not found" }, 404);
  }

  let authorized = caller.roles.includes("Admin");
  if (!authorized && caller.roles.includes("Manager")) {
    const isMgr = await env.DB.prepare(
      "SELECT id FROM parking_managers WHERE parking_id = ? AND person_id = ?"
    )
      .bind(cycle.parking_id, caller.id)
      .first();
    if (isMgr) authorized = true;
  }
  if (!authorized) {
    return jsonResponse({ error: "Forbidden: Manager or Admin role required" }, 403);
  }

  const res = await env.DB.prepare(
    "SELECT cn.id, cn.cycle_id, cn.author_id, cn.category, cn.note, cn.created_at, " +
      "p.name as author_name " +
      "FROM cycle_notes cn " +
      "JOIN persons p ON cn.author_id = p.id " +
      "WHERE cn.cycle_id = ? " +
      "ORDER BY cn.created_at DESC, cn.rowid DESC"
  )
    .bind(cycleId)
    .all<any>();

  const notes = (res.results || []).map((row) => ({
    id: row.id,
    cycleId: row.cycle_id,
    authorId: row.author_id,
    authorName: row.author_name,
    category: row.category,
    note: row.note,
    createdAt: row.created_at,
  }));

  return jsonResponse(notes);
}

/**
 * Endpoint: POST /api/cycles/{id}/notes
 * Auth: Bearer token (Manager or Admin)
 * Description: Append maintenance, damage, or general note to a bicycle.
 */
export async function handleCreateCycleNote(
  request: Request,
  env: Env,
  cycleId: string
): Promise<Response> {
  const caller = await authenticateRequest(request, env);
  if (!caller) {
    return jsonResponse({ error: "Missing or invalid authorization token" }, 401);
  }

  const cycle = await env.DB.prepare("SELECT parking_id FROM cycles WHERE id = ?")
    .bind(cycleId)
    .first<{ parking_id: string }>();
  if (!cycle) {
    return jsonResponse({ error: "Cycle not found" }, 404);
  }

  let authorized = caller.roles.includes("Admin");
  if (!authorized && caller.roles.includes("Manager")) {
    const isMgr = await env.DB.prepare(
      "SELECT id FROM parking_managers WHERE parking_id = ? AND person_id = ?"
    )
      .bind(cycle.parking_id, caller.id)
      .first();
    if (isMgr) authorized = true;
  }
  if (!authorized) {
    return jsonResponse({ error: "Forbidden: Manager or Admin role required" }, 403);
  }

  const body = (await request.json()) as {
    category?: string;
    note?: string;
  };

  if (!body.note?.trim()) {
    return jsonResponse({ error: "Note content is required" }, 400);
  }

  const validCategories = ["maintenance", "damage", "general"];
  const category = validCategories.includes(body.category || "") ? body.category : "general";
  const noteId = `cn-${crypto.randomUUID().slice(0, 8)}`;

  await env.DB.prepare(
    "INSERT INTO cycle_notes (id, cycle_id, author_id, category, note) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(noteId, cycleId, caller.id, category, body.note.trim())
    .run();

  const created = await env.DB.prepare(
    "SELECT cn.id, cn.cycle_id, cn.author_id, cn.category, cn.note, cn.created_at, " +
      "p.name as author_name " +
      "FROM cycle_notes cn " +
      "JOIN persons p ON cn.author_id = p.id " +
      "WHERE cn.id = ?"
  )
    .bind(noteId)
    .first<any>();

  return jsonResponse(
    {
      id: created.id,
      cycleId: created.cycle_id,
      authorId: created.author_id,
      authorName: created.author_name,
      category: created.category,
      note: created.note,
      createdAt: created.created_at,
    },
    201
  );
}

/**
 * Route dispatcher for cycle inventory and lookup endpoints.
 */
export async function handleCyclesRoutes(
  request: Request,
  env: Env,
  url: URL
): Promise<Response | null> {
  const { pathname } = url;

  if (
    pathname.startsWith("/api/parkings/") &&
    pathname.endsWith("/cycles") &&
    request.method === "GET"
  ) {
    const parkingId = decodeURIComponent(
      pathname.replace("/api/parkings/", "").replace("/cycles", "")
    );
    return handleListParkingCycles(request, env, parkingId);
  }

  if (
    pathname.startsWith("/api/parkings/") &&
    pathname.endsWith("/cycles") &&
    request.method === "POST"
  ) {
    const parkingId = decodeURIComponent(
      pathname.replace("/api/parkings/", "").replace("/cycles", "")
    );
    return handleCreateCycle(request, env, parkingId);
  }

  if (
    pathname.startsWith("/api/cycles/") &&
    pathname.endsWith("/notes") &&
    request.method === "GET"
  ) {
    const cycleId = decodeURIComponent(
      pathname.replace("/api/cycles/", "").replace("/notes", "")
    );
    return handleListCycleNotes(request, env, cycleId);
  }

  if (
    pathname.startsWith("/api/cycles/") &&
    pathname.endsWith("/notes") &&
    request.method === "POST"
  ) {
    const cycleId = decodeURIComponent(
      pathname.replace("/api/cycles/", "").replace("/notes", "")
    );
    return handleCreateCycleNote(request, env, cycleId);
  }

  if (
    pathname.startsWith("/api/cycles/") &&
    !pathname.includes("/lookup/") &&
    !pathname.endsWith("/checkout") &&
    !pathname.endsWith("/notes") &&
    request.method === "PUT"
  ) {
    const cycleId = decodeURIComponent(pathname.replace("/api/cycles/", ""));
    return handleUpdateCycle(request, env, cycleId);
  }

  if (pathname.startsWith("/api/cycles/lookup/") && request.method === "GET") {
    const identifier = decodeURIComponent(pathname.replace("/api/cycles/lookup/", ""));
    return handleLookupCycle(request, env, identifier);
  }

  return null;
}
