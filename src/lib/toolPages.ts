import { defaultRedactionOptions, type PIICategory, type RedactionOptions } from "@removemyid/core";
import { TOOL_PAGES_DE } from "./toolPages.de";

/**
 * Landing pages for one redaction task each, with the working tool at the top.
 * Titles and descriptions for search results live in routes.ts. The keys are
 * the addresses, without the first slash.
 */
export interface ToolPageContent {
  /** Broken where the sentence breaks. */
  headline: [string, string];
  subhead: string;
  dropLabel: string;
  /** Categories that start switched off, because this kind of file is useless without them. */
  keep?: PIICategory[];
  sample: {
    title: string;
    /** `{{double braces}}` mark what gets hidden. toolPages.test.ts checks that against the real engine. */
    text: string;
    caption: string;
    /** The download is still text, so hidden values become this instead of a black box. */
    placeholder?: string;
  };
  benefitsTitle: string;
  benefits: { title: string; body: string }[];
  /** What to hide depends on who will read it. */
  readers?: {
    title: string;
    intro: string;
    items: { who: string; keep: string; hide: string }[];
    sources?: { label: string; url: string }[];
    note?: string;
  };
  steps: { title: string; body: string }[];
  faq: { q: string; a: string }[];
  tagline: string;
  closing: string;
  related: { to: string; label: string }[];
}

const HOW_TO_VERIFY =
  "No. The page has no server to send it to. You can check: load the page, turn off your internet connection and redact a text file. PDFs and scans work offline too, once you have downloaded the offline pack on the home page. We count visits and events, such as the file type and how many items were hidden, but never what they say.";

const TOOL_PAGES_EN = {
  "redact-pdf": {
    headline: ["Redact a PDF free,", "without uploading it"],
    subhead:
      "Names, emails, phone numbers, addresses and ID numbers are found and blacked out in your browser. The text underneath is removed, so nobody can copy it back out.",
    dropLabel: "Drop your PDF here, or click to choose it",
    sample: {
      title: "Lease agreement",
      text: "Tenant: {{Emily Carter}}\nEmail: {{emily.carter@example.com}}\nPhone: {{(415) 555-0134}}\nRent: $2,150 a month, due on the 1st",
      caption: "Personal details go. The terms you want to discuss stay readable.",
    },
    benefitsTitle: "A black box is not enough",
    benefits: [
      {
        title: "The text is really gone",
        body: "Drawing a rectangle over text leaves the words in the file, ready to be copied. Here every page is rebuilt as an image and the original text is left behind.",
      },
      {
        title: "You have the last word",
        body: "Every match is highlighted. Click one to keep it, select text that was missed, or draw a box over a signature or a face.",
      },
      {
        title: "Scans work too",
        body: "Pages without selectable text are read on your device, in English, Hebrew, Spanish, French and German.",
      },
    ],
    steps: [
      { title: "Choose your PDF", body: "Up to 25 MB. It opens in this browser tab and goes nowhere else." },
      { title: "Pick what to hide", body: "The usual personal details are already selected. Add any name, client or codename of your own." },
      { title: "Check it and download", body: "Read through the pages, fix anything the tool missed, and save the redacted copy." },
    ],
    faq: [
      {
        q: "Is it really free?",
        a: "Yes. There is no account, no trial and no payment. The code is open source, so you can also run it yourself.",
      },
      { q: "Is my PDF uploaded anywhere?", a: HOW_TO_VERIFY },
      {
        q: "Can someone undo the redaction?",
        a: "Not from the file you download. The black boxes are part of the page image, and the original text, form fields and document details are not copied into it. Keep your original somewhere safe, because you can't undo it either.",
      },
      {
        q: "Can I redact a PDF without Adobe Acrobat?",
        a: "Yes. Everything happens in a normal browser such as Chrome, Edge, Firefox or Safari, on Windows, Mac, Linux or a phone. There is nothing to install.",
      },
      {
        q: "What is found automatically?",
        a: "Names, addresses, emails, phone numbers, dates, ages, card and bank account numbers, IBANs, Social Security and other ID numbers, passport and licence numbers, passwords and API keys. You can switch any of them off.",
      },
      {
        q: "Will it catch everything?",
        a: "No tool does. Unusual names, handwriting and blurry scans are the most likely to be missed. That is why you see every page before you download, and can hide anything else by hand.",
      },
      {
        q: "Can I still select text in the redacted PDF?",
        a: "No. The pages become images, which is what makes the redaction safe. If you need text you can edit, redact the Word or text version of the document instead.",
      },
      {
        q: "Can I give the redacted PDF to ChatGPT or Claude?",
        a: "Yes, that is one of the main reasons people redact. The assistant has to read the pages as images, so check any figures it quotes. A Word, CSV or text file is easier for it to read, and you can redact those here as well.",
      },
    ],
    tagline: "Share the document. Keep the people in it to yourself.",
    closing: "Free, no account, and the file stays on your device.",
    related: [{ to: "/redact-bank-statement", label: "Redacting a bank statement? See what to hide and what to leave" }],
  },
  "redact-word-document": {
    headline: ["Redact a Word document,", "and keep it editable"],
    subhead:
      "Names, contact details and ID numbers are replaced in the text itself, along with the ones hiding in comments, headers and tracked changes. You get a normal .docx back, and nothing is uploaded.",
    dropLabel: "Drop your .docx here, or click to choose it",
    sample: {
      title: "Consulting agreement",
      text: "This agreement is between Northwind Ltd and {{Emily Carter}}.\nAddress: {{482 Maple Avenue, Portland, OR 97205}}\nEmail: {{emily.carter@example.com}}\nPhone: {{(415) 555-0134}}\nFee: $4,750, due within 30 days",
      caption: "The wording stays editable. Company names stay too, unless you add them to your list.",
      placeholder: "[REDACTED]",
    },
    benefitsTitle: "Word files remember more than they show",
    benefits: [
      {
        title: "Hidden text is checked too",
        body: "Headers, footnotes, comments, deleted text in tracked changes, link addresses and picture descriptions all go through the same check as the page.",
      },
      {
        title: "Your name comes off the file",
        body: "The author, the names on comments and tracked changes, the document properties and the saved preview of page one are removed.",
      },
      {
        title: "Still a Word document",
        body: "Layout, tables and styles stay as they were. Edit the result, send it on, or give it to an AI that reads text better than images.",
      },
    ],
    steps: [
      { title: "Choose your .docx", body: "Up to 25 MB. It opens in this browser tab and goes nowhere else." },
      { title: "Pick what to hide", body: "The usual personal details are already selected. Add clients, companies or codenames of your own." },
      { title: "Check it and download", body: "Read the text with every match highlighted, choose how values are replaced, and save the new file." },
    ],
    faq: [
      {
        q: "Can I redact in Microsoft Word itself?",
        a: "Word has no redaction tool. Black highlighting or a black shape only covers the words, and anyone can remove it. Word's Document Inspector clears properties and comments, but it doesn't look for names or numbers in your text. You can delete each one by hand, or let a tool replace them.",
      },
      { q: "Is my document uploaded anywhere?", a: HOW_TO_VERIFY },
      {
        q: "Can the original text be recovered?",
        a: "Not the values that were replaced. They are overwritten in the file, not covered. Pictures and embedded files are the exception: they are left as they are, and the results screen warns you when there are any.",
      },
      {
        q: "What happens to comments and tracked changes?",
        a: "They stay in the document, with personal details replaced and the authors' names removed. If the reader shouldn't see them at all, accept the changes and delete the comments in Word first.",
      },
      {
        q: "Does it check pictures inside the document?",
        a: "No. If a picture shows a signature, a scan or a screenshot with personal details, save the document as a PDF and redact that instead. PDF pages are read as images as well as text.",
      },
      {
        q: "Does it work with old .doc files?",
        a: "Only with .docx. Open the old file in Word or Google Docs, save it as .docx, and redact that copy.",
      },
      {
        q: "What should I choose before giving the document to an AI?",
        a: "Pick consistent pseudonyms on the results screen. Each person becomes [PERSON_1], [PERSON_2] and so on, so the assistant can still follow who does what. If dates matter, as they do in most contracts, switch off date hiding before you start.",
      },
      {
        q: "Will it catch everything?",
        a: "No tool does. Unusual names are the most likely to be missed, and company names are not hidden unless you list them. Read the review before you download, and select anything else you want gone.",
      },
    ],
    tagline: "Send the contract. Leave out who signed it, who edited it and who left a comment.",
    closing: "Free, no account, and the document stays on your device.",
    related: [{ to: "/redact-pdf", label: "Is your document a PDF or a scan? Redact a PDF" }],
  },
  "redact-bank-statement": {
    headline: ["Redact a bank statement,", "keep the figures that matter"],
    subhead:
      "Hide account numbers, names and addresses before you send a statement to anyone, or ask an AI about it. It happens in your browser, so the statement is never uploaded.",
    dropLabel: "Drop your statement here, or click to choose it",
    keep: ["date"],
    sample: {
      title: "Checking account statement",
      text: "{{Emily Carter}}\n{{482 Maple Avenue, Portland, OR 97205}}\nAccount number: {{000123456789}}\n11/03/2026  Payroll, Northwind Ltd  +3,250.00\n11/05/2026  Zelle to {{Michael Torres}}  -120.00\nClosing balance  4,318.62",
      caption: "Your identity goes. Dates, amounts and the balance stay readable.",
    },
    benefitsTitle: "A statement says more than you mean to share",
    benefits: [
      {
        title: "Account details disappear",
        body: "Account, card and routing numbers and IBANs are found and blacked out, along with your name and address.",
      },
      {
        title: "The figures stay",
        body: "Dates, amounts and balances are left readable, so the statement still answers the question you were asked.",
      },
      {
        title: "Private purchases are your call",
        body: "A pharmacy, a clinic or a donation can say a lot. Draw a box over any line you would rather keep to yourself.",
      },
    ],
    readers: {
      title: "What to hide depends on who is reading",
      intro: "Ask what they need to see first. Then hide the rest.",
      items: [
        {
          who: "A landlord or letting agent",
          keep: "Your name, your income and the balance, if they asked for it. Click your name in the review to keep it visible.",
          hide: "Account and card numbers, and spending that has nothing to do with the rent.",
        },
        {
          who: "A lender, a court or a visa office",
          keep: "Ask before you hide anything. Many accept only complete, unaltered statements.",
          hide: "Only what they say you may.",
        },
        {
          who: "ChatGPT, Claude or another AI",
          keep: "Dates, amounts and shop names. That is all it needs to sort your spending.",
          hide: "Your name, address and account numbers, and the people you paid or were paid by.",
        },
      ],
    },
    steps: [
      { title: "Choose your statement", body: "A PDF, a photo or a CSV export, up to 25 MB. It opens in this browser tab and goes nowhere else." },
      { title: "Pick what to hide", body: "Names, addresses and account numbers are already selected. Dates are left alone, and you can switch them on." },
      { title: "Check it and download", body: "Look at every page, draw a box over anything left, and save the redacted copy." },
    ],
    faq: [
      {
        q: "Is it safe to upload a bank statement to ChatGPT?",
        a: "Not as it is. A statement ties your name, address and account number to everything you buy, and it is kept in your chat history until you delete it. Hide the identifying details first. The dates, amounts and shop names are enough for budgeting questions.",
      },
      { q: "Is my statement uploaded to this site?", a: HOW_TO_VERIFY },
      {
        q: "What should I redact on a bank statement?",
        a: "Start with account, card and routing numbers, and your address. Then hide the names of people you paid, and any purchase that is nobody's business. Leave visible whatever the reader asked you to prove.",
      },
      {
        q: "Am I allowed to redact a bank statement?",
        a: "Hiding private details with visible black boxes is common when you share a copy, but the person asking decides whether to accept it. Lenders, courts and government offices often want the full statement, so ask first. Never change the figures. This tool only hides things, it can't edit them.",
      },
      {
        q: "Will it catch a partly hidden account number, like ****1234?",
        a: "Probably not, because so few digits are left. Select it in the review and hide it by hand if you want it gone.",
      },
      {
        q: "Is a PDF or a CSV better for asking an AI about my spending?",
        a: "A CSV, if your bank offers one. It stays as text after redaction, so the assistant reads the figures exactly. A redacted PDF is made of images, which it can misread.",
      },
      {
        q: "Can the hidden numbers be recovered?",
        a: "Not from the file you download. In a PDF or photo, the boxes are part of the image and the original text is not copied into the new file. In a CSV, the values are replaced.",
      },
    ],
    tagline: "They asked about your income. They didn't ask where you had lunch.",
    closing: "Free, no account, and the statement stays on your device.",
    related: [
      { to: "/guides/is-it-safe-to-upload-tax-documents-to-chatgpt", label: "Is it safe to upload tax documents to ChatGPT?" },
      { to: "/redact-pdf", label: "Have another kind of document? Redact any PDF" },
    ],
  },
} satisfies Record<string, ToolPageContent>;

export const TOOL_PAGES = { ...TOOL_PAGES_EN, ...TOOL_PAGES_DE };

export type ToolSlug = keyof typeof TOOL_PAGES;

/** The usual choices, minus what this page promises to leave readable. */
export function toolOptions({ keep = [] }: Pick<ToolPageContent, "keep">): RedactionOptions {
  const options = defaultRedactionOptions();
  for (const category of keep) options[category].enabled = false;
  return options;
}

/** Splits a sample into plain and hidden runs. */
export const sampleParts = (text: string) =>
  text.split(/(\{\{.+?\}\})/g).map((part) =>
    part.startsWith("{{") ? { text: part.slice(2, -2), hidden: true } : { text: part, hidden: false }
  );
