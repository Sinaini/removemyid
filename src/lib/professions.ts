/**
 * Landing pages for professions with a duty of confidentiality, the people
 * most likely to pay. Each one speaks that profession's language and shows a
 * realistic before/after. Served at /for/:slug.
 */
export interface Profession {
  slug: string;
  /** "recruiters": used in the nav list and page title. */
  plural: string;
  headline: string;
  subhead: string;
  pains: string[];
  sample: string;
  /** Extra terms the sample needs hidden that a detector can't know. */
  alwaysRedact?: string[];
  metaDescription: string;
  /** Task pages this profession is likely to need. */
  related?: { to: string; label: string }[];
}

export const PROFESSIONS: Profession[] = [
  {
    slug: "recruiters",
    plural: "Recruiters",
    headline: "Screen CVs with ChatGPT, without handing it your candidates",
    subhead:
      "Summarise, compare and score CVs with AI while names, emails, phone numbers and addresses stay on your laptop.",
    pains: [
      "Candidates never agreed to have their CV fed to an AI vendor.",
      "GDPR treats a CV as personal data, and a chatbot as a processor.",
      "Blind review is fairer, and placeholders make it automatic.",
    ],
    sample:
      "Candidate: Noa Cohen, noa.cohen@gmail.com, +972 52-555-0134. 6 years backend at Wix, lives in Haifa. Compare with Yossi Mizrahi for the senior role.",
    alwaysRedact: ["Yossi Mizrahi"],
    metaDescription: "Use ChatGPT or Claude to screen CVs without sharing candidates' personal data. Runs on your device.",
  },
  {
    slug: "lawyers",
    plural: "Lawyers",
    headline: "Draft with AI without breaking privilege",
    subhead:
      "Client names, case numbers and counterparties are replaced before the prompt leaves your browser, then restored in the draft.",
    pains: [
      "Pasting a client email into a chatbot can disclose privileged information to a third party.",
      "Bar guidance on generative AI asks you to protect client confidences.",
      "Your firm's AI policy probably says “don't paste client data”. This makes that practical.",
    ],
    sample:
      "Summarise the dispute: our client Dana Levi (ID 039337423) claims Acme Holdings breached the lease signed 12/03/2024 for 14 Herzl St.",
    alwaysRedact: ["Acme Holdings", "14 Herzl St"],
    metaDescription: "Use generative AI on client matters without disclosing client names or case details. Local, open source.",
    related: [{ to: "/redact-word-document", label: "Redact a Word document and keep it editable" }],
  },
  {
    slug: "therapists",
    plural: "Therapists",
    headline: "Write session notes with AI, keep your clients anonymous",
    subhead:
      "Turn shorthand into notes, letters and treatment plans while names, dates of birth and contact details never leave your device.",
    pains: [
      "Health information is the most sensitive category of personal data under GDPR and HIPAA.",
      "General-purpose chatbots are not covered by a business associate agreement.",
      "Placeholders keep the clinical content usable and the person unidentifiable.",
    ],
    sample:
      "Session 7 with Michael Ben-David, age 34, phone 054-399-0303. Reports improved sleep; panic episodes down from 4 to 1 a week.",
    metaDescription: "Use AI for therapy notes without sharing client identities. Personal data is removed on your device.",
  },
  {
    slug: "accountants",
    plural: "Accountants",
    headline: "Ask AI about a client's books without sending their account numbers",
    subhead:
      "IBANs, card numbers, tax IDs and names are swapped out locally, so you can paste ledgers and statements into AI.",
    pains: [
      "Bank details and tax IDs are exactly what a data breach is made of.",
      "Clients trust you with numbers they would never put into a chatbot themselves.",
      "Checksum-validated detection for IBANs and cards means fewer false alarms.",
    ],
    sample:
      "Reconcile: transfer of 12,400 from IL62 0108 0000 0009 9999 999 (Rina Katz) to card 4111 1111 1111 1111 on 03/11. Flag anything unusual.",
    metaDescription: "Use AI on financial records without exposing IBANs, card numbers or client names.",
    related: [
      { to: "/redact-bank-statement", label: "Redact a bank statement before you share it" },
      { to: "/guides/is-it-safe-to-upload-tax-documents-to-chatgpt", label: "Is it safe to upload tax documents to ChatGPT?" },
    ],
  },
  {
    slug: "hr",
    plural: "HR teams",
    headline: "Use AI for employee matters without exposing employees",
    subhead:
      "Write performance reviews, investigation summaries and policy answers with AI while staff details stay in-house.",
    pains: [
      "Employee records include health, salary and disciplinary data.",
      "Works councils and regulators increasingly ask how AI is used on staff data.",
      "Shared “always hide” lists let the whole team protect the same names.",
    ],
    sample:
      "Write a summary of the complaint by Shira Peretz against her manager Avi Golan, filed 05/09/2025. Employee number 44812.",
    alwaysRedact: ["Avi Golan", "44812"],
    metaDescription: "Use ChatGPT and Claude for HR work without sharing employee personal data.",
  },
];

export const professionBySlug = (slug: string | undefined) => PROFESSIONS.find((p) => p.slug === slug);
