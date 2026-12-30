// The admin's sign-in, shared by api/login.js and api/publish.js (a file starting with "_" is not a
// page of its own on Vercel). Nothing secret is in this file: the user name, the password's hash and
// the secret that signs a session are Vercel environment variables (see SETUP.md).
const crypto = require("crypto");

const HOURS = 12; // a sign-in lasts this long

function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

function same(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function passwordOk(user, password) {
  const hash = crypto.createHash("sha256").update(`${env("ADMIN_SALT")}:${password}`, "utf8").digest("hex");
  // both compared, so a wrong user name takes as long as a wrong password
  const userOk = same(String(user || "").trim().toLowerCase(), env("ADMIN_USER").trim().toLowerCase());
  const passOk = same(hash, env("ADMIN_PASS_HASH").trim().toLowerCase());
  return userOk && passOk;
}

function sign(text) {
  return crypto.createHmac("sha256", env("SESSION_SECRET")).update(text).digest("base64url");
}

function newToken() {
  const body = Buffer.from(JSON.stringify({ u: "admin", exp: Date.now() + HOURS * 3600 * 1000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

function tokenOk(header) {
  const token = String(header || "").replace(/^Bearer\s+/i, "");
  const [body, mac] = token.split(".");
  if (!body || !mac || !same(mac, sign(body))) return false;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")).exp > Date.now();
  } catch (_) {
    return false;
  }
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  if (typeof req.body === "string") return Promise.resolve(JSON.parse(req.body || "{}"));
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 1_000_000) reject(new Error("too large"));
    });
    req.on("end", () => {
      try { resolve(JSON.parse(data || "{}")); } catch (e) { reject(e); }
    });
  });
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

module.exports = { passwordOk, newToken, tokenOk, readBody, send };
