import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const MIGRATIONS_DIR = path.resolve(process.cwd(), "supabase/migrations");
const schemaSql = fs.readFileSync(
  path.join(MIGRATIONS_DIR, "0001_initial_schema.sql"),
  "utf8"
);
const rlsSql = fs.readFileSync(
  path.join(MIGRATIONS_DIR, "0002_rls_policies.sql"),
  "utf8"
);

const ALL_14_TABLES = [
  "users",
  "consents",
  "schemes",
  "scheme_rules",
  "scheme_documents",
  "official_links",
  "documents",
  "journeys",
  "chat_messages",
  "fraud_events",
  "feedback",
  "helper_sessions",
  "audit_logs",
  "analytics_events",
];

const PERSONAL_TABLES = [
  { name: "users", ownerCol: "id" },
  { name: "consents", ownerCol: "user_id" },
  { name: "documents", ownerCol: "user_id" },
  { name: "journeys", ownerCol: "user_id" },
  { name: "chat_messages", ownerCol: "user_id" },
];

const PUBLIC_READ_ADMIN_WRITE_TABLES = [
  "schemes",
  "scheme_rules",
  "scheme_documents",
  "official_links",
];

/**
 * Policy evaluator mirroring 0002_rls_policies.sql for deterministic offline testing.
 */
function createRlsPolicyEvaluator(seedRows) {
  const db = structuredClone(seedRows);

  function canSelect(table, row, actor) {
    if (PUBLIC_READ_ADMIN_WRITE_TABLES.includes(table)) return true;
    if (!actor) return false;
    const personal = PERSONAL_TABLES.find((t) => t.name === table);
    if (personal) return row[personal.ownerCol] === actor.uid;
    if (table === "helper_sessions") {
      return row.helper_id === actor.uid || actor.role === "admin";
    }
    if (["audit_logs", "fraud_events", "feedback", "analytics_events"].includes(table)) {
      return actor.role === "admin";
    }
    return false;
  }

  function canWrite(table, row, actor) {
    if (!actor) return false;
    if (PUBLIC_READ_ADMIN_WRITE_TABLES.includes(table)) {
      return actor.role === "admin";
    }
    const personal = PERSONAL_TABLES.find((t) => t.name === table);
    if (personal) return row[personal.ownerCol] === actor.uid;
    if (table === "helper_sessions") return row.helper_id === actor.uid;
    return false;
  }

  return {
    select(table, actor) {
      return (db[table] || []).filter((r) => canSelect(table, r, actor));
    },
    insert(table, row, actor) {
      if (!canWrite(table, row, actor)) {
        return { error: { code: "42501", message: "new row violates row-level security policy" } };
      }
      db[table].push(row);
      return { data: row, error: null };
    },
    update(table, id, patch, actor) {
      const idx = (db[table] || []).findIndex((r) => r.id === id);
      if (idx === -1) return { data: [], error: null };
      if (!canWrite(table, db[table][idx], actor)) {
        return { data: [], error: null }; // RLS filters out non-owned rows
      }
      db[table][idx] = { ...db[table][idx], ...patch };
      return { data: [db[table][idx]], error: null };
    },
  };
}

describe("Supabase Schema & RLS Policies (SRS §6.1, §8, NFR-SEC-04)", () => {
  it("defines all 14 tables from SRS §6.1 and enables RLS on every table", () => {
    for (const table of ALL_14_TABLES) {
      expect(schemaSql).toMatch(
        new RegExp(`create table if not exists public\\.${table}\\b`, "i")
      );
      expect(rlsSql).toMatch(
        new RegExp(
          `alter table public\\.${table} enable row level security;`,
          "i"
        )
      );
    }
  });

  it("enforces owner-only policies on personal tables and public-read/admin-write on scheme tables", () => {
    for (const { name, ownerCol } of PERSONAL_TABLES) {
      expect(rlsSql).toMatch(
        new RegExp(`on public\\.${name}[\\s\\S]*auth\\.uid\\(\\) = ${ownerCol}`, "i")
      );
    }

    for (const table of PUBLIC_READ_ADMIN_WRITE_TABLES) {
      expect(rlsSql).toMatch(
        new RegExp(`on public\\.${table}\\s+for select to anon, authenticated using \\(true\\)`, "i")
      );
      expect(rlsSql).toMatch(
        new RegExp(`on public\\.${table}\\s+for insert to authenticated with check \\(public\\.is_admin\\(\\)\\)`, "i")
      );
      expect(rlsSql).toMatch(
        new RegExp(`on public\\.${table}\\s+for update to authenticated using \\(public\\.is_admin\\(\\)\\)`, "i")
      );
      expect(rlsSql).toMatch(
        new RegExp(`on public\\.${table}\\s+for delete to authenticated using \\(public\\.is_admin\\(\\)\\)`, "i")
      );
    }

    // audit_logs must have no UPDATE or DELETE policies (NFR-SEC-09)
    expect(rlsSql).not.toMatch(/on public\.audit_logs\s+for (update|delete)/i);
  });

  it("User A cannot read or mutate User B's rows across personal tables", () => {
    const userA = { uid: "user-a-uuid", role: "citizen" };
    const userB = { uid: "user-b-uuid", role: "citizen" };
    const admin = { uid: "admin-uuid", role: "admin" };

    const evaluator = createRlsPolicyEvaluator({
      users: [
        { id: userA.uid, preferred_language: "hi", role: "citizen" },
        { id: userB.uid, preferred_language: "en", role: "citizen" },
      ],
      consents: [
        { id: "c1", user_id: userA.uid, purpose: "save_profile", granted: true },
        { id: "c2", user_id: userB.uid, purpose: "save_profile", granted: true },
      ],
      documents: [
        { id: "d1", user_id: userA.uid, doc_type: "income_cert" },
        { id: "d2", user_id: userB.uid, doc_type: "ration_card" },
      ],
      journeys: [
        { id: "j1", user_id: userA.uid, type: "eligibility" },
        { id: "j2", user_id: userB.uid, type: "form" },
      ],
      chat_messages: [
        { id: "m1", user_id: userA.uid, role: "user", text: "pension" },
        { id: "m2", user_id: userB.uid, role: "user", text: "secret question" },
      ],
      schemes: [
        {
          id: "s1",
          name_en: "Old Age Pension",
          source_url: "https://nsap.nic.in/",
          last_verified_at: "2026-12-01",
        },
      ],
    });

    for (const { name, ownerCol } of PERSONAL_TABLES) {
      const aRows = evaluator.select(name, userA);
      expect(aRows.length).toBe(1);
      expect(aRows[0][ownerCol]).toBe(userA.uid);
      expect(aRows.some((r) => r[ownerCol] === userB.uid)).toBe(false);

      // Anonymous user reads zero personal rows
      expect(evaluator.select(name, null)).toEqual([]);
    }

    // User A cannot update User B's document or insert under User B's id
    const updateB = evaluator.update("documents", "d2", { doc_type: "hacked" }, userA);
    expect(updateB.data).toEqual([]);
    const insertAsB = evaluator.insert(
      "consents",
      { id: "c3", user_id: userB.uid, purpose: "save_profile", granted: true },
      userA
    );
    expect(insertAsB.error).not.toBeNull();

    // Schemes: public read allowed, citizen write blocked, admin write allowed
    expect(evaluator.select("schemes", null).length).toBe(1);
    const citizenSchemeWrite = evaluator.insert(
      "schemes",
      { id: "s2", name_en: "Fake" },
      userA
    );
    expect(citizenSchemeWrite.error).not.toBeNull();
    const adminSchemeWrite = evaluator.insert(
      "schemes",
      { id: "s2", name_en: "Verified Scheme" },
      admin
    );
    expect(adminSchemeWrite.error).toBeNull();
  });

  // Optional live integration test when real Supabase test credentials are present
  const hasLiveSupabase = Boolean(
    process.env.TEST_SUPABASE_URL &&
      process.env.TEST_SUPABASE_ANON_KEY &&
      process.env.TEST_USER_A_JWT &&
      process.env.TEST_USER_B_ID
  );

  it.runIf(hasLiveSupabase)(
    "Live Supabase RLS: User A cannot read User B's rows",
    async () => {
      const clientA = createClient(
        process.env.TEST_SUPABASE_URL,
        process.env.TEST_SUPABASE_ANON_KEY,
        {
          global: {
            headers: {
              Authorization: `Bearer ${process.env.TEST_USER_A_JWT}`,
            },
          },
        }
      );

      const { data, error } = await clientA
        .from("consents")
        .select("*")
        .eq("user_id", process.env.TEST_USER_B_ID);

      expect(error).toBeNull();
      expect(data).toEqual([]);
    }
  );
});
