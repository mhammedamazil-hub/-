import { formatDate, formatDateTime, formatRelative, safeText } from './utils.js';

const ICONS = {
  dashboard: '<path d="M4 13h7V4H4v9Zm9 7h7v-9h-7v9Zm-9 0h7v-5H4v5Zm9-11h7V4h-7v5Z"/>',
  teams: '<path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3Zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3Zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5C15 14.17 10.33 13 8 13Zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.96 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5Z"/>',
  students: '<path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5S7 4.24 7 7s2.24 5 5 5Zm0 2c-3.33 0-10 1.67-10 5v3h20v-3c0-3.33-6.67-5-10-5Z"/>',
  reciters: '<path d="M4 6.99C4 5.34 5.34 4 6.99 4H21v16.99C21 19.34 19.66 18 18.01 18H6.99A2.99 2.99 0 0 1 4 15.01V6.99Zm3 .01v8.01c0 .55.44.99.99.99H19V7H7Z"/>',
  attendance: '<path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 21a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5c0-1.1-.9-2-2-2Zm0 18H5V10h14v11Zm-7-3 5-5-1.41-1.41L12 15.17l-1.59-1.59L9 15l3 3Z"/>',
  memorization: '<path d="M12 3 1 9l11 6 9-4.91V17h2V9L12 3Zm0 13L3.74 11.5 12 7l8.26 4.5L12 16Zm-7 1v3l7 4 7-4v-3l-7 4-7-4Z"/>',
  revision: '<path d="M12 6V3L8 7l4 4V8c2.76 0 5 2.24 5 5 0 1.01-.3 1.95-.82 2.74l1.46 1.46A6.94 6.94 0 0 0 19 13c0-3.87-3.13-7-7-7Zm-5.64.86L4.9 8.32A6.95 6.95 0 0 0 5 19h7v3l4-4-4-4v3H5a5 5 0 0 1 0-10c.53 0 1.04.08 1.52.24l-.16-.38Z"/>',
  leaderboard: '<path d="M16 11V3h5v8h-5ZM9.5 21 14 17h9l-4.5 4h-9ZM3 13h5V3H3v10Zm0 8h5v-6H3v6Zm8 0h5V9h-5v12Z"/>',
  notes: '<path d="M14 2H6a2 2 0 0 0-2 2v16l4-4h10a2 2 0 0 0 2-2V8l-6-6Zm1 7V3.5L19.5 9H15Z"/>',
  complaints: '<path d="M1 21h22L12 2 1 21Zm12-3h-2v-2h2v2Zm0-4h-2v-4h2v4Z"/>',
  achievements: '<path d="m12 17.27 6.18 3.73-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27Z"/>',
  reports: '<path d="M3 3h18v18H3V3Zm4 12h2V9H7v6Zm4 0h2V6h-2v9Zm4 0h2v-3h-2v3Z"/>',
  settings: '<path d="m19.14 12.94.04-.94-.04-.94 2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.03 7.03 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54c-.58.24-1.13.56-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.67 8.84a.5.5 0 0 0 .12.64l2.03 1.58-.04.94.04.94-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .6.22l2.39-.96c.5.38 1.05.7 1.63.94l.36 2.54a.5.5 0 0 0 .5.42h3.84a.5.5 0 0 0 .5-.42l.36-2.54c.58-.24 1.13-.56 1.63-.94l2.39.96a.5.5 0 0 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5A3.5 3.5 0 1 1 12 8a3.5 3.5 0 0 1 0 7.5Z"/>',
  profile: '<path d="M12 12c2.7 0 4.88-2.24 4.88-5S14.7 2 12 2 7.12 4.24 7.12 7s2.19 5 4.88 5Zm0 2.44c-3.24 0-9.76 1.63-9.76 4.88V22h19.52v-2.68c0-3.25-6.52-4.88-9.76-4.88Z"/>',
  search: '<path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16a6.47 6.47 0 0 0 4.23-1.57l.27.28v.79L20 21.5 21.5 20 15.5 14Zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14Z"/>',
  moon: '<path d="M12.74 2a9.99 9.99 0 1 0 9.26 13.68A8 8 0 1 1 12.74 2Z"/>',
  sun: '<path d="M6.76 4.84 5.35 3.43 3.93 4.84l1.41 1.41 1.42-1.41Zm10.49 0 1.41-1.41 1.41 1.41-1.41 1.41-1.41-1.41ZM12 5a1 1 0 0 0 1-1V1h-2v3a1 1 0 0 0 1 1Zm0 14a1 1 0 0 0-1 1v3h2v-3a1 1 0 0 0-1-1Zm7-7a1 1 0 0 0 1 1h3v-2h-3a1 1 0 0 0-1 1ZM1 12a1 1 0 0 0 1 1h3v-2H2a1 1 0 0 0-1 1Zm11 5a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z"/>',
  chevron: '<path d="m9.29 6.71 4.59 4.59-4.59 4.59L10.7 17.3l6-6-6-6-1.41 1.41Z"/>',
  plus: '<path d="M19 11h-6V5h-2v6H5v2h6v6h2v-6h6z"/>',
  edit: '<path d="M3 17.25V21h3.75l11-11-3.75-3.75-11 11Zm14.71-9.04a1.003 1.003 0 0 0 0-1.42l-2.5-2.5a1.003 1.003 0 0 0-1.42 0l-1.96 1.96 3.75 3.75 2.13-1.79Z"/>',
  delete: '<path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12ZM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4Z"/>',
  logout: '<path d="M16 13v-2H7V8l-5 4 5 4v-3h9Zm3-10H9a2 2 0 0 0-2 2v4h2V5h10v14H9v-4H7v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Z"/>',
  lock: '<path d="M17 8h-1V6a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2Zm-6 8.73V18h2v-1.27a2 2 0 1 0-2 0ZM14 8h-4V6a2 2 0 1 1 4 0v2Z"/>',
  upload: '<path d="M5 20h14v-2H5m14-9h-4V3H9v6H5l7 7 7-7Z"/>',
  download: '<path d="M5 20h14v-2H5m7-14v8.17l3.59-3.58L17 10l-5 5-5-5 1.41-1.41L11 12.17V4h1Z"/>',
  close: '<path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>',
  info: '<path d="M11 17h2v-6h-2v6Zm1-8.75A1.25 1.25 0 1 0 12 5.75a1.25 1.25 0 0 0 0 2.5ZM12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Z"/>',
};

export function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ICONS.info}</svg>`;
}

export function chip(label, tone = 'default') {
  return `<span class="chip chip-${tone}">${safeText(label)}</span>`;
}

export function avatar({ image = '', alt = '', initials = 'SI', size = 'md', accent = false } = {}) {
  if (image) {
    return `<span class="avatar avatar-${size}${accent ? ' avatar-accent' : ''}"><img src="${image}" alt="${safeText(alt)}"></span>`;
  }
  return `<span class="avatar avatar-${size}${accent ? ' avatar-accent' : ''}" aria-hidden="true"><strong>${safeText(initials)}</strong></span>`;
}

export function sectionHeading({ title, description = '', actions = '' }) {
  return `
    <header class="section-heading">
      <div>
        <h1>${safeText(title)}</h1>
        ${description ? `<p>${safeText(description)}</p>` : ''}
      </div>
      <div class="section-actions">${actions}</div>
    </header>
  `;
}

export function metricCard({ label, value, sublabel = '', iconName = 'info', accent = false }) {
  return `
    <article class="metric-card${accent ? ' metric-card-accent' : ''}">
      <div class="metric-icon">${icon(iconName)}</div>
      <div>
        <span class="eyebrow">${safeText(label)}</span>
        <strong class="metric-value" data-count="${Number(value) || 0}">${safeText(String(value))}</strong>
        ${sublabel ? `<p class="metric-sub">${safeText(sublabel)}</p>` : ''}
      </div>
    </article>
  `;
}

export function statStrip(items = []) {
  return `<div class="stat-strip">${items
    .map(
      (item) => `
        <div class="stat-pill">
          <span>${safeText(item.label)}</span>
          <strong>${safeText(String(item.value))}</strong>
        </div>`,
    )
    .join('')}</div>`;
}

export function panel({ title = '', subtitle = '', actions = '', body = '', className = '' }) {
  return `
    <section class="panel ${className}">
      ${title || actions ? `<div class="panel-head"><div><h2>${safeText(title)}</h2>${subtitle ? `<p>${safeText(subtitle)}</p>` : ''}</div><div class="panel-head-actions">${actions}</div></div>` : ''}
      <div class="panel-body">${body}</div>
    </section>
  `;
}

export function emptyState({ title, description, action = '' }) {
  return `
    <div class="empty-state">
      <div class="empty-ornament">${icon('memorization')}</div>
      <h3>${safeText(title)}</h3>
      <p>${safeText(description)}</p>
      ${action ? `<div class="empty-action">${action}</div>` : ''}
    </div>
  `;
}

export function progressBar(value = 0, label = '', tone = 'accent') {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  return `
    <div class="progress-wrap">
      <div class="progress-meta"><span>${safeText(label)}</span><strong>${safeValue}%</strong></div>
      <div class="progress-bar progress-${tone}"><span style="width:${safeValue}%"></span></div>
    </div>
  `;
}

export function sparkline(values = []) {
  const width = 120;
  const height = 36;
  if (!values.length) return `<div class="sparkline-placeholder">No trend yet</div>`;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const points = values.map((value, index) => {
    const x = (index / Math.max(values.length - 1, 1)) * width;
    const y = height - ((value - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');
  return `
    <svg class="sparkline" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
      <polyline points="${points}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></polyline>
    </svg>
  `;
}

export function listItem({ title, subtitle = '', meta = '', action = '', tone = 'default' }) {
  return `
    <div class="list-item list-item-${tone}">
      <div>
        <strong>${safeText(title)}</strong>
        ${subtitle ? `<p>${safeText(subtitle)}</p>` : ''}
      </div>
      <div class="list-item-meta">
        ${meta ? `<small>${safeText(meta)}</small>` : ''}
        ${action}
      </div>
    </div>
  `;
}

export function timeline(items = []) {
  if (!items.length) {
    return `<div class="timeline-empty">No timeline activity yet.</div>`;
  }
  return `
    <div class="timeline">
      ${items
        .map(
          (item) => `
          <article class="timeline-item tone-${safeText(item.tone || 'default')}">
            <div class="timeline-bullet"></div>
            <div class="timeline-content">
              <small>${safeText(item.type)} · ${safeText(formatRelative(item.createdAt))}</small>
              <strong>${safeText(item.title)}</strong>
              <p>${safeText(item.detail)}</p>
            </div>
          </article>`,
        )
        .join('')}
    </div>
  `;
}

export function table(columns = [], rows = []) {
  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>${columns.map((column) => `<th>${safeText(column)}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${rows.length ? rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${columns.length}"><div class="table-empty">No records available.</div></td></tr>`}
        </tbody>
      </table>
    </div>
  `;
}

export function entityMetaGrid(items = []) {
  return `<div class="meta-grid">${items
    .map(
      (item) => `
        <div class="meta-card">
          <span>${safeText(item.label)}</span>
          <strong>${safeText(String(item.value || '—'))}</strong>
        </div>`,
    )
    .join('')}</div>`;
}

export function notificationCard(item, type = 'note') {
  const tone = type === 'complaint' ? 'warning' : type === 'achievement' ? 'success' : 'default';
  return `
    <article class="notice-card tone-${tone}">
      <div class="notice-meta">
        ${chip(type === 'note' ? item.scope : item.status || type, tone)}
        <small>${safeText(formatDateTime(item.createdAt))}</small>
      </div>
      <h3>${safeText(item.title)}</h3>
      <p>${safeText(item.content || item.description || '—')}</p>
    </article>
  `;
}

export function heroCard({ eyebrow = '', title = '', description = '', actions = '', right = '' }) {
  return `
    <section class="hero-card">
      <div class="hero-copy">
        ${eyebrow ? `<span class="eyebrow">${safeText(eyebrow)}</span>` : ''}
        <h1>${safeText(title)}</h1>
        <p>${safeText(description)}</p>
        <div class="hero-actions">${actions}</div>
      </div>
      <div class="hero-side">${right}</div>
    </section>
  `;
}

export function recordPill(label, value) {
  return `<div class="record-pill"><span>${safeText(label)}</span><strong>${safeText(String(value))}</strong></div>`;
}

export function compactDate(value) {
  return formatDate(value, { day: '2-digit', month: 'short' });
}

export function activityFeedItem(item) {
  return `
    <article class="activity-item tone-${safeText(item.tone || 'default')}">
      <div class="activity-dot"></div>
      <div>
        <strong>${safeText(item.title)}</strong>
        <p>${safeText(item.detail || '')}</p>
        <small>${safeText(formatRelative(item.createdAt))}</small>
      </div>
    </article>
  `;
}

export function modalFrame({ title, subtitle = '', body, actions = '', size = 'lg' }) {
  return `
    <div class="modal-backdrop" data-close-modal></div>
    <div class="modal-card modal-${size}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head">
        <div>
          <h2 id="modal-title">${safeText(title)}</h2>
          ${subtitle ? `<p>${safeText(subtitle)}</p>` : ''}
        </div>
        <button class="icon-button" type="button" data-close-modal aria-label="Close">${icon('close')}</button>
      </div>
      <div class="modal-body">${body}</div>
      ${actions ? `<div class="modal-actions">${actions}</div>` : ''}
    </div>
  `;
}

export function actionButton({ label, action, iconName = '', tone = 'primary', attrs = '' }) {
  return `<button class="button button-${tone}" type="button" data-action="${safeText(action)}" ${attrs}>${iconName ? icon(iconName) : ''}<span>${safeText(label)}</span></button>`;
}

export function detailLabel(label, value) {
  return `<div class="detail-row"><span>${safeText(label)}</span><strong>${safeText(value || '—')}</strong></div>`;
}

export function keyValueList(items = []) {
  return `<div class="key-value-list">${items.map((item) => detailLabel(item.label, item.value)).join('')}</div>`;
}
