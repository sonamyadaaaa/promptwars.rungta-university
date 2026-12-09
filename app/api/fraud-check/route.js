import { withApiPipeline } from "@/lib/api/middleware";
import {
  createFraudCheckHandler,
  FRAUD_CHECK_BODY_SCHEMA,
} from "@/lib/api/handlers";

export const dynamic = "force-dynamic";

export const POST = withApiPipeline(createFraudCheckHandler(), {
  route: "/api/fraud-check",
  maxBodyBytes: 2 * 1024 * 1024,
  bodySchema: FRAUD_CHECK_BODY_SCHEMA,
  rateLimit: {
    maxRequests: 10,
    windowMs: 60_000,
    envMaxKey: "RATE_LIMIT_FRAUD_PER_MIN",
  },
});
