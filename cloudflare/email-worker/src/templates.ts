const BASE = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>GameVault LK</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box;}
  body{background:#070709;font-family:'Segoe UI',Arial,sans-serif;color:#fff;min-height:100vh;}
  .wrap{max-width:520px;margin:40px auto;padding:0 16px;}
  .card{background:linear-gradient(160deg,#0d0d10,#08080a);border:1px solid rgba(255,255,255,0.06);border-radius:16px;overflow:hidden;}
  .accent{height:2px;background:linear-gradient(90deg,transparent,#f4ff00 35%,#00c8ff 65%,transparent);}
  .body{padding:36px 32px;}
  .logo{display:flex;align-items:center;gap:10px;margin-bottom:28px;}
  .logo-icon{width:28px;height:28px;background:#f4ff00;border-radius:4px;transform:rotate(45deg);display:flex;align-items:center;justify-content:center;box-shadow:0 0 12px rgba(244,255,0,0.5);}
  .logo-icon span{transform:rotate(-45deg);font-size:9px;font-weight:900;color:#000;display:block;}
  .logo-text{font-size:18px;font-weight:900;letter-spacing:0.05em;text-transform:uppercase;}
  .logo-text b{color:#f4ff00;}
  .tag{display:inline-block;font-size:9px;font-weight:900;letter-spacing:0.12em;text-transform:uppercase;color:rgba(244,255,0,0.5);margin-bottom:12px;}
  h1{font-size:22px;font-weight:900;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:10px;}
  .sub{color:rgba(255,255,255,0.45);font-size:13px;line-height:1.6;margin-bottom:28px;}
  .otp-box{background:rgba(244,255,0,0.05);border:1px solid rgba(244,255,0,0.2);border-radius:12px;padding:20px;text-align:center;margin-bottom:24px;}
  .otp{font-size:36px;font-weight:900;letter-spacing:0.25em;color:#f4ff00;text-shadow:0 0 20px rgba(244,255,0,0.4);}
  .otp-label{font-size:10px;font-weight:700;color:rgba(244,255,0,0.5);text-transform:uppercase;letter-spacing:0.1em;margin-top:6px;}
  .btn{display:inline-block;background:#f4ff00;color:#000;font-weight:900;font-size:12px;text-transform:uppercase;letter-spacing:0.12em;padding:14px 32px;border-radius:10px;text-decoration:none;box-shadow:0 0 24px rgba(244,255,0,0.3);}
  .btn-wrap{text-align:center;margin-bottom:24px;}
  .expiry{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:12px 16px;font-size:11px;color:rgba(255,255,255,0.35);margin-bottom:24px;}
  .expiry b{color:rgba(0,200,255,0.7);}
  .footer{border-top:1px solid rgba(255,255,255,0.05);padding:20px 32px;font-size:10px;color:rgba(255,255,255,0.2);text-align:center;line-height:1.8;letter-spacing:0.04em;}
  .footer a{color:rgba(244,255,0,0.4);text-decoration:none;}
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <div class="accent"></div>
    <div class="body">
      <div class="logo">
        <div class="logo-icon"><span>GV</span></div>
        <div class="logo-text">GAME<b>VAULT</b> LK</div>
      </div>
      {{CONTENT}}
    </div>
    <div class="footer">
      GAMEVAULT LK &nbsp;·&nbsp; SECURE NODE ACTIVE &nbsp;·&nbsp; AES-256-GCM<br/>
      This email was sent to {{TO}}. If you didn&apos;t request this, ignore it safely.<br/>
      <a href="https://gamevault.lk">gamevault.lk</a>
    </div>
  </div>
</div>
</body>
</html>`;

function render(content: string, to: string): string {
  return BASE.replace("{{CONTENT}}", content).replace(/{{TO}}/g, to);
}

export function signupTemplate(to: string, otp: string, confirmUrl: string): string {
  const content = `
    <div class="tag">// SYS_AUTH: EMAIL_VERIFICATION</div>
    <h1>Confirm Your Email</h1>
    <p class="sub">Welcome to GameVault LK, Runner. Verify your email address to activate your deck and start purchasing games.</p>
    <div class="otp-box">
      <div class="otp">${otp}</div>
      <div class="otp-label">One-Time Verification Code</div>
    </div>
    <div class="btn-wrap">
      <a href="${confirmUrl}" class="btn">⚡ CONFIRM EMAIL ADDRESS</a>
    </div>
    <div class="expiry"><b>⏱ EXPIRES IN 1 HOUR</b> — This code is single-use. Do not share it with anyone.</div>`;
  return render(content, to);
}

export function recoveryTemplate(to: string, otp: string, resetUrl: string): string {
  const content = `
    <div class="tag">// SYS_SECURITY: PASSWORD_RESET</div>
    <h1>Reset Your Passkey</h1>
    <p class="sub">A password reset was requested for your GameVault LK account. Use the code below or click the button to set a new passkey.</p>
    <div class="otp-box">
      <div class="otp">${otp}</div>
      <div class="otp-label">Password Reset Code</div>
    </div>
    <div class="btn-wrap">
      <a href="${resetUrl}" class="btn">🔑 RESET PASSKEY</a>
    </div>
    <div class="expiry"><b>⏱ EXPIRES IN 1 HOUR</b> — If you didn&apos;t request this, your account is safe. No action needed.</div>`;
  return render(content, to);
}

export function emailChangeTemplate(to: string, otp: string): string {
  const content = `
    <div class="tag">// SYS_PROFILE: EMAIL_CHANGE</div>
    <h1>Confirm Email Change</h1>
    <p class="sub">You requested to update your GameVault LK email address. Enter this code to confirm the change.</p>
    <div class="otp-box">
      <div class="otp">${otp}</div>
      <div class="otp-label">Email Change Confirmation Code</div>
    </div>
    <div class="expiry"><b>⏱ EXPIRES IN 1 HOUR</b> — If you didn&apos;t request this change, secure your account immediately.</div>`;
  return render(content, to);
}

export function magiclinkTemplate(to: string, magicUrl: string): string {
  const content = `
    <div class="tag">// SYS_AUTH: MAGIC_LINK</div>
    <h1>Your Magic Sign-In Link</h1>
    <p class="sub">Click the button below to sign in to your GameVault LK account instantly — no password needed.</p>
    <div class="btn-wrap">
      <a href="${magicUrl}" class="btn">⚡ SIGN IN TO GAMEVAULT</a>
    </div>
    <div class="expiry"><b>⏱ EXPIRES IN 1 HOUR</b> — This link is single-use and can only be used once.</div>`;
  return render(content, to);
}
