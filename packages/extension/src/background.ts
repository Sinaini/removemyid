/// <reference types="chrome" />

// chrome.storage.session is only readable by extension pages by default.
// Content scripts need it to keep one vault per site across page loads, so
// open it to them. It stays in memory and is never synced or written to disk.
const allowContentScripts = () =>
  chrome.storage.session.setAccessLevel({ accessLevel: "TRUSTED_AND_UNTRUSTED_CONTEXTS" });

chrome.runtime.onInstalled.addListener(allowContentScripts);
chrome.runtime.onStartup.addListener(allowContentScripts);
allowContentScripts();
