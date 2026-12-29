import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const GST_RATE = 0.18;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const rzpKeyId = Deno.env.get("RAZORPAY_KEY_ID");
    const rzpKeySecret = Deno.env.get("RAZORPAY_KEY_SECRET");

    if (!rzpKeyId || !rzpKeySecret) {
      return new Response(
        JSON.stringify({
          error: "Razorpay server credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured.",
          code: "GATEWAY_NOT_CONFIGURED",
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const { userId, userEmail, userName, planId, durationId, couponCode, idempotencyKey } = body;

    if (!userId || !planId || !durationId) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: userId, planId, durationId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    // 1. Check idempotency key to prevent duplicate orders
    if (idempotencyKey) {
      const { data: existingOrder } = await supabase
        .from("payment_orders")
        .select("*")
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle();
      if (existingOrder && existingOrder.razorpay_order_id) {
        return new Response(
          JSON.stringify({
            orderId: existingOrder.id,
            razorpayOrderId: existingOrder.razorpay_order_id,
            amount: existingOrder.total_amount * 100,
            currency: existingOrder.currency,
            keyId: rzpKeyId,
            breakdown: existingOrder,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // 2. Fetch authoritative plan & duration from DB
    const { data: plan, error: planErr } = await supabase
      .from("subscription_plans")
      .select("*")
      .eq("id", planId)
      .eq("is_active", true)
      .eq("is_archived", false)
      .single();
    if (planErr || !plan || plan.is_free_tier) {
      return new Response(
        JSON.stringify({ error: "Invalid or unavailable subscription plan." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: duration, error: durErr } = await supabase
      .from("billing_durations")
      .select("*")
      .eq("id", durationId)
      .eq("is_active", true)
      .single();
    if (durErr || !duration) {
      return new Response(
        JSON.stringify({ error: "Invalid or disabled billing duration." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Server-side price calculation
    const originalAmount = plan.selling_price_monthly * duration.months;
    const durationDiscount = Math.round((originalAmount * Number(duration.discount_percent)) / 100);
    const afterDuration = Math.max(0, originalAmount - durationDiscount);

    let couponDiscount = 0;
    let validCouponCode: string | null = null;
    if (couponCode) {
      const normalized = String(couponCode).trim().toUpperCase();
      const { data: coupon } = await supabase
        .from("coupons")
        .select("*")
        .eq("code", normalized)
        .eq("is_active", true)
        .maybeSingle();

      const now = new Date();
      if (coupon) {
        const notStarted = coupon.starts_at && new Date(coupon.starts_at) > now;
        const expired = coupon.expires_at && new Date(coupon.expires_at) < now;
        const planAllowed = !coupon.applicable_plan_ids?.length || coupon.applicable_plan_ids.includes(plan.id);
        const durAllowed = !coupon.applicable_duration_ids?.length || coupon.applicable_duration_ids.includes(duration.id);
        const minOk = afterDuration >= (coupon.min_purchase_amount || 0);
        const totalLimitOk = !coupon.max_total_redemptions || coupon.current_redemptions < coupon.max_total_redemptions;

        if (!notStarted && !expired && planAllowed && durAllowed && minOk && totalLimitOk) {
          const { count: userUses } = await supabase
            .from("coupon_redemptions")
            .select("*", { count: "exact", head: true })
            .eq("coupon_id", coupon.id)
            .eq("user_id", userId);

          if ((userUses || 0) < (coupon.max_per_user_redemptions || 1)) {
            if (coupon.discount_type === "percentage") {
              couponDiscount = Math.round((afterDuration * Number(coupon.discount_value)) / 100);
            } else {
              couponDiscount = Math.round(Number(coupon.discount_value));
            }
            if (coupon.max_discount) couponDiscount = Math.min(couponDiscount, coupon.max_discount);
            couponDiscount = Math.min(couponDiscount, afterDuration);
            validCouponCode = coupon.code;
          }
        }
      }
    }

    const subtotal = Math.max(0, afterDuration - couponDiscount);
    const gstAmount = Math.round(subtotal * GST_RATE);
    const totalAmount = subtotal + gstAmount;

    if (totalAmount <= 0) {
      return new Response(
        JSON.stringify({ error: "Calculated payable amount must be greater than zero." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 4. Create Razorpay order using server credentials
    const orderId = `ord_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
    const authHeader = "Basic " + btoa(`${rzpKeyId}:${rzpKeySecret}`);
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: totalAmount * 100, // paise
        currency: plan.currency || "INR",
        receipt: orderId,
        notes: {
          order_id: orderId,
          user_id: userId,
          plan_id: plan.id,
          duration_months: String(duration.months),
          coupon_code: validCouponCode || "",
        },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      return new Response(
        JSON.stringify({ error: "Failed to create Razorpay order", detail: errText }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const rzpOrder = await rzpRes.json();

    // 5. Persist authoritative order
    const { data: savedOrder, error: insertErr } = await supabase
      .from("payment_orders")
      .insert({
        id: orderId,
        user_id: userId,
        user_email: userEmail || "",
        user_name: userName || "",
        plan_id: plan.id,
        plan_version: plan.current_version || 1,
        billing_duration_id: duration.id,
        duration_months: duration.months,
        coupon_code: validCouponCode,
        original_amount: originalAmount,
        duration_discount: durationDiscount,
        coupon_discount: couponDiscount,
        subtotal,
        gst_amount: gstAmount,
        total_amount: totalAmount,
        currency: plan.currency || "INR",
        razorpay_order_id: rzpOrder.id,
        status: "created",
        idempotency_key: idempotencyKey || null,
      })
      .select()
      .single();

    if (insertErr) {
      return new Response(
        JSON.stringify({ error: "Failed to record order", detail: insertErr.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        orderId: savedOrder.id,
        razorpayOrderId: rzpOrder.id,
        amount: totalAmount * 100,
        currency: savedOrder.currency,
        keyId: rzpKeyId,
        breakdown: {
          originalAmount,
          durationDiscount,
          couponDiscount,
          subtotal,
          gstAmount,
          totalAmount,
          couponCode: validCouponCode,
        },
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
