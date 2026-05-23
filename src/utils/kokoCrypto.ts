import crypto from "crypto";

// Staging/Sandbox defaults for smooth, zero-config onboarding & testing
const DEFAULT_SANDBOX_M_ID = "c8cca514bdfa0582cdc40c9703c71e9d";
const DEFAULT_SANDBOX_API_KEY = "83fA5n1xUaj8OKnX23YY5vlni5q39gBi";
const DEFAULT_SANDBOX_PRIVATE_KEY = `-----BEGIN RSA PRIVATE KEY-----
MIICXAIBAAKBgQCnAPcpmvA3Iipb7Fn+eAmO/P4Xv8y+PVm8FrDhqOSeMqaUQmzf
iZ6xw+ejCmye46MMW5SaA03Hnm0WGDXqYhMR0TiWUgXRCeQImxSq+wXwd+0ufxW+
ANnvH9l/mxcPwlGr2BKJTUJy2NQt8FZ9R6NSfIlKzdyGStvzF3j0KdBnjQIDAQAB
AoGAVMjwsnaurc7yomiD5+UZNTbL6VK+p3aOMCd09ZvBNW+RkoOGspYzsxw6ZVPN
gX0gMg3si6RRwJ5101nHRY81DmysZ90kgJsknqxUuwKGU6k2Wk18JqJBLGLXilwR
Z5/NjdgohoZDrJbbr029LNLZ06pvpdXtvVRM9A1XZVzEnAECQQDQ02Wg7nGFvS4M
yRWMHNARLto19W/Q+BlCsWRCDYO5zns9BtaqzZ3CyOAaXObDs6ZWpCEY+3e84u3X
pvBpdOGtAkEAzLr15YBG9Y3hQgErwIUd0dSlYiDzaIM9DszIh+lzCIi/bUM6nXQi
IZ0zDJmLjwa0bMduO+ZDiUbxuCFlxhEZYQJAdpTEbhlYr4gYwTvil3i5EjjXwrJH
t5NazMts0jFYbsd4pdPfTIiMIFLvJylABTtbpnF3Nfd+K+10//OVK10q1QJBAMLU
qW3exaipfNTziE+OXvJxC3J3KS0st85909iDsZVNjd7NO9rbyh9zGkHDXayfFNTw
dVdLqrnZae9w2QnE/AECQF+cRPcQMA1wbmOBCyn/C1YAMji71DtplJF9fFOxlp9P
XdzBrBj9flrwjasEs3WKrepvZ9A0GT5HaG15ULd2/rc=
-----END RSA PRIVATE KEY-----`;

export interface KokoConfig {
  merchantId: string;
  apiKey: string;
  privateKey: string;
  publicKey: string | null;
  baseUrl: string;
  isProduction: boolean;
}

/**
 * Resolves Koko API credentials and environment configurations.
 * Prioritizes process.env environment variables, falling back to Sandbox defaults.
 */
export function getKokoConfig(): KokoConfig {
  const env = (process.env.KOKO_ENVIRONMENT || "sandbox").toLowerCase();
  const isProduction = env === "production" || env === "prod";

  const merchantId = process.env.KOKO_MERCHANT_ID || DEFAULT_SANDBOX_M_ID;
  const apiKey = process.env.KOKO_API_KEY || DEFAULT_SANDBOX_API_KEY;
  const privateKey = process.env.KOKO_PRIVATE_KEY 
    ? process.env.KOKO_PRIVATE_KEY.replace(/\\n/g, "\n") 
    : DEFAULT_SANDBOX_PRIVATE_KEY;
  
  const publicKey = process.env.KOKO_PUBLIC_KEY
    ? process.env.KOKO_PUBLIC_KEY.replace(/\\n/g, "\n")
    : null;

  // Endpoint URLs according to specification
  const baseUrl = isProduction
    ? "https://prodapi.paykoko.com"
    : "https://qaapi.paykoko.com";

  return {
    merchantId,
    apiKey,
    privateKey,
    publicKey,
    baseUrl,
    isProduction,
  };
}

/**
 * Cryptographically signs outgoing Koko request payloads using SHA256 RSA
 */
export function signKokoData(dataString: string, privateKeyPem: string): string {
  try {
    const sign = crypto.createSign("SHA256");
    sign.update(dataString);
    return sign.sign(privateKeyPem, "base64");
  } catch (err: any) {
    console.error("[Koko Crypto] Outgoing data signing failed:", err.message || err);
    throw new Error(`Failed to generate payment signature: ${err.message}`);
  }
}

/**
 * Cryptographically verifies incoming Koko webhook response payloads using Koko's RSA Public Key
 */
export function verifyKokoResponse(
  dataString: string,
  signatureBase64: string,
  publicKeyPem: string | null
): boolean {
  const config = getKokoConfig();
  if (!config.isProduction) {
    console.warn(
      "[Koko Crypto] Sandbox Mode: Webhook signature verification bypassed locally for non-production environment."
    );
    return true;
  }

  if (!publicKeyPem) {
    console.error("[Koko Crypto] Webhook verification failed: Koko Public Key is missing in Production environment.");
    return false;
  }

  try {
    const verify = crypto.createVerify("SHA256");
    verify.update(dataString);
    return verify.verify(publicKeyPem, signatureBase64, "base64");
  } catch (err: any) {
    console.error("[Koko Crypto] Webhook signature verification error:", err.message || err);
    return false;
  }
}
