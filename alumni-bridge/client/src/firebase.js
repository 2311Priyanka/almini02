import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { getAnalytics, isSupported, logEvent } from "firebase/analytics";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";

const firebaseConfig = {
  apiKey: "AIzaSyDwpmZr3MMk2qqPDDC2A6N3NcFT1ctRQtM",
  authDomain: "almini.firebaseapp.com",
  projectId: "almini",
  storageBucket: "almini.firebasestorage.app",
  messagingSenderId: "455354845298",
  appId: "1:455354845298:web:bcb9cbc31967360fbd1aeb",
  measurementId: "G-MFSN39Z6TZ",
};

export const firebaseApp = initializeApp(firebaseConfig);

// Firebase App Check is enforced on the AI endpoint for this project.
// Set VITE_RECAPTCHA_SITE_KEY (reCAPTCHA v3 site key registered in the
// Firebase console under App Check) to attach valid tokens to AI calls.
const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
if (recaptchaSiteKey && typeof window !== "undefined") {
  try {
    initializeAppCheck(firebaseApp, {
      provider: new ReCaptchaV3Provider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
    // Already initialized or unsupported environment — AI calls will surface the error.
  }
}

export const analyticsPromise = isSupported()
  .then((supported) => (supported ? getAnalytics(firebaseApp) : null))
  .catch(() => null);

export const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });
export const model = getGenerativeModel(ai, {
  model: import.meta.env.VITE_GEMINI_MODEL || "gemini-3.5-flash-lite",
});

// Optional direct Gemini API key (free from https://aistudio.google.com/apikey).
// When set, AI calls go straight to the Gemini API and bypass Firebase App Check.
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_MODEL = import.meta.env.VITE_GEMINI_MODEL || "gemini-3.5-flash-lite";

async function generateText(prompt) {
  if (GEMINI_API_KEY) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      }
    );
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Gemini API ${res.status}: ${body.slice(0, 200)}`);
    }
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("Gemini returned an empty response");
    return text;
  }
  const result = await model.generateContent(prompt);
  return result.response.text();
}

export async function trackEvent(name, params = {}) {
  try {
    const analytics = await analyticsPromise;
    if (analytics) logEvent(analytics, name, params);
  } catch {
    // Ignore analytics errors when blocked by client privacy extensions
  }
}

export async function askBridgeAssistant({ question, user, overview = {}, history = [] }) {
  const recent = history
    .slice(-6)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`)
    .join("\n");

  const prompt = [
    "You are the Alumni Bridge Assistant for Central University's campus engagement portal.",
    "Be concise, practical, and accurate about the app's real features:",
    "- Student support (/assistance): verified students submit confidential fee-assistance requests; faculty/admin review & publish; verified alumni contribute.",
    "- Project funding (/projects): students propose milestone-based projects; faculty/admin approve; alumni sponsor.",
    "- Internships (/internships): alumni/faculty post roles; verified students apply.",
    "- Mentorship (/mentorship) & Alumni directory (/directory): verified alumni appear in the directory; students request mentorship.",
    "- Events (/events) & External evaluation (/evaluators): campus events with RSVP and evaluation panels.",
    "- Administration (/administration): faculty/admin verify newly registered real-time users and approve submissions.",
    `Current signed-in user: ${user?.name} (role: ${user?.role}, verification: ${user?.verificationStatus}).`,
    `Live workspace stats: ${overview.verifiedAlumni ?? 0} verified alumni, ${overview.publishedProjects ?? 0} published projects, ${overview.publishedInternships ?? 0} published internships, ${overview.pendingUsers ?? 0} pending user verifications.`,
    recent ? `Conversation so far:\n${recent}` : "",
    `User question: ${question}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    return await generateText(prompt);
  } catch {
    return localAssistantReply(question, user, overview);
  }
}

function localAssistantReply(question, user, overview = {}) {
  const q = question.toLowerCase();
  const stats = `Right now there are ${overview.verifiedAlumni ?? 0} verified alumni, ${overview.publishedProjects ?? 0} published projects, ${overview.publishedInternships ?? 0} published internships, and ${overview.pendingUsers ?? 0} users awaiting verification.`;
  if (/verif|approv|pending/.test(q))
    return `New accounts start as pending — faculty or admins verify users under Administration. ${stats}`;
  if (/fee|assistance|scholarship|financial|aid/.test(q))
    return `Students submit confidential fee-assistance requests under Student Support; faculty/admin review them, and verified alumni can contribute to approved cases. ${stats}`;
  if (/project|fund|sponsor|donat/.test(q))
    return `Students propose milestone-based projects under Projects; once faculty/admin approve them, alumni can sponsor them. ${stats}`;
  if (/intern/.test(q))
    return `Alumni and faculty post internships under Internships; verified students can apply directly. ${stats}`;
  if (/mentor/.test(q))
    return `Verified alumni appear in the Alumni Directory; students can send mentorship requests from there or the Mentorship page. ${stats}`;
  if (/event|reunion|campus visit/.test(q))
    return `Campus events, reunions and visits are listed under Events with RSVP support. ${stats}`;
  if (/evaluat/.test(q))
    return `External evaluators are managed under External Evaluation, where panels and schedules are coordinated. ${stats}`;
  if (/payment|razorpay|contribut/.test(q))
    return `Contributions go through Razorpay orders created server-side; payment secrets are never exposed to the browser. Sandbox keys are required for local testing. ${stats}`;
  if (/profile|edit|account/.test(q))
    return `You can edit your profile (department, batch, employer, skills) from your profile menu; it saves to your MongoDB user record. Your current role is ${user?.role} and verification status is ${user?.verificationStatus}.`;
  return `I can help with Alumni Bridge workflows — verification, fee assistance, project funding, internships, mentorship, events and evaluation. (The Gemini AI backend is currently unreachable, so this is a local fallback reply.) ${stats}`;
}

export async function recommendMatches({ mode, user, items, goal }) {
  const summaryItems = items.slice(0, 20).map((item) =>
    mode === "mentors"
      ? {
          id: item._id,
          name: item.name,
          department: item.profile?.department || "",
          batch: item.profile?.batch || "",
          employer: item.profile?.employer || "",
          jobTitle: item.profile?.jobTitle || "",
          skills: [...(item.profile?.skills || []), ...(item.profile?.expertise || [])],
        }
      : {
          id: item._id,
          title: item.title,
          company: item.company || "",
          location: item.location || "",
          mode: item.mode || "",
          skills: item.skills || [],
          description: (item.description || "").slice(0, 180),
        }
  );

  const prompt = [
    `You are matching a user on Alumni Bridge with the best ${mode === "mentors" ? "alumni mentors" : "internships"}.`,
    `User profile: name=${user?.name}, role=${user?.role}, department=${user?.profile?.department || "unspecified"}, skills=${(user?.profile?.skills || []).join(", ") || "unspecified"}.`,
    `User goal / focus: ${goal || "Best overall fit"}`,
    `Available ${mode}: ${JSON.stringify(summaryItems)}`,
    'Respond ONLY with valid JSON (no markdown fences) in this shape: {"summary":"1-2 sentence overview","matches":[{"id":"exact_id","title":"display name or role","fit":"short reason","tip":"1 actionable tip"}]} (at most 3 matches).',
  ].join("\n\n");

  try {
    const raw = (await generateText(prompt)).trim();
    const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/i, "").trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      return { summary: raw, matches: [] };
    }
  } catch {
    return localMatchFallback({ mode, user, items, goal });
  }
}

function localMatchFallback({ mode, user, items, goal }) {
  const terms = (goal || "")
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .filter((t) => t.length > 2);
  const userSkills = (user?.profile?.skills || []).map((s) => s.toLowerCase());
  const scored = items
    .map((item) => {
      const hay =
        mode === "mentors"
          ? [item.name, item.profile?.department, item.profile?.employer, item.profile?.jobTitle, ...(item.profile?.skills || []), ...(item.profile?.expertise || [])]
          : [item.title, item.company, item.location, item.mode, ...(item.skills || []), item.description];
      const text = hay.filter(Boolean).join(" ").toLowerCase();
      const score =
        terms.filter((t) => text.includes(t)).length * 3 +
        userSkills.filter((s) => text.includes(s)).length * 2;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  return {
    summary:
      "AI matching is temporarily unavailable, so these are keyword-based suggestions from your live records.",
    matches: scored.map(({ item }) => ({
      id: item._id,
      title: mode === "mentors" ? item.name : item.title,
      fit: mode === "mentors"
        ? `${item.profile?.jobTitle || "Alumni"}${item.profile?.employer ? ` at ${item.profile.employer}` : ""}`
        : `${item.company || "Company"} · ${item.location || item.mode || ""}`,
      tip: mode === "mentors" ? "Reach out with a specific goal or project in mind." : "Check the required skills and deadline before applying.",
    })),
  };
}
