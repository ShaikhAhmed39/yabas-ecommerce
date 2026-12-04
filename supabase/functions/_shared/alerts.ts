// Instant alerts to the shop owners' phones. Best-effort: a failed or unconfigured alert NEVER breaks an order.
//
// Two channels, both optional, both fire at the same moment:
//   1. Telegram group  (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID) - everyone in the group gets a push at once.
//   2. E-mail via Resend (OWNER_ALERT_EMAILS, comma separated + the existing RESEND_API_KEY / MAIL_FROM).
import { env } from "./env.ts";

export type AlertKind = "order_paid" | "refund_started" | "refund_retry" | "payment_problem";

export interface AlertData {
  orderNumber: string;
  customerName?: string | null;
  amountRupees?: number | null;
  note?: string | null;
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** Pure: builds the alert subject + plain text. Only order number, amount and first name - no phone/address. */
export function renderAlert(kind: AlertKind, d: AlertData): { subject: string; text: string } {
  const o = d.orderNumber;
  const amount = d.amountRupees != null ? inr(d.amountRupees) : "";
  const who = (d.customerName ?? "").trim().split(/\s+/)[0] ?? "";
  const line = [amount, who].filter(Boolean).join(" · ");
  const map: Record<AlertKind, { subject: string; lines: string[] }> = {
    order_paid: { subject: `New paid order ${o}${amount ? ` (${amount})` : ""}`, lines: [`🛍️ New paid order ${o}`, line, "Open the admin panel to pack it."] },
    refund_started: { subject: `Automatic refund started for ${o}`, lines: [`↩️ Automatic refund started for order ${o}`, line, d.note ? `Why: ${d.note}` : ""] },
    refund_retry: { subject: `Refund for ${o} will be retried`, lines: [`⚠️ A refund for order ${o} could not be sent yet`, line, "The system will retry on its own. Check the admin panel if this repeats."] },
    payment_problem: { subject: `Payment needs a look: ${o}`, lines: [`🚨 Payment received but order ${o} needs checking`, line, "Open the admin panel. Do not ask the customer to pay again."] },
  };
  const m = map[kind];
  return { subject: m.subject, text: m.lines.filter(Boolean).join("\n") };
}

async function sendTelegram(text: string): Promise<void> {
  const token = env("TELEGRAM_BOT_TOKEN");
  const chat = env("TELEGRAM_CHAT_ID");
  if (!token || !chat) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text }),
      signal: AbortSignal.timeout(6000),
    });
    // Never log the URL (it contains the bot token).
    if (!res.ok) console.error("Telegram alert rejected:", res.status);
  } catch (e) {
    console.error("Telegram alert failed (ignored):", e instanceof Error ? e.name : "error");
  }
}

async function sendAlertEmail(subject: string, text: string): Promise<void> {
  const key = env("RESEND_API_KEY");
  const from = env("MAIL_FROM");
  const to = (env("OWNER_ALERT_EMAILS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!key || !from || to.length === 0) return;
  try {
    const html = `<div style="font-family:Arial,sans-serif;line-height:1.6">${text.split("\n").map((l) => `<p style="margin:0 0 6px">${esc(l)}</p>`).join("")}</div>`;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, text, html }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("Owner alert e-mail rejected:", res.status, (await res.text()).slice(0, 200));
  } catch (e) {
    console.error("Owner alert e-mail failed (ignored):", e instanceof Error ? e.message : e);
  }
}

/** Sends to every configured channel at the same time. Never throws. */
export async function alertOwners(kind: AlertKind, data: AlertData): Promise<void> {
  try {
    const { subject, text } = renderAlert(kind, data);
    await Promise.allSettled([sendTelegram(text), sendAlertEmail(subject, text)]);
  } catch (e) {
    console.error("Owner alert failed (ignored):", e instanceof Error ? e.message : e);
  }
}
