#!/usr/bin/env node
// Local kiosk-mode credential helper (NOT for hosted builds — those use PocketBase).
//   node scripts/hash-password.mjs <username> <password> [salt]
// Prints a { username, salt, passHash } object for config.kioskCredentials.
import { randomBytes, createHash } from "node:crypto";
const [username, password, salt = randomBytes(8).toString("hex")] = process.argv.slice(2);
if (!username || !password) { console.error("usage: node scripts/hash-password.mjs <username> <password> [salt]"); process.exit(1); }
console.log(JSON.stringify({ username, salt, passHash: createHash("sha256").update(salt + password).digest("hex") }));
