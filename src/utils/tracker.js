// src/utils/tracker.js
import { API_URL } from '../config/env';
import { getAccessToken } from './token';

const API = `${API_URL}/tracking/events`;
let queue = [];

function getVisitorId() {
  let id = localStorage.getItem('visitorId');
  if (!id) { id = crypto.randomUUID(); localStorage.setItem('visitorId', id); }
  return id;
}

export function track(type, { productId = null, query = null, resultCount = null, source = null } = {}) {
  queue.push({ type, visitorId: getVisitorId(), productId, query, resultCount, source });
  if (queue.length >= 10) flush();
}

export function flush() {
  if (!queue.length) return;
  const batch = queue.splice(0, 20);
  const token = getAccessToken();
  fetch(API, {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(batch),
  }).catch(() => {});
}

setInterval(flush, 5000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flush();
});