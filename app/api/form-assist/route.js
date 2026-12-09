import { withApiPipeline } from "@/lib/api/middleware";
import {
  createFormAssistHandler,
  FORM_ASSIST_BODY_SCHEMA,
} from "@/lib/api/handlers";

export const dynamic = "force-dynamic";

export const POST = withApiPipeline(createFormAssistHandler(), {
  route: "/api/form-assist",
  bodySchema: FORM_ASSIST_BODY_SCHEMA,
  rateLimit: {
    maxRequests: 30,
    windowMs: 60_000,
    envMaxKey: "RATE_LIMIT_FORM_PER_MIN",
  },
});
