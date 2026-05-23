import { NextResponse } from "next/server";
import { getKokoConfig, verifyKokoResponse } from "@/utils/kokoCrypto";
import { supabaseAdmin } from "@/utils/supabase";

export async function POST(req: Request) {
  try {
    // 1. Read incoming x-www-form-urlencoded POST body
    const contentType = req.headers.get("content-type") || "";
    let orderId: string | null = null;
    let trnId: string | null = null;
    let status: string | null = null;
    let signature: string | null = null;

    if (contentType.includes("application/x-www-form-urlencoded")) {
      const formData = await req.formData();
      orderId = formData.get("orderId") as string | null;
      trnId = formData.get("trnId") as string | null;
      status = formData.get("status") as string | null;
      signature = formData.get("signature") as string | null;
    } else {
      // Fallback to JSON payload just in case
      const body = await req.json();
      orderId = body.orderId;
      trnId = body.trnId;
      status = body.status;
      signature = body.signature;
    }

    console.log(`[Koko Webhook] Received notification for Order #${orderId}. Status: ${status}, TrnId: ${trnId}`);

    if (!orderId || !trnId || !status || !signature) {
      console.error("[Koko Webhook] Missing required verification parameters.");
      return new Response("Missing parameters", { status: 400 });
    }

    // 2. Resolve Koko Configuration
    const config = getKokoConfig();

    // 3. Formulate the verification data string: orderId + trnId + status
    const dataString = orderId + trnId + status;

    // 4. Verify cryptographic RSA signature
    const isValid = verifyKokoResponse(dataString, signature, config.publicKey);

    if (!isValid) {
      console.error(`[Koko Webhook] Signature verification failed for Order #${orderId}`);
      return new Response("Signature verification failed", { status: 400 });
    }

    // 5. Signature verified! Update order status in Supabase database
    const orderDbId = parseInt(orderId, 10);
    if (isNaN(orderDbId)) {
      console.error(`[Koko Webhook] Invalid order ID format: ${orderId}`);
      return new Response("Invalid order ID", { status: 400 });
    }

    if (status === "SUCCESS") {
      console.log(`[Koko Webhook] Payment SUCCESS for Order #${orderId}. Updating DB status...`);
      
      const { error } = await supabaseAdmin
        .from("orders")
        .update({ status: "paid" })
        .eq("id", orderDbId);

      if (error) {
        console.error(`[Koko Webhook] Supabase database update failed for Order #${orderId}:`, error.message);
        return new Response("Database update failed", { status: 500 });
      }

      console.log(`[Koko Webhook] Order #${orderId} successfully marked as PAID.`);
    } else {
      console.warn(`[Koko Webhook] Non-success payment notification for Order #${orderId}. Status: ${status}`);
      
      await supabaseAdmin
        .from("orders")
        .update({ status: "failed" })
        .eq("id", orderDbId);
    }

    // 6. Respond with a 200 OK string representation matching Koko requirement ("OK")
    return new Response("OK", {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });

  } catch (err: any) {
    console.error("[Koko Webhook Error]:", err.message || err);
    return new Response("Internal Server Error", { status: 500 });
  }
}
