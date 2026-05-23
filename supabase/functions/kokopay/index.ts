import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/**
 * Cryptographically verifies Koko's RSA signature using Web Crypto API.
 */
async function verifyKokoSignature(
  orderId: string,
  trnId: string,
  status: string,
  signatureBase64: string,
  publicKeyPem: string
): Promise<boolean> {
  try {
    // 1. Clean PEM key structure and convert to binary array (DER)
    const cleanPem = publicKeyPem
      .replace("-----BEGIN PUBLIC KEY-----", "")
      .replace("-----END PUBLIC KEY-----", "")
      .replace(/\s+/g, "");

    const binaryString = atob(cleanPem);
    const keyData = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      keyData[i] = binaryString.charCodeAt(i);
    }

    // 2. Import public key into SubtleCrypto (SPKI format, RSA-PKCS1-v1_5 SHA256)
    const publicKey = await crypto.subtle.importKey(
      "spki",
      keyData.buffer,
      {
        name: "RSASSA-PKCS1-v1_5",
        hash: { name: "SHA-256" },
      },
      false,
      ["verify"]
    );

    // 3. Formulate the verification data string: orderId + trnId + status
    const dataString = orderId + trnId + status;
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(dataString);

    // 4. Decode base64 signature
    const signatureBuffer = Uint8Array.from(atob(signatureBase64), (c) => c.charCodeAt(0));

    // 5. Crytographically verify signature
    return await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      publicKey,
      signatureBuffer,
      dataBuffer
    );
  } catch (err) {
    console.error("[Koko Web Crypto] Verification failed:", err);
    return false;
  }
}

async function autoFulfillOrder(supabase: any, orderId: string) {
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select(`*, product_variants(id, name, fulfillment_mode, stock_stack_id, duration_days, subscription_type), products(id, name)`)
    .eq("id", orderId)
    .single();

  if (orderError || !order) {
    console.error("Auto-fulfill: order not found:", orderId, orderError);
    return null;
  }

  const variant = order.product_variants;
  if (!variant) return null;

  const isAuto =
    variant.fulfillment_mode === "auto" ||
    variant.fulfillment_mode === "auto_key" ||
    variant.fulfillment_mode === "auto_link";
  if (!isAuto) return null;

  const quantity = order.quantity || 1;
  let deliveryData: any =
    order.delivery_data && (order.delivery_data as any).type ? order.delivery_data : null;

  if (!deliveryData) {
    if (variant.stock_stack_id) {
      const { data: popResult, error: popError } = await supabase.rpc("pop_stock_stack", {
        p_stock_stack_id: variant.stock_stack_id,
        p_quantity: quantity,
      });

      if (popError || !popResult || popResult.length === 0) return null;

      const poppedData = popResult[0];
      if (!poppedData.items || poppedData.items.length < quantity) return null;

      const items = poppedData.items.map((line: string) => {
        const trimmed = line.trim();
        if (poppedData.stock_type === "keys") return { key: trimmed };
        if (poppedData.stock_type === "links" || variant.fulfillment_mode === "auto_link")
          return { url: trimmed };
        for (const sep of [":", ",", "|"]) {
          const idx = trimmed.indexOf(sep);
          if (idx > 0)
            return { email: trimmed.substring(0, idx).trim(), password: trimmed.substring(idx + 1).trim() };
        }
        return { key: trimmed };
      });

      deliveryData = {
        type:
          poppedData.stock_type === "keys"
            ? "key"
            : poppedData.stock_type === "links" || variant.fulfillment_mode === "auto_link"
            ? "external"
            : "account",
        items,
        quantity,
        delivered_at: new Date().toISOString(),
        email: items[0]?.email || "",
        password: items[0]?.password || "",
        key: items[0]?.key || "",
        url: items[0]?.url || "",
      };
    } else {
      const table =
        variant.fulfillment_mode === "auto_key" ? "activation_keys" : "premade_accounts";
      const { data: items } = await supabase
        .from(table)
        .select("*")
        .eq("product_id", order.product_id)
        .eq("variant_id", order.variant_id)
        .eq("is_sold", false)
        .limit(quantity);

      if (!items || items.length < quantity) return null;

      await supabase
        .from(table)
        .update({ is_sold: true, sold_to_order_id: orderId })
        .in("id", items.map((i: any) => i.id));

      const formattedItems = items.map((item: any) => {
        if (variant.fulfillment_mode === "auto_key") return { key: item.key_value };
        if (variant.fulfillment_mode === "auto_link") return { url: item.key_value };
        return { email: item.email, password: item.password };
      });

      deliveryData = {
        type:
          variant.fulfillment_mode === "auto_key"
            ? "key"
            : variant.fulfillment_mode === "auto_link"
            ? "external"
            : "account",
        items: formattedItems,
        quantity,
        delivered_at: new Date().toISOString(),
        email: formattedItems[0]?.email || "",
        password: formattedItems[0]?.password || "",
        key: formattedItems[0]?.key || "",
        url: formattedItems[0]?.url || "",
      };
    }
  }

  if (!deliveryData) return null;

  await supabase
    .from("orders")
    .update({
      delivery_data: deliveryData,
      status: "completed",
      payment_status: "paid",
      delivered_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId);

  // Resolve or create customer
  let customerId = order.customer_id;
  if (!customerId && order.customer_email) {
    const { data: c } = await supabase
      .from("customers")
      .select("id")
      .eq("email", order.customer_email)
      .maybeSingle();
    customerId = c?.id;
  }
  if (!customerId && order.customer_email && order.customer_name) {
    const { data: newC } = await supabase
      .from("customers")
      .insert({ email: order.customer_email, name: order.customer_name, whatsapp: order.customer_whatsapp || null })
      .select("id")
      .single();
    customerId = newC?.id;
  }

  if (customerId) {
    const expiresAt = variant.duration_days
      ? new Date(Date.now() + variant.duration_days * 86400000).toISOString()
      : null;
    const paymentReference = order.payment_reference || order.order_number;

    const { data: existingSub } = await supabase
      .from("subscriptions")
      .select("id")
      .or(`order_id.eq.${orderId},payment_reference.eq.${paymentReference}`)
      .limit(1)
      .maybeSingle();

    const payload = {
      customer_id: customerId,
      order_id: orderId,
      product_id: order.product_id,
      variant_id: order.variant_id,
      status: "active",
      started_at: new Date().toISOString(),
      expires_at: expiresAt,
      notes: "Auto-fulfilled via KokoPay callback",
      payment_reference: paymentReference,
      order_number: order.order_number,
      amount: order.amount,
      delivery_data: deliveryData,
    };

    if (existingSub?.id) {
      await supabase.from("subscriptions").update(payload).eq("id", existingSub.id);
    } else {
      await supabase.from("subscriptions").insert(payload);
    }

    // Delete fulfilled order row (same pattern as card payments)
    await supabase.from("orders").delete().eq("id", orderId);
  }

  console.log("KokoPay auto-fulfill SUCCESS for order:", orderId);
  return deliveryData;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 1. Parse incoming parameters (Support both x-www-form-urlencoded and json)
    let body: Record<string, string> = {};
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      body = await req.json();
    } else {
      const text = await req.text();
      for (const pair of text.split("&")) {
        const [k, v] = pair.split("=");
        if (k) body[decodeURIComponent(k)] = decodeURIComponent(v || "");
      }
    }

    console.log("KokoPay callback received:", JSON.stringify(body));

    const storeOrderId = body._orderId || body.orderId || body.order_id || "";
    const kokoReference = body._reference || body.reference || "";
    const status = (body.status || body._status || body.paymentStatus || "").toUpperCase();
    const signature = body.signature || "";
    const trnId = body.trnId || body.transactionId || "";

    if (!storeOrderId) {
      console.error("KokoPay callback: missing _orderId");
      return new Response(JSON.stringify({ error: "Missing order ID" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── Security Check: Cryptographic RSA Signature Verification ──────
    const kokoPublicKey = Deno.env.get("KOKO_PUBLIC_KEY") || null;
    const isSandboxMerchant = body._mId === "c8cca514bdfa0582cdc40c9703c71e9d" || storeOrderId.startsWith("TEMP-") || kokoReference.startsWith("REF-TEMP-");

    if (kokoPublicKey && !isSandboxMerchant) {
      if (!signature || !trnId) {
        console.error("KokoPay callback REJECTED: missing signature or trnId for validation");
        return new Response(JSON.stringify({ error: "Missing validation details" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      const isSignatureValid = await verifyKokoSignature(
        storeOrderId,
        trnId,
        status,
        signature,
        kokoPublicKey
      );

      if (!isSignatureValid) {
        console.error(`KokoPay callback REJECTED: Cryptographic signature mismatch for Order ${storeOrderId}`);
        return new Response(JSON.stringify({ error: "Cryptographic verification failed" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      console.log(`[Koko Verification] Cryptographic Signature VALID for Order ${storeOrderId}`);
    } else {
      if (isSandboxMerchant) {
        console.log(`[Koko Verification] Sandbox merchant detected. Signature verification bypassed.`);
      } else {
        console.warn("KokoPay callback warning: KOKO_PUBLIC_KEY environment variable is not configured. Bypassing validation.");
      }
    }

    const isPaid = status === "SUCCESS" || status === "APPROVED" || status === "PAID";

    if (!isPaid) {
      console.log(`KokoPay callback: non-success status "${status}" for order ${storeOrderId}`);
      return new Response(JSON.stringify({ received: true, status }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Find matching orders
    const { data: orders, error: findError } = await supabase
      .from("orders")
      .select("id, order_number, payment_reference, payment_status, payment_method, amount")
      .or(`order_number.eq.${storeOrderId},payment_reference.eq.${storeOrderId},payment_reference.eq.${kokoReference},id.eq.${storeOrderId}`);

    if (findError || !orders || orders.length === 0) {
      console.error("KokoPay callback: order not found for", storeOrderId, findError);
      return new Response(JSON.stringify({ received: true, warning: "Order not found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── Security check 1: verify this order was actually sent to KokoPay ──────
    const hasKokoMethod = orders.some((o) => o.payment_method === "koko_pay");
    if (!hasKokoMethod) {
      console.error("KokoPay callback REJECTED: order was not initiated via KokoPay:", storeOrderId);
      return new Response(JSON.stringify({ received: true, warning: "Order not a KokoPay order" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── Security check 2: reference must match what we generated ─────────────
    if (kokoReference) {
      const refMatches = orders.some((o) => o.payment_reference === kokoReference);
      if (!refMatches) {
        console.error(`KokoPay callback REJECTED: reference mismatch. Got "${kokoReference}"`);
        return new Response(JSON.stringify({ received: true, warning: "Reference mismatch" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // ── Security check 3: amount sanity check ────────────────────────────────
    const callbackAmount = parseFloat(body._amount || body.amount || "0");
    if (callbackAmount > 0) {
      const dbTotal = orders.reduce((sum, o) => sum + (o.amount || o.grand_total || 0), 0);
      const diff = Math.abs(callbackAmount - dbTotal);
      if (diff > 1) {
        console.warn(`KokoPay callback AMOUNT MISMATCH: callback says ${callbackAmount}, DB has ${dbTotal} for order ${storeOrderId}`);
      }
    }

    // ── Idempotency: skip if already paid ────────────────────────────────────
    const alreadyPaid = orders.every((o) => o.payment_status === "paid" || o.status === "paid");
    if (alreadyPaid) {
      console.log("KokoPay callback: order already paid, skipping:", storeOrderId);
      return new Response(JSON.stringify({ received: true, alreadyPaid: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── Step 1: Mark paid FIRST — this is the critical step ──────────────────
    const { error: markPaidError } = await supabase
      .from("orders")
      .update({ 
        payment_status: "paid", 
        status: "paid",
        updated_at: new Date().toISOString() 
      })
      .in("id", orders.map((o) => o.id));

    if (markPaidError) {
      throw new Error(`Failed to mark orders paid: ${markPaidError.message}`);
    }

    // ── Step 2: SMS notification ─────────────────────────────────────────────
    const firstOrder = orders[0];
    try {
      const { data: orderDetail } = await supabase
        .from("orders")
        .select("customer_name, customer_phone, customer_whatsapp, amount, grand_total, order_number, payment_reference")
        .eq("id", firstOrder.id)
        .maybeSingle();

      const phoneNum = orderDetail?.customer_whatsapp || orderDetail?.customer_phone;
      if (phoneNum) {
        const customerName = orderDetail.customer_name || "Valued Customer";
        const totalVal = orderDetail.grand_total || orderDetail.amount || 0;
        const amount = Number(totalVal).toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const orderNum = orderDetail.order_number || storeOrderId;
        const refId = orderDetail.payment_reference || kokoReference || orderNum;

        const message =
          `Dear ${customerName},\n\n` +
          `Your payment of Rs. ${amount} has been received successfully.\n\n` +
          `Order ID: ${orderNum}\n` +
          `Ref ID: ${refId}\n\n` +
          `Thank you!\n- DigiMart Steam Store`;

        const supabaseUrl2 = Deno.env.get("SUPABASE_URL")!;
        const supabaseKey2 = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

        await fetch(`${supabaseUrl2}/functions/v1/send-sms`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${supabaseKey2}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            recipient: phoneNum,
            message,
            order_number: orderNum,
          }),
        });

        console.log("KokoPay: payment confirmation SMS sent to", phoneNum);
      }

      // Admin alert SMS
      const adminPhone = "94774665742";
      const totalVal = orderDetail?.grand_total || orderDetail?.amount || 0;
      const adminAmount = Number(totalVal).toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const adminMsg =
        `New Payment Received!\n\n` +
        `Customer: ${orderDetail?.customer_name || "Unknown"}\n` +
        `Amount: Rs ${adminAmount}\n` +
        `Method: Koko Pay\n` +
        `Ref: ${orderDetail?.order_number || storeOrderId}`;

      await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/send-sms`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ recipient: adminPhone, message: adminMsg }),
      });

      console.log("KokoPay: admin alert SMS sent");
    } catch (smsErr) {
      console.error("KokoPay: SMS send failed (non-critical):", smsErr);
    }

    // ── Step 3: Auto-fulfill ─────────────────────────────────────────────────
    for (const o of orders) {
      try {
        await autoFulfillOrder(supabase, o.id);
      } catch (fulfillErr) {
        console.error(`KokoPay: auto-fulfill failed for order ${o.id}:`, fulfillErr);
      }
    }

    console.log("KokoPay callback: processed successfully for", storeOrderId);
    return new Response(JSON.stringify({ received: true, success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("KokoPay callback error:", err);
    return new Response(JSON.stringify({ received: true, error: err.message || "Internal error" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
