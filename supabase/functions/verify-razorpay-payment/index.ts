import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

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
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const rzpKeySecret = Deno.env.get("RAZORPAY_KEY_SECRET");

    if (!rzpKeySecret) {
      return new Response(
        JSON.stringify({ error: "RAZORPAY_KEY_SECRET is not configured on the server." }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
    if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return new Response(
        JSON.stringify({ error: "Missing required payment verification fields." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    // 1. Fetch authoritative order
    const { data: order, error: orderErr } = await supabase
      .from("payment_orders")
      .select("*")
      .eq("id", orderId)
      .single();

    if (orderErr || !order) {
      return new Response(
        JSON.stringify({ error: "Order not found." }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (order.razorpay_order_id !== razorpay_order_id) {
      return new Response(
        JSON.stringify({ error: "Razorpay order mismatch." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Idempotent return if already paid
    if (order.status === "paid") {
      return new Response(
        JSON.stringify({ verified: true, alreadyActivated: true, orderId: order.id }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Verify HMAC-SHA256 signature on server
    const expected = await hmacSha256Hex(rzpKeySecret, `${razorpay_order_id}|${razorpay_payment_id}`);
    const valid = expected.toLowerCase() === String(razorpay_signature).toLowerCase();

    if (!valid) {
      await supabase.from("payment_transactions").insert({
        order_id: order.id,
        user_id: order.user_id,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        amount: order.total_amount,
        currency: order.currency,
        status: "failed",
        failure_reason: "Invalid HMAC signature",
      });
      await supabase.from("payment_orders").update({ status: "failed", updated_at: new Date().toISOString() }).eq("id", order.id);

      return new Response(
        JSON.stringify({ verified: false, error: "Payment signature verification failed." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Record verified transaction (unique razorpay_payment_id protects against replay)
    await supabase.from("payment_transactions").upsert(
      {
        order_id: order.id,
        user_id: order.user_id,
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        amount: order.total_amount,
        currency: order.currency,
        status: "verified",
        verified_at: new Date().toISOString(),
      },
      { onConflict: "razorpay_payment_id" }
    );

    await supabase
      .from("payment_orders")
      .update({ status: "paid", updated_at: new Date().toISOString() })
      .eq("id", order.id);

    // 4. Activate or extend user subscription atomically using server time
    const now = new Date();
    const { data: existingSub } = await supabase
      .from("user_subscriptions")
      .select("*")
      .eq("user_id", order.user_id)
      .eq("status", "active")
      .order("expires_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const baseStart =
      existingSub?.expires_at && new Date(existingSub.expires_at) > now && existingSub.plan_id === order.plan_id
        ? new Date(existingSub.expires_at)
        : now;
    const expiresAt = new Date(baseStart.getTime() + order.duration_months * 30 * 24 * 60 * 60 * 1000);

    const { data: sub, error: subErr } = await supabase
      .from("user_subscriptions")
      .insert({
        user_id: order.user_id,
        user_email: order.user_email,
        user_name: order.user_name,
        plan_id: order.plan_id,
        plan_version: order.plan_version,
        billing_duration_id: order.billing_duration_id,
        duration_months: order.duration_months,
        status: "active",
        start_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
        amount_paid: order.total_amount,
        currency: order.currency,
        last_order_id: order.id,
        last_payment_id: razorpay_payment_id,
      })
      .select()
      .single();

    if (subErr) {
      return new Response(
        JSON.stringify({ error: "Payment verified but failed to activate subscription", detail: subErr.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 5. Record coupon redemption if applicable
    if (order.coupon_code) {
      const { data: coupon } = await supabase
        .from("coupons")
        .select("id, current_redemptions")
        .eq("code", order.coupon_code)
        .maybeSingle();
      if (coupon) {
        await supabase.from("coupon_redemptions").upsert(
          {
            coupon_id: coupon.id,
            user_id: order.user_id,
            order_id: order.id,
            discount_amount: order.coupon_discount || 0,
          },
          { onConflict: "coupon_id,order_id" }
        );
        await supabase
          .from("coupons")
          .update({ current_redemptions: (coupon.current_redemptions || 0) + 1 })
          .eq("id", coupon.id);
      }
    }

    // 6. Issue invoice
    const { data: plan } = await supabase.from("subscription_plans").select("name").eq("id", order.plan_id).maybeSingle();
    const invoiceNum = `INV-${now.getFullYear()}-${order.id.slice(-8).toUpperCase()}`;
    await supabase.from("invoices").upsert(
      {
        invoice_number: invoiceNum,
        order_id: order.id,
        user_id: order.user_id,
        plan_name: plan?.name || order.plan_id,
        duration_months: order.duration_months,
        subtotal: order.subtotal,
        discount_total: (order.duration_discount || 0) + (order.coupon_discount || 0),
        gst_amount: order.gst_amount,
        total_amount: order.total_amount,
        currency: order.currency,
      },
      { onConflict: "order_id" }
    );

    // 7. Audit log
    await supabase.from("subscription_audit_logs").insert({
      actor_id: order.user_id,
      actor_email: order.user_email,
      action: "subscription.activated_via_payment",
      target_type: "user_subscriptions",
      target_id: sub.id,
      after_state: sub,
      reason: `Verified payment ${razorpay_payment_id} for order ${order.id}`,
    });

    return new Response(
      JSON.stringify({
        verified: true,
        subscription: sub,
        invoiceNumber: invoiceNum,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
