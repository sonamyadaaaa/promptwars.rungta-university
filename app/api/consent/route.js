import { withApiPipeline } from "@/lib/api/middleware";
import { CONSENT_BODY_SCHEMA, createConsentHandler } from "@/lib/api/handlers";

export const dynamic = "force-dynamic";

export const POST = withApiPipeline(createConsentHandler(), {
  route: "/api/consent",
  requireAuth: true,
  bodySchema: CONSENT_BODY_SCHEMA,
  rateLimit: {
    maxRequests: 10,
    windowMs: 60_000,
    envMaxKey: "RATE_LIMIT_CONSENT_PER_MIN",
  },
});
