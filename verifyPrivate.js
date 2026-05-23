const crypto = require("crypto");
const fs = require("fs");

let privateKey = "";
try {
  const envText = fs.readFileSync(".env.local", "utf8");
  envText.split("\n").forEach((line) => {
    const parts = line.split("=");
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join("=").trim();
      if (key === "KOKO_PRIVATE_KEY") privateKey = val.replace(/\\n/g, "\n").replace(/^"|"$/g, "");
    }
  });
} catch (err) {}

console.log("Private Key Length:", privateKey.length);
console.log("Private Key Start:", privateKey.slice(0, 40));

try {
  // Derive public key from private key
  const pubKey = crypto.createPublicKey(privateKey);
  const dataString = "test-string";

  // Sign
  const sign = crypto.createSign("SHA256");
  sign.update(dataString);
  const signature = sign.sign(privateKey, "base64");

  // Verify
  const verify = crypto.createVerify("SHA256");
  verify.update(dataString);
  const isValid = verify.verify(pubKey, signature, "base64");

  console.log("Is Derived Public Key Signature Valid?", isValid);
} catch (err) {
  console.error("Derivation/Signing failed:", err);
}
