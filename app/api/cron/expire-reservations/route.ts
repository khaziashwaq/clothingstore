import { timingSafeEqual } from "node:crypto";
import { query } from "@/lib/server/db";

/**
 * Puts held stock from abandoned online checkouts back on sale. Run every few
 * minutes by a scheduler (vercel.json cron) with "Authorization: Bearer <CRON_SECRET>".
 */
export async function GET(request: Request) {
  const expected = Buffer.from(`Bearer ${process.env.CRON_SECRET ?? ""}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  if (!process.env.CRON_SECRET || expected.length !== received.length || !timingSafeEqual(expected, received)) {
    return new Response("Unauthorized", { status: 401 });
  }
  let released = 0;
  for (let batch = 0; batch < 10; batch++) {
    const [{ count }] = await query<{ count: number }>("select app.expire_reservations(now(), 100) as count");
    released += count;
    if (count < 100) break;
  }
  return Response.json({ released });
}
