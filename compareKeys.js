const crypto = require("crypto");
const fs = require("fs");

let envKey = "";
try {
  const envText = fs.readFileSync(".env.local", "utf8");
  envText.split("\n").forEach((line) => {
    const parts = line.split("=");
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join("=").trim();
      if (key === "KOKO_PRIVATE_KEY") envKey = val.replace(/\\n/g, "\n").replace(/^"|"$/g, "");
    }
  });
} catch (err) {}

// Read from koko.php
let phpKey = "";
try {
  const phpText = fs.readFileSync("kokopay/koko.php", "utf8");
  const match = phpText.match(/\$private_key\s*=\s*'([\s\S]+?)'/);
  if (match) {
    phpKey = match[1];
  }
} catch (err) {}

console.log("Env Key Length:", envKey.length);
console.log("PHP Key Length:", phpKey.length);

const hashEnv = crypto.createHash("sha256").update(envKey).digest("hex");
const hashPhp = crypto.createHash("sha256").update(phpKey).digest("hex");

console.log("Env Key Hash:", hashEnv);
console.log("PHP Key Hash:", hashPhp);
console.log("Are Keys Byte-Identical?", hashEnv === hashPhp);
