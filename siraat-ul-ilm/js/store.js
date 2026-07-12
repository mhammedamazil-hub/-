import {
  bulkPut,
  clearAllStores,
  getAll,
  getById,
  getEverything,
  getStoreNames,
  put,
  remove,
} from './db.js';
import { createSampleDataset } from './sample-data.js';
import { nowIso, sha256, today, uid } from './utils.js';

const DEFAULT_SETTINGS = {
  id: 'app',
  institutionName: 'Siraat ul Ilm',
  subtitle: 'Premium Islamic Hifz & Team Management Platform',
  theme: 'dark',
  locale: 'en-IN',
  startOfWeek: 'monday',
  dashboardCompact: false,
  profile: {
    contactEmail: '',
    phone: '',
    address: 'Kondotty, Kerala',
    description:
      'A calm, focused, and beautifully organised Qur’an memorization environment for students, teachers, and administrators.',
    logo: '',
    heroImage: '',
  },
  reportDefaults: {
    rangeDays: 30,
  },
  createdAt: nowIso(),
  updatedAt: nowIso(),
};

export async function ensureDefaults() {
  const settings = await getById('settings', 'app');
  if (!settings) {
    await put('settings', DEFAULT_SETTINGS);
  }
}

export async function getAppData() {
  await ensureDefaults();
  return getEverything();
}

export async function saveSettings(patch) {
  const current = (await getById('settings', 'app')) || { ...DEFAULT_SETTINGS };
  const next = {
    ...current,
    ...patch,
    profile: {
      ...(current.profile || {}),
      ...(patch.profile || {}),
    },
    reportDefaults: {
      ...(current.reportDefaults || {}),
      ...(patch.reportDefaults || {}),
    },
    updatedAt: nowIso(),
  };
  await put('settings', next);
  return next;
}

export async function setTheme(theme) {
  return saveSettings({ theme });
}

export async function hasAdminAccount() {
  const admins = await getAll('admins');
  return admins.length > 0;
}

export async function createAdminAccount({ username, password, displayName }) {
  const normalizedUsername = String(username).trim().toLowerCase();
  const existing = await getAll('admins');
  if (existing.some((admin) => admin.username === normalizedUsername)) {
    throw new Error('An administrator with that username already exists.');
  }
  const salt = uid('salt');
  const passwordHash = await sha256(`${normalizedUsername}:${salt}:${password}`);
  const record = {
    id: uid('admin'),
    username: normalizedUsername,
    displayName: displayName?.trim() || 'Administrator',
    salt,
    passwordHash,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  await put('admins', record);
  await logActivity('Administrator created', `${record.displayName} can now access administrator mode.`, 'success');
  return record;
}

export async function authenticateAdmin({ username, password }) {
  const normalizedUsername = String(username).trim().toLowerCase();
  const admins = await getAll('admins');
  const admin = admins.find((item) => item.username === normalizedUsername);
  if (!admin) throw new Error('Administrator account not found.');
  const inputHash = await sha256(`${normalizedUsername}:${admin.salt}:${password}`);
  if (inputHash !== admin.passwordHash) throw new Error('Incorrect password.');
  return admin;
}

export async function updateAdminProfile(adminId, patch) {
  const admin = await getById('admins', adminId);
  if (!admin) throw new Error('Administrator not found.');
  const next = { ...admin, ...patch, updatedAt: nowIso() };
  await put('admins', next);
  await logActivity('Administrator profile updated', 'Profile information was refreshed.', 'success');
  return next;
}

export async function changeAdminPassword(adminId, currentPassword, newPassword) {
  const admin = await getById('admins', adminId);
  if (!admin) throw new Error('Administrator not found.');
  const currentHash = await sha256(`${admin.username}:${admin.salt}:${currentPassword}`);
  if (currentHash !== admin.passwordHash) throw new Error('Current password is incorrect.');
  const nextSalt = uid('salt');
  const passwordHash = await sha256(`${admin.username}:${nextSalt}:${newPassword}`);
  await put('admins', { ...admin, salt: nextSalt, passwordHash, updatedAt: nowIso() });
  await logActivity('Password changed', 'Administrator password was updated.', 'success');
}

export async function logActivity(title, detail, tone = 'info') {
  const record = {
    id: uid('activity'),
    title,
    detail,
    tone,
    createdAt: nowIso(),
  };
  await put('activity', record);
  return record;
}

export async function saveEntity(storeName, data, options = {}) {
  const timestamp = nowIso();
  const record = {
    id: data.id || uid(storeName.slice(0, -1) || 'item'),
    createdAt: data.createdAt || timestamp,
    updatedAt: timestamp,
    ...data,
  };
  await put(storeName, record);
  if (options.activityTitle) {
    await logActivity(options.activityTitle, options.activityDetail || `${record.name || record.fullName || record.title || 'Record'} was saved.`, 'success');
  }
  return record;
}

export async function deleteEntity(storeName, id) {
  if (!id) return;

  if (storeName === 'students') {
    await cascadeDelete('student', id);
  }

  if (storeName === 'teams') {
    const students = await getAll('students');
    await Promise.all(
      students
        .filter((student) => student.teamId === id)
        .map((student) => put('students', { ...student, teamId: '', updatedAt: nowIso() })),
    );
    await cascadeDelete('team', id);
  }

  if (storeName === 'reciters') {
    const [teams, students] = await Promise.all([getAll('teams'), getAll('students')]);
    await Promise.all([
      ...teams.filter((team) => team.reciterId === id).map((team) => put('teams', { ...team, reciterId: '', updatedAt: nowIso() })),
      ...students
        .filter((student) => student.reciterId === id)
        .map((student) => put('students', { ...student, reciterId: '', updatedAt: nowIso() })),
    ]);
  }

  await remove(storeName, id);
  await logActivity('Record deleted', `${storeName.slice(0, -1)} was removed.`, 'warning');
}

async function cascadeDelete(scope, entityId) {
  const scopedStores = ['reviews', 'feedback', 'notes', 'complaints', 'achievements'];
  const allScoped = await Promise.all(scopedStores.map((store) => getAll(store)));

  for (let index = 0; index < scopedStores.length; index += 1) {
    const store = scopedStores[index];
    const items = allScoped[index].filter((item) => item.scope === scope && item.entityId === entityId);
    for (const item of items) {
      await remove(store, item.id);
    }
  }

  if (scope === 'student') {
    const [attendance, progress, points] = await Promise.all([getAll('attendance'), getAll('progress'), getAll('points')]);
    for (const item of attendance.filter((entry) => entry.studentId === entityId)) await remove('attendance', item.id);
    for (const item of progress.filter((entry) => entry.studentId === entityId)) await remove('progress', item.id);
    for (const item of points.filter((entry) => entry.entityType === 'student' && entry.entityId === entityId)) await remove('points', item.id);
  }

  if (scope === 'team') {
    const [attendance, progress, points] = await Promise.all([getAll('attendance'), getAll('progress'), getAll('points')]);
    for (const item of attendance.filter((entry) => entry.teamId === entityId)) await remove('attendance', item.id);
    for (const item of progress.filter((entry) => entry.teamId === entityId)) await remove('progress', item.id);
    for (const item of points.filter((entry) => entry.entityType === 'team' && entry.entityId === entityId)) await remove('points', item.id);
  }
}

export async function saveAttendanceEntries(entries = []) {
  const existing = await getAll('attendance');
  const upserts = entries.map((entry) => {
    const found = existing.find((item) => item.date === entry.date && item.studentId === entry.studentId);
    return {
      id: found?.id || uid('attendance'),
      createdAt: found?.createdAt || nowIso(),
      updatedAt: nowIso(),
      ...found,
      ...entry,
    };
  });
  await bulkPut('attendance', upserts);
  await logActivity('Attendance recorded', `${entries.length} attendance entr${entries.length === 1 ? 'y' : 'ies'} saved.`, 'success');
  return upserts;
}

export async function saveProgressRecord(data) {
  const record = await saveEntity('progress', data, {
    activityTitle: 'Progress recorded',
    activityDetail: 'Daily memorization and revision progress was updated.',
  });

  if (data.attendanceStatus) {
    await saveAttendanceEntries([
      {
        date: data.date || today(),
        studentId: data.studentId,
        teamId: data.teamId,
        status: data.attendanceStatus,
        notes: data.notes || '',
      },
    ]);
  }

  return record;
}

export async function saveAnnouncement(data) {
  return saveEntity('announcements', data, {
    activityTitle: 'Announcement published',
    activityDetail: data.title || 'Announcement updated.',
  });
}

export async function savePointAdjustment(data) {
  return saveEntity('points', data, {
    activityTitle: 'Points adjusted',
    activityDetail: data.reason || 'Points were adjusted.',
  });
}

export async function exportDataset() {
  const data = await getAppData();
  return {
    app: 'Siraat ul Ilm',
    version: 1,
    exportedAt: nowIso(),
    data,
  };
}

export async function importDataset(payload, { preserveAdmins = false } = {}) {
  if (!payload?.data || typeof payload.data !== 'object') {
    throw new Error('Invalid backup file.');
  }

  const currentAdmins = preserveAdmins ? await getAll('admins') : [];
  await clearAllStores(preserveAdmins ? ['admins'] : []);

  const storeNames = getStoreNames();
  for (const storeName of storeNames) {
    if (storeName === 'admins' && preserveAdmins) continue;
    const records = Array.isArray(payload.data[storeName]) ? payload.data[storeName] : [];
    if (records.length) {
      await bulkPut(storeName, records);
    }
  }

  if (preserveAdmins && currentAdmins.length) {
    await bulkPut('admins', currentAdmins);
  }

  await ensureDefaults();
  await logActivity('Backup imported', 'Application data was imported successfully.', 'success');
}

export async function resetApplicationData({ preserveAdmins = true } = {}) {
  const admins = preserveAdmins ? await getAll('admins') : [];
  const settings = await getById('settings', 'app');
  await clearAllStores(preserveAdmins ? ['admins'] : []);
  if (preserveAdmins && admins.length) await bulkPut('admins', admins);
  await put('settings', settings || DEFAULT_SETTINGS);
  await logActivity('Workspace reset', 'All application data was cleared.', 'warning');
}

export async function loadSampleData() {
  const current = await getAppData();
  const admins = current.admins || [];
  const settings = current.settings?.find((item) => item.id === 'app') || DEFAULT_SETTINGS;

  await clearAllStores();
  await put('settings', { ...settings, updatedAt: nowIso() });
  if (admins.length) {
    await bulkPut('admins', admins);
  }
  const sample = createSampleDataset();
  for (const [storeName, records] of Object.entries(sample)) {
    if (records.length) await bulkPut(storeName, records);
  }
  await logActivity('Sample data loaded', 'A realistic sample madrasah dataset is ready to explore.', 'success');
}

export function getDefaultSettings() {
  return DEFAULT_SETTINGS;
}
