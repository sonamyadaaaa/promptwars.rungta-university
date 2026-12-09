import { withApiPipeline } from "@/lib/api/middleware";
import { createSchemesHandler, SCHEMES_QUERY_SCHEMA } from "@/lib/api/handlers";

export const dynamic = "force-dynamic";

export const GET = withApiPipeline(createSchemesHandler(), {
  route: "/api/schemes",
  querySchema: SCHEMES_QUERY_SCHEMA,
  rateLimit: {
    maxRequests: 60,
    windowMs: 60_000,
    envMaxKey: "RATE_LIMIT_SCHEMES_PER_MIN",
  },
});
