import { average, byName, byNewest, formatDate, formatDateTime, initials, percent, sum, today } from './utils.js';

function toMap(items = []) {
  return new Map(items.map((item) => [item.id, item]));
}

function recentItems(items = [], limit = 6) {
  return byNewest(items).slice(0, limit);
}

export function enrichData(data) {
  const settings = data.settings?.find((item) => item.id === 'app') || null;
  const admins = data.admins || [];
  const reciters = byName(data.reciters || [], 'fullName');
  const teams = byName(data.teams || [], 'name');
  const students = byName(data.students || [], 'fullName');
  const attendance = byNewest(data.attendance || []);
  const progress = byNewest(data.progress || []);
  const reviews = byNewest(data.reviews || []);
  const feedback = byNewest(data.feedback || []);
  const notes = byNewest(data.notes || []);
  const complaints = byNewest(data.complaints || []);
  const achievements = byNewest(data.achievements || []);
  const points = byNewest(data.points || []);
  const announcements = byNewest(data.announcements || []);
  const activity = byNewest(data.activity || []);

  const maps = {
    reciters: toMap(reciters),
    teams: toMap(teams),
    students: toMap(students),
  };

  const studentExtras = students.map((student) => {
    const team = maps.teams.get(student.teamId) || null;
    const reciter = maps.reciters.get(student.reciterId) || (team ? maps.reciters.get(team.reciterId) : null) || null;
    const attendanceEntries = attendance.filter((entry) => entry.studentId === student.id);
    const progressEntries = progress.filter((entry) => entry.studentId === student.id);
    const reviewItems = reviews.filter((entry) => entry.scope === 'student' && entry.entityId === student.id);
    const feedbackItems = feedback.filter((entry) => entry.scope === 'student' && entry.entityId === student.id);
    const noteItems = notes.filter((entry) => entry.scope === 'student' && entry.entityId === student.id);
    const complaintItems = complaints.filter((entry) => entry.scope === 'student' && entry.entityId === student.id);
    const achievementItems = achievements.filter((entry) => entry.scope === 'student' && entry.entityId === student.id);
    const pointItems = points.filter((entry) => entry.entityType === 'student' && entry.entityId === student.id);

    const attendanceRate = calculateAttendanceRate(attendanceEntries);
    const totalPoints =
      sum(progressEntries.map((entry) => Number(entry.points) || 0)) +
      sum(achievementItems.map((entry) => Number(entry.points) || 0)) +
      sum(pointItems.map((entry) => Number(entry.points) || 0));

    const avgFluency = average(progressEntries.map((entry) => Number(entry.fluency) || 0));
    const avgTajweed = average(progressEntries.map((entry) => Number(entry.tajweed) || 0));
    const mistakes = sum(progressEntries.map((entry) => Number(entry.mistakes) || 0));
    const latestProgress = progressEntries[0] || null;
    const needsAttention = attendanceRate < 75 || (complaintItems[0] && complaintItems[0].status !== 'resolved') || avgFluency < 3 || totalPoints < 0;

    return {
      ...student,
      team,
      reciter,
      attendanceEntries,
      progressEntries,
      reviewItems,
      feedbackItems,
      noteItems,
      complaintItems,
      achievementItems,
      pointItems,
      attendanceRate,
      totalPoints,
      avgFluency,
      avgTajweed,
      mistakes,
      latestProgress,
      needsAttention,
      initials: initials(student.fullName),
    };
  });

  const studentMap = toMap(studentExtras);

  const teamExtras = teams.map((team) => {
    const members = studentExtras.filter((student) => student.teamId === team.id);
    const reciter = maps.reciters.get(team.reciterId) || null;
    const attendanceEntries = attendance.filter((entry) => entry.teamId === team.id);
    const progressEntries = progress.filter((entry) => entry.teamId === team.id);
    const reviewItems = reviews.filter((entry) => entry.scope === 'team' && entry.entityId === team.id);
    const feedbackItems = feedback.filter((entry) => entry.scope === 'team' && entry.entityId === team.id);
    const noteItems = notes.filter((entry) => entry.scope === 'team' && entry.entityId === team.id);
    const complaintItems = complaints.filter((entry) => entry.scope === 'team' && entry.entityId === team.id);
    const achievementItems = achievements.filter((entry) => entry.scope === 'team' && entry.entityId === team.id);
    const pointItems = points.filter((entry) => entry.entityType === 'team' && entry.entityId === team.id);
    const attendanceRate = members.length ? Math.round(average(members.map((student) => student.attendanceRate))) : calculateAttendanceRate(attendanceEntries);
    const totalPoints =
      sum(members.map((student) => student.totalPoints)) +
      sum(achievementItems.map((entry) => Number(entry.points) || 0)) +
      sum(pointItems.map((entry) => Number(entry.points) || 0));
    const avgFluency = average(members.map((student) => student.avgFluency));
    const avgTajweed = average(members.map((student) => student.avgTajweed));
    const studentsNeedingAttention = members.filter((student) => student.needsAttention);

    return {
      ...team,
      members,
      reciter,
      attendanceEntries,
      progressEntries,
      reviewItems,
      feedbackItems,
      noteItems,
      complaintItems,
      achievementItems,
      pointItems,
      attendanceRate,
      totalPoints,
      avgFluency,
      avgTajweed,
      studentsNeedingAttention,
      initials: initials(team.name),
    };
  });

  const teamMap = toMap(teamExtras);

  const reciterExtras = reciters.map((reciter) => {
    const assignedTeams = teamExtras.filter((team) => team.reciterId === reciter.id);
    const assignedStudents = studentExtras.filter((student) => student.reciterId === reciter.id || student.team?.reciterId === reciter.id);
    return {
      ...reciter,
      assignedTeams,
      assignedStudents,
      initials: initials(reciter.fullName),
    };
  });

  const dashboard = getDashboard(data, { students: studentExtras, teams: teamExtras, reciters: reciterExtras, settings });

  return {
    settings,
    admins,
    reciters: reciterExtras,
    teams: teamExtras,
    students: studentExtras,
    attendance,
    progress,
    reviews,
    feedback,
    notes,
    complaints,
    achievements,
    points,
    announcements,
    activity,
    maps: {
      teams: teamMap,
      students: studentMap,
      reciters: toMap(reciterExtras),
    },
    dashboard,
  };
}

export function calculateAttendanceRate(entries = []) {
  if (!entries.length) return 0;
  const present = entries.filter((entry) => ['present', 'late'].includes(entry.status)).length;
  return percent(present, entries.length);
}

export function getDashboard(rawData, enriched) {
  const todayKey = today();
  const todayAttendance = (rawData.attendance || []).filter((entry) => entry.date === todayKey);
  const presentCount = todayAttendance.filter((entry) => ['present', 'late'].includes(entry.status)).length;
  const absentCount = todayAttendance.filter((entry) => entry.status === 'absent').length;

  const topTeams = [...enriched.teams].sort((a, b) => b.totalPoints - a.totalPoints).slice(0, 5);
  const topStudents = [...enriched.students].sort((a, b) => b.totalPoints - a.totalPoints).slice(0, 5);

  const assignedStudentIds = new Set(enriched.teams.flatMap((team) => team.members.map((member) => member.id)));
  const unassignedStudentPoints = sum(enriched.students.filter((student) => !assignedStudentIds.has(student.id)).map((student) => student.totalPoints));

  return {
    totalTeams: enriched.teams.length,
    totalStudents: enriched.students.length,
    totalReciters: enriched.reciters.length,
    totalPoints: sum(enriched.teams.map((team) => team.totalPoints)) + unassignedStudentPoints,
    attendanceToday: presentCount,
    attendanceTotalToday: todayAttendance.length,
    attendanceAbsentToday: absentCount,
    topTeams,
    topStudents,
    recentActivity: recentItems(rawData.activity || [], 8),
    recentReviews: recentItems(rawData.reviews || [], 6),
    recentFeedback: recentItems(rawData.feedback || [], 6),
    recentNotes: recentItems(rawData.notes || [], 6),
    recentComplaints: recentItems(rawData.complaints || [], 6),
    recentAnnouncements: recentItems(rawData.announcements || [], 3),
    studentsNeedingAttention: enriched.students.filter((student) => student.needsAttention).slice(0, 6),
  };
}

export function getTeamTimeline(team, data) {
  if (!team) return [];
  const entries = [
    ...team.reviewItems.map((item) => ({ type: 'Review', tone: item.status === 'needs-attention' ? 'warning' : item.status === 'excellent' ? 'success' : 'accent', title: item.title, detail: item.content, createdAt: item.createdAt })),
    ...team.noteItems.map((item) => ({ type: 'Note', tone: 'info', title: item.title, detail: item.content, createdAt: item.createdAt })),
    ...team.complaintItems.map((item) => ({ type: 'Complaint', tone: 'warning', title: item.title, detail: item.content, createdAt: item.createdAt })),
    ...team.achievementItems.map((item) => ({ type: 'Achievement', tone: 'success', title: item.title, detail: item.description, createdAt: item.createdAt })),
    ...team.members.flatMap((student) =>
      student.progressEntries.slice(0, 2).map((entry) => ({
        type: 'Progress',
        tone: 'accent',
        title: `${student.fullName} • ${entry.surah}`,
        detail: `${entry.memorization || '—'} memorized · ${entry.revision || '—'} revised`,
        createdAt: entry.createdAt,
      })),
    ),
  ];

  return byNewest(entries).slice(0, 12);
}

export function getStudentTimeline(student) {
  if (!student) return [];
  const entries = [
    ...student.reviewItems.map((item) => ({ type: 'Review', tone: item.status === 'needs-attention' ? 'warning' : item.status === 'excellent' ? 'success' : 'accent', title: item.title, detail: item.content, createdAt: item.createdAt })),
    ...student.noteItems.map((item) => ({ type: 'Note', tone: 'info', title: item.title, detail: item.content, createdAt: item.createdAt })),
    ...student.complaintItems.map((item) => ({ type: 'Complaint', tone: 'warning', title: item.title, detail: item.content, createdAt: item.createdAt })),
    ...student.achievementItems.map((item) => ({ type: 'Achievement', tone: 'success', title: item.title, detail: item.description, createdAt: item.createdAt })),
    ...student.progressEntries.slice(0, 10).map((entry) => ({
      type: 'Progress',
      tone: 'accent',
      title: `${entry.surah} · Juz ${entry.juz}`,
      detail: `${entry.memorization || '—'} memorized · ${entry.revision || '—'} revised`,
      createdAt: entry.createdAt,
    })),
  ];

  return byNewest(entries).slice(0, 12);
}

export function buildSearchIndex(enriched) {
  const items = [];
  enriched.teams.forEach((team) => {
    items.push({
      id: team.id,
      type: 'team',
      title: team.name,
      subtitle: `${team.members.length} students · ${team.reciter?.fullName || 'No reciter assigned'}`,
      keywords: `${team.name} ${team.description || ''} ${team.reciter?.fullName || ''}`.toLowerCase(),
      section: 'teams',
    });
  });

  enriched.students.forEach((student) => {
    items.push({
      id: student.id,
      type: 'student',
      title: student.fullName,
      subtitle: `${student.team?.name || 'Unassigned'} · ${student.reciter?.fullName || 'No reciter'}`,
      keywords: `${student.fullName} ${student.team?.name || ''} ${student.reciter?.fullName || ''}`.toLowerCase(),
      section: 'students',
    });
  });

  enriched.reciters.forEach((reciter) => {
    items.push({
      id: reciter.id,
      type: 'reciter',
      title: reciter.fullName,
      subtitle: `${reciter.assignedTeams.length} teams · ${reciter.speciality || 'Reciter'}`,
      keywords: `${reciter.fullName} ${reciter.speciality || ''} ${reciter.bio || ''}`.toLowerCase(),
      section: 'reciters',
    });
  });

  enriched.reviews.forEach((review) => {
    items.push({
      id: review.id,
      type: 'review',
      title: review.title,
      subtitle: `${review.status || 'review'} · ${formatDateTime(review.createdAt)}`,
      keywords: `${review.title} ${review.content} ${review.status} ${(review.participants || []).map((participant) => `${participant.name} ${participant.role} ${participant.status}`).join(' ')}`.toLowerCase(),
      section: 'reviews',
    });
  });

  enriched.feedback.forEach((item) => {
    items.push({
      id: item.id,
      type: 'feedback',
      title: item.title || 'Feedback',
      subtitle: `${item.authorName || 'Anonymous'} · ${formatDateTime(item.createdAt)}`,
      keywords: `${item.title || ''} ${item.message || ''} ${item.authorName || ''} ${item.authorRole || ''}`.toLowerCase(),
      section: 'reviews',
    });
  });

  enriched.notes.forEach((note) => {
    items.push({
      id: note.id,
      type: 'note',
      title: note.title,
      subtitle: `${note.scope} · ${formatDateTime(note.createdAt)}`,
      keywords: `${note.title} ${note.content} ${note.scope}`.toLowerCase(),
      section: 'notes',
    });
  });

  enriched.complaints.forEach((complaint) => {
    items.push({
      id: complaint.id,
      type: 'complaint',
      title: complaint.title,
      subtitle: `${complaint.status} · ${formatDateTime(complaint.createdAt)}`,
      keywords: `${complaint.title} ${complaint.content} ${complaint.status}`.toLowerCase(),
      section: 'complaints',
    });
  });

  return items;
}

export function filterSearchIndex(index, query) {
  const normalized = String(query || '').trim().toLowerCase();
  if (!normalized) return index.slice(0, 8);
  return index
    .filter((item) => item.keywords.includes(normalized))
    .sort((a, b) => {
      const aStarts = a.title.toLowerCase().startsWith(normalized) ? -1 : 0;
      const bStarts = b.title.toLowerCase().startsWith(normalized) ? -1 : 0;
      return aStarts - bStarts;
    })
    .slice(0, 12);
}

export function getLeaderboard(enriched) {
  return {
    teams: [...enriched.teams].sort((a, b) => b.totalPoints - a.totalPoints),
    students: [...enriched.students].sort((a, b) => b.totalPoints - a.totalPoints),
  };
}

export function getReportData(enriched, filters = {}) {
  const from = filters.from ? new Date(filters.from) : null;
  const to = filters.to ? new Date(filters.to) : null;

  const withinRange = (value) => {
    if (!value) return true;
    const date = new Date(value);
    if (from && date < from) return false;
    if (to && date > new Date(`${filters.to}T23:59:59`)) return false;
    return true;
  };

  const attendance = enriched.attendance.filter((entry) => withinRange(entry.date));
  const progress = enriched.progress.filter((entry) => withinRange(entry.date));
  const reviews = enriched.reviews.filter((entry) => withinRange(entry.createdAt));
  const feedback = enriched.feedback.filter((entry) => withinRange(entry.createdAt));
  const notes = enriched.notes.filter((entry) => withinRange(entry.createdAt));
  const complaints = enriched.complaints.filter((entry) => withinRange(entry.createdAt));
  const achievements = enriched.achievements.filter((entry) => withinRange(entry.createdAt));

  const attendancePresent = attendance.filter((entry) => ['present', 'late'].includes(entry.status)).length;
  const avgFluency = average(progress.map((entry) => Number(entry.fluency) || 0));
  const avgTajweed = average(progress.map((entry) => Number(entry.tajweed) || 0));
  const totalPoints = sum(progress.map((entry) => Number(entry.points) || 0)) + sum(achievements.map((entry) => Number(entry.points) || 0));

  const teamRankings = [...enriched.teams].sort((a, b) => b.totalPoints - a.totalPoints).slice(0, 10);
  const studentRankings = [...enriched.students].sort((a, b) => b.totalPoints - a.totalPoints).slice(0, 10);

  return {
    from: filters.from || '',
    to: filters.to || '',
    attendance,
    progress,
    reviews,
    feedback,
    notes,
    complaints,
    achievements,
    summary: {
      attendanceRate: calculateAttendanceRate(attendance),
      attendancePresent,
      attendanceTotal: attendance.length,
      avgFluency,
      avgTajweed,
      totalPoints,
      reviewCount: reviews.length,
      feedbackCount: feedback.length,
      achievementCount: achievements.length,
      complaintCount: complaints.length,
      noteCount: notes.length,
    },
    teamRankings,
    studentRankings,
  };
}

export function buildEntityLabel(enriched, scope, entityId) {
  if (scope === 'global') return 'Global';
  if (scope === 'team') return enriched.maps.teams.get(entityId)?.name || 'Unknown Team';
  if (scope === 'student') return enriched.maps.students.get(entityId)?.fullName || 'Unknown Student';
  return '—';
}

export function getRecentPerformance(student) {
  const points = student.progressEntries.slice(0, 5).map((entry) => Number(entry.points) || 0).reverse();
  return points;
}

export function getMonthlyAttendanceSparkline(student) {
  return student.attendanceEntries.slice(0, 14).reverse().map((entry) => ['present', 'late'].includes(entry.status) ? 1 : 0);
}

export function getDailyTeamSummary(enriched, date = today()) {
  return enriched.teams.map((team) => {
    const entries = team.attendanceEntries.filter((entry) => entry.date === date);
    return {
      team,
      present: entries.filter((entry) => ['present', 'late'].includes(entry.status)).length,
      absent: entries.filter((entry) => entry.status === 'absent').length,
      total: entries.length,
      rate: calculateAttendanceRate(entries),
    };
  });
}

export function buildPrintableReportHtml(report, enriched) {
  const teamRows = report.teamRankings
    .map((team, index) => `<tr><td>${index + 1}</td><td>${team.name}</td><td>${team.members.length}</td><td>${team.attendanceRate}%</td><td>${team.totalPoints}</td></tr>`)
    .join('');
  const studentRows = report.studentRankings
    .map((student, index) => `<tr><td>${index + 1}</td><td>${student.fullName}</td><td>${student.team?.name || 'Unassigned'}</td><td>${student.attendanceRate}%</td><td>${student.totalPoints}</td></tr>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Siraat ul Ilm Report</title>
<style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f7f6f0;color:#0f1720;padding:32px}h1,h2{margin:0 0 8px}small{color:#64748b}section{margin-top:24px;background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:20px;box-shadow:0 20px 60px rgba(2,6,23,.08)}table{width:100%;border-collapse:collapse}th,td{padding:12px;border-bottom:1px solid #e2e8f0;text-align:left}th{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#475569}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.metric{background:#f8fafc;border-radius:16px;padding:16px}.metric strong{display:block;font-size:28px;margin-top:8px}
</style>
</head>
<body>
<h1>${enriched.settings?.institutionName || 'Siraat ul Ilm'} Report</h1>
<small>Generated ${formatDate(new Date())}${report.from || report.to ? ` · Range: ${report.from || 'Start'} to ${report.to || 'Today'}` : ''}</small>
<section>
<h2>Summary</h2>
<div class="grid">
  <div class="metric"><span>Attendance Rate</span><strong>${report.summary.attendanceRate}%</strong></div>
  <div class="metric"><span>Total Points</span><strong>${report.summary.totalPoints}</strong></div>
  <div class="metric"><span>Complaints</span><strong>${report.summary.complaintCount}</strong></div>
</div>
</section>
<section>
<h2>Team Rankings</h2>
<table><thead><tr><th>#</th><th>Team</th><th>Members</th><th>Attendance</th><th>Points</th></tr></thead><tbody>${teamRows}</tbody></table>
</section>
<section>
<h2>Student Rankings</h2>
<table><thead><tr><th>#</th><th>Student</th><th>Team</th><th>Attendance</th><th>Points</th></tr></thead><tbody>${studentRows}</tbody></table>
</section>
</body>
</html>`;
}
