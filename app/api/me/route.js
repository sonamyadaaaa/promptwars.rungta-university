import { withApiPipeline } from "@/lib/api/middleware";
import { createDeleteMeHandler, DELETE_ME_BODY_SCHEMA } from "@/lib/api/handlers";

export const dynamic = "force-dynamic";

export const DELETE = withApiPipeline(createDeleteMeHandler(), {
  route: "/api/me",
  requireAuth: true,
  bodySchema: DELETE_ME_BODY_SCHEMA,
  rateLimit: {
    maxRequests: 3,
    windowMs: 3_600_000,
    envMaxKey: "RATE_LIMIT_DELETE_ME_PER_HOUR",
  },
});
