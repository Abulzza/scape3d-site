// scape3d.studio: the static site (assets) plus one endpoint that emails a project brief to the studio.
const DEST = "abrakh17@gmail.com"; // shortcut: one fixed inbox (a verified destination on the free plan); move to a secret if it changes often
const FROM = "brief@scape3d.studio";
const clean = (v, n) => String(v ?? "").replace(/\r/g, "").trim().slice(0, n);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== "/api/brief") return env.ASSETS.fetch(req);
    if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
    let d;
    try { d = await req.json(); } catch { return new Response("Bad request", { status: 400 }); }
    const b = { name: clean(d.name, 120), email: clean(d.email, 200), need: clean(d.need, 80), budget: clean(d.budget, 80), msg: clean(d.msg, 5000) };
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(b.email) || !b.msg) return new Response("Missing email or message", { status: 422 });
    const text = `New project brief from scape3d.studio\n\nName: ${b.name || "(not given)"}\nEmail: ${b.email}\nNeeds: ${b.need}\nBudget: ${b.budget}\n\n${b.msg}\n`;
    try {
      await env.EMAIL.send({
        from: { email: FROM, name: "Scape3D website" },
        to: DEST,
        replyTo: b.name ? { email: b.email, name: b.name } : b.email,
        subject: `Project brief: ${b.need}${b.name ? " from " + b.name : ""}`,
        text,
      });
    } catch (e) {
      console.error("brief send failed", e && (e.code || e.message));
      return new Response("Could not send", { status: 502 });
    }
    return Response.json({ ok: true });
  },
};
