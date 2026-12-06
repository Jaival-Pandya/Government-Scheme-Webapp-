// Security verification: session tokens stored in DB must be SHA-256 hashes,
// never the raw cookie value.
const { PrismaClient } = require("@prisma/client");
const crypto = require("crypto");
const fs = require("fs");

const p = new PrismaClient();

(async () => {
  const cookieText = fs.readFileSync("/tmp/sec-cookies.txt", "utf8");
  const raw = cookieText.match(/bb_session\s+(\S+)/)?.[1];
  if (!raw) {
    console.log("FAIL: no session cookie found");
    process.exit(1);
  }
  const sha = crypto.createHash("sha256").update(raw).digest("hex");

  const user = await p.user.findUnique({ where: { email: "xsstest@test.com" } });
  const rows = await p.session.findMany({ where: { userId: user.id } });

  const plaintextLeak = rows.some((r) => r.token === raw);
  const hashedMatch = rows.some((r) => r.token === sha);
  console.log(
    `sessions in DB: ${rows.length} | raw token in DB: ${plaintextLeak} | sha256(token) in DB: ${hashedMatch}`
  );
  console.log(plaintextLeak ? "VULNERABLE: plaintext token stored" : "PASS: token stored as hash only");
  await p.$disconnect();
})().catch((e) => {
  console.error("ERROR:", e.message);
  process.exit(1);
});
