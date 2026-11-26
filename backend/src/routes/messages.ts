/**
 * System notification and user messaging route handlers.
 */

import { Env } from "../types";
import { jsonResponse } from "../utils/response";
import { authenticateRequest } from "../middleware/auth";

interface MessageRow {
  id: string;
  recipientId: string;
  senderId: string | null;
  title: string;
  body: string;
  category: string;
  isRead: number;
  readAt: string | null;
  createdAt: string;
  senderName: string | null;
}

function formatMessage(row: MessageRow) {
  return {
    id: row.id,
    recipientId: row.recipientId,
    senderId: row.senderId || undefined,
    senderName: row.senderName || undefined,
    title: row.title,
    body: row.body,
    category: row.category,
    isRead: Boolean(row.isRead),
    readAt: row.readAt || undefined,
    createdAt: row.createdAt,
  };
}

/**
 * Endpoint: GET /api/me/messages
 * Auth: Bearer token (Any authenticated user)
 * Description: List user's notifications and messages with optional status filter.
 */
export async function handleGetMyMessages(
  request: Request,
  env: Env,
  url: URL
): Promise<Response> {
  const caller = await authenticateRequest(request, env);
  if (!caller) {
    return jsonResponse({ error: "Missing or invalid authorization token" }, 401);
  }

  const status = url.searchParams.get("status");
  let query = `
    SELECT m.id, m.recipient_id as recipientId, m.sender_id as senderId,
           m.title, m.body, m.category, m.is_read as isRead,
           m.read_at as readAt, m.created_at as createdAt,
           p.name as senderName
    FROM messages m
    LEFT JOIN persons p ON m.sender_id = p.id
    WHERE m.recipient_id = ?
  `;
  const params: unknown[] = [caller.id];

  if (status === "unread") {
    query += " AND m.is_read = 0";
  } else if (status === "read") {
    query += " AND m.is_read = 1";
  }

  query += " ORDER BY m.created_at DESC";

  const rows = await env.DB.prepare(query)
    .bind(...params)
    .all<MessageRow>();

  return jsonResponse((rows.results || []).map(formatMessage));
}

/**
 * Endpoint: PATCH /api/me/messages/:id/read
 * Auth: Bearer token (Recipient only)
 * Description: Mark a single message as read.
 */
export async function handleMarkMessageRead(
  request: Request,
  env: Env,
  messageId: string
): Promise<Response> {
  const caller = await authenticateRequest(request, env);
  if (!caller) {
    return jsonResponse({ error: "Missing or invalid authorization token" }, 401);
  }

  const existing = await env.DB.prepare(
    "SELECT id, recipient_id as recipientId FROM messages WHERE id = ?"
  )
    .bind(messageId)
    .first<{ id: string; recipientId: string }>();

  if (!existing || existing.recipientId !== caller.id) {
    return jsonResponse({ error: "Message not found" }, 404);
  }

  await env.DB.prepare(
    "UPDATE messages SET is_read = 1, read_at = CURRENT_TIMESTAMP WHERE id = ?"
  )
    .bind(messageId)
    .run();

  const updated = await env.DB.prepare(`
    SELECT m.id, m.recipient_id as recipientId, m.sender_id as senderId,
           m.title, m.body, m.category, m.is_read as isRead,
           m.read_at as readAt, m.created_at as createdAt,
           p.name as senderName
    FROM messages m
    LEFT JOIN persons p ON m.sender_id = p.id
    WHERE m.id = ?
  `)
    .bind(messageId)
    .first<MessageRow>();

  if (!updated) {
    return jsonResponse({ error: "Message not found" }, 404);
  }

  return jsonResponse(formatMessage(updated));
}

/**
 * Endpoint: POST /api/me/messages/mark-all-read
 * Auth: Bearer token (Any authenticated user)
 * Description: Mark all unread messages for the caller as read.
 */
export async function handleMarkAllMessagesRead(
  request: Request,
  env: Env
): Promise<Response> {
  const caller = await authenticateRequest(request, env);
  if (!caller) {
    return jsonResponse({ error: "Missing or invalid authorization token" }, 401);
  }

  const unreadCountRow = await env.DB.prepare(
    "SELECT count(*) as count FROM messages WHERE recipient_id = ? AND is_read = 0"
  )
    .bind(caller.id)
    .first<{ count: number }>();

  const markedCount = unreadCountRow ? unreadCountRow.count : 0;

  if (markedCount > 0) {
    await env.DB.prepare(
      "UPDATE messages SET is_read = 1, read_at = CURRENT_TIMESTAMP WHERE recipient_id = ? AND is_read = 0"
    )
      .bind(caller.id)
      .run();
  }

  return jsonResponse({
    success: true,
    markedCount,
  });
}

/**
 * Endpoint: POST /api/admin/messages
 * Auth: Bearer token (Admin only)
 * Description: Dispatch a system or administrative message to a specific user or broadcast to all.
 */
export async function handleSendAdminMessage(
  request: Request,
  env: Env
): Promise<Response> {
  const caller = await authenticateRequest(request, env);
  if (!caller) {
    return jsonResponse({ error: "Missing or invalid authorization token" }, 401);
  }

  if (!caller.roles.includes("Admin")) {
    return jsonResponse({ error: "Forbidden: Admin role required" }, 403);
  }

  let body: {
    recipientId?: string;
    title?: string;
    body?: string;
    category?: string;
  };

  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  if (!body.title || typeof body.title !== "string" || !body.title.trim()) {
    return jsonResponse({ error: "Title is required" }, 400);
  }

  if (!body.body || typeof body.body !== "string" || !body.body.trim()) {
    return jsonResponse({ error: "Body is required" }, 400);
  }

  const title = body.title.trim();
  const textBody = body.body.trim();
  const category = (body.category && body.category.trim()) || "system";
  const recipientId = body.recipientId && body.recipientId.trim();

  // Targeted message to a single user
  if (recipientId && recipientId !== "all") {
    const person = await env.DB.prepare("SELECT id FROM persons WHERE id = ?")
      .bind(recipientId)
      .first<{ id: string }>();

    if (!person) {
      return jsonResponse({ error: "Recipient person not found" }, 404);
    }

    const messageId = `msg-${crypto.randomUUID().slice(0, 8)}`;
    await env.DB.prepare(`
      INSERT INTO messages (id, recipient_id, sender_id, title, body, category, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
    `)
      .bind(messageId, recipientId, caller.id, title, textBody, category)
      .run();

    const created = await env.DB.prepare(`
      SELECT m.id, m.recipient_id as recipientId, m.sender_id as senderId,
             m.title, m.body, m.category, m.is_read as isRead,
             m.read_at as readAt, m.created_at as createdAt,
             p.name as senderName
      FROM messages m
      LEFT JOIN persons p ON m.sender_id = p.id
      WHERE m.id = ?
    `)
      .bind(messageId)
      .first<MessageRow>();

    return jsonResponse([formatMessage(created!)]);
  }

  // Broadcast to all registered users
  const persons = await env.DB.prepare("SELECT id FROM persons")
    .all<{ id: string }>();

  const recipients = persons.results || [];
  const createdList: any[] = [];

  for (const person of recipients) {
    const messageId = `msg-${crypto.randomUUID().slice(0, 8)}`;
    await env.DB.prepare(`
      INSERT INTO messages (id, recipient_id, sender_id, title, body, category, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP)
    `)
      .bind(messageId, person.id, caller.id, title, textBody, category)
      .run();

    createdList.push({
      id: messageId,
      recipientId: person.id,
      senderId: caller.id,
      senderName: caller.name,
      title,
      body: textBody,
      category,
      isRead: false,
      readAt: undefined,
      createdAt: new Date().toISOString(),
    });
  }

  return jsonResponse(createdList);
}

/**
 * Route dispatcher for message and notification endpoints.
 */
export async function handleMessagesRoutes(
  request: Request,
  env: Env,
  url: URL
): Promise<Response | null> {
  const { pathname } = url;

  // GET /api/me/messages
  if (pathname === "/api/me/messages" && request.method === "GET") {
    return handleGetMyMessages(request, env, url);
  }

  // POST /api/me/messages/:id/read
  const readMatch = pathname.match(/^\/api\/me\/messages\/([^/]+)\/read$/);
  if (readMatch && request.method === "POST") {
    return handleMarkMessageRead(request, env, readMatch[1]);
  }

  // POST /api/me/messages/mark-all-read
  if (pathname === "/api/me/messages/mark-all-read" && request.method === "POST") {
    return handleMarkAllMessagesRead(request, env);
  }

  // POST /api/admin/messages
  if (pathname === "/api/admin/messages" && request.method === "POST") {
    return handleSendAdminMessage(request, env);
  }

  return null;
}
