// POST /api/publish {menu} (signed in): checks the menu, then saves it as menu.json in the GitHub
// repository. Vercel builds the site again from that commit, so every customer gets the new menu
// about a minute later. GitHub keeps every older menu in its history.
const { tokenOk, readBody, send } = require("./_auth");

const LIMITS = { groups: 60, items: 400, sizes: 6, text: 120, contents: 30 };

function text(value, max = LIMITS.text) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

// Only what the menu needs is kept; anything else in the request is dropped.
function cleanMenu(menu) {
  if (!menu || typeof menu !== "object") throw new Error("no menu");
  const out = {};
  for (const scope of ["shared", "table"]) {
    const groups = Array.isArray(menu[scope]) ? menu[scope] : [];
    if (groups.length > LIMITS.groups) throw new Error("too many groups");
    out[scope] = groups.map((g, gi) => {
      const items = Array.isArray(g.items) ? g.items : [];
      if (items.length > LIMITS.items) throw new Error("too many items");
      const group = {
        key: text(g.key, 40) || `${scope}-${gi}`,
        ar: text(g.ar),
        en: text(g.en),
        prefix: text(g.prefix, 30),
        items: items.map((it, i) => {
          const sizes = (Array.isArray(it.sizes) ? it.sizes : []).slice(0, LIMITS.sizes).map((s) => {
            const price = Number(s.price);
            if (!Number.isFinite(price) || price <= 0 || price > 100000) throw new Error(`bad price: ${text(it.ar)}`);
            return { ar: text(s.ar, 30), en: text(s.en, 30), price: Math.round(price * 100) / 100 };
          });
          if (!text(it.ar) || !sizes.length) throw new Error("an item needs a name and a price");
          return {
            id: text(it.id, 40) || String(i),
            ar: text(it.ar),
            en: text(it.en),
            sizes,
            contents: (Array.isArray(it.contents) ? it.contents : []).map((c) => text(c)).filter(Boolean)
              .slice(0, LIMITS.contents),
          };
        }),
      };
      if (!group.ar) throw new Error("a group needs a name");
      return group;
    });
  }
  return out;
}

async function github(path, options = {}) {
  const repo = process.env.GITHUB_REPO || process.env.GITHUBREPO;
  const token = process.env.GITHUB_TOKEN;
  if (!repo || !token) throw new Error("GITHUB_REPO / GITHUB_TOKEN are not set in Vercel");
  const response = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "abu-hana-menu-admin",
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  if (!tokenOk(req.headers.authorization)) return send(res, 401, { error: "sign in again" });
  let menu;
  try {
    menu = cleanMenu((await readBody(req)).menu);
  } catch (e) {
    return send(res, 400, { error: e.message });
  }
  try {
    const file = process.env.MENU_FILE || "menu.json";
    const branch = process.env.GITHUB_BRANCH || process.env.GITHUBBRANCH || "main";
    const current = await github(`contents/${encodeURI(file)}?ref=${encodeURIComponent(branch)}`);
    const saved = await github(`contents/${encodeURI(file)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `Menu updated from the admin page (${new Date().toISOString().slice(0, 16).replace("T", " ")})`,
        content: Buffer.from(JSON.stringify(menu, null, 1), "utf8").toString("base64"),
        branch,
        ...(current.ok && current.data.sha ? { sha: current.data.sha } : {}),
      }),
    });
    if (!saved.ok) return send(res, 502, { error: "GitHub refused", status: saved.status, detail: saved.data.message });
    return send(res, 200, { ok: true, menu, commit: saved.data.commit && saved.data.commit.html_url });
  } catch (e) {
    return send(res, 500, { error: e.message });
  }
};
