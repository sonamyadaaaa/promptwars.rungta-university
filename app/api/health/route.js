import { withApiPipeline } from "@/lib/api/middleware";
import { createHealthHandler } from "@/lib/api/handlers";

export const dynamic = "force-dynamic";

export const GET = withApiPipeline(createHealthHandler(), {
  route: "/api/health",
  rateLimit: {
    maxRequests: 60,
    windowMs: 60_000,
    envMaxKey: "RATE_LIMIT_DEFAULT_PER_MIN",
  },
});
