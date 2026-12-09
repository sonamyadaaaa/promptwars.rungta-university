import { withApiPipeline } from "@/lib/api/middleware";
import { CHAT_BODY_SCHEMA, createChatHandler } from "@/lib/api/handlers";

export const dynamic = "force-dynamic";

export const POST = withApiPipeline(createChatHandler(), {
  route: "/api/chat",
  bodySchema: CHAT_BODY_SCHEMA,
  rateLimit: {
    maxRequests: 20,
    windowMs: 60_000,
    envMaxKey: "RATE_LIMIT_CHAT_PER_MIN",
  },
});
