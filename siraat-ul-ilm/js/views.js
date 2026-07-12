import {
  actionButton,
  activityFeedItem,
  avatar,
  chip,
  compactDate,
  emptyState,
  entityMetaGrid,
  heroCard,
  keyValueList,
  listItem,
  metricCard,
  notificationCard,
  panel,
  progressBar,
  recordPill,
  sectionHeading,
  sparkline,
  statStrip,
  table,
  timeline,
} from './components.js';
import { fabConfig, quickActionGroup } from './forms.js';
import {
  buildEntityLabel,
  getDailyTeamSummary,
  getLeaderboard,
  getMonthlyAttendanceSparkline,
  getRecentPerformance,
  getReportData,
  getStudentTimeline,
  getTeamTimeline,
} from './selectors.js';
import { formatDate, formatDateTime, percent, safeText, SECTION_TITLES, today } from './utils.js';

function searchToolbar(section, value = '', placeholder = 'Search') {
  return `
    <label class="search-field inline-search">
      <span class="sr-only">${safeText(placeholder)}</span>
      <input type="search" data-filter-input="${safeText(section)}" value="${safeText(value || '')}" placeholder="${safeText(placeholder)}">
    </label>
  `;
}

function ratingDots(value = 0) {
  return `<div class="rating-dots">${Array.from({ length: 5 }, (_, index) => `<span class="dot ${index < value ? 'active' : ''}"></span>`).join('')}</div>`;
}

function rowActions(actions = []) {
  return `<div class="row-actions">${actions.join('')}</div>`;
}

function entityActionButtons({ type, id, isAdmin }) {
  if (!isAdmin) return '';
  return rowActions([
    `<button class="icon-button" type="button" data-action="edit-${type}" data-id="${safeText(id)}" aria-label="Edit">✦</button>`,
    `<button class="icon-button danger" type="button" data-action="delete-${type}" data-id="${safeText(id)}" aria-label="Delete">✕</button>`,
  ]);
}

function renderAnnouncementCards(announcements = []) {
  if (!announcements.length) {
    return emptyState({ title: 'No announcements yet', description: 'Create announcements to keep teams and families aligned.' });
  }
  return `<div class="notice-grid">${announcements
    .map(
      (item) => `
        <article class="announcement-card">
          <div class="notice-meta">${chip('Announcement', 'accent')}<small>${safeText(formatDateTime(item.createdAt))}</small></div>
          <h3>${safeText(item.title)}</h3>
          <p>${safeText(item.content)}</p>
        </article>`,
    )
    .join('')}</div>`;
}

function renderParticipants(participants = []) {
  if (!participants.length) {
    return '<div class="muted-text">No participants listed.</div>';
  }
  return `<div class="participants-list">${participants
    .map(
      (participant) => `
        <div class="participant-row">
          <div>
            <strong>${safeText(participant.name || 'Unnamed')}</strong>
            <p>${safeText(participant.role || 'Participant')}</p>
          </div>
          ${chip(participant.status || 'Listed', participant.status === 'Completed' || participant.status === 'Present' || participant.status === 'Reviewed' ? 'success' : participant.status === 'Pending' ? 'warning' : 'default')}
        </div>`,
    )
    .join('')}</div>`;
}

function renderReviewCards(items = [], { isAdmin = false } = {}) {
  if (!items.length) {
    return emptyState({ title: 'No reviews yet', description: 'Create team-wise or individual reviews to make evaluations visible.' });
  }
  return `<div class="stack-md">${items
    .map(
      (item) => `
        <article class="feature-card review-card">
          <div class="notice-meta">
            ${chip(item.status || 'review', item.status === 'excellent' ? 'success' : item.status === 'needs-attention' ? 'warning' : 'accent')}
            <small>${safeText(formatDate(item.reviewDate || item.createdAt))}</small>
          </div>
          <h3>${safeText(item.title)}</h3>
          <p>${safeText(item.content || '')}</p>
          ${renderParticipants(item.participants || [])}
          ${isAdmin ? `<div class="feature-card-foot">${rowActions([
            `<button class="icon-button" type="button" data-action="edit-review" data-id="${safeText(item.id)}">✦</button>`,
            `<button class="icon-button danger" type="button" data-action="delete-review" data-id="${safeText(item.id)}">✕</button>`,
          ])}</div>` : ''}
        </article>`,
    )
    .join('')}</div>`;
}

function renderFeedbackCards(items = [], enriched, { isAdmin = false } = {}) {
  if (!items.length) {
    return emptyState({ title: 'No feedback yet', description: 'Viewers can submit feedback while the rest of the workspace remains read-only.' });
  }
  return `<div class="stack-md">${items
    .map(
      (item) => `
        <article class="feature-card feedback-card">
          <div class="notice-meta">
            ${chip(item.status || 'new', item.status === 'reviewed' ? 'accent' : item.status === 'closed' ? 'success' : 'warning')}
            <small>${safeText(formatDateTime(item.createdAt))}</small>
          </div>
          <h3>${safeText(item.title || 'Feedback')}</h3>
          <p>${safeText(item.message || '')}</p>
          <div class="mini-metrics">
            ${recordPill('From', item.authorName || 'Anonymous')}
            ${recordPill('Role', item.authorRole || 'Visitor')}
            ${recordPill('Target', buildEntityLabel(enriched, item.scope, item.entityId))}
          </div>
          ${isAdmin ? `<div class="feature-card-foot">${rowActions([
            `<button class="icon-button" type="button" data-action="edit-feedback" data-id="${safeText(item.id)}">✦</button>`,
            `<button class="icon-button danger" type="button" data-action="delete-feedback" data-id="${safeText(item.id)}">✕</button>`,
          ])}</div>` : ''}
        </article>`,
    )
    .join('')}</div>`;
}

function renderTeamCard(team, isSelected, isAdmin) {
  return `
    <button class="entity-card ${isSelected ? 'is-selected' : ''}" type="button" data-action="select-team" data-id="${safeText(team.id)}">
      <div class="entity-card-head">
        ${avatar({ image: team.logo, alt: team.name, initials: team.initials, accent: true })}
        <div>
          <strong>${safeText(team.name)}</strong>
          <p>${safeText(team.reciter?.fullName || 'No reciter assigned')}</p>
        </div>
        ${entityActionButtons({ type: 'team', id: team.id, isAdmin })}
      </div>
      <div class="entity-card-metrics">
        ${recordPill('Members', team.members.length)}
        ${recordPill('Attendance', `${team.attendanceRate}%`)}
        ${recordPill('Points', team.totalPoints)}
      </div>
    </button>
  `;
}

function renderStudentCard(student, isSelected, isAdmin) {
  return `
    <button class="entity-card ${isSelected ? 'is-selected' : ''}" type="button" data-action="select-student" data-id="${safeText(student.id)}">
      <div class="entity-card-head">
        ${avatar({ image: student.photo, alt: student.fullName, initials: student.initials })}
        <div>
          <strong>${safeText(student.fullName)}</strong>
          <p>${safeText(student.team?.name || 'Unassigned team')}</p>
        </div>
        ${entityActionButtons({ type: 'student', id: student.id, isAdmin })}
      </div>
      <div class="entity-card-metrics">
        ${recordPill('Attendance', `${student.attendanceRate}%`)}
        ${recordPill('Points', student.totalPoints)}
        ${recordPill('Fluency', student.avgFluency ? student.avgFluency.toFixed(1) : '—')}
      </div>
    </button>
  `;
}

function renderReciterCard(reciter, isAdmin) {
  return `
    <article class="feature-card reciter-card">
      <div class="entity-card-head">
        ${avatar({ image: reciter.photo, alt: reciter.fullName, initials: reciter.initials, accent: true })}
        <div>
          <strong>${safeText(reciter.fullName)}</strong>
          <p>${safeText(reciter.speciality || 'Reciter')}</p>
        </div>
        ${entityActionButtons({ type: 'reciter', id: reciter.id, isAdmin })}
      </div>
      <div class="stack-sm">
        <p>${safeText(reciter.bio || 'No bio added yet.')}</p>
        ${statStrip([
          { label: 'Teams', value: reciter.assignedTeams.length },
          { label: 'Students', value: reciter.assignedStudents.length },
          { label: 'Contact', value: reciter.phone || '—' },
        ])}
      </div>
    </article>
  `;
}

function renderRankingList(items = [], { type = 'student' } = {}) {
  if (!items.length) {
    return emptyState({ title: 'No ranking data yet', description: 'Start recording attendance and progress to build leaderboards.' });
  }
  return `<div class="ranking-list">${items
    .map(
      (item, index) => `
      <article class="ranking-item">
        <div class="ranking-index">${index + 1}</div>
        <div class="ranking-main">
          <strong>${safeText(type === 'student' ? item.fullName : item.name)}</strong>
          <p>${safeText(type === 'student' ? item.team?.name || 'Unassigned' : item.reciter?.fullName || 'No reciter')}</p>
        </div>
        <div class="ranking-score">
          <strong>${item.totalPoints}</strong>
          <small>${type === 'student' ? `${item.attendanceRate}% attendance` : `${item.members.length} members`}</small>
        </div>
      </article>`,
    )
    .join('')}</div>`;
}

function renderPeopleGrid(students = []) {
  if (!students.length) {
    return emptyState({ title: 'No students yet', description: 'Add students to begin recording hifz progress.' });
  }
  return `<div class="people-grid">${students
    .map(
      (student) => `
      <article class="person-card">
        ${avatar({ image: student.photo, alt: student.fullName, initials: student.initials })}
        <strong>${safeText(student.fullName)}</strong>
        <p>${safeText(student.reciter?.fullName || 'No reciter')}</p>
        ${progressBar(student.attendanceRate, 'Attendance')}
        <div class="mini-metrics">
          ${recordPill('Points', student.totalPoints)}
          ${recordPill('Fluency', student.avgFluency ? student.avgFluency.toFixed(1) : '—')}
        </div>
      </article>`,
    )
    .join('')}</div>`;
}

function renderRecentProgressTable(records = [], studentsMap) {
  return table(
    ['Date', 'Student', 'Surah', 'Memorization', 'Revision', 'Fluency', 'Tajweed', 'Points'],
    records.map((record) => {
      const student = studentsMap.get(record.studentId);
      return [
        safeText(compactDate(record.date)),
        safeText(student?.fullName || 'Unknown'),
        safeText(record.surah || '—'),
        safeText(record.memorization || '—'),
        safeText(record.revision || '—'),
        ratingDots(Number(record.fluency) || 0),
        ratingDots(Number(record.tajweed) || 0),
        safeText(String(record.points || 0)),
      ];
    }),
  );
}

function renderFiltersChips(items = []) {
  return `<div class="filter-chip-row">${items.join('')}</div>`;
}

function renderTeamDetail(team, enriched, isAdmin) {
  if (!team) {
    return emptyState({
      title: 'No team selected',
      description: 'Choose a team to view its complete overview page.',
      action: isAdmin ? actionButton({ label: 'Create Team', action: 'open-team-modal', iconName: 'plus' }) : '',
    });
  }

  const actions = [
    isAdmin
      ? actionButton({ label: 'Edit Team', action: 'edit-team', iconName: 'edit', attrs: `data-id="${safeText(team.id)}"` })
      : '',
    isAdmin
      ? actionButton({ label: 'Add Review', action: 'open-review-modal', iconName: 'plus', tone: 'secondary', attrs: `data-scope="team" data-id="${safeText(team.id)}"` })
      : '',
    actionButton({ label: 'Give Feedback', action: 'open-feedback-modal', iconName: 'plus', tone: 'secondary', attrs: `data-scope="team" data-id="${safeText(team.id)}"` }),
    isAdmin
      ? actionButton({ label: 'Adjust Points', action: 'open-points-modal', iconName: 'plus', tone: 'secondary' })
      : '',
  ].join('');

  const hero = heroCard({
    eyebrow: 'Team Overview',
    title: team.name,
    description: team.description || 'A structured team ready for memorization, revision, and meaningful growth.',
    actions,
    right: `
      <div class="hero-identity">
        ${avatar({ image: team.logo, alt: team.name, initials: team.initials, size: 'lg', accent: true })}
        <div>
          <strong>${safeText(team.reciter?.fullName || 'No reciter assigned')}</strong>
          <p>${safeText(team.reciter?.speciality || 'Reciter')}</p>
        </div>
      </div>
      ${statStrip([
        { label: 'Members', value: team.members.length },
        { label: 'Attendance', value: `${team.attendanceRate}%` },
        { label: 'Points', value: team.totalPoints },
      ])}
    `,
  });

  const notesBlock = team.noteItems.length ? team.noteItems.slice(0, 3).map((item) => notificationCard(item, 'note')).join('') : emptyState({ title: 'No notes', description: 'No team notes have been added yet.' });
  const complaintsBlock = team.complaintItems.length
    ? team.complaintItems.slice(0, 3).map((item) => notificationCard(item, 'complaint')).join('')
    : emptyState({ title: 'No complaints', description: 'No active concerns recorded for this team.' });
  const achievementsBlock = team.achievementItems.length
    ? team.achievementItems.slice(0, 3).map((item) => notificationCard(item, 'achievement')).join('')
    : emptyState({ title: 'No achievements yet', description: 'Celebrate milestones by recording achievements.' });

  const memberRankingRows = team.members
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .map((member, index) => [
      `<strong>${index + 1}</strong>`,
      safeText(member.fullName),
      safeText(`${member.attendanceRate}%`),
      safeText(member.avgFluency ? member.avgFluency.toFixed(1) : '—'),
      safeText(String(member.totalPoints)),
    ]);

  return `
    <div class="stack-lg">
      ${hero}
      ${entityMetaGrid([
        { label: 'Average Fluency', value: team.avgFluency ? team.avgFluency.toFixed(1) : '—' },
        { label: 'Average Tajweed', value: team.avgTajweed ? team.avgTajweed.toFixed(1) : '—' },
        { label: 'Needs Attention', value: team.studentsNeedingAttention.length },
        { label: 'Complaints Open', value: team.complaintItems.filter((item) => item.status !== 'resolved').length },
      ])}
      <div class="grid-two">
        ${panel({ title: 'Members', subtitle: 'Beautifully organized student cards', body: renderPeopleGrid(team.members) })}
        ${panel({ title: 'Reciter', subtitle: 'Assigned mentor and teaching lead', body: team.reciter ? renderReciterCard({ ...team.reciter, assignedTeams: [team], assignedStudents: team.members }, false) : emptyState({ title: 'No reciter assigned', description: 'Assign a reciter to complete the team profile.' }) })}
      </div>
      <div class="grid-two">
        ${panel({ title: 'Attendance Summary', body: progressBar(team.attendanceRate, 'Attendance Rate') + progressBar(percent(team.members.filter((m) => !m.needsAttention).length, team.members.length || 1), 'Students Stable', 'success') })}
        ${panel({ title: 'Progress Summary', body: progressBar(Math.round(team.avgFluency * 20) || 0, 'Fluency') + progressBar(Math.round(team.avgTajweed * 20) || 0, 'Tajweed', 'gold') })}
      </div>
      <div class="grid-two">
        ${panel({ title: 'Team Reviews', subtitle: 'Structured evaluations visible to all viewers', body: renderReviewCards(team.reviewItems, { isAdmin }) })}
        ${panel({ title: 'Viewer Feedback', subtitle: 'Parents, students, and visitors can leave feedback', body: renderFeedbackCards(team.feedbackItems, enriched, { isAdmin }) })}
      </div>
      <div class="grid-three">
        ${panel({ title: 'Notes', body: notesBlock })}
        ${panel({ title: 'Complaints', body: complaintsBlock })}
        ${panel({ title: 'Achievements', body: achievementsBlock })}
      </div>
      <div class="grid-two">
        ${panel({ title: 'Timeline', subtitle: 'Latest team activity and progress', body: timeline(getTeamTimeline(team, enriched)) })}
        ${panel({ title: 'Team Leaderboard', subtitle: 'Top students inside this team', body: table(['#', 'Student', 'Attendance', 'Fluency', 'Points'], memberRankingRows) })}
      </div>
    </div>
  `;
}

function renderStudentDetail(student, enriched, isAdmin) {
  if (!student) {
    return emptyState({
      title: 'No student selected',
      description: 'Choose a student to review attendance, memorization, revision, notes, and achievements.',
      action: isAdmin ? actionButton({ label: 'Add Student', action: 'open-student-modal', iconName: 'plus' }) : '',
    });
  }

  const actions = [
    isAdmin
      ? actionButton({ label: 'Edit Student', action: 'edit-student', iconName: 'edit', attrs: `data-id="${safeText(student.id)}"` })
      : '',
    isAdmin
      ? actionButton({ label: 'Record Progress', action: 'open-progress-modal', iconName: 'plus', tone: 'secondary' })
      : '',
    isAdmin
      ? actionButton({ label: 'Add Review', action: 'open-review-modal', iconName: 'plus', tone: 'secondary', attrs: `data-scope="student" data-id="${safeText(student.id)}"` })
      : '',
    actionButton({ label: 'Give Feedback', action: 'open-feedback-modal', iconName: 'plus', tone: 'secondary', attrs: `data-scope="student" data-id="${safeText(student.id)}"` }),
  ].join('');

  const hero = heroCard({
    eyebrow: student.team?.name || 'Student Profile',
    title: student.fullName,
    description: student.bio || 'A calm, focused learner record with daily memorization and revision tracking.',
    actions,
    right: `
      <div class="hero-identity">
        ${avatar({ image: student.photo, alt: student.fullName, initials: student.initials, size: 'lg' })}
        <div>
          <strong>${safeText(student.reciter?.fullName || 'No reciter assigned')}</strong>
          <p>${safeText(student.team?.name || 'Unassigned team')}</p>
        </div>
      </div>
      ${sparkline(getRecentPerformance(student))}
    `,
  });

  const progressRows = student.progressEntries.slice(0, 10).map((entry) => [
    safeText(compactDate(entry.date)),
    safeText(entry.surah || '—'),
    safeText(entry.memorization || '—'),
    safeText(entry.revision || '—'),
    ratingDots(Number(entry.fluency) || 0),
    ratingDots(Number(entry.tajweed) || 0),
    safeText(String(entry.points || 0)),
  ]);

  return `
    <div class="stack-lg">
      ${hero}
      ${entityMetaGrid([
        { label: 'Attendance', value: `${student.attendanceRate}%` },
        { label: 'Total Points', value: student.totalPoints },
        { label: 'Avg Fluency', value: student.avgFluency ? student.avgFluency.toFixed(1) : '—' },
        { label: 'Avg Tajweed', value: student.avgTajweed ? student.avgTajweed.toFixed(1) : '—' },
        { label: 'Mistakes Logged', value: student.mistakes },
        { label: 'Needs Attention', value: student.needsAttention ? 'Yes' : 'No' },
      ])}
      <div class="grid-two">
        ${panel({ title: 'Attendance Trend', body: progressBar(student.attendanceRate, 'Overall Attendance') + sparkline(getMonthlyAttendanceSparkline(student)) })}
        ${panel({ title: 'Current Readiness', body: progressBar(Math.round(student.avgFluency * 20) || 0, 'Fluency') + progressBar(Math.round(student.avgTajweed * 20) || 0, 'Tajweed', 'gold') + progressBar(student.needsAttention ? 42 : 88, 'Stability', student.needsAttention ? 'warning' : 'success') })}
      </div>
      <div class="grid-two">
        ${panel({ title: 'Recent Daily Progress', body: table(['Date', 'Surah', 'Memorization', 'Revision', 'Fluency', 'Tajweed', 'Points'], progressRows) })}
        ${panel({ title: 'Timeline', body: timeline(getStudentTimeline(student)) })}
      </div>
      <div class="grid-two">
        ${panel({ title: 'Individual Reviews', subtitle: 'Personal reviews and participant roles', body: renderReviewCards(student.reviewItems, { isAdmin }) })}
        ${panel({ title: 'Viewer Feedback', subtitle: 'Feedback shared about this student', body: renderFeedbackCards(student.feedbackItems, enriched, { isAdmin }) })}
      </div>
      <div class="grid-three">
        ${panel({ title: 'Notes', body: student.noteItems.length ? student.noteItems.slice(0, 3).map((item) => notificationCard(item, 'note')).join('') : emptyState({ title: 'No notes', description: 'No notes added for this student yet.' }) })}
        ${panel({ title: 'Complaints', body: student.complaintItems.length ? student.complaintItems.slice(0, 3).map((item) => notificationCard(item, 'complaint')).join('') : emptyState({ title: 'No complaints', description: 'No concerns logged for this student.' }) })}
        ${panel({ title: 'Achievements', body: student.achievementItems.length ? student.achievementItems.slice(0, 3).map((item) => notificationCard(item, 'achievement')).join('') : emptyState({ title: 'No achievements', description: 'Celebrate milestones by adding achievements.' }) })}
      </div>
    </div>
  `;
}

function renderDashboard(app) {
  const { dashboard, settings, teams, students, announcements, maps } = app.enriched;
  const dailyTeamSummary = getDailyTeamSummary(app.enriched, app.state.attendanceDate || today());
  return `
    <div class="stack-xl page-enter">
      ${heroCard({
        eyebrow: 'Siraat ul Ilm',
        title: settings?.institutionName || 'Siraat ul Ilm',
        description: settings?.subtitle || 'Premium Islamic Hifz & Team Management Platform',
        actions: [
          app.state.isAdmin ? actionButton({ label: 'Create Announcement', action: 'open-announcement-modal', iconName: 'plus' }) : '',
          actionButton({ label: 'Open Search', action: 'open-command', iconName: 'search', tone: 'secondary' }),
        ].join(''),
        right: statStrip([
          { label: 'Viewer / Admin', value: app.state.isAdmin ? 'Administrator' : 'Viewer' },
          { label: 'Theme', value: app.enriched.settings?.theme || 'dark' },
          { label: 'Offline Ready', value: 'Yes' },
        ]),
      })}
      <section class="metrics-grid">
        ${metricCard({ label: 'Total Teams', value: dashboard.totalTeams, sublabel: 'Active hifz circles', iconName: 'teams' })}
        ${metricCard({ label: 'Total Students', value: dashboard.totalStudents, sublabel: 'Memorization records', iconName: 'students' })}
        ${metricCard({ label: 'Total Reciters', value: dashboard.totalReciters, sublabel: 'Teaching mentors', iconName: 'reciters' })}
        ${metricCard({ label: 'Total Points', value: dashboard.totalPoints, sublabel: 'All-time score', iconName: 'leaderboard', accent: true })}
        ${metricCard({ label: 'Attendance Today', value: `${dashboard.attendanceToday}/${dashboard.attendanceTotalToday}`, sublabel: `${dashboard.attendanceAbsentToday} absent`, iconName: 'attendance' })}
      </section>
      <div class="grid-two">
        ${panel({ title: 'Team Rankings', subtitle: 'Live leaderboard updated automatically', body: renderRankingList(dashboard.topTeams, { type: 'team' }) })}
        ${panel({ title: 'Student Rankings', subtitle: 'Most consistent student performers', body: renderRankingList(dashboard.topStudents, { type: 'student' }) })}
      </div>
      <div class="grid-three">
        ${panel({ title: 'Recent Activity', subtitle: 'Auto-generated timeline of changes', body: dashboard.recentActivity.length ? dashboard.recentActivity.map((item) => activityFeedItem(item)).join('') : emptyState({ title: 'No activity yet', description: 'Actions taken by administrators appear here.' }) })}
        ${panel({ title: 'Recent Notes', body: dashboard.recentNotes.length ? dashboard.recentNotes.map((item) => notificationCard(item, 'note')).join('') : emptyState({ title: 'No notes yet', description: 'Notes will appear here once recorded.' }) })}
        ${panel({ title: 'Recent Complaints', body: dashboard.recentComplaints.length ? dashboard.recentComplaints.map((item) => notificationCard(item, 'complaint')).join('') : emptyState({ title: 'No complaints yet', description: 'Structured concerns and follow-up appear here.' }) })}
      </div>
      <div class="grid-two">
        ${panel({ title: 'Announcements', subtitle: 'Visible to all viewers and administrators', body: renderAnnouncementCards(announcements.slice(0, 3)) })}
        ${panel({ title: 'Students Needing Attention', subtitle: 'Low attendance, open concerns, or declining fluency', body: dashboard.studentsNeedingAttention.length ? dashboard.studentsNeedingAttention.map((student) => listItem({ title: student.fullName, subtitle: `${student.team?.name || 'Unassigned'} · ${student.attendanceRate}% attendance`, meta: `${student.totalPoints} pts`, action: `<button class="button button-ghost" type="button" data-action="jump-student" data-id="${safeText(student.id)}">Review</button>`, tone: 'warning' })).join('') : emptyState({ title: 'No urgent student alerts', description: 'Students with lower stability will appear here automatically.' }) })}
      </div>
      ${panel({ title: 'Today’s Attendance by Team', body: table(['Team', 'Present', 'Absent', 'Attendance', 'Points'], dailyTeamSummary.map((item) => [safeText(item.team.name), safeText(String(item.present)), safeText(String(item.absent)), safeText(`${item.rate}%`), safeText(String(item.team.totalPoints))])) })}
    </div>
  `;
}

function renderTeams(app) {
  const search = (app.state.filters.teams || '').toLowerCase();
  const teams = app.enriched.teams.filter((team) => `${team.name} ${team.reciter?.fullName || ''} ${team.description || ''}`.toLowerCase().includes(search));
  const selectedTeam = app.enriched.maps.teams.get(app.state.selectedTeamId) || teams[0] || null;

  return `
    <div class="stack-lg page-enter">
      ${sectionHeading({
        title: 'Teams',
        description: 'View complete team performance, attendance, reciter assignment, notes, complaints, and achievements at a glance.',
        actions: `${searchToolbar('teams', app.state.filters.teams, 'Search teams')} ${quickActionGroup('teams', app.state.isAdmin)}`,
      })}
      <div class="split-layout">
        ${panel({ title: 'All Teams', subtitle: `${teams.length} total`, body: teams.length ? `<div class="card-list">${teams.map((team) => renderTeamCard(team, selectedTeam?.id === team.id, app.state.isAdmin)).join('')}</div>` : emptyState({ title: 'No teams yet', description: 'Create a team to start organizing students and reciters.', action: app.state.isAdmin ? actionButton({ label: 'Create Team', action: 'open-team-modal', iconName: 'plus' }) : '' }) })}
        ${panel({ title: selectedTeam ? selectedTeam.name : 'Team Overview', body: renderTeamDetail(selectedTeam, app.enriched, app.state.isAdmin), className: 'panel-grow' })}
      </div>
    </div>
  `;
}

function renderStudents(app) {
  const search = (app.state.filters.students || '').toLowerCase();
  const students = app.enriched.students.filter((student) => `${student.fullName} ${student.team?.name || ''} ${student.reciter?.fullName || ''}`.toLowerCase().includes(search));
  const selectedStudent = app.enriched.maps.students.get(app.state.selectedStudentId) || students[0] || null;

  return `
    <div class="stack-lg page-enter">
      ${sectionHeading({
        title: 'Students',
        description: 'Every student profile combines attendance, memorization, revision, notes, complaints, achievements, and points.',
        actions: `${searchToolbar('students', app.state.filters.students, 'Search students')} ${quickActionGroup('students', app.state.isAdmin)}`,
      })}
      <div class="split-layout">
        ${panel({ title: 'All Students', subtitle: `${students.length} total`, body: students.length ? `<div class="card-list">${students.map((student) => renderStudentCard(student, selectedStudent?.id === student.id, app.state.isAdmin)).join('')}</div>` : emptyState({ title: 'No students yet', description: 'Add students to begin daily hifz tracking.', action: app.state.isAdmin ? actionButton({ label: 'Add Student', action: 'open-student-modal', iconName: 'plus' }) : '' }) })}
        ${panel({ title: selectedStudent ? selectedStudent.fullName : 'Student Profile', body: renderStudentDetail(selectedStudent, app.enriched, app.state.isAdmin), className: 'panel-grow' })}
      </div>
    </div>
  `;
}

function renderReciters(app) {
  const search = (app.state.filters.reciters || '').toLowerCase();
  const reciters = app.enriched.reciters.filter((reciter) => `${reciter.fullName} ${reciter.speciality || ''} ${reciter.bio || ''}`.toLowerCase().includes(search));
  return `
    <div class="stack-lg page-enter">
      ${sectionHeading({
        title: 'Reciters',
        description: 'Manage reciters, assign them to teams, and view their student coverage instantly.',
        actions: `${searchToolbar('reciters', app.state.filters.reciters, 'Search reciters')} ${quickActionGroup('reciters', app.state.isAdmin)}`,
      })}
      ${reciters.length ? `<div class="grid-three">${reciters.map((reciter) => renderReciterCard(reciter, app.state.isAdmin)).join('')}</div>` : emptyState({ title: 'No reciters yet', description: 'Add reciters to begin assigning teams and students.', action: app.state.isAdmin ? actionButton({ label: 'Add Reciter', action: 'open-reciter-modal', iconName: 'plus' }) : '' })}
    </div>
  `;
}

function renderAttendance(app) {
  const date = app.state.attendanceDate || today();
  const teamSummary = getDailyTeamSummary(app.enriched, date);
  const recent = app.enriched.attendance.filter((entry) => entry.date === date);
  return `
    <div class="stack-lg page-enter">
      ${sectionHeading({
        title: 'Attendance',
        description: 'Daily attendance stays persistent offline and updates dashboards, reports, and team summaries automatically.',
        actions: `
          <label class="field inline-date"><span class="sr-only">Attendance date</span><input type="date" data-action="set-attendance-date" value="${safeText(date)}"></label>
          ${quickActionGroup('attendance', app.state.isAdmin)}
        `,
      })}
      <section class="metrics-grid">
        ${metricCard({ label: 'Present / Late', value: recent.filter((entry) => ['present', 'late'].includes(entry.status)).length, iconName: 'attendance' })}
        ${metricCard({ label: 'Absent', value: recent.filter((entry) => entry.status === 'absent').length, iconName: 'complaints' })}
        ${metricCard({ label: 'Excused', value: recent.filter((entry) => entry.status === 'excused').length, iconName: 'notes' })}
        ${metricCard({ label: 'Recorded Entries', value: recent.length, iconName: 'reports' })}
      </section>
      <div class="grid-two">
        ${panel({ title: 'Team Summary', body: table(['Team', 'Present', 'Absent', 'Rate'], teamSummary.map((item) => [safeText(item.team.name), safeText(String(item.present)), safeText(String(item.absent)), safeText(`${item.rate}%`)])) })}
        ${panel({ title: 'Attendance Log', body: table(['Student', 'Team', 'Status', 'Notes'], recent.map((entry) => [safeText(app.enriched.maps.students.get(entry.studentId)?.fullName || 'Unknown'), safeText(app.enriched.maps.teams.get(entry.teamId)?.name || 'Unknown'), chip(entry.status, entry.status === 'absent' ? 'warning' : entry.status === 'late' ? 'gold' : 'success'), safeText(entry.notes || '—')])) })}
      </div>
    </div>
  `;
}

function renderProgressSection(app, mode = 'memorization') {
  const source = app.enriched.progress.filter((entry) => (mode === 'memorization' ? entry.memorization : entry.revision));
  const title = mode === 'memorization' ? 'Memorization' : 'Revision';
  const description = mode === 'memorization'
    ? 'Track surah, juz, page, fluency, tajweed, mistakes, attendance, and points for daily memorization.'
    : 'Review revision quality, retention patterns, and the students who need consistency support.';

  return `
    <div class="stack-lg page-enter">
      ${sectionHeading({ title, description, actions: quickActionGroup(mode, app.state.isAdmin) })}
      <section class="metrics-grid">
        ${metricCard({ label: 'Records', value: source.length, iconName: 'reports' })}
        ${metricCard({ label: 'Avg Fluency', value: source.length ? (source.reduce((acc, item) => acc + (Number(item.fluency) || 0), 0) / source.length).toFixed(1) : '0.0', iconName: 'memorization' })}
        ${metricCard({ label: 'Avg Tajweed', value: source.length ? (source.reduce((acc, item) => acc + (Number(item.tajweed) || 0), 0) / source.length).toFixed(1) : '0.0', iconName: 'revision' })}
        ${metricCard({ label: 'Points Logged', value: source.reduce((acc, item) => acc + (Number(item.points) || 0), 0), iconName: 'leaderboard' })}
      </section>
      ${panel({ title: `${title} Records`, body: renderRecentProgressTable(source.slice(0, 50), app.enriched.maps.students) })}
    </div>
  `;
}

function renderLeaderboard(app) {
  const board = getLeaderboard(app.enriched);
  return `
    <div class="stack-lg page-enter">
      ${sectionHeading({ title: 'Leaderboard', description: 'Rank teams and students by cumulative points, attendance consistency, and daily performance momentum.', actions: quickActionGroup('leaderboard', app.state.isAdmin) })}
      <div class="grid-two">
        ${panel({ title: 'Team Rankings', body: renderRankingList(board.teams.slice(0, 10), { type: 'team' }) })}
        ${panel({ title: 'Student Rankings', body: renderRankingList(board.students.slice(0, 10), { type: 'student' }) })}
      </div>
      ${panel({ title: 'Recent Point Adjustments', body: table(['Date', 'Target', 'Type', 'Points', 'Reason'], app.enriched.points.slice(0, 20).map((item) => [safeText(compactDate(item.createdAt)), safeText(item.entityType === 'student' ? app.enriched.maps.students.get(item.entityId)?.fullName || 'Unknown' : app.enriched.maps.teams.get(item.entityId)?.name || 'Unknown'), safeText(item.entityType), safeText(String(item.points)), safeText(item.reason || '—')])) })}
    </div>
  `;
}

function renderReviews(app) {
  const search = (app.state.filters.reviews || '').toLowerCase();
  const reviews = app.enriched.reviews.filter((item) => `${item.title} ${item.content || ''} ${buildEntityLabel(app.enriched, item.scope, item.entityId)} ${(item.participants || []).map((participant) => `${participant.name} ${participant.role} ${participant.status}`).join(' ')}`.toLowerCase().includes(search));
  const feedback = app.enriched.feedback.filter((item) => `${item.title || ''} ${item.message || ''} ${item.authorName || ''} ${item.authorRole || ''} ${buildEntityLabel(app.enriched, item.scope, item.entityId)}`.toLowerCase().includes(search));

  return `
    <div class="stack-lg page-enter">
      ${sectionHeading({
        title: 'Reviews',
        description: 'Read team-wise and individual reviews, participant roles and statuses, and public feedback in one place.',
        actions: `${searchToolbar('reviews', app.state.filters.reviews, 'Search reviews and feedback')} ${app.state.isAdmin ? actionButton({ label: 'Add Review', action: 'open-review-modal', iconName: 'plus' }) : actionButton({ label: 'Give Feedback', action: 'open-feedback-modal', iconName: 'plus' })}`,
      })}
      <section class="metrics-grid">
        ${metricCard({ label: 'Total Reviews', value: reviews.length, iconName: 'reports' })}
        ${metricCard({ label: 'Feedback Entries', value: feedback.length, iconName: 'notes' })}
        ${metricCard({ label: 'Excellent Reviews', value: reviews.filter((item) => item.status === 'excellent').length, iconName: 'achievements' })}
        ${metricCard({ label: 'Needs Attention', value: reviews.filter((item) => item.status === 'needs-attention').length, iconName: 'complaints' })}
        ${metricCard({ label: 'New Feedback', value: feedback.filter((item) => item.status === 'new').length, iconName: 'students' })}
      </section>
      <div class="grid-two">
        ${panel({ title: 'Published Reviews', subtitle: 'Visible evaluations for teams and students', body: renderReviewCards(reviews, { isAdmin: app.state.isAdmin }) })}
        ${panel({ title: 'Viewer Feedback', subtitle: 'Users can submit feedback while everything else stays read-only', body: renderFeedbackCards(feedback, app.enriched, { isAdmin: app.state.isAdmin }) })}
      </div>
    </div>
  `;
}

function renderNoteLikeSection(app, type = 'notes') {
  const source = type === 'notes' ? app.enriched.notes : type === 'complaints' ? app.enriched.complaints : app.enriched.achievements;
  const search = (app.state.filters[type] || '').toLowerCase();
  const filtered = source.filter((item) => `${item.title} ${item.content || item.description || ''} ${buildEntityLabel(app.enriched, item.scope, item.entityId)}`.toLowerCase().includes(search));
  const title = SECTION_TITLES[type];
  const descriptions = {
    notes: 'Capture reminders, observations, follow-up details, and institutional context.',
    complaints: 'Track concerns with structured severity and resolution status.',
    achievements: 'Celebrate milestones and reward them with points that feed the leaderboard.',
  };
  const actionName = type === 'notes' ? 'open-note-modal' : type === 'complaints' ? 'open-complaint-modal' : 'open-achievement-modal';
  return `
    <div class="stack-lg page-enter">
      ${sectionHeading({ title, description: descriptions[type], actions: `${searchToolbar(type, app.state.filters[type], `Search ${title.toLowerCase()}`)} ${app.state.isAdmin ? actionButton({ label: `Add ${title.slice(0, -1)}`, action: actionName, iconName: 'plus' }) : ''}` })}
      ${filtered.length ? `<div class="grid-three">${filtered
        .map((item) => `
          <article class="feature-card">
            <div class="notice-meta">${chip(buildEntityLabel(app.enriched, item.scope, item.entityId), 'accent')} ${type === 'complaints' ? chip(item.status || 'open', item.status === 'resolved' ? 'success' : 'warning') : ''}</div>
            <h3>${safeText(item.title)}</h3>
            <p>${safeText(item.content || item.description || '')}</p>
            <div class="feature-card-foot">
              <small>${safeText(formatDateTime(item.createdAt))}</small>
              ${app.state.isAdmin ? rowActions([
                `<button class="icon-button" type="button" data-action="edit-${type.slice(0, -1)}" data-id="${safeText(item.id)}">✦</button>`,
                `<button class="icon-button danger" type="button" data-action="delete-${type.slice(0, -1)}" data-id="${safeText(item.id)}">✕</button>`,
              ]) : ''}
            </div>
          </article>`)
        .join('')}</div>` : emptyState({ title: `No ${title.toLowerCase()} yet`, description: `Records for ${title.toLowerCase()} will appear here automatically.`, action: app.state.isAdmin ? actionButton({ label: `Add ${title.slice(0, -1)}`, action: actionName, iconName: 'plus' }) : '' })}
    </div>
  `;
}

function renderReports(app) {
  const report = getReportData(app.enriched, app.state.reportFilters);
  return `
    <div class="stack-lg page-enter">
      ${sectionHeading({ title: 'Reports', description: 'Generate elegant summaries of attendance, progress, achievements, notes, complaints, and rankings.', actions: app.state.isAdmin ? `${actionButton({ label: 'Export HTML', action: 'export-report', iconName: 'download' })} ${actionButton({ label: 'Export JSON', action: 'export-data', iconName: 'download', tone: 'secondary' })}` : '' })}
      <div class="report-filters panel subtle-panel">
        <label class="field"><span>From</span><input type="date" data-report-filter="from" value="${safeText(app.state.reportFilters.from || '')}"></label>
        <label class="field"><span>To</span><input type="date" data-report-filter="to" value="${safeText(app.state.reportFilters.to || '')}"></label>
        <button class="button button-ghost align-end" type="button" data-action="clear-report-filters">Clear Range</button>
      </div>
      <section class="metrics-grid">
        ${metricCard({ label: 'Attendance Rate', value: `${report.summary.attendanceRate}%`, iconName: 'attendance' })}
        ${metricCard({ label: 'Total Points', value: report.summary.totalPoints, iconName: 'leaderboard' })}
        ${metricCard({ label: 'Achievements', value: report.summary.achievementCount, iconName: 'achievements' })}
        ${metricCard({ label: 'Complaints', value: report.summary.complaintCount, iconName: 'complaints' })}
        ${metricCard({ label: 'Notes', value: report.summary.noteCount, iconName: 'notes' })}
      </section>
      <div class="grid-two">
        ${panel({ title: 'Team Rankings', body: table(['#', 'Team', 'Members', 'Attendance', 'Points'], report.teamRankings.map((team, index) => [safeText(String(index + 1)), safeText(team.name), safeText(String(team.members.length)), safeText(`${team.attendanceRate}%`), safeText(String(team.totalPoints))])) })}
        ${panel({ title: 'Student Rankings', body: table(['#', 'Student', 'Team', 'Attendance', 'Points'], report.studentRankings.map((student, index) => [safeText(String(index + 1)), safeText(student.fullName), safeText(student.team?.name || 'Unassigned'), safeText(`${student.attendanceRate}%`), safeText(String(student.totalPoints))])) })}
      </div>
      <div class="grid-three">
        ${panel({ title: 'Recent Notes', body: report.notes.length ? report.notes.slice(0, 5).map((item) => notificationCard(item, 'note')).join('') : emptyState({ title: 'No notes in range', description: 'Adjust the date range to include more records.' }) })}
        ${panel({ title: 'Recent Complaints', body: report.complaints.length ? report.complaints.slice(0, 5).map((item) => notificationCard(item, 'complaint')).join('') : emptyState({ title: 'No complaints in range', description: 'No complaints match the current report range.' }) })}
        ${panel({ title: 'Recent Achievements', body: report.achievements.length ? report.achievements.slice(0, 5).map((item) => notificationCard(item, 'achievement')).join('') : emptyState({ title: 'No achievements in range', description: 'No achievements match the current report range.' }) })}
      </div>
    </div>
  `;
}

function renderSettings(app) {
  const settings = app.enriched.settings || {};
  const hasAdmin = app.enriched.admins.length > 0;
  const activeAdmin = app.currentAdmin || app.enriched.admins[0] || null;

  const accessPanel = panel({
    title: 'Access Control',
    subtitle: hasAdmin
      ? 'Public viewing stays open. Administrator mode can be entered only from this Settings area.'
      : 'Create the first local administrator for this browser workspace.',
    body: app.state.isAdmin
      ? `
        <div class="stack-md">
          <div class="profile-card">
            ${avatar({ image: '', alt: activeAdmin?.displayName || 'Administrator', initials: (activeAdmin?.displayName || 'Administrator').slice(0, 2).toUpperCase(), size: 'lg', accent: true })}
            <div>
              <h3>${safeText(activeAdmin?.displayName || 'Administrator')}</h3>
              <p>Signed in as <strong>${safeText(activeAdmin?.username || 'admin')}</strong>. All editing controls are enabled until you log out.</p>
            </div>
          </div>
          <div class="action-stack">
            ${actionButton({ label: 'Logout Administrator', action: 'logout-admin', iconName: 'lock', tone: 'secondary' })}
          </div>
        </div>
      `
      : `
        <div class="stack-md">
          <p class="muted-text">Anyone can browse the platform without logging in. Only people you trust with the administrator username and password should sign in here.</p>
          <div class="action-stack">
            ${actionButton({
              label: hasAdmin ? 'Administrator Login' : 'Create First Administrator',
              action: 'open-admin-modal',
              iconName: 'lock',
            })}
          </div>
        </div>
      `,
  });

  if (!app.state.isAdmin) {
    return `
      <div class="stack-lg page-enter">
        ${sectionHeading({ title: 'Settings', description: 'Public viewing remains open. Administrator sign-in lives here for trusted users only.' })}
        <div class="grid-two">
          ${accessPanel}
          ${panel({
            title: 'Read-Only Workspace',
            subtitle: 'What viewers can do without logging in',
            body: `
              <div class="stack-md">
                ${keyValueList([
                  { label: 'Dashboard', value: 'Visible to everyone' },
                  { label: 'Teams & Students', value: 'View, search, and filter' },
                  { label: 'Reports', value: 'Readable without admin access' },
                  { label: 'Edits', value: 'Locked until admin signs in' },
                ])}
                <p class="muted-text">Once a trusted user signs in here, the entire interface smoothly switches into Administrator Mode.</p>
              </div>
            `,
          })}
        </div>
      </div>
    `;
  }

  return `
    <div class="stack-lg page-enter">
      ${sectionHeading({ title: 'Settings', description: 'Theme, institution details, access control, offline backups, imports, resets, and report defaults.' })}
      <div class="grid-two">
        ${panel({
          title: 'Institution Settings',
          body: `
            <form class="form-grid" id="settings-form" data-form="settings">
              <label class="field field-span-2"><span>Institution Name</span><input name="institutionName" value="${safeText(settings.institutionName || '')}"></label>
              <label class="field field-span-2"><span>Subtitle</span><input name="subtitle" value="${safeText(settings.subtitle || '')}"></label>
              <label class="field"><span>Contact Email</span><input name="profile.contactEmail" type="email" value="${safeText(settings.profile?.contactEmail || '')}"></label>
              <label class="field"><span>Phone</span><input name="profile.phone" value="${safeText(settings.profile?.phone || '')}"></label>
              <label class="field field-span-2"><span>Address</span><input name="profile.address" value="${safeText(settings.profile?.address || '')}"></label>
              <label class="field field-span-2"><span>Description</span><textarea name="profile.description" rows="4">${safeText(settings.profile?.description || '')}</textarea></label>
              <label class="field"><span>Theme</span><select name="theme"><option value="dark" ${settings.theme === 'dark' ? 'selected' : ''}>Dark</option><option value="light" ${settings.theme === 'light' ? 'selected' : ''}>Light</option></select></label>
              <label class="field"><span>Default Report Range (days)</span><input name="reportDefaults.rangeDays" type="number" min="1" value="${safeText(String(settings.reportDefaults?.rangeDays || 30))}"></label>
              <div class="field field-span-2"><button class="button button-primary" type="submit">Save Settings</button></div>
            </form>
          `,
        })}
        ${accessPanel}
      </div>
      <div class="grid-two">
        ${panel({
          title: 'Data Controls',
          body: `
            <div class="stack-md">
              <div class="action-stack">
                ${actionButton({ label: 'Export Full Backup', action: 'export-data', iconName: 'download' })}
                ${actionButton({ label: 'Import Backup', action: 'trigger-import', iconName: 'upload', tone: 'secondary' })}
                ${actionButton({ label: 'Load Sample Dataset', action: 'load-sample-data', iconName: 'plus', tone: 'secondary' })}
                ${actionButton({ label: 'Reset Application Data', action: 'confirm-reset', iconName: 'delete', tone: 'danger' })}
              </div>
              <input type="file" id="backup-import-input" accept="application/json" hidden>
              <p class="muted-text">Exports include all IndexedDB stores. Imports work fully offline and can preserve the current administrator account.</p>
            </div>
          `,
        })}
        ${panel({
          title: 'Workspace Notes',
          body: `
            <div class="stack-md">
              ${keyValueList([
                { label: 'Persistence', value: 'IndexedDB in this browser' },
                { label: 'Access Flow', value: 'Viewer by default, admin via Settings' },
                { label: 'Offline Support', value: 'PWA ready' },
                { label: 'Deployment', value: 'Static hosting compatible' },
              ])}
            </div>
          `,
        })}
      </div>
    </div>
  `;
}

function renderProfile(app) {
  const settings = app.enriched.settings || {};
  const admin = app.currentAdmin || app.enriched.admins[0] || null;
  return `
    <div class="stack-lg page-enter">
      ${sectionHeading({ title: 'Profile', description: 'Institution identity and administrator details for this local workspace.' })}
      <div class="grid-two">
        ${panel({ title: 'Institution Profile', body: `
          <div class="profile-card">
            ${avatar({ image: settings.profile?.logo, alt: settings.institutionName, initials: 'SI', size: 'lg', accent: true })}
            <div>
              <h3>${safeText(settings.institutionName || 'Siraat ul Ilm')}</h3>
              <p>${safeText(settings.profile?.description || 'A focused learning environment for hifz and team management.')}</p>
            </div>
          </div>
          ${keyValueList([
            { label: 'Address', value: settings.profile?.address || '—' },
            { label: 'Email', value: settings.profile?.contactEmail || '—' },
            { label: 'Phone', value: settings.profile?.phone || '—' },
            { label: 'Theme', value: settings.theme || 'dark' },
          ])}
        ` })}
        ${panel({ title: app.state.isAdmin ? 'Administrator Profile' : 'Access Mode', body: app.state.isAdmin ? `
          <form class="form-grid" id="admin-profile-form" data-form="admin-profile">
            <input type="hidden" name="id" value="${safeText(admin?.id || '')}">
            <label class="field field-span-2"><span>Display Name</span><input name="displayName" value="${safeText(admin?.displayName || '')}"></label>
            <label class="field field-span-2"><span>Username</span><input name="username" value="${safeText(admin?.username || '')}" disabled></label>
            <div class="field field-span-2"><button class="button button-primary" type="submit">Save Profile</button></div>
          </form>
          <hr class="divider">
          <form class="form-grid" id="admin-password-form" data-form="admin-password">
            <input type="hidden" name="id" value="${safeText(admin?.id || '')}">
            <label class="field field-span-2"><span>Current Password</span><input name="currentPassword" type="password" required></label>
            <label class="field"><span>New Password</span><input name="newPassword" type="password" minlength="6" required></label>
            <label class="field"><span>Confirm Password</span><input name="confirmPassword" type="password" minlength="6" required></label>
            <div class="field field-span-2"><button class="button button-secondary" type="submit">Update Password</button></div>
          </form>
        ` : emptyState({ title: 'Viewer Mode Active', description: 'Browse every public dashboard and report. To enter administrator mode, open the Settings section and sign in there.', action: '<button class="button button-ghost" type="button" data-nav-section="settings">Open Settings</button>' }) })}
      </div>
    </div>
  `;
}

export function renderSection(app) {
  const section = app.state.currentSection;
  switch (section) {
    case 'dashboard':
      return renderDashboard(app);
    case 'teams':
      return renderTeams(app);
    case 'students':
      return renderStudents(app);
    case 'reciters':
      return renderReciters(app);
    case 'attendance':
      return renderAttendance(app);
    case 'memorization':
      return renderProgressSection(app, 'memorization');
    case 'revision':
      return renderProgressSection(app, 'revision');
    case 'leaderboard':
      return renderLeaderboard(app);
    case 'reviews':
      return renderReviews(app);
    case 'notes':
      return renderNoteLikeSection(app, 'notes');
    case 'complaints':
      return renderNoteLikeSection(app, 'complaints');
    case 'achievements':
      return renderNoteLikeSection(app, 'achievements');
    case 'reports':
      return renderReports(app);
    case 'settings':
      return renderSettings(app);
    case 'profile':
      return renderProfile(app);
    default:
      return renderDashboard(app);
  }
}

export function renderCommandPalette(results = []) {
  return `
    <div class="command-palette">
      <div class="command-head">
        <input type="search" id="command-search-input" placeholder="Search teams, students, reciters, notes, and complaints…" autocomplete="off">
      </div>
      <div class="command-results">
        ${results.length ? results.map((result) => `
          <button class="command-result" type="button" data-action="command-select" data-section="${safeText(result.section)}" data-id="${safeText(result.id)}" data-type="${safeText(result.type)}">
            <div>
              <strong>${safeText(result.title)}</strong>
              <p>${safeText(result.subtitle)}</p>
            </div>
            ${chip(result.type, 'accent')}
          </button>
        `).join('') : `<div class="command-empty">Start typing to search across the platform.</div>`}
      </div>
    </div>
  `;
}

export function renderAccessGateway({ institutionName = 'Siraat ul Ilm', hasAdmin = false, authTab = 'signin' } = {}) {
  const isSignUp = authTab === 'signup';
  const title = isSignUp ? 'Create Your Access' : 'Sign In to Continue';
  const description = isSignUp
    ? 'This local workspace allows anyone to continue into read-only mode. Only the administrator credentials unlock editing.'
    : 'Enter any username and password to continue. If the credentials match the administrator account, the full admin panel opens.';

  return `
    <section class="auth-screen">
      <div class="auth-screen-backdrop"></div>
      <div class="auth-card glass-panel">
        <div class="auth-copy">
          <span class="eyebrow">Local Workspace Access</span>
          <h1>${safeText(institutionName)}</h1>
          <p>${safeText(description)}</p>
          <div class="auth-highlights">
            <div class="auth-highlight"><strong>Viewer by default</strong><span>Public browsing, search, filters, and reports stay accessible.</span></div>
            <div class="auth-highlight"><strong>Admin by exact match</strong><span>Only the real administrator username and password reveal editing controls.</span></div>
            <div class="auth-highlight"><strong>Offline and local</strong><span>Everything stays in this browser through IndexedDB.</span></div>
          </div>
        </div>
        <div class="auth-panel">
          <div class="auth-tabs" role="tablist" aria-label="Access mode">
            <button class="auth-tab ${!isSignUp ? 'is-active' : ''}" type="button" data-action="set-auth-tab" data-tab="signin">Sign In</button>
            <button class="auth-tab ${isSignUp ? 'is-active' : ''}" type="button" data-action="set-auth-tab" data-tab="signup">Sign Up</button>
          </div>
          <form class="auth-form" data-form="access-gateway">
            <div class="auth-form-head">
              <h2>${safeText(title)}</h2>
              <p>${safeText(description)}</p>
            </div>
            <label class="field">
              <span>${isSignUp ? 'Choose a Username' : 'Username'}</span>
              <input name="username" autocomplete="username" placeholder="${isSignUp ? 'Create any local username' : 'Enter username'}">
            </label>
            <label class="field">
              <span>${isSignUp ? 'Choose a Password' : 'Password'}</span>
              <input name="password" type="password" autocomplete="current-password" placeholder="${isSignUp ? 'Create any local password' : 'Enter password'}">
            </label>
            <button class="button button-primary" type="submit">${isSignUp ? 'Create Access' : 'Continue'}</button>
            <p class="muted-text auth-note">
              ${hasAdmin
                ? 'If the credentials match the administrator account, the app opens in administrator mode. Otherwise, it opens read-only.'
                : 'No administrator exists yet in this browser. Continue into viewer mode, then open Settings to create the first administrator.'}
            </p>
          </form>
        </div>
      </div>
    </section>
  `;
}

export function renderFab(section, isAdmin) {
  const config = fabConfig(section, isAdmin);
  if (!config) return '';
  return `
    <button class="fab" type="button" data-action="${safeText(config.action)}" aria-label="${safeText(config.label)}">
      <span class="fab-icon">＋</span>
      <span class="fab-label">${safeText(config.label)}</span>
    </button>
  `;
}
