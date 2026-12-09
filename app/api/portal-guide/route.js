import { withApiPipeline } from "@/lib/api/middleware";
import {
  createPortalGuideHandler,
  PORTAL_GUIDE_QUERY_SCHEMA,
} from "@/lib/api/handlers";

export const dynamic = "force-dynamic";

export const GET = withApiPipeline(createPortalGuideHandler(), {
  route: "/api/portal-guide",
  querySchema: PORTAL_GUIDE_QUERY_SCHEMA,
  rateLimit: {
    maxRequests: 30,
    windowMs: 60_000,
    envMaxKey: "RATE_LIMIT_GUIDE_PER_MIN",
  },
});
