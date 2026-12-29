import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const toHex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return toHex(sig);
}

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const webhookSecret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  if (!webhookSecret) {
    return new Response("Webhook secret not configured", { status: 503 });
  }

  const rawBody = await req.text();
  const headerSig = req.headers.get("x-razorpay-signature") || "";
  const eventId = req.headers.get("x-razorpay-event-id") || crypto.randomUUID();
  const expectedSig = await hmacSha256Hex(webhookSecret, rawBody);
  const isValid = expectedSig.toLowerCase() === headerSig.toLowerCase();

  const supabase = createClient(supabaseUrl, serviceKey);
  const payload = JSON.parse(rawBody || "{}");
  const eventType = payload.event || "unknown";

  // Idempotent event log
  const { error: logErr } = await supabase.from("payment_webhook_events").insert({
    event_id: eventId,
    event_type: eventType,
    signature_valid: isValid,
    payload,
    processed: false,
  });

  if (logErr) {
    // Already received (unique event_id)
    return new Response("OK (duplicate ignored)", { status: 200 });
  }

  if (!isValid) {
    return new Response("Invalid webhook signature", { status: 401 });
  }

  try {
    const paymentEntity = payload?.payload?.payment?.entity;
    const refundEntity = payload?.payload?.refund?.entity;

    if (eventType === "payment.captured" && paymentEntity?.order_id) {
      const { data: order } = await supabase
        .from("payment_orders")
        .select("*")
        .eq("razorpay_order_id", paymentEntity.order_id)
        .maybeSingle();

      if (order && order.status !== "paid") {
        await supabase.from("payment_orders").update({ status: "paid", updated_at: new Date().toISOString() }).eq("id", order.id);
        await supabase.from("payment_transactions").upsert(
          {
            order_id: order.id,
            user_id: order.user_id,
            razorpay_order_id: paymentEntity.order_id,
            razorpay_payment_id: paymentEntity.id,
            amount: order.total_amount,
            currency: order.currency,
            status: "verified",
            payment_method: paymentEntity.method || null,
            verified_at: new Date().toISOString(),
          },
          { onConflict: "razorpay_payment_id" }
        );
      }
    } else if (eventType === "payment.failed" && paymentEntity?.order_id) {
      await supabase
        .from("payment_orders")
        .update({ status: "failed", updated_at: new Date().toISOString() })
        .eq("razorpay_order_id", paymentEntity.order_id);
    } else if (eventType === "refund.processed" && refundEntity?.payment_id) {
      await supabase
        .from("payment_transactions")
        .update({ status: "refunded", updated_at: new Date().toISOString() })
        .eq("razorpay_payment_id", refundEntity.payment_id);
      await supabase
        .from("user_subscriptions")
        .update({ status: "refunded", updated_at: new Date().toISOString() })
        .eq("last_payment_id", refundEntity.payment_id);
    }

    await supabase
      .from("payment_webhook_events")
      .update({ processed: true, processed_at: new Date().toISOString() })
      .eq("event_id", eventId);

    return new Response("OK", { status: 200 });
  } catch (err) {
    await supabase
      .from("payment_webhook_events")
      .update({ error_message: err instanceof Error ? err.message : "Processing error" })
      .eq("event_id", eventId);
    return new Response("Webhook processing failed", { status: 500 });
  }
});
