// A fresh traveller account for the STAGING database only, to walk the operator claim flow with
// (claiming a page upserts the signed-in account's OperatorProfile, so it must not be an account that
// already runs an operator).
//   node --env-file=.env.staging scripts/staging-claimant.mjs
// The password is random, appended to .env.staging-accounts (ignored by git) and never printed.
import { randomBytes, scryptSync } from "node:crypto";
import { appendFileSync, chmodSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const STAGING_REF = "pgokeuohsizttfgbrgar";
const PRODUCTION_REF = "zjtkzjlnxzzboqpynfmj";
const url = process.env.DATABASE_URL ?? "";
if (!url.includes(STAGING_REF) || url.includes(PRODUCTION_REF)) {
  console.error("Stopped: DATABASE_URL is not the staging database. Run with --env-file=.env.staging.");
  process.exit(1);
}

const prisma = new PrismaClient();
const EMAIL = "staging-claimant@example.test";
const hashPassword = (password) => {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
};

async function main() {
  const password = randomBytes(12).toString("base64url");
  const data = { passwordHash: hashPassword(password), displayName: "Staging Claimant", roles: ["TRAVELLER"], emailVerifiedAt: new Date() };
  const account = await prisma.bluePassAccount.upsert({ where: { email: EMAIL }, create: { email: EMAIL, ...data }, update: data });
  appendFileSync(".env.staging-accounts", `CLAIMANT_EMAIL=${EMAIL}\nCLAIMANT_PASSWORD=${password}\n`);
  chmodSync(".env.staging-accounts", 0o600);
  const stored = await prisma.bluePassAccount.findUniqueOrThrow({
    where: { id: account.id },
    select: { passwordHash: true, roles: true, operatorProfile: { select: { id: true } } },
  });
  const [, salt, key] = stored.passwordHash.split("$");
  console.log(JSON.stringify({ email: EMAIL, roles: stored.roles, hasOperatorProfile: Boolean(stored.operatorProfile), passwordVerifies: scryptSync(password, salt, 64).toString("hex") === key }));
  console.log("Login details appended to .env.staging-accounts");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
