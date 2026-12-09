import { withApiPipeline } from "@/lib/api/middleware";
import { createScanHandler } from "@/lib/api/handlers";

export const dynamic = "force-dynamic";

export const POST = withApiPipeline(createScanHandler(), {
  route: "/api/scan",
  rateLimit: {
    maxRequests: 6,
    windowMs: 60_000,
    envMaxKey: "RATE_LIMIT_SCAN_PER_MIN",
  },
});
