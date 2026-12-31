// SPDX-FileCopyrightText: 2026 Shivam Dutt (@shivam-developer-star)
// SPDX-License-Identifier: MIT
'use strict';

// Keep only a one-time reference to the clicked tab in session storage.
async function capture(tab) {
  const id = crypto.randomUUID();
  let url = '';
  try {
    const page = new URL(tab.url);
    if (['http:', 'https:'].includes(page.protocol)) url = page.origin + page.pathname;
  } catch {}
  const task = { target: tab.id, title: tab.title, url, ready: /^(https?|file):/.test(tab.url || '') };
  await chrome.storage.session.set({ [id]: task });
  try {
    await chrome.tabs.create({ active: false, url: chrome.runtime.getURL('shot.html#' + id) });
  } catch (error) {
    await chrome.storage.session.remove(id);
    throw error;
  }
}
chrome.action.onClicked.addListener(capture);
