/* Pilot mode: a build of LiveBoard trimmed to the core loop for a first round of testers. Import a lecture or write,
   mark what matters, ask the marker, and get quizzed on it each morning, with the dial, folders, search, sync and
   backups. Everything else (Focus, the calendar and voice, classes and live lessons, the teacher side, the folder
   wheel, the map, the dev switch) is hidden, not removed.

   Turned on at build time with LIVEBOARD_PILOT=1 (see vite.config.ts and docs/pilot.md). LIVEBOARD_FEEDBACK_URL adds a
   Feedback button to the header. Adding ?full=1 to the address shows everything on that device (for you, not for
   testers); ?full=0 hides it again. */
declare const __PILOT__: boolean;
declare const __FEEDBACK_URL__: string;

const KEY = "lb-full";
function fullHere(): boolean {
  try {
    const q = new URLSearchParams(location.search).get("full");
    if (q === "1") localStorage.setItem(KEY, "1");
    if (q === "0") localStorage.removeItem(KEY);
    return localStorage.getItem(KEY) === "1";
  } catch { return false; }
}
const built = typeof __PILOT__ !== "undefined" && __PILOT__;
export const PILOT: boolean = built && !fullHere();
export const FEEDBACK_URL: string = typeof __FEEDBACK_URL__ !== "undefined" && /^(https:\/\/|mailto:)/.test(__FEEDBACK_URL__) ? __FEEDBACK_URL__ : "";

/** Marks the page for the pilot's CSS and adds the Feedback button. Call before anything renders. */
export function applyPilot() {
  if (!PILOT) return;
  document.documentElement.dataset.pilot = "";
  if (FEEDBACK_URL && !document.getElementById("feedbackBtn")) {
    const a = document.createElement("a");
    a.id = "feedbackBtn"; a.className = "btn feedbackbtn"; a.href = FEEDBACK_URL; a.target = "_blank"; a.rel = "noopener";
    a.textContent = "Feedback"; a.title = "Tell us what worked and what didn't";
    document.querySelector(".top .searchbtn")?.before(a);
  }
}
