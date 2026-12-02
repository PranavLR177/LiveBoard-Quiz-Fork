/* The Feedback form against the faked Supabase (sync-test build on 4174): signed out it explains and keeps what you
   type, signed in it sends only what was answered through send_feedback, errors from the server are shown, and the
   draft is cleared once sent. Part of `npm test`. */
const { chromium } = require("playwright");
const { FakeSupabase } = require("./fake-supabase.cjs");
const BASE = process.env.SYNC_URL || "http://localhost:4174";
const KEY = "sb-sb-auth-token", ME = "cccccccc-0000-4000-8000-00000000000c";
const errs = [];
const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) errs.push(m); };

(async () => {
  const b = await chromium.launch();
  const fake = new FakeSupabase(), sent = [];
  let refuse = null;
  fake.more = (name, body, uid) => {
    if (name !== "send_feedback") return undefined;
    if (!uid) throw new Error("sign in required");
    if (refuse) throw new Error(refuse);
    sent.push({ uid, ...body }); return null;
  };
  const open = async (uid, w = 1200) => {
    const ctx = await b.newContext({ viewport: { width: w, height: 860 }, serviceWorkers: "block" });
    await ctx.addInitScript(([key, session]) => { try { localStorage.setItem("liveboard-role", "student"); localStorage.setItem("lb-toured", "1"); if (session && !localStorage.getItem(key)) localStorage.setItem(key, session); } catch {} }, [KEY, uid ? JSON.stringify(FakeSupabase.session(uid)) : ""]);
    const p = await ctx.newPage(); p.setDefaultTimeout(10000);
    p.on("pageerror", e => errs.push("pageerror: " + e.message));
    await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.route("**/api/marker", r => r.fulfill({ json: { ai: false } }));
    await fake.attach(p);
    await p.goto(BASE); await p.waitForSelector("#dial"); await p.waitForTimeout(1200);
    return { ctx, p };
  };
  const form = async p => { await p.click("#settingsBtn"); await p.click("#sFeedback"); await p.waitForSelector("#fbForm"); };

  // signed out: it says so, Send is off, and typing is kept
  { const { ctx, p } = await open(null);
    await form(p);
    ok(/Sign in to send feedback/.test(await p.textContent("#fbForm")) && await p.isDisabled("#fbSend"), "signed out, the form says to sign in and can't send");
    await p.fill('textarea[data-k="best"]', "The morning recall");
    await p.keyboard.press("Escape"); await form(p);
    ok((await p.inputValue('textarea[data-k="best"]')) === "The morning recall", "what you typed is still there when you come back");
    await ctx.close(); }

  // signed in: sends what was answered
  { const { ctx, p } = await open(ME, 390);
    await form(p);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "the form fits a phone");
    await p.click("#fbSend");
    ok(/at least one/.test(await p.textContent("#fbStatus")) && sent.length === 0, "an empty form isn't sent");
    await p.fill('textarea[data-k="used"]', "Chem lectures");
    await p.click('[data-k="recall"][data-v="most"]');
    await p.click('[data-k="without"][data-v="very"]'); await p.click('[data-k="without"][data-v="somewhat"]');
    refuse = "Thanks, that's plenty for today. Try again tomorrow.";
    await p.click("#fbSend"); await p.waitForFunction(() => /plenty/.test(document.querySelector("#fbStatus")?.textContent || ""));
    ok(sent.length === 0 && await p.isEnabled("#fbSend"), "a refusal from the server is shown, and you can try again");
    refuse = null;
    await p.click("#fbSend"); await p.waitForSelector("#feedbackSheet", { state: "detached" });
    const s = sent[0] || {};
    ok(sent.length === 1 && s.uid === ME && JSON.stringify(s.p_answers) === JSON.stringify({ used: "Chem lectures", recall: "most", without: "somewhat" }) && s.p_app === "full",
      `it sends only the answers given, with the last choice for each (${JSON.stringify(s.p_answers)})`);
    ok(await p.evaluate(() => localStorage.getItem("lb-feedback-draft")) === null, "the draft is cleared once sent");
    await ctx.close(); }

  await b.close();
  if (errs.length) { console.error(`\n${errs.length} failure(s):\n` + errs.join("\n")); process.exit(1); }
  console.log("\nfeedback: all passed");
})().catch(e => { console.error(e); process.exit(1); });
