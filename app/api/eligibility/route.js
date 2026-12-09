import { withApiPipeline } from "@/lib/api/middleware";
import {
  createEligibilityHandler,
  ELIGIBILITY_BODY_SCHEMA,
} from "@/lib/api/handlers";

export const dynamic = "force-dynamic";

export const POST = withApiPipeline(createEligibilityHandler(), {
  route: "/api/eligibility",
  bodySchema: ELIGIBILITY_BODY_SCHEMA,
  rateLimit: {
    maxRequests: 20,
    windowMs: 60_000,
    envMaxKey: "RATE_LIMIT_ELIGIBILITY_PER_MIN",
  },
});
