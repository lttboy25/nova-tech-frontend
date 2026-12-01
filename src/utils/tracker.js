// src/utils/tracker.js
import axiosClient from '../service/axiosClient';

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
  axiosClient.post('/tracking/events', batch).catch(() => {});
}

setInterval(flush, 2000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flush();
});