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
  /** For search results: what people type, under 60 characters with the site's name. */
  title: string;
  subhead: string;
  pains: string[];
  sample: string;
  /** Extra terms the sample needs hidden that a detector can't know. */
  alwaysRedact?: string[];
  metaDescription: string;
  /** Task pages this profession is likely to need. */
  related?: { to: string; label: string }[];
  /** What the detectors can't know, so the reader has to handle it. */
  byHand: { title: string; body: string }[];
  faq: { q: string; a: string }[];
  /** Where the rules on the page come from. Read them again before changing a claim. */
  sources: { label: string; url: string }[];
}

export const PROFESSIONS: Profession[] = [
  {
    slug: "recruiters",
    plural: "Recruiters",
    headline: "Screen CVs with ChatGPT, without handing it your candidates",
    title: "Screen CVs with ChatGPT without sharing names",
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
    metaDescription:
      "How to compare and summarise CVs with ChatGPT or Claude while names, emails, phone numbers and addresses stay on your device. Free Chrome extension.",
    byHand: [
      {
        title: "Employers and schools",
        body: "A small company, a rare job title or a graduation year can point to one person. Add them to the always hide list if the reader shouldn't guess.",
      },
      {
        title: "Photos and links",
        body: "A portfolio or LinkedIn address often contains the person's name, and links aren't hidden in chats. Delete them, and leave the photo out.",
      },
      {
        title: "Your own judgement",
        body: "Ask for a summary against your criteria, not a verdict. You still decide who gets an interview.",
      },
    ],
    faq: [
      {
        q: "Can I upload CVs to ChatGPT?",
        a: "Not as they are, unless your company has approved it and candidates have been told. Replace the personal details first and send only the parts you need. GDPR asks for data that is limited to what is necessary, and a name isn't necessary to compare experience.",
      },
      {
        q: "Is a CV without a name still personal data?",
        a: "Under GDPR, usually yes. While you hold the key that links [PERSON_1] to a candidate, the text counts as pseudonymised, and that is still personal data. It lowers the risk. It doesn't switch the rules off.",
      },
      {
        q: "Does this make screening unbiased?",
        a: "It hides names and contact details, which is a common first step in blind review. It doesn't remove other hints about age, gender or background, such as dates, hobbies or gendered words.",
      },
      {
        q: "Can I redact a stack of CVs as files?",
        a: "One at a time. Open a PDF or Word file in the redaction tool, check the matches and download the clean copy. The extension covers what you type and paste into the chat.",
      },
    ],
    sources: [
      { label: "GDPR Article 5, data minimisation", url: "https://gdpr-info.eu/art-5-gdpr/" },
      { label: "GDPR Recital 26, pseudonymised data", url: "https://gdpr-info.eu/recitals/no-26/" },
    ],
  },
  {
    slug: "lawyers",
    plural: "Lawyers",
    headline: "Use AI on legal work without naming your client",
    title: "ChatGPT for lawyers: keep client names out",
    subhead:
      "Client names and ID numbers are replaced before the prompt leaves your browser, then restored in the draft. List a counterparty or matter once, and it is hidden too.",
    pains: [
      "Pasting a client email into a chatbot can disclose privileged information to a third party.",
      "The ABA says client consent comes first when client information goes into an AI tool that learns from it.",
      "Your firm's AI policy probably says “don't paste client data”. This makes that practical.",
    ],
    sample:
      "Summarise the dispute: our client Dana Levi (ID 039337423) claims Acme Holdings breached the lease signed 12/03/2024 for 14 Herzl St.",
    alwaysRedact: ["Acme Holdings", "14 Herzl St"],
    metaDescription:
      "Draft and summarise with ChatGPT or Claude while client names and ID numbers are replaced on your device. What the ABA says, and what to hide by hand.",
    related: [{ to: "/redact-word-document", label: "Redact a Word document and keep it editable" }],
    byHand: [
      {
        title: "Facts that identify",
        body: "A well known dispute is recognisable without a single name. If the facts give it away, change them or leave them out.",
      },
      {
        title: "Companies and case names",
        body: "Company names aren't hidden automatically. Add clients, counterparties and matter numbers to the always hide list once, and they are replaced every time.",
      },
      {
        title: "The draft you get back",
        body: "Names are restored on your device, but the law isn't checked. Verify every citation before you rely on it.",
      },
    ],
    faq: [
      {
        q: "Can lawyers use ChatGPT with client information?",
        a: "Under ABA Formal Opinion 512, putting information about a representation into an AI tool that learns from its input needs the client's informed consent first. A boilerplate line in the engagement letter isn't enough. Your state or country may have its own rules, so check those too.",
      },
      {
        q: "If I hide the names, do I still need consent?",
        a: "Don't assume you don't. The duty covers information about the representation, not only names, and we found nothing in the guidance that treats placeholders as an exception. Hiding names limits the damage if something leaks. It doesn't replace the decision.",
      },
      {
        q: "Does privilege survive if I paste a document into a chatbot?",
        a: "That is unsettled and depends on where you are, the tool and its terms. The safest approach is not to send privileged content at all, and to ask general questions instead.",
      },
      {
        q: "Can I redact a contract and keep it editable?",
        a: "Yes. The Word tool replaces names in the text, comments, headers and tracked changes, and gives you a .docx back.",
      },
    ],
    sources: [
      { label: "The Bar Examiner on ABA Formal Opinion 512", url: "https://thebarexaminer.ncbex.org/article/fall-2024/generative-artificial-intelligence-tools/" },
    ],
  },
  {
    slug: "therapists",
    plural: "Therapists",
    headline: "Write session notes with AI, keep your clients anonymous",
    title: "AI therapy notes without client names",
    subhead:
      "Turn shorthand into notes, letters and treatment plans while names, dates of birth and contact details never leave your device.",
    pains: [
      "Health information is the most sensitive category of personal data under GDPR and HIPAA.",
      "OpenAI offers no business associate agreement for ChatGPT Business, and other plans need one signed first.",
      "Placeholders keep the clinical content usable and the person unidentifiable.",
    ],
    sample:
      "Session 7 with Michael Ben-David, age 34, phone 054-399-0303. Reports improved sleep; panic episodes down from 4 to 1 a week.",
    metaDescription:
      "Use AI to write session notes while names, birth dates and contact details stay on your device. What HIPAA counts as identifying, and what to remove by hand.",
    byHand: [
      {
        title: "The story itself",
        body: "A rare diagnosis, a local news event or an unusual job can identify someone. Describe the theme, not the event.",
      },
      {
        title: "Small places and other people",
        body: "Towns, schools, employers and relatives all count as identifiers under HIPAA. Add the ones you mention often to the always hide list.",
      },
      {
        title: "Dates of sessions",
        body: "HIPAA's safe harbor allows the year but not the exact date. Dates in the usual formats are hidden. “Last Tuesday” or “the day after Christmas” is not.",
      },
    ],
    faq: [
      {
        q: "Can therapists use ChatGPT for session notes?",
        a: "Not with client information in it, unless your organisation has a signed business associate agreement that covers the tool. OpenAI says it doesn't offer one for ChatGPT Business, and points sales-managed Enterprise and Edu customers to its sales team.",
      },
      {
        q: "Does hiding names make a note de-identified under HIPAA?",
        a: "Not by itself. The safe harbor method lists 18 kinds of identifiers, including dates, places smaller than a state and any other unique detail. You also must not know of a way the rest could identify the person. This tool helps with many of them, but the final check is yours.",
      },
      {
        q: "Where does the text go?",
        a: "The names are replaced in your browser. The AI provider receives the note with placeholders, and the list that links them to real people stays on your device.",
      },
      {
        q: "What is the safest way to start?",
        a: "Use it for text without a client in it: letter templates, psychoeducation handouts, wording for a treatment plan. Then decide with your supervisor or compliance lead whether anything more is appropriate.",
      },
    ],
    sources: [
      { label: "HIPAA de-identification, 45 CFR 164.514", url: "https://www.law.cornell.edu/cfr/text/45/164.514" },
      { label: "OpenAI on business associate agreements", url: "https://help.openai.com/en/articles/8660679-business-associate-agreement-baa" },
    ],
  },
  {
    slug: "accountants",
    plural: "Accountants",
    headline: "Ask AI about a client's books without sending their account numbers",
    title: "ChatGPT for accountants: hide client data",
    subhead:
      "IBANs, card numbers, tax IDs and names are swapped out locally, so you can paste ledgers and statements into AI.",
    pains: [
      "Bank details and tax IDs are exactly what a data breach is made of.",
      "Clients trust you with numbers they would never put into a chatbot themselves.",
      "Checksum-validated detection for IBANs and cards means fewer false alarms.",
    ],
    sample:
      "Reconcile: transfer of 12,400 from IL62 0108 0000 0009 9999 999 (Rina Katz) to card 4111 1111 1111 1111 on 03/11. Flag anything unusual.",
    metaDescription:
      "Ask AI about ledgers and statements while IBANs, card numbers, tax IDs and names stay on your device. Includes what US tax preparers must know first.",
    related: [
      { to: "/redact-bank-statement", label: "Redact a bank statement before you share it" },
      { to: "/guides/is-it-safe-to-upload-tax-documents-to-chatgpt", label: "Is it safe to upload tax documents to ChatGPT?" },
    ],
    byHand: [
      {
        title: "Business names",
        body: "Company names aren't hidden automatically. Add your clients to the always hide list once and they are replaced every time.",
      },
      {
        title: "Telling amounts",
        body: "Figures stay readable, because that's what you're asking about. An unusual total can still identify a client, so round it if it doesn't matter.",
      },
      {
        title: "Short references",
        body: "Invoice, policy and customer numbers can slip through in a chat, because they look like any other number. Remove them, or add them to the always hide list.",
      },
    ],
    faq: [
      {
        q: "Can I put client financial data into ChatGPT?",
        a: "Check your engagement terms and your firm's policy first. If it's allowed, remove what the question doesn't need. To categorise transactions, the AI needs dates, amounts and descriptions, not the account holder.",
      },
      {
        q: "What if I prepare US tax returns?",
        a: "Be stricter. Section 7216 rules say a preparer may not use or disclose tax return information without the taxpayer's written consent, unless an exception applies. The definition is broad, and even covers statistics that can't identify a taxpayer. So hiding the name may not be enough. Get advice before you send any of it.",
      },
      {
        q: "Can the AI still reconcile accounts without the numbers?",
        a: "Yes. The same account always gets the same placeholder, so [IBAN_1] can be followed through a whole ledger. The real numbers come back in the answer on your screen.",
      },
      {
        q: "Which file type works best?",
        a: "CSV. It stays as text after redaction, so the AI reads the figures exactly. A redacted PDF is made of images, which it can misread.",
      },
    ],
    sources: [
      { label: "Tax return information, 26 CFR 301.7216-1", url: "https://www.law.cornell.edu/cfr/text/26/301.7216-1" },
      { label: "Taxpayer consent, 26 CFR 301.7216-3", url: "https://www.law.cornell.edu/cfr/text/26/301.7216-3" },
    ],
  },
  {
    slug: "hr",
    plural: "HR teams",
    headline: "Use AI for employee matters without exposing employees",
    title: "ChatGPT for HR without employee names",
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
    metaDescription:
      "Write reviews, letters and case summaries with AI while employee names, numbers and contact details stay on your device. What to hide, and what to check first.",
    byHand: [
      {
        title: "Roles that name a person",
        body: "“The Haifa site manager” is one person. Swap it for “a manager” if the reader could work it out.",
      },
      {
        title: "Health and complaints",
        body: "Hiding the name doesn't make a sick note or a harassment complaint harmless. Leave out details the text doesn't need.",
      },
      {
        title: "Employee numbers",
        body: "A short number looks like any other. Add your number format or the specific numbers to the always hide list.",
      },
    ],
    faq: [
      {
        q: "Can HR use ChatGPT for performance reviews?",
        a: "For wording, yes, if your company allows it. Paste your own notes with names replaced and ask for a clearer draft. Don't ask the AI to rate the person, and read the result as if you'd written every word.",
      },
      {
        q: "Is employee data covered by GDPR if the names are gone?",
        a: "Usually still yes. While your company can link the placeholder back to the employee, it remains personal data. EU countries can also set stricter rules for employee data, so check national law and any works council agreement.",
      },
      {
        q: "Can the whole team hide the same names?",
        a: "Today each person keeps their own always hide list. Shared lists and central rules are planned for teams, and you can join the early access list below.",
      },
      {
        q: "What about files, such as a case report?",
        a: "Use the redaction tool for PDF and Word files. It shows every match before you download, and a Word file stays editable.",
      },
    ],
    sources: [
      { label: "GDPR Recital 26, pseudonymised data", url: "https://gdpr-info.eu/recitals/no-26/" },
      { label: "GDPR Article 88, employee data", url: "https://gdpr-info.eu/art-88-gdpr/" },
    ],
  },
];

export const professionBySlug = (slug: string | undefined) => PROFESSIONS.find((p) => p.slug === slug);
