import type { ToolPageContent } from "./toolPages";

// Written for Germany, not translated: what an office or a landlord may ask for
// follows German rules. Each such rule has its source on the page. The guidance
// changes, so check the sources again when editing.

const HOW_TO_VERIFY =
  "Nein. Die Seite hat keinen Server, an den sie Ihre Datei schicken könnte. Das können Sie selbst prüfen: Laden Sie die Seite, trennen Sie die Internetverbindung und schwärzen Sie eine Textdatei. PDFs und Scans funktionieren auch offline, sobald Sie auf der englischen Startseite das Offline-Paket geladen haben. Wir zählen Besuche und Ereignisse, etwa den Dateityp und die Anzahl der geschwärzten Stellen, aber nie den Inhalt.";

export const TOOL_PAGES_DE = {
  "de/pdf-schwaerzen": {
    headline: ["PDF kostenlos schwärzen,", "ohne es hochzuladen"],
    subhead:
      "Namen, E-Mail-Adressen, Telefonnummern, Anschriften und Kennnummern werden in Ihrem Browser erkannt und geschwärzt. Der Text darunter wird entfernt, niemand kann ihn wieder herauskopieren.",
    dropLabel: "PDF hierher ziehen oder klicken, um es auszuwählen",
    sample: {
      title: "Mietvertrag",
      text: "Mieterin: {{Katrin Schröder}}\nE-Mail: {{katrin.schroeder@example.com}}\nTelefon: {{0151 23456789}}\nKaltmiete: 850 € im Monat, fällig am 3. Werktag",
      caption: "Persönliche Angaben verschwinden. Die Bedingungen, um die es geht, bleiben lesbar.",
    },
    benefitsTitle: "Ein schwarzer Balken reicht nicht",
    benefits: [
      {
        title: "Der Text ist wirklich weg",
        body: "Wer nur ein Rechteck über den Text zeichnet, lässt die Wörter in der Datei. Sie lassen sich einfach herauskopieren. Hier wird jede Seite als Bild neu erstellt, der ursprüngliche Text kommt nicht mit.",
      },
      {
        title: "Sie entscheiden",
        body: "Jeder Fund ist markiert. Klicken Sie ihn an, damit er sichtbar bleibt, markieren Sie übersehenen Text oder ziehen Sie ein Feld über eine Unterschrift oder ein Gesicht.",
      },
      {
        title: "Auch für Scans",
        body: "Seiten ohne markierbaren Text werden auf Ihrem Gerät gelesen, auf Deutsch, Englisch, Französisch, Spanisch und Hebräisch.",
      },
    ],
    steps: [
      { title: "PDF auswählen", body: "Bis 25 MB. Die Datei wird in diesem Browser-Tab geöffnet und verlässt ihn nicht." },
      { title: "Festlegen, was weg soll", body: "Die üblichen persönlichen Angaben sind schon ausgewählt. Eigene Wörter wie Kunden oder Projektnamen können Sie ergänzen." },
      { title: "Prüfen und herunterladen", body: "Gehen Sie die Seiten durch, ergänzen Sie, was fehlt, und speichern Sie die geschwärzte Kopie." },
    ],
    faq: [
      {
        q: "Ist das wirklich kostenlos und ohne Anmeldung?",
        a: "Ja. Es gibt kein Konto, keine Testphase und keine Bezahlung. Der Quellcode ist offen, Sie können das Werkzeug also auch selbst betreiben.",
      },
      { q: "Wird mein PDF irgendwohin hochgeladen?", a: HOW_TO_VERIFY },
      {
        q: "Kann jemand die Schwärzung rückgängig machen?",
        a: "Nicht mit der Datei, die Sie herunterladen. Die schwarzen Felder sind Teil des Seitenbildes. Der ursprüngliche Text, Formularfelder und Dokumenteigenschaften werden nicht übernommen. Bewahren Sie das Original gut auf, denn auch Sie können die Schwärzung nicht zurücknehmen.",
      },
      {
        q: "Kann ich ein PDF ohne Adobe Acrobat schwärzen?",
        a: "Ja. Alles läuft in einem normalen Browser wie Chrome, Edge, Firefox oder Safari, unter Windows, macOS, Linux oder auf dem Smartphone. Sie müssen nichts installieren.",
      },
      {
        q: "Was wird automatisch erkannt?",
        a: "Namen, Anschriften, E-Mail-Adressen, Telefonnummern, Datums- und Altersangaben, Karten- und Kontonummern, IBANs, dazu Steuer-, Sozialversicherungs-, Kunden- und Ausweisnummern, wenn sie im Dokument so bezeichnet sind. Jede Kategorie lässt sich ausschalten.",
      },
      {
        q: "Wird wirklich alles gefunden?",
        a: "Das schafft kein Werkzeug. Seltene Namen, Handschrift und unscharfe Scans werden am ehesten übersehen. Deshalb sehen Sie jede Seite vor dem Herunterladen und können alles Weitere von Hand schwärzen.",
      },
      {
        q: "Kann ich im geschwärzten PDF noch Text markieren?",
        a: "Nein. Die Seiten werden zu Bildern, und genau das macht die Schwärzung sicher. Wenn Sie bearbeitbaren Text brauchen, schwärzen Sie stattdessen die Word- oder Textfassung des Dokuments.",
      },
      {
        q: "Darf ich das geschwärzte PDF bei ChatGPT hochladen?",
        a: "Technisch ist das kein Problem. Ob Sie das Dokument weitergeben dürfen, hängt von seinem Inhalt und bei der Arbeit von den Regeln Ihres Arbeitgebers ab. Auch ohne Namen kann ein Text verraten, um wen es geht. Lesen Sie ihn vorher noch einmal mit diesem Blick.",
      },
    ],
    tagline: "Geben Sie das Dokument weiter. Die Menschen darin behalten Sie für sich.",
    closing: "Kostenlos, ohne Konto, und die Datei bleibt auf Ihrem Gerät.",
    related: [{ to: "/de/kontoauszug-schwaerzen", label: "Kontoauszug schwärzen: was weg darf und was sichtbar bleiben muss" }],
  },
  "de/kontoauszug-schwaerzen": {
    headline: ["Kontoauszug schwärzen,", "ohne ihn hochzuladen"],
    subhead:
      "Für Vermieter, Jobcenter oder ChatGPT: Schwärzen Sie, was niemanden etwas angeht, und lassen Sie stehen, was verlangt wird. Alles läuft in Ihrem Browser.",
    dropLabel: "Kontoauszug hierher ziehen oder klicken, um ihn auszuwählen",
    keep: ["date"],
    sample: {
      title: "Kontoauszug, Girokonto",
      text: "{{Sabine Hoffmann}}\n{{Lindenstraße 14, 10969 Berlin}}\nIBAN {{DE89 3704 0044 0532 0130 00}}\n03.11.2026  Gehalt Nordwind GmbH  +2.480,00\n04.11.2026  Miete an {{Jürgen Krämer}}  -790,00\nKontostand  1.312,45",
      caption: "Das ist die Voreinstellung, passend für ChatGPT. Für Vermieter und Ämter muss mehr sichtbar bleiben.",
    },
    benefitsTitle: "Ein Kontoauszug verrät mehr, als gefragt war",
    benefits: [
      {
        title: "Kontodaten verschwinden",
        body: "IBAN, Konto- und Kartennummern werden erkannt und geschwärzt, ebenso Namen und Anschriften.",
      },
      {
        title: "Die Zahlen bleiben",
        body: "Datum, Beträge und Kontostand bleiben lesbar. So erfüllt der Auszug weiterhin seinen Zweck.",
      },
      {
        title: "Privates bleibt privat",
        body: "Apotheke, Partei, Gewerkschaft: Eine einzige Zeile kann viel verraten. Ziehen Sie ein Feld über alles, was niemand sehen soll.",
      },
    ],
    readers: {
      title: "Was Sie schwärzen dürfen, hängt vom Empfänger ab",
      intro: "Die Regeln für Jobcenter und Vermieter stammen von den Datenschutzbehörden. Die Quellen stehen darunter.",
      items: [
        {
          who: "Jobcenter (Grundsicherungsgeld, früher Bürgergeld)",
          keep: "Alle Einnahmen, alle Beträge, Kontostände und die übrigen Ausgaben, zum Beispiel Miete und Strom. Auch Ihr Name sollte lesbar bleiben.",
          hide: "Den Empfänger einer Zahlung, wenn er besonders geschützte Daten verrät: Gewerkschaft, Partei, Religionsgemeinschaft oder Gesundheit. Der Betrag bleibt stehen.",
        },
        {
          who: "Vermieter oder Makler",
          keep: "Ihren Namen und den Eingang Ihres Gehalts. Einen Nachweis brauchen Sie erst kurz vor der Unterschrift, wenn die Wahl auf Sie gefallen ist.",
          hide: "Alles, was für den Nachweis nicht erforderlich ist, etwa Einkäufe, andere Zahlungen und deren Empfänger.",
        },
        {
          who: "Wohngeldstelle, Finanzamt oder Bank",
          keep: "Fragen Sie vor dem Schwärzen nach, was gebraucht wird. Manche Stellen nehmen nur vollständige Auszüge an.",
          hide: "Nur, was man Ihnen dort bestätigt.",
        },
        {
          who: "ChatGPT, Claude oder eine andere KI",
          keep: "Datum, Beträge und Namen von Geschäften. Mehr braucht sie nicht, um Ausgaben zu sortieren.",
          hide: "Ihren Namen, Ihre Anschrift, die IBAN und die Namen von Privatpersonen.",
        },
      ],
      sources: [
        {
          label: "Datenschutz Niedersachsen: FAQ Grundsicherung für Arbeitsuchende (Juli 2026)",
          url: "https://www.lfd.niedersachsen.de/download/151293",
        },
        {
          label: "Datenschutz Baden-Württemberg: FAQ Sozialleistungen (2019)",
          url: "https://www.baden-wuerttemberg.datenschutz.de/wp-content/uploads/2019/01/FAQ-Sozialleistungen.pdf",
        },
        {
          label: "Datenschutzkonferenz: Selbstauskünfte bei Mietinteressenten (Januar 2026)",
          url: "https://datenschutzarchiv.org/fileadmin/Dokumente/2026/LL_DSK_20260312_Orientierungshilfe_Selbstausk%C3%BCnfte_bei_Mietinteressent_de.pdf",
        },
      ],
      note: "Allgemeine Informationen, keine Rechtsberatung. Stand: Dezember 2026.",
    },
    steps: [
      { title: "Kontoauszug auswählen", body: "Als PDF, Foto oder CSV-Datei bis 25 MB. Er wird in diesem Browser-Tab geöffnet und verlässt ihn nicht." },
      { title: "Festlegen, was weg soll", body: "Namen, Anschriften und Kontonummern sind ausgewählt. Für das Jobcenter schalten Sie die Kategorien aus und tragen nur die Empfänger ein, die Sie schwärzen dürfen." },
      { title: "Prüfen und herunterladen", body: "Sehen Sie jede Seite an, ziehen Sie ein Feld über alles, was noch fehlt, und speichern Sie die Kopie." },
    ],
    faq: [
      {
        q: "Was darf ich auf Kontoauszügen für das Jobcenter schwärzen?",
        a: "Bei Ausgaben den Empfänger, wenn er besonders geschützte Daten verrät. Dazu gehören Beiträge und Spenden an Gewerkschaften, Parteien und Religionsgemeinschaften sowie Angaben zur Gesundheit. Der Betrag muss lesbar bleiben. Einnahmen dürfen Sie nicht schwärzen. Einzelne Jobcenter lassen mehr zu, fragen Sie im Zweifel nach.",
      },
      {
        q: "Wie schwärze ich hier nur einzelne Empfänger?",
        a: "Schalten Sie alle Kategorien aus und tragen Sie unter „Diese Wörter immer schwärzen“ die Empfänger ein, zum Beispiel den Namen Ihrer Gewerkschaft. Alles andere bleibt sichtbar. In einem PDF oder Foto können Sie danach zusätzlich Felder über einzelne Stellen ziehen.",
      },
      {
        q: "Muss das Jobcenter mich auf das Schwärzen hinweisen?",
        a: "Ja. Nach Auffassung der Datenschutzbehörden muss es schon bei der Anforderung der Kontoauszüge auf diese Möglichkeit hinweisen.",
      },
      {
        q: "Für welchen Zeitraum darf das Jobcenter Kontoauszüge verlangen?",
        a: "In der Regel für die letzten drei Monate, beim ersten Antrag und bei jedem Folgeantrag. In begründeten Einzelfällen, etwa bei Selbstständigen, kann es auch ein längerer Zeitraum sein.",
      },
      {
        q: "Was passiert, wenn ich zu viel schwärze?",
        a: "Das Jobcenter kann davon ausgehen, dass Sie nicht ausreichend mitwirken, und die Leistung nach einem schriftlichen Hinweis und einer Frist ganz oder teilweise versagen. Bei auffällig hohen oder häufigen Zahlungen darf es im Einzelfall auch nach einem geschwärzten Empfänger fragen.",
      },
      {
        q: "Was darf ich für den Vermieter schwärzen?",
        a: "Alles, was für den Nachweis Ihres Einkommens nicht erforderlich ist. Die Datenschutzkonferenz nennt den Kontoauszug als einen möglichen Nachweis, neben Gehaltsabrechnung und Steuerbescheid, jeweils mit geschwärzten übrigen Angaben. Verlangt werden darf er erst kurz vor Vertragsschluss.",
      },
      { q: "Wird mein Kontoauszug hochgeladen?", a: HOW_TO_VERIFY },
      {
        q: "Kann ich einen Kontoauszug bei ChatGPT hochladen?",
        a: "Besser nicht im Original. Er verbindet Ihren Namen, Ihre Anschrift und Ihre IBAN mit allem, was Sie kaufen. Schwärzen Sie diese Angaben zuerst. Für Fragen zu Ihren Ausgaben genügen Datum, Betrag und Geschäft. Eine CSV-Datei Ihrer Bank eignet sich besser als ein PDF, weil die Zahlen als Text erhalten bleiben.",
      },
      {
        q: "Lässt sich die Schwärzung rückgängig machen?",
        a: "Nicht mit der Datei, die Sie herunterladen. In PDFs und Fotos sind die schwarzen Felder Teil des Bildes, der ursprüngliche Text wird nicht übernommen. In CSV-Dateien werden die Werte ersetzt.",
      },
    ],
    tagline: "Gefragt war Ihr Einkommen. Nicht, wo Sie zu Mittag essen.",
    closing: "Kostenlos, ohne Konto, und der Kontoauszug bleibt auf Ihrem Gerät.",
    related: [{ to: "/de/pdf-schwaerzen", label: "Ein anderes Dokument? Jedes PDF schwärzen" }],
  },
} satisfies Record<string, ToolPageContent>;
