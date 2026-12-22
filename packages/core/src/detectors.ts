import type { PIICategory, PIIMatch } from "./types";
import {
  findEmails,
  findPhones,
  findCreditCards,
  findAccountNumbers,
  findSSNs,
  findDates,
  findAges,
} from "./patterns";
import {
  findIpAddresses,
  findIbans,
  findMacAddresses,
  findUrls,
  findSecrets,
  findNationalIds,
  findRoutingNumbers,
  findPassports,
  findDriversLicences,
  findPostalCodes,
} from "./identifiers";
import { findPeople, findPlaces } from "./nlp";

/** Pure, DOM-free detectors. They must be safe to run inside a Web Worker. */
export const DETECTORS: Record<PIICategory, (text: string) => PIIMatch[]> = {
  manual: () => [],
  email: findEmails,
  url: findUrls,
  secret: findSecrets,
  iban: findIbans,
  ssn: findSSNs,
  creditCard: findCreditCards,
  date: findDates,
  phone: findPhones,
  nationalId: findNationalIds,
  routingNumber: findRoutingNumbers,
  macAddress: findMacAddresses,
  ipAddress: findIpAddresses,
  passport: findPassports,
  driversLicence: findDriversLicences,
  postalCode: findPostalCodes,
  accountNumber: findAccountNumbers,
  age: findAges,
  person: findPeople,
  place: findPlaces,
};
