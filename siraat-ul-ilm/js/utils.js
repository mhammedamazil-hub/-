export const SECTION_TITLES = {
  dashboard: 'Dashboard',
  teams: 'Teams',
  students: 'Students',
  reciters: 'Reciters',
  attendance: 'Attendance',
  memorization: 'Memorization',
  revision: 'Revision',
  leaderboard: 'Leaderboard',
  reviews: 'Reviews',
  notes: 'Notes',
  complaints: 'Complaints',
  achievements: 'Achievements',
  reports: 'Reports',
  settings: 'Settings',
  profile: 'Profile',
};

export function uid(prefix = 'id') {
  const random = crypto.getRandomValues(new Uint32Array(2));
  return `${prefix}_${Date.now().toString(36)}_${random[0].toString(36)}${random[1].toString(36)}`;
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function nowIso() {
  return new Date().toISOString();
}

export function formatDate(value, options = {}) {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelative(value) {
  if (!value) return 'just now';
  const target = typeof value === 'string' ? new Date(value).getTime() : value.getTime();
  const diff = target - Date.now();
  const abs = Math.abs(diff);
  const map = [
    { limit: 60_000, unit: 'second', ms: 1_000 },
    { limit: 3_600_000, unit: 'minute', ms: 60_000 },
    { limit: 86_400_000, unit: 'hour', ms: 3_600_000 },
    { limit: 604_800_000, unit: 'day', ms: 86_400_000 },
    { limit: 2_629_800_000, unit: 'week', ms: 604_800_000 },
    { limit: 31_557_600_000, unit: 'month', ms: 2_629_800_000 },
    { limit: Infinity, unit: 'year', ms: 31_557_600_000 },
  ];
  const item = map.find((entry) => abs < entry.limit) || map[map.length - 1];
  const valueCount = Math.round(diff / item.ms);
  return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(valueCount, item.unit);
}

export function debounce(fn, wait = 250) {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), wait);
  };
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function sum(numbers = []) {
  return numbers.reduce((total, value) => total + (Number(value) || 0), 0);
}

export function average(numbers = []) {
  const valid = numbers.filter((value) => Number.isFinite(Number(value)));
  if (!valid.length) return 0;
  return sum(valid) / valid.length;
}

export function percent(part, whole) {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
}

export function safeText(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('') || 'SI';
}

export function slugify(value = '') {
  return String(value).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export async function fileToDataUrl(file) {
  if (!file) return '';
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function readJsonFile(file) {
  const text = await file.text();
  return JSON.parse(text);
}

export function downloadFile(filename, content, type = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function sha256(value) {
  const data = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function byNewest(items = []) {
  return [...items].sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0));
}

export function byName(items = [], key = 'name') {
  return [...items].sort((a, b) => String(a[key] || '').localeCompare(String(b[key] || ''), 'en', { sensitivity: 'base' }));
}

export function partition(items = [], test) {
  return items.reduce(
    (groups, item) => {
      groups[test(item) ? 0 : 1].push(item);
      return groups;
    },
    [[], []],
  );
}

export function setDeep(object, path, value) {
  const parts = path.split('.');
  let current = object;
  while (parts.length > 1) {
    const key = parts.shift();
    if (!(key in current)) current[key] = {};
    current = current[key];
  }
  current[parts[0]] = value;
  return object;
}

export function getCssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function range(length, mapper = (index) => index) {
  return Array.from({ length }, (_, index) => mapper(index));
}
