import { headers } from "next/headers";
import { field, ImageField, SectionsField, SettingsForm } from "@/components/admin/SettingsForm";
import { adminQuery, requireOwner } from "@/lib/admin/access";
import { saveContactAndPolicies, saveLook, savePayments, saveShippingAndCheckout, saveStoreBasics } from "@/lib/admin/settings-actions";
import { query } from "@/lib/server/db";
import { parseSettings } from "@/lib/storefront/settings";

export const metadata = { title: "Store settings" };

export default async function SettingsPage() {
  const { store } = await requireOwner();
  const [[row], [payment]] = await Promise.all([
    adminQuery((sql) => sql<Parameters<typeof parseSettings>[0] & { order_notification_email: string | null }>(
      "select theme, branding, contact, policies, shipping, homepage, cod_enabled, order_notification_email from store_settings where store_id = $1", [store.id])),
    // Only whether keys exist and the public key id; secrets never leave the server.
    query<{ key_id: string | null; has_secret: boolean; has_webhook: boolean; mode: string }>(
      "select key_id, key_secret_ciphertext is not null as has_secret, webhook_secret_ciphertext is not null as has_webhook, mode from store_payment_configs where store_id = $1", [store.id]),
  ]);
  const s = parseSettings(row);
  const host = (await headers()).get("host");
  const webhookUrl = `https://${host}/api/webhooks/razorpay/${store.id}`;
  const label = "flex flex-col gap-1";

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-2xl font-bold">Store settings</h1>

      <SettingsForm title="Store" action={saveStoreBasics}>
        <label className={label}>Store name<input name="name" defaultValue={store.name} required className={field} /></label>
        <label className={label}>Tagline<input name="tagline" defaultValue={s.branding.tagline} className={field} /></label>
        <label className={label}>Announcement bar (optional)<input name="promoBanner" defaultValue={s.branding.promo_banner} placeholder="Free shipping over ₹3,000" className={field} /></label>
        <label className={label}>Store status
          <select name="status" defaultValue={store.status === "active" ? "active" : "draft"} className={field}>
            <option value="active">Open: anyone can shop</option>
            <option value="draft">Closed: only staff can see the store</option>
          </select>
        </label>
      </SettingsForm>

      <SettingsForm title="Look and homepage" action={saveLook}>
        <label className={label}>Theme
          <select name="theme" defaultValue={s.theme} className={field}>
            <option value="vintage_editorial">Vintage Editorial: cream paper, serif, magazine layout</option>
            <option value="minimal_streetwear">Minimal Streetwear: black and white, bold type</option>
            <option value="playful_thrift">Playful Thrift: pastels, playful type</option>
            <option value="y2k_archive">Y2K Archive: chrome, flash photography, stickers</option>
            <option value="indie_sleaze">Dhobi Ghat: chambray, indigo, marigold and rani pink, photography first</option>
            <option value="underground_archive">Underground Archive: washed black, dirty white, rust red, skate-zine print</option>
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Accent colour (optional)<input name="accent" type="text" defaultValue={s.branding.accent ?? ""} placeholder="#6b6a3a" className={field} /></label>
          <label className={label}>Text on accent (optional)<input name="accentInk" type="text" defaultValue={s.branding.accent_ink ?? ""} placeholder="#ffffff" className={field} /></label>
        </div>
        <ImageField name="logoPath" label="Logo" initial={s.branding.logo_path ?? ""} />
        <ImageField name="faviconPath" label="Browser tab icon (square)" initial={s.branding.favicon_path ?? ""} />
        <label className={label}>Hero headline (Vintage Editorial defaults to “Good clothes deserve another life.”; others to the store name)<input name="heroHeading" defaultValue={s.branding.hero.heading} className={field} /></label>
        <label className={label}>Hero text<input name="heroSubheading" defaultValue={s.branding.hero.subheading} className={field} /></label>
        <label className={label}>Hero button<input name="heroCta" defaultValue={s.branding.hero.cta_label} className={field} /></label>
        <ImageField name="heroImagePath" label="Hero photo (defaults to your newest piece)" initial={s.branding.hero.image_path ?? ""} />
        <label className={label}>Story heading (optional)<input name="storyHeading" defaultValue={s.branding.story.heading} placeholder="Not everything deserves to be new." className={field} /></label>
        <label className={label}>Your story, for the homepage and About page (optional)<textarea name="storyBody" defaultValue={s.branding.story.body} rows={5} className={`${field} py-2`} /></label>
        <SectionsField initial={s.homepage.sections} />
      </SettingsForm>

      <SettingsForm title="Shipping and checkout" action={saveShippingAndCheckout}>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Shipping charge (₹)<input name="flatRate" inputMode="decimal" defaultValue={s.shipping.flat_rate / 100} className={field} /></label>
          <label className={label}>Free shipping over (₹, optional)<input name="freeOver" inputMode="decimal" defaultValue={s.shipping.free_over === null ? "" : s.shipping.free_over / 100} className={field} /></label>
        </div>
        <label className="flex min-h-10 items-center gap-2"><input type="checkbox" name="codEnabled" defaultChecked={s.codEnabled} /> Offer cash on delivery</label>
        <label className={label}>Email new orders to<input name="notificationEmail" type="email" defaultValue={row.order_notification_email ?? ""} className={field} /></label>
        <p className="text-sm text-ink-soft">Prices are shown including any taxes.</p>
      </SettingsForm>

      <SettingsForm title="Online payments (Razorpay)" action={savePayments}>
        <p className="text-sm text-ink-soft">
          {payment?.has_secret ? `Connected in ${payment.mode} mode.` : "Not connected: shoppers can only pay cash on delivery, if you offer it."} Find these keys in your Razorpay dashboard under Account &amp; Settings, API keys. Use test keys until you've tried a full order.
        </p>
        <label className={label}>Key ID<input name="keyId" defaultValue={payment?.key_id ?? ""} placeholder="rzp_test_…" required className={field} /></label>
        <label className={label}>Key secret<input name="keySecret" type="password" autoComplete="off" placeholder={payment?.has_secret ? "Saved. Leave blank to keep it." : ""} className={field} /></label>
        <label className={label}>Webhook secret<input name="webhookSecret" type="password" autoComplete="off" placeholder={payment?.has_webhook ? "Saved. Leave blank to keep it." : ""} className={field} /></label>
        <p className="text-sm">In Razorpay, add a webhook to <code className="break-all rounded bg-paper px-1">{webhookUrl}</code> with the events payment.captured, payment.failed, order.paid, refund.processed and refund.failed, using the same webhook secret.</p>
      </SettingsForm>

      <SettingsForm title="Contact and policies" action={saveContactAndPolicies}>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Contact email<input name="email" type="email" defaultValue={s.contact.email ?? ""} className={field} /></label>
          <label className={label}>Phone<input name="phone" defaultValue={s.contact.phone ?? ""} className={field} /></label>
          <label className={label}>Instagram link<input name="instagram" defaultValue={s.contact.instagram ?? ""} placeholder="https://instagram.com/yourstore" className={field} /></label>
          <label className={label}>Threads link<input name="threads" defaultValue={s.contact.threads ?? ""} className={field} /></label>
          <label className={label}>WhatsApp number<input name="whatsapp" defaultValue={s.contact.whatsapp ?? ""} className={field} /></label>
          <label className={label}>Address<input name="address" defaultValue={s.contact.address ?? ""} className={field} /></label>
        </div>
        {(["shipping", "returns", "privacy", "terms"] as const).map((key) => (
          <label key={key} className={label}>{{ shipping: "Shipping policy", returns: "Returns policy", privacy: "Privacy policy", terms: "Terms of sale" }[key]}
            <textarea name={key} defaultValue={s.policies[key]} rows={4} className={`${field} py-2`} />
          </label>
        ))}
      </SettingsForm>
    </div>
  );
}
