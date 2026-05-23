import { NextResponse } from "next/server";
import { getKokoConfig, signKokoData } from "@/utils/kokoCrypto";
import { supabaseAdmin } from "@/utils/supabase";

interface CheckoutItem {
  id: number;
  name: string;
  priceFormatted: string;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { items, customerName, customerPhone, customerEmail, grandTotal, installment, userId } = body;

    // 1. Validate Input Payload
    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }
    if (!customerName || !customerPhone) {
      return NextResponse.json({ error: "Customer name and phone number are required" }, { status: 400 });
    }
    if (!grandTotal || grandTotal <= 0) {
      return NextResponse.json({ error: "Invalid grand total amount" }, { status: 400 });
    }

    // 2. Resolve Host & Callback URLs Dynamically
    const origin = new URL(req.url).origin;
    const returnUrl = `${origin}/checkout/success`;
    const cancelUrl = `${origin}/checkout?canceled=true`;
    
    // Webhook receiver (Server-to-Server)
    const responseUrl = `${origin}/api/checkout/koko/webhook`;

    // 4. Resolve Koko Configuration
    const config = getKokoConfig();
    const orderIdPlaceholder = `TEMP-${Date.now()}`;
    const initialReference = `REF-${orderIdPlaceholder}`;

    // 3. Create a pending order in Supabase to acquire a unique Order ID
    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        user_id: userId || null,
        items: items.map((c: CheckoutItem) => ({
          id: c.id,
          name: c.name,
          priceFormatted: c.priceFormatted,
        })),
        grand_total: Math.round(grandTotal),
        amount: Math.round(grandTotal), // For Deno compatibility
        installment: Math.round(installment),
        status: "pending",
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail || null,
        payment_method: "koko_pay", // For Deno security check 1
        payment_reference: initialReference, // Temporary reference
      })
      .select()
      .single();

    if (orderError || !order) {
      console.error("[Koko Initiate] Supabase order creation failed:", orderError);
      return NextResponse.json({ error: "Database checkout failure. Please try again." }, { status: 500 });
    }

    const orderId = String(order.id);
    const finalReference = `REF-${orderId}`;

    // Update reference with the actual database-allocated ID
    await supabaseAdmin
      .from("orders")
      .update({ payment_reference: finalReference })
      .eq("id", order.id);

    const amountStr = Math.round(grandTotal).toFixed(2); // String formatted to 2 decimals as standard
    const currency = "LKR";
    const pluginName = "customapi";
    const pluginVersion = "1.0.1";
    const reference = finalReference;
    const firstName = customerName.split(" ")[0] || "Guest";
    const lastName = customerName.split(" ").slice(1).join(" ") || "Customer";
    const email = customerEmail || "guest-email@gamevaultlk.com";
    const description = items.map((i: CheckoutItem) => i.name).join(", ").slice(0, 100);

    // 5. Formulate Koko exact DataString order
    // Formula: _mId + _amount + _currency + _pluginName + _pluginVersion + _returnUrl + _cancelUrl + _orderId + _reference + _firstName + _lastName + _email + _description + api_key + _responseUrl
    const dataString = 
      config.merchantId + 
      amountStr + 
      currency + 
      pluginName + 
      pluginVersion + 
      returnUrl + 
      cancelUrl + 
      orderId + 
      reference + 
      firstName + 
      lastName + 
      email + 
      description + 
      config.apiKey + 
      responseUrl;

    // 6. Cryptographically Sign using RSA
    const signature = signKokoData(dataString, config.privateKey);

    // 7. Success: Return action URL and fully-signed fields to browser for direct submission
    return NextResponse.json({
      success: true,
      actionUrl: `${config.baseUrl}/api/merchants/orderCreate`,
      orderId: orderId,
      fields: {
        _mId: config.merchantId,
        api_key: config.apiKey,
        _returnUrl: returnUrl,
        _cancelUrl: cancelUrl,
        _responseUrl: responseUrl,
        _currency: currency,
        _amount: amountStr,
        _reference: reference,
        _pluginName: pluginName,
        _pluginVersion: pluginVersion,
        _orderId: orderId,
        _firstName: firstName,
        _lastName: lastName,
        _email: email,
        _description: description,
        dataString: dataString,
        signature: signature,
        _mobileNo: customerPhone.replace(/[^0-9]/g, ""),
      }
    });

  } catch (err: any) {
    console.error("[Koko Initiate API Error]:", err);
    return NextResponse.json({ error: "Internal payment processing error" }, { status: 500 });
  }
}
