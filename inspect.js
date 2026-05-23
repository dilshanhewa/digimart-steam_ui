const crypto = require("crypto");
const fs = require("fs");

// 1. Resolve credentials manually
let mId = "";
let apiKey = "";
let privateKey = "";

try {
  const envText = fs.readFileSync(".env.local", "utf8");
  envText.split("\n").forEach((line) => {
    const parts = line.split("=");
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join("=").trim();
      if (key === "KOKO_MERCHANT_ID") mId = val;
      if (key === "KOKO_API_KEY") apiKey = val;
      if (key === "KOKO_PRIVATE_KEY") privateKey = val.replace(/\\n/g, "\n").replace(/^"|"$/g, "");
    }
  });
} catch (err) {
  console.error("Failed to read env:", err);
}

function signKokoData(dataString, privateKeyPem) {
  const sign = crypto.createSign("SHA256");
  sign.update(dataString);
  return sign.sign(privateKeyPem, "base64");
}

async function testWithParams(testName, customParams) {
  const params = {
    _mId: mId,
    api_key: apiKey,
    _amount: "300.00",
    _currency: "LKR",
    _orderId: "ORD" + Date.now(),
    _reference: "REF" + Date.now(),
    _firstName: "John",
    _lastName: "Doe",
    _email: "john@gmail.com",
    _description: "products",
    _pluginName: "customapi",
    _pluginVersion: "1.0.1",
    _returnUrl: "https://www.beimmune.lk/return",
    _cancelUrl: "https://www.beimmune.lk/cancel",
    _responseUrl: "https://www.beimmune.lk/response",
    _mobileNo: "0777904054",
    ...customParams
  };

  // Concatenate DataString
  const dataString = 
    params._mId + 
    params._amount + 
    params._currency + 
    params._pluginName + 
    params._pluginVersion + 
    params._returnUrl + 
    params._cancelUrl + 
    params._orderId + 
    params._reference + 
    params._firstName + 
    params._lastName + 
    params._email + 
    params._description + 
    params.api_key + 
    params._responseUrl;

  const signature = signKokoData(dataString, privateKey);

  const urlEncodedBody = new URLSearchParams({
    ...params,
    dataString,
    signature
  });

  let env = "sandbox";
  try {
    const envText = fs.readFileSync(".env.local", "utf8");
    envText.split("\n").forEach((line) => {
      const parts = line.split("=");
      if (parts.length >= 2 && parts[0].trim() === "KOKO_ENVIRONMENT") {
        env = parts.slice(1).join("=").trim().toLowerCase();
      }
    });
  } catch (err) {}

  const baseUrl = (env === "production" || env === "prod")
    ? "https://prodapi.paykoko.com"
    : "https://qaapi.paykoko.com";

  try {
    const res = await fetch(`${baseUrl}/api/merchants/orderCreate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: urlEncodedBody.toString(),
    });

    const status = res.status;
    const bodyText = await res.text();
    console.log(`[Test: ${testName}] Status: ${status}. Response: ${bodyText}`);
    return status === 200;
  } catch (err) {
    console.error(`[Test: ${testName}] Failed:`, err);
    return false;
  }
}

async function run() {
  console.log("Starting Koko Staging API Tests...");
  
  // Test 1: Absolute Staging/QA Vector from phpqa.php (Staging amounts, simple email, simple description)
  await testWithParams("Staging Vector", {});

  // Test 2: Whole Number amount format
  await testWithParams("Whole Number Amount", { _amount: "300" });

  // Test 3: Capped/shortened dynamic values
  await testWithParams("Dynamic-like Vector", {
    _amount: "1500.00",
    _orderId: "ORDER_" + Date.now(),
    _reference: "REF_" + Date.now(),
  });
}

run();
