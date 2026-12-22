/**
 * German, keyed by the English text in the code. i18n.test.ts fails when a text
 * has no entry here, or an entry has no text left in the code.
 */
export const DE: Record<string, string> = {
  // Layout
  Back: "Zurück",
  "Step {step} of {total}": "Schritt {step} von {total}",
  "Switch to light mode": "Zum hellen Design wechseln",
  "Switch to dark mode": "Zum dunklen Design wechseln",
  "Privacy": "Datenschutz (Englisch)",
  "Processed on your device. Never uploaded, stored or transmitted.":
    "Verarbeitung auf Ihrem Gerät. Nichts wird hochgeladen, gespeichert oder übertragen.",
  "RemoveMyID was updated. Reload to use the latest detection. You’ll need to choose your file again and retype anything you entered.":
    "RemoveMyID wurde aktualisiert. Laden Sie die Seite neu, um die neueste Erkennung zu nutzen. Sie müssen Ihre Datei dann erneut auswählen und Ihre Eingaben wiederholen.",
  Reload: "Neu laden",
  Close: "Schließen",
  Dialog: "Dialog",

  // Landing pages of the tool
  "Free · No account · Open source": "Kostenlos · Ohne Konto · Open Source",
  Keep: "Sichtbar lassen",
  Hide: "Schwärzen",
  "How it works": "So funktioniert es",
  Questions: "Häufige Fragen",
  "Choose a file": "Datei auswählen",
  "Using ChatGPT, Claude or Gemini? Hide names in your chats too":
    "Sie nutzen ChatGPT, Claude oder Gemini? Namen auch in Chats verbergen (Englisch)",
  Before: "Vorher",
  After: "Nachher",
  redacted: "geschwärzt",

  // Upload
  "Upload your file": "Datei auswählen",
  "Choose the file you'd like to redact. It never leaves this browser tab.":
    "Wählen Sie die Datei, die Sie schwärzen möchten. Sie verlässt diesen Browser-Tab nicht.",
  "Remove file": "Datei entfernen",
  Continue: "Weiter",
  "Drag & drop a file, or click to browse": "Datei hierher ziehen oder klicken, um sie auszuwählen",
  "Drop your file here": "Datei hier ablegen",
  "Supports .txt, .csv, .json, .md, .html, .pdf, .docx, .jpg, .png and .webp — up to 25 MB":
    "Möglich sind .txt, .csv, .json, .md, .html, .pdf, .docx, .jpg, .png und .webp bis 25 MB",
  "That file is larger than 25 MB. Try a smaller file.":
    "Die Datei ist größer als 25 MB. Bitte wählen Sie eine kleinere Datei.",
  "Unsupported file type. Please upload a text, CSV, JSON, Markdown, HTML, PDF, Word (.docx), or image file.":
    "Dieser Dateityp wird nicht unterstützt. Möglich sind Text, CSV, JSON, Markdown, HTML, PDF, Word (.docx) und Bilder.",

  // Options
  "What would you like to redact?": "Was möchten Sie schwärzen?",
  "Choose which categories to scrub from “{filename}.”":
    "Wählen Sie, welche Angaben in „{filename}“ geschwärzt werden.",
  "Turn off every category in {group}": "Alle Kategorien unter „{group}“ ausschalten",
  "Turn on every category in {group}": "Alle Kategorien unter „{group}“ einschalten",
  "{on} of {total} on": "{on} von {total} aktiv",
  "Collapse {group}": "„{group}“ zuklappen",
  "Expand {group}": "„{group}“ aufklappen",
  "Optional — only these value(s), comma-separated": "Optional: nur diese Werte, durch Kommas getrennt",
  "Specific {category} to redact": "Bestimmte Werte zum Schwärzen: {category}",
  "Only these values will be redacted. Every other {category} in the file will stay visible.":
    "Nur diese Werte werden geschwärzt. Alles andere aus der Kategorie „{category}“ bleibt in der Datei sichtbar.",
  "Always hide these words": "Diese Wörter immer schwärzen",
  "One per line, such as a client, a project or a nickname. Added to whatever the categories above find, and forgotten when you close this tab.":
    "Ein Eintrag pro Zeile, zum Beispiel ein Kunde, ein Projekt oder ein Spitzname. Sie werden zusätzlich zu den Kategorien oben geschwärzt und beim Schließen des Tabs vergessen.",
  "Redact this file": "Datei schwärzen",
  "Select at least one category, or list a word to hide, to continue.":
    "Wählen Sie mindestens eine Kategorie oder tragen Sie ein Wort ein.",

  // Category groups
  "Contact details": "Kontaktdaten",
  Financial: "Finanzdaten",
  Identifiers: "Kennnummern",
  Location: "Orte",
  "Names & other details": "Namen und weitere Angaben",

  // Categories
  "Marked by you": "Von Ihnen markiert",
  "Email address": "E-Mail-Adresse",
  "Email addresses": "E-Mail-Adressen",
  "Web address": "Webadresse",
  "Web addresses": "Webadressen",
  "API key or credential": "API-Schlüssel oder Zugangsdaten",
  "API keys and credentials": "API-Schlüssel und Zugangsdaten",
  "Bank account (IBAN)": "Bankkonto (IBAN)",
  "Bank accounts (IBAN)": "Bankkonten (IBAN)",
  "Social Security Number": "US-Sozialversicherungsnummer",
  "Social Security Numbers": "US-Sozialversicherungsnummern",
  "Credit card number": "Kreditkartennummer",
  "Credit card numbers": "Kreditkartennummern",
  Date: "Datum",
  Dates: "Datumsangaben",
  "Phone number": "Telefonnummer",
  "Phone numbers": "Telefonnummern",
  "National ID number": "Nationale Identifikationsnummer",
  "National ID numbers": "Nationale Identifikationsnummern",
  "Bank routing number": "US-Bankleitzahl",
  "Bank routing numbers": "US-Bankleitzahlen",
  "MAC address": "MAC-Adresse",
  "MAC addresses": "MAC-Adressen",
  "IP address": "IP-Adresse",
  "IP addresses": "IP-Adressen",
  "Passport number": "Reisepassnummer",
  "Passport numbers": "Reisepassnummern",
  "Driving licence number": "Führerscheinnummer",
  "Driving licence numbers": "Führerscheinnummern",
  "Postal code": "Postleitzahl",
  "Postal codes": "Postleitzahlen",
  "Long number (account, reference)": "Lange Nummer (Konto, Aktenzeichen)",
  "Long numbers (account, reference)": "Lange Nummern (Konto, Aktenzeichen)",
  Age: "Alter",
  Ages: "Altersangaben",
  Name: "Name",
  Names: "Namen",
  Address: "Adresse",
  Addresses: "Adressen",

  // Progress
  "Redacting your file": "Ihre Datei wird geschwärzt",
  "Reading the image": "Bild wird gelesen",
  "Recognising text": "Text wird erkannt",
  "Saving the image": "Bild wird gespeichert",
  "Reading page": "Seite wird gelesen",
  "Reading page with text recognition": "Seite wird mit Texterkennung gelesen",
  "({current} of {total})": "({current} von {total})",
  "Pages finished": "Fertige Seiten",
  Cancel: "Abbrechen",

  // Results
  Results: "Ergebnis",
  "Technical details (tap to expand, useful if reporting this)":
    "Technische Details (zum Aufklappen, hilfreich für eine Fehlermeldung an uns)",
  "Try again": "Erneut versuchen",
  "Start over": "Von vorn beginnen",
  "Found 1 item to redact": "1 Stelle zum Schwärzen gefunden",
  "Found {n} items to redact": "{n} Stellen zum Schwärzen gefunden",
  "Updating…": "Wird aktualisiert…",
  "Here's exactly what was replaced. Remove an item to keep it un-redacted.":
    "Das wurde ersetzt. Entfernen Sie einen Eintrag, damit er sichtbar bleibt.",
  "That change couldn't be applied, so the file below no longer matches this list. Downloading is disabled until it's rebuilt.":
    "Die Änderung konnte nicht übernommen werden. Die Datei passt deshalb nicht mehr zu dieser Liste und kann erst heruntergeladen werden, wenn sie neu erstellt wurde.",
  "Rebuild the file": "Datei neu erstellen",
  "Keep {text} visible": "{text} sichtbar lassen",
  "Keep this un-redacted": "Nicht schwärzen",
  "Kept visible": "Bleibt sichtbar",
  "Redact {text} after all": "{text} doch schwärzen",
  Redact: "Schwärzen",
  Preview: "Vorschau",
  "Download redacted file": "Geschwärzte Datei herunterladen",
  "Redact another file": "Weitere Datei schwärzen",
  "Taking this file to ChatGPT, Claude or Gemini? What you type around it can name people too.":
    "Geht diese Datei an ChatGPT, Claude oder Gemini? Auch in Ihrem eigenen Text dazu können Namen stehen.",
  "Hide names in your chats": "Namen in Chats verbergen (Englisch)",
  "Enjoying RemoveMyID?": "Gefällt Ihnen RemoveMyID?",
  "Give us a star on GitHub": "Geben Sie uns einen Stern auf GitHub",
  "— it helps other people find the project.": "und helfen Sie anderen, das Projekt zu finden.",

  // Review
  "Review the document": "Dokument prüfen",
  "Click a highlight to keep it. Select any text to redact something we missed.":
    "Klicken Sie auf eine Markierung, damit sie sichtbar bleibt. Markieren Sie Text, den wir übersehen haben, um ihn zu schwärzen.",
  "Redact this": "Diese Stelle schwärzen",
  "Redact all {n}": "Alle {n} schwärzen",
  "Page {page}": "Seite {page}",
  "Page {page}, read with text recognition": "Seite {page}, mit Texterkennung gelesen",
  "{category}: {text}. Kept visible. Activate to redact it.":
    "{category}: {text}. Bleibt sichtbar. Aktivieren, um die Stelle zu schwärzen.",
  "{category}: {text}. Redacted. Activate to keep it.":
    "{category}: {text}. Geschwärzt. Aktivieren, damit die Stelle sichtbar bleibt.",
  "You marked 1 value": "Sie haben 1 Wert markiert",
  "You marked {n} values": "Sie haben {n} Werte markiert",
  all: "alle",
  "Stop redacting {text}": "{text} nicht mehr schwärzen",
  "This is the text the detectors read. Anything highlighted is removed from the file you download.":
    "Diesen Text hat die Erkennung gelesen. Alles Markierte wird aus der Datei entfernt, die Sie herunterladen.",
  "Cover anything else": "Weitere Stellen abdecken",
  "Draw a box over a signature, a face or handwriting. This is the page as it will be downloaded.":
    "Ziehen Sie ein Feld über eine Unterschrift, ein Gesicht oder Handschrift. So sieht die Seite nach dem Herunterladen aus.",
  "Done drawing": "Fertig",
  "Draw boxes": "Felder zeichnen",
  "Page {page} of the redacted file": "Seite {page} der geschwärzten Datei",
  "The redacted image": "Das geschwärzte Bild",
  "Remove this box": "Dieses Feld entfernen",
  "1 box drawn": "1 Feld gezeichnet",
  "{n} boxes drawn": "{n} Felder gezeichnet",
  "Previous page": "Vorherige Seite",
  "Next page": "Nächste Seite",
  "Page {page} of {total}": "Seite {page} von {total}",

  // Replacement style
  "Replace values with": "Werte ersetzen durch",
  "Not available for this file": "Für diese Datei nicht verfügbar",
  "Replacement style": "Art der Ersetzung",
  "Category labels": "Name der Kategorie",
  "Consistent pseudonyms": "Einheitliche Pseudonyme",
  "Every match becomes the same placeholder.": "Jeder Fund wird durch denselben Platzhalter ersetzt.",
  "Shows what kind of value was removed, but not which one.":
    "Zeigt, welche Art von Angabe entfernt wurde, aber nicht welche.",
  "The same value always gets the same token, so the file stays analysable.":
    "Derselbe Wert bekommt immer dasselbe Kürzel. So bleibt die Datei auswertbar.",
  "Your download is a flattened image, so redactions are solid black boxes — there's no text in the file to replace. That's also what makes image and PDF redaction impossible to undo.":
    "Ihre Datei wird als Bild gespeichert, mit schwarzen Feldern statt der Angaben. Sie enthält keinen Text mehr, der ersetzt werden könnte. Deshalb lässt sich die Schwärzung in Bildern und PDFs auch nicht rückgängig machen.",

  // Sharing and feedback
  "Redact personal info from your files, 100% in your browser.":
    "Persönliche Angaben in Dateien schwärzen, vollständig im eigenen Browser.",
  "Link copied!": "Link kopiert",
  "Share RemoveMyID": "RemoveMyID teilen",
  "Copy this link": "Link kopieren",
  "Your browser wouldn't let us copy for you — here's the link.":
    "Ihr Browser hat das Kopieren nicht erlaubt. Hier ist der Link:",
  "Got feedback?": "Haben Sie Feedback?",
  "Tell us what's working, what's missing, or what broke. No account needed — just a quick note.":
    "Schreiben Sie uns, was gut funktioniert, was fehlt oder was nicht geklappt hat. Ein Konto brauchen Sie dafür nicht.",
  "Thanks — we read every message.": "Danke! Wir lesen jede Nachricht.",
  "What's working, what's missing, what would make this more useful? (Please don't include any personal info.)":
    "Was funktioniert gut, was fehlt, was wäre hilfreich? (Bitte keine persönlichen Angaben.)",
  Message: "Nachricht",
  Email: "E-Mail",
  "Email (optional, if you'd like a reply)": "E-Mail (optional, falls Sie eine Antwort möchten)",
  "Sending…": "Wird gesendet…",
  "Send feedback": "Feedback senden",

  // Warnings
  "Worth knowing": "Gut zu wissen",
  "{detail} (pages {pages})": "{detail} (Seiten {pages})",
  "This document contains {n} {pictures}. Text inside pictures was not checked. If one shows personal data, save the document as a PDF and redact that, or remove the picture.":
    "Dieses Dokument enthält Bilder (Anzahl: {n}). Text in Bildern wurde nicht geprüft. Wenn ein Bild persönliche Angaben zeigt, speichern Sie das Dokument als PDF und schwärzen Sie dieses, oder entfernen Sie das Bild.",
  "This document has other files embedded in it, such as a spreadsheet behind a chart. Those were not checked and are still in the download.":
    "In dieses Dokument sind andere Dateien eingebettet, zum Beispiel eine Tabelle hinter einem Diagramm. Sie wurden nicht geprüft und sind weiterhin in der heruntergeladenen Datei enthalten.",
  "This file isn't valid UTF-8, so it was read as {encoding}. If the text below looks garbled, that guess was wrong.":
    "Diese Datei ist kein gültiges UTF-8 und wurde deshalb als {encoding} gelesen. Wenn der Text unten unleserlich aussieht, war diese Annahme falsch.",
  "The image was scaled from {w}x{h} to {w2}x{h2}, which is the largest this browser can process reliably.":
    "Das Bild wurde von {w} x {h} auf {w2} x {h2} Pixel verkleinert. Das ist die größte Fläche, die dieser Browser zuverlässig verarbeiten kann.",
  "Text recognition was uncertain (about {percent}% confident). Anything the OCR could not read will not have been found — check the image before relying on it.":
    "Die Texterkennung war unsicher (etwa {percent} % Sicherheit). Was sie nicht lesen konnte, wurde auch nicht gefunden. Prüfen Sie das Bild, bevor Sie sich darauf verlassen.",
  "This browser cannot write {type}, so the redacted image was saved as {format} instead.":
    "Dieser Browser kann {type} nicht speichern. Das geschwärzte Bild wurde deshalb als {format} gespeichert.",
  "Some pages had little or no selectable text, so they were read with OCR. OCR can miss text that is blurry, handwritten or heavily styled — check the result.":
    "Einige Seiten enthielten kaum oder keinen markierbaren Text und wurden deshalb mit Texterkennung gelesen. Unscharfer, handschriftlicher oder stark gestalteter Text kann dabei übersehen werden. Prüfen Sie das Ergebnis.",
  "Right-to-left text was covered a whole run at a time, which can black out slightly more than the matched value.":
    "Text, der von rechts nach links läuft, wurde jeweils als ganzer Abschnitt abgedeckt. Dadurch kann etwas mehr geschwärzt sein als nötig.",
  "The redacted PDF is much larger than the original, because every page is rebuilt as a flattened image.":
    "Das geschwärzte PDF ist deutlich größer als das Original, weil jede Seite als Bild neu erstellt wird.",

  // Errors
  "Something went wrong while redacting that file.": "Beim Schwärzen dieser Datei ist ein Fehler aufgetreten.",
  "That Word document is too large to process in the browser.":
    "Dieses Word-Dokument ist zu groß, um im Browser verarbeitet zu werden.",
  "That Word document could not be opened. It may be damaged.":
    "Dieses Word-Dokument konnte nicht geöffnet werden. Möglicherweise ist es beschädigt.",
  "That file is named .docx but isn't a Word document.":
    "Diese Datei heißt zwar .docx, ist aber kein Word-Dokument.",
  "That image couldn't be decoded by this browser.": "Dieser Browser kann das Bild nicht lesen.",
  "That PDF is password-protected. Save a copy without the password and try again.":
    "Dieses PDF ist mit einem Passwort geschützt. Speichern Sie eine Kopie ohne Passwort und versuchen Sie es erneut.",
  "That file is empty.": "Diese Datei ist leer.",
  "That looks like a binary file in a format this tool doesn't read. Supported: .txt, .csv, .json, .md, .html, .pdf, .docx, .jpg, .png, .webp.":
    "Das scheint eine Binärdatei in einem Format zu sein, das dieses Werkzeug nicht liest. Möglich sind .txt, .csv, .json, .md, .html, .pdf, .docx, .jpg, .png und .webp.",
  "Excel spreadsheets aren't supported yet. Save it as a PDF or plain text and try again.":
    "Excel-Tabellen werden noch nicht unterstützt. Speichern Sie die Datei als PDF oder reinen Text und versuchen Sie es erneut.",
  "PowerPoint decks aren't supported yet. Save it as a PDF or plain text and try again.":
    "PowerPoint-Präsentationen werden noch nicht unterstützt. Speichern Sie die Datei als PDF oder reinen Text und versuchen Sie es erneut.",
  "OpenDocument text files aren't supported yet. Save it as a PDF or plain text and try again.":
    "OpenDocument-Texte werden noch nicht unterstützt. Speichern Sie die Datei als PDF oder reinen Text und versuchen Sie es erneut.",
  "OpenDocument spreadsheets aren't supported yet. Save it as a PDF or plain text and try again.":
    "OpenDocument-Tabellen werden noch nicht unterstützt. Speichern Sie die Datei als PDF oder reinen Text und versuchen Sie es erneut.",
  "zip archives aren't supported yet. Save it as a PDF or plain text and try again.":
    "Zip-Archive werden nicht unterstützt. Entpacken Sie das Archiv und schwärzen Sie die Dateien einzeln.",
  "That looks like a zip archive or an Office document, which isn't supported yet.":
    "Das scheint ein Zip-Archiv oder ein Office-Dokument zu sein. Beides wird noch nicht unterstützt.",
};
