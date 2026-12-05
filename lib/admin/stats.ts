import "server-only";
import { adminQuery } from "./access";

/** Dashboard figures. Revenue counts paid online orders and delivered cash-on-delivery orders. */
export async function overview() {
  return adminQuery(async (sql, { store }) => {
    const id = store.id;
    const [[totals], trend, recent, best, lowStock] = await Promise.all([
      sql<{ revenue: number; today: number; orders: number; pending: number; completed: number; listed: number; sold: number }>(
        `select
           coalesce(sum(total) filter (where payment_status = 'paid' or (payment_method = 'cod' and status = 'delivered')), 0)::int as revenue,
           coalesce(sum(total) filter (where (payment_status = 'paid' or (payment_status = 'cod_due' and status not in ('cancelled', 'returned', 'refunded'))) and created_at >= date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'), 0)::int as today,
           count(*) filter (where status <> 'pending' or payment_method = 'cod')::int as orders,
           count(*) filter (where status in ('confirmed', 'processing', 'packed'))::int as pending,
           count(*) filter (where status = 'delivered')::int as completed,
           (select count(*) from products where store_id = $1 and status = 'published')::int as listed,
           (select coalesce(sum(stock_sold), 0) from product_variants where store_id = $1)::int as sold
         from orders where store_id = $1`,
        [id],
      ),
      sql<{ day: string; revenue: number }>(
        `select to_char(d, 'YYYY-MM-DD') as day,
                coalesce((select sum(total) from orders o where o.store_id = $1 and (o.payment_status = 'paid' or (o.payment_status = 'cod_due' and o.status not in ('cancelled', 'returned', 'refunded')))
                          and (o.created_at at time zone 'Asia/Kolkata')::date = d), 0)::int as revenue
         from generate_series((now() at time zone 'Asia/Kolkata')::date - 29, (now() at time zone 'Asia/Kolkata')::date, interval '1 day') d
         order by d`,
        [id],
      ),
      sql<{ id: string; number: number; email: string; status: string; total: number; created_at: Date }>(
        "select id, number, email, status, total::int, created_at from orders where store_id = $1 order by created_at desc limit 8",
        [id],
      ),
      sql<{ title: string; slug: string; sold: number }>(
        `select p.title, p.slug, sum(v.stock_sold)::int as sold from products p join product_variants v on v.product_id = p.id
         where p.store_id = $1 group by p.id having sum(v.stock_sold) > 0 order by sold desc, p.title limit 5`,
        [id],
      ),
      sql<{ id: string; title: string; size: string; available: number }>(
        `select p.id, p.title, v.size, v.stock_available as available from product_variants v join products p on p.id = v.product_id
         where v.store_id = $1 and p.status = 'published' and v.stock_available between 1 and 2
           and v.stock_available + v.stock_reserved + v.stock_sold > 2
         order by v.stock_available, p.title limit 8`,
        [id],
      ),
    ]);
    return { totals, trend, recent, best, lowStock };
  });
}
