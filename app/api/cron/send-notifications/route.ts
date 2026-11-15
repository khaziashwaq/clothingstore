import { timingSafeEqual } from "node:crypto";
import { sendQueuedEmails } from "@/lib/notifications/send";

/** Sends queued order emails. Run every minute by the scheduler with "Authorization: Bearer <CRON_SECRET>". */
export async function GET(request: Request) {
  const expected = Buffer.from(`Bearer ${process.env.CRON_SECRET ?? ""}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  if (!process.env.CRON_SECRET || expected.length !== received.length || !timingSafeEqual(expected, received)) {
    return new Response("Unauthorized", { status: 401 });
  }
  return Response.json(await sendQueuedEmails());
}
