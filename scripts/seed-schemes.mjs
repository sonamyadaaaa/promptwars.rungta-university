import path from "node:path";
import { createServerSupabaseClient, isServiceRoleConfigured } from "../lib/supabase.js";
import { seedSchemes } from "../lib/eligibility/seed.js";

/**
 * CLI Seed Script for data/schemes.json
 * Usage:
 *   node scripts/seed-schemes.mjs [--file path/to/schemes.json] [--dry-run] [--include-samples]
 */
async function main() {
  const args = process.argv.slice(2);
  let filePath = path.resolve(process.cwd(), "data/schemes.json");
  let dryRun = args.includes("--dry-run");
  const includeSamples = args.includes("--include-samples");

  const fileFlagIdx = args.indexOf("--file");
  if (fileFlagIdx !== -1 && args[fileFlagIdx + 1]) {
    filePath = path.resolve(process.cwd(), args[fileFlagIdx + 1]);
  }

  let client = null;
  if (!dryRun) {
    if (!isServiceRoleConfigured()) {
      console.error(
        "Supabase server env vars missing; running in validation-only dry-run mode."
      );
      dryRun = true;
    } else {
      client = createServerSupabaseClient();
    }
  }

  const result = await seedSchemes({
    filePath,
    client,
    includeSamples,
    dryRun,
  });

  console.log(JSON.stringify({ ok: true, ...result }));
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
