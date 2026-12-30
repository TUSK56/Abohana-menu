// POST /api/login {user, password} -> {token}: the admin page's sign-in.
const { passwordOk, newToken, readBody, send } = require("./_auth");

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  let body;
  try {
    body = await readBody(req);
  } catch (_) {
    return send(res, 400, { error: "bad request" });
  }
  try {
    if (!passwordOk(body.user, body.password)) {
      await new Promise((r) => setTimeout(r, 800)); // slows down guessing
      return send(res, 401, { error: "wrong" });
    }
    return send(res, 200, { token: newToken() });
  } catch (e) {
    return send(res, 500, { error: "not set up", detail: e.message });
  }
};
