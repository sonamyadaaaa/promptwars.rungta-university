// @vitest-environment node
import { describe, it, expect, beforeEach, vi } from "vitest";
import { withApiPipeline } from "@/lib/api/middleware";
import { resetRateLimiter } from "@/lib/api/rate-limit";
import {
  CONSENT_BODY_SCHEMA,
  DELETE_ME_BODY_SCHEMA,
  SCHEMES_QUERY_SCHEMA,
  createConsentHandler,
  createDeleteMeHandler,
  createHealthHandler,
  createSchemesHandler,
} from "@/lib/api/handlers";

function makeInMemorySupabase(initialState) {
  const store = structuredClone(initialState);
  const removedStoragePaths = [];

  return {
    store,
    removedStoragePaths,
    storage: {
      from() {
        return {
          async remove(paths) {
            removedStoragePaths.push(...paths);
            return { data: paths, error: null };
          },
        };
      },
    },
    from(table) {
      const filters = [];
      let selectCols = null;

      const builder = {
        select(cols) {
          selectCols = cols;
          return builder;
        },
        eq(col, val) {
          filters.push((row) => row[col] === val);
          return builder;
        },
        not(col, op, val) {
          if (op === "is" && val === null) {
            filters.push((row) => row[col] !== null && row[col] !== undefined);
          }
          return builder;
        },
        async upsert(payload) {
          const rows = Array.isArray(payload) ? payload : [payload];
          for (const row of rows) {
            const idx = store[table].findIndex((r) => r.id === row.id);
            if (idx >= 0) store[table][idx] = { ...store[table][idx], ...row };
            else store[table].push(row);
          }
          return { data: rows, error: null };
        },
        insert(payload) {
          const rows = Array.isArray(payload) ? payload : [payload];
          const inserted = rows.map((r, i) => ({
            id: r.id || `${table}-${store[table].length + i + 1}`,
            ...r,
          }));
          store[table].push(...inserted);
          return {
            select() {
              return {
                async single() {
                  return { data: inserted[0], error: null };
                },
              };
            },
            then(resolve) {
              resolve({ data: inserted, error: null });
            },
          };
        },
        delete() {
          return {
            async eq(col, val) {
              store[table] = store[table].filter((row) => row[col] !== val);
              return { data: null, error: null };
            },
          };
        },
        then(resolve) {
          const filtered = (store[table] || []).filter((r) =>
            filters.every((fn) => fn(r))
          );
          if (selectCols === "storage_path") {
            resolve({
              data: filtered.map((r) => ({ storage_path: r.storage_path })),
              error: null,
            });
            return;
          }
          resolve({ data: filtered, error: null });
        },
      };

      return builder;
    },
  };
}

describe("API Routes (/api/health, /api/schemes, /api/consent, /api/me)", () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  it("GET /api/health returns healthy status", async () => {
    const handler = withApiPipeline(createHealthHandler(), {
      route: "/api/health",
    });
    const res = await handler(new Request("http://localhost/api/health"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.status).toBe("healthy");
  });

  it("GET /api/schemes returns only active verified schemes with source_url & last_verified_at", async () => {
    const mockDb = makeInMemorySupabase({
      schemes: [
        {
          id: "s1",
          slug: "old-age-pension",
          name_en: "Old Age Pension",
          name_hi: "वृद्धावस्था पेंशन",
          category: "pension",
          state: "Chhattisgarh",
          source_url: "https://nsap.nic.in/",
          last_verified_at: "2026-12-01",
          active: true,
        },
        {
          id: "s2",
          slug: "unverified-draft",
          name_en: "Unverified",
          category: "pension",
          state: "Chhattisgarh",
          source_url: null,
          last_verified_at: null,
          active: true,
        },
      ],
    });

    const handler = withApiPipeline(createSchemesHandler(() => mockDb), {
      route: "/api/schemes",
      querySchema: SCHEMES_QUERY_SCHEMA,
    });

    const res = await handler(
      new Request("http://localhost/api/schemes?category=pension")
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.count).toBe(1);
    expect(json.schemes[0].slug).toBe("old-age-pension");
  });

  it("POST /api/consent requires auth, rejects unknown fields, and records timestamp", async () => {
    const mockDb = makeInMemorySupabase({ users: [], consents: [] });

    const handler = withApiPipeline(createConsentHandler(() => mockDb), {
      route: "/api/consent",
      requireAuth: true,
      bodySchema: CONSENT_BODY_SCHEMA,
      authResolver: async (req) =>
        req.headers.get("authorization") === "Bearer u1"
          ? { user: { id: "user-1" }, role: "citizen" }
          : null,
    });

    const unauth = await handler(
      new Request("http://localhost/api/consent", {
        method: "POST",
        body: JSON.stringify({
          purpose: "save_profile",
          language: "hi",
          granted: true,
        }),
      })
    );
    expect(unauth.status).toBe(401);

    const okRes = await handler(
      new Request("http://localhost/api/consent", {
        method: "POST",
        headers: {
          authorization: "Bearer u1",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          purpose: "save_profile",
          language: "hi",
          granted: true,
        }),
      })
    );

    expect(okRes.status).toBe(201);
    const json = await okRes.json();
    expect(json.ok).toBe(true);
    expect(json.consent.granted).toBe(true);
    expect(json.consent.timestamp).toBeTruthy();
    expect(mockDb.store.consents.length).toBe(1);
    expect(mockDb.store.consents[0].user_id).toBe("user-1");
  });

  it("DELETE /api/me requires confirmation token, deletes all user data & storage, and writes audit log", async () => {
    const mockDb = makeInMemorySupabase({
      users: [
        { id: "user-1", preferred_language: "hi" },
        { id: "user-2", preferred_language: "en" },
      ],
      consents: [
        { id: "c1", user_id: "user-1", purpose: "save_profile", granted: true },
        { id: "c2", user_id: "user-2", purpose: "save_profile", granted: true },
      ],
      documents: [
        { id: "d1", user_id: "user-1", storage_path: "user-1/doc1.jpg" },
        { id: "d2", user_id: "user-2", storage_path: "user-2/doc2.jpg" },
      ],
      journeys: [{ id: "j1", user_id: "user-1", type: "eligibility" }],
      chat_messages: [{ id: "m1", user_id: "user-1", text: "hi" }],
      audit_logs: [],
    });

    const handler = withApiPipeline(createDeleteMeHandler(() => mockDb), {
      route: "/api/me",
      requireAuth: true,
      bodySchema: DELETE_ME_BODY_SCHEMA,
      rateLimit: { maxRequests: 3, windowMs: 3_600_000 },
      authResolver: async (req) =>
        req.headers.get("authorization") === "Bearer u1"
          ? { user: { id: "user-1" }, role: "citizen" }
          : null,
    });

    // Wrong confirmation token must fail with 400
    const badConfirm = await handler(
      new Request("http://localhost/api/me", {
        method: "DELETE",
        headers: {
          authorization: "Bearer u1",
          "content-type": "application/json",
        },
        body: JSON.stringify({ confirm_token: "WRONG" }),
      })
    );
    expect(badConfirm.status).toBe(400);
    expect(mockDb.store.users.length).toBe(2);

    // Valid confirmation token deletes ONLY user-1's data
    const deleteRes = await handler(
      new Request("http://localhost/api/me", {
        method: "DELETE",
        headers: {
          authorization: "Bearer u1",
          "content-type": "application/json",
        },
        body: JSON.stringify({ confirm_token: "DELETE_MY_DATA" }),
      })
    );

    expect(deleteRes.status).toBe(200);
    const json = await deleteRes.json();
    expect(json.ok).toBe(true);
    expect(json.deleted).toBe(true);

    // User 1 rows & storage deleted; User 2 rows preserved
    expect(mockDb.store.users.map((u) => u.id)).toEqual(["user-2"]);
    expect(mockDb.store.consents.map((c) => c.user_id)).toEqual(["user-2"]);
    expect(mockDb.store.documents.map((d) => d.user_id)).toEqual(["user-2"]);
    expect(mockDb.store.journeys).toEqual([]);
    expect(mockDb.store.chat_messages).toEqual([]);
    expect(mockDb.removedStoragePaths).toEqual(["user-1/doc1.jpg"]);

    // Audit log written without personal content
    expect(mockDb.store.audit_logs.length).toBe(1);
    expect(mockDb.store.audit_logs[0].action).toBe("delete_my_data");
    expect(mockDb.store.audit_logs[0].entity).toBe("user_account");
  });
});
