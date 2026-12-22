/**
 * "Is it safe to…" guides: an honest answer first, then the tool.
 * Titles and descriptions for search results live in routes.ts.
 */
export interface ProviderPolicy {
  name: string;
  training: string;
  setting: string;
  kept: string;
  sources: { label: string; url: string }[];
}

/** Personal accounts only. Everything here comes from the linked pages; re-read them before changing the date. */
export const POLICIES_CHECKED = "December 22, 2026";
export const PROVIDER_POLICIES: ProviderPolicy[] = [
  {
    name: "ChatGPT",
    training: "On by default for Free, Plus and Pro.",
    setting: "Settings, Data controls, “Improve the model for everyone”.",
    kept: "Until you delete the chat, then up to 30 days. A file you saved separately has to be deleted too.",
    sources: [
      { label: "Data controls", url: "https://help.openai.com/en/articles/7730893-data-controls-faq" },
      { label: "Retention", url: "https://help.openai.com/en/articles/8983778-chat-and-file-retention-policies-in-chatgpt" },
    ],
  },
  {
    name: "Claude",
    training: "The privacy policy allows it unless you opt out.",
    setting: "Privacy settings, “Model Improvement”.",
    kept: "Up to 30 days after you delete a chat. Up to 5 years, with identity removed, if Model Improvement is on.",
    sources: [
      { label: "Retention", url: "https://privacy.claude.com/en/articles/10023548-how-long-do-you-store-my-data" },
      { label: "Privacy policy", url: "https://www.anthropic.com/legal/privacy" },
    ],
  },
  {
    name: "Gemini",
    training: "On by default if you are over 18.",
    setting: "Settings, Gemini History, “Chat content including text & uploads”.",
    kept: "18 months unless you change it. Chats picked for human review are kept for up to 3 years, even if you delete them.",
    sources: [
      { label: "History settings", url: "https://support.google.com/gemini/answer/13278892" },
      { label: "Privacy hub", url: "https://support.google.com/gemini/answer/13594961" },
    ],
  },
];

export interface Guide {
  headline: [string, string];
  /** The answer in a few sentences, for people who read nothing else. */
  answer: string[];
  /** `{{double braces}}` mark what gets hidden. guides.test.ts checks that against the real engine. */
  sample: { title: string; text: string; caption: string };
  hide: { what: string; why: string }[];
  keep: { what: string; why: string }[];
  byHand: string;
  note: { title: string; body: string[]; source: { label: string; url: string } };
  steps: { title: string; body: string }[];
  dropLabel: string;
  faq: { q: string; a: string }[];
  /** Sources for claims outside the provider table. */
  sources: { label: string; url: string }[];
  related: { to: string; label: string }[];
}

export const GUIDES = {
  "is-it-safe-to-upload-tax-documents-to-chatgpt": {
    headline: ["Is it safe to upload", "tax documents to ChatGPT?"],
    answer: [
      "Not as they are. A W-2, 1099 or tax return puts your Social Security number next to your name, address and income. That is enough for someone to try filing a false return as you, and a chatbot can answer your question without knowing who you are.",
      "Hide the identifying details first and the figures are much safer to share. The same goes for Claude, Gemini and any other AI assistant.",
    ],
    sample: {
      title: "Form W-2, Wage and Tax Statement",
      text: "Employee: {{Emily Carter}}\nSSN: {{078-05-1120}}\n{{482 Maple Avenue, Portland, OR 97205}}\nEmployer ID number (EIN): {{12-3456789}}\nBox 1  Wages  68,412.00\nBox 2  Federal income tax withheld  7,905.00",
      caption: "The assistant can still explain every box. It just can't tell whose form it is.",
    },
    hide: [
      { what: "Social Security numbers", why: "Yours, your spouse's and your children's." },
      { what: "Names and home address", why: "They tie every other figure on the page to you." },
      { what: "Bank account and routing numbers", why: "They are on the refund section of your return." },
      { what: "Employer and payer ID numbers", why: "They identify where you work and who pays you." },
    ],
    keep: [
      { what: "Box and line numbers", why: "The assistant needs them to know what each amount means." },
      { what: "The amounts", why: "Income, tax withheld, interest, deductions." },
      { what: "The tax year, filing status and state", why: "The rules depend on them." },
    ],
    byHand:
      "Check two things yourself, because the tool doesn't recognise them: an IRS Identity Protection PIN, and a Social Security number that is already part hidden, such as XXX-XX-1120. Select them in the review, or draw a box over them.",
    note: {
      title: "What about ChatGPT's own Tax Checkup?",
      body: [
        "In December 2026 OpenAI began rolling out Tax Checkup in the United States. It estimates your federal tax and says it aims to remove Social Security numbers from the documents you upload to it.",
        "That protection covers the checkup only. OpenAI says it does not apply to files you uploaded earlier or in another conversation, and that the model may still receive your number from those. If you use an ordinary chat, removing it is up to you.",
      ],
      source: { label: "OpenAI: Finances in ChatGPT", url: "https://help.openai.com/en/articles/20001222-finances-in-chatgpt" },
    },
    steps: [
      { title: "Redact the form", body: "Drop the PDF or photo below. Social Security numbers, names, addresses and account numbers are already selected. It happens in your browser, so the form isn't uploaded to us." },
      { title: "Check every page", body: "Tax forms are dense, and scans can be misread. Hide anything that was missed before you download the copy." },
      { title: "Switch off training, then ask", body: "Change the setting in the table above, or use a temporary chat. Upload the redacted copy, and delete the chat when you are done." },
    ],
    dropLabel: "Drop your tax form here, or click to choose it",
    faq: [
      {
        q: "Is it safe to upload a W-2 or 1099 to ChatGPT?",
        a: "Only after you hide the Social Security or taxpayer number, your name, your address and the payer's ID number. The amounts and box numbers are enough for it to explain the form.",
      },
      {
        q: "I already uploaded my tax return. What should I do?",
        a: "Delete the chat, and delete the file as well if you saved it separately. ChatGPT and Claude both say deleted chats are removed within 30 days, with some exceptions. If your Social Security number was in it, consider asking the IRS for an Identity Protection PIN, which stops others from filing a return with your number.",
      },
      {
        q: "Does a temporary chat make it safe?",
        a: "It helps, but it isn't private storage. ChatGPT may keep temporary chats for up to 30 days, and Gemini for around two months. Neither uses them for training. Hide the identifying details anyway.",
      },
      {
        q: "Can I just black out the numbers in a PDF viewer?",
        a: "Often that only draws a shape on top, and the number can still be copied from underneath. Use a tool that removes the text. Here, each page becomes an image with the boxes built in.",
      },
      {
        q: "Will the AI be able to read a redacted form?",
        a: "Usually, but it reads the page as an image and can get a digit wrong. Compare any figure it quotes with your form. For a simple question, typing the box number and the amount is safer and more accurate than uploading anything.",
      },
      {
        q: "Can I trust the tax advice?",
        a: "Use it to understand a form or prepare questions. The IRS says not to rely on AI answers to complex tax questions and to verify any calculation. Check with the IRS instructions or a tax professional before you file.",
      },
      {
        q: "Is my form uploaded to RemoveMyID?",
        a: "No. The page has no server to send it to, and the file is processed in your browser tab. We count visits and events, such as the file type and how many items were hidden, but never what they say.",
      },
    ],
    sources: [
      {
        label: "IRS: do not rely on AI for complex tax questions",
        url: "https://www.irs.gov/newsroom/a-deeper-dive-into-the-dirty-dozen-taxpayers-stay-alert-in-peak-filing-season",
      },
      { label: "OpenAI: Finances in ChatGPT", url: "https://help.openai.com/en/articles/20001222-finances-in-chatgpt" },
    ],
    related: [
      { to: "/redact-bank-statement", label: "Sharing a bank statement too? See what to hide" },
      { to: "/ai", label: "Hide names and numbers in what you type to AI" },
    ],
  },
} satisfies Record<string, Guide>;

export const guideBySlug = (slug: string | undefined): Guide | undefined =>
  slug !== undefined && Object.hasOwn(GUIDES, slug) ? GUIDES[slug as keyof typeof GUIDES] : undefined;
