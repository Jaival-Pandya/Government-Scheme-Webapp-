// Post-test cleanup: remove the XSS-test account created during the security
// audit (its data served its purpose; keep the demo DB tidy). Cascade deletes
// handle sessions; applications/notifications are removed explicitly.
const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();

(async () => {
  const user = await p.user.findUnique({ where: { email: "xsstest@test.com" } });
  if (!user) {
    console.log("already clean");
    await p.$disconnect();
    return;
  }
  await p.notification.deleteMany({ where: { userId: user.id } });
  await p.application.deleteMany({ where: { userId: user.id } });
  await p.session.deleteMany({ where: { userId: user.id } });
  await p.user.delete({ where: { id: user.id } });
  const remaining = await p.user.findMany({ select: { email: true } });
  console.log("xsstest removed. remaining users:", remaining.map((u) => u.email).join(", "));
  await p.$disconnect();
})().catch((e) => {
  console.error("ERROR:", e.message);
  process.exit(1);
});
