import { actionButton, modalFrame } from './components.js';
import { safeText, today } from './utils.js';

function optionList(items = [], selectedValue = '', { labelKey = 'name', valueKey = 'id', placeholder = 'Select…' } = {}) {
  return `
    <option value="">${safeText(placeholder)}</option>
    ${items
      .map((item) => {
        const label = item[labelKey] || item.fullName || item.title || 'Untitled';
        return `<option value="${safeText(item[valueKey])}" ${String(item[valueKey]) === String(selectedValue || '') ? 'selected' : ''}>${safeText(label)}</option>`;
      })
      .join('')}
  `;
}

function imagePicker(name, label, current = '') {
  return `
    <label class="field field-image">
      <span>${safeText(label)}</span>
      <input type="file" name="${safeText(name)}File" accept="image/*">
      <input type="hidden" name="${safeText(name)}" value="${safeText(current || '')}">
      <small>Images are stored locally in your browser using IndexedDB.</small>
    </label>
  `;
}

function baseFields(entity = {}) {
  return `<input type="hidden" name="id" value="${safeText(entity.id || '')}">`;
}

export function adminModal({ hasAdmin }) {
  const body = hasAdmin
    ? `
      <form class="form-grid" id="admin-auth-form" data-form="admin-login">
        <label class="field"><span>Username</span><input name="username" required autocomplete="username" placeholder="admin"></label>
        <label class="field"><span>Password</span><input name="password" type="password" required autocomplete="current-password" placeholder="Enter administrator password"></label>
      </form>
    `
    : `
      <form class="form-grid" id="admin-auth-form" data-form="admin-setup">
        <div class="form-banner">Create the first local administrator for this browser workspace.</div>
        <label class="field"><span>Display Name</span><input name="displayName" required placeholder="Principal Administrator"></label>
        <label class="field"><span>Username</span><input name="username" required autocomplete="username" placeholder="admin"></label>
        <label class="field"><span>Password</span><input name="password" type="password" minlength="6" required autocomplete="new-password" placeholder="Create a secure password"></label>
        <label class="field"><span>Confirm Password</span><input name="confirmPassword" type="password" minlength="6" required autocomplete="new-password" placeholder="Confirm password"></label>
      </form>
    `;

  return modalFrame({
    title: hasAdmin ? 'Administrator Login' : 'Initialize Administrator Mode',
    subtitle: hasAdmin ? 'Viewer mode remains read-only until an administrator signs in.' : 'This setup stays on this device and works fully offline.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="admin-auth-form">${hasAdmin ? 'Enter Admin Mode' : 'Create Administrator'}</button>
    `,
    size: 'sm',
  });
}

export function teamFormModal({ team = {}, reciters = [] }) {
  const body = `
    <form class="form-grid" id="team-form" data-form="team">
      ${baseFields(team)}
      <label class="field field-span-2"><span>Team Name</span><input name="name" required maxlength="80" value="${safeText(team.name || '')}" placeholder="Team Noor"></label>
      <label class="field field-span-2"><span>Description</span><textarea name="description" rows="4" placeholder="Describe the team focus, routine, and goals">${safeText(team.description || '')}</textarea></label>
      <label class="field"><span>Assigned Reciter</span><select name="reciterId">${optionList(reciters, team.reciterId, { labelKey: 'fullName', placeholder: 'Assign a reciter' })}</select></label>
      ${imagePicker('logo', 'Team Logo', team.logo)}
    </form>
  `;
  return modalFrame({
    title: team.id ? 'Edit Team' : 'Create Team',
    subtitle: 'Build a beautiful and structured team overview that updates automatically.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="team-form">Save Team</button>
    `,
  });
}

export function reciterFormModal({ reciter = {} }) {
  const body = `
    <form class="form-grid" id="reciter-form" data-form="reciter">
      ${baseFields(reciter)}
      <label class="field field-span-2"><span>Full Name</span><input name="fullName" required value="${safeText(reciter.fullName || '')}" placeholder="Ustadh Abdullah"></label>
      <label class="field"><span>Speciality</span><input name="speciality" value="${safeText(reciter.speciality || '')}" placeholder="Tajweed, revision, retention"></label>
      <label class="field"><span>Phone</span><input name="phone" value="${safeText(reciter.phone || '')}" placeholder="+91 …"></label>
      <label class="field"><span>Email</span><input name="email" type="email" value="${safeText(reciter.email || '')}" placeholder="name@example.com"></label>
      ${imagePicker('photo', 'Profile Photo', reciter.photo)}
      <label class="field field-span-2"><span>Bio</span><textarea name="bio" rows="4" placeholder="Brief teaching profile and strengths">${safeText(reciter.bio || '')}</textarea></label>
    </form>
  `;
  return modalFrame({
    title: reciter.id ? 'Edit Reciter' : 'Add Reciter',
    subtitle: 'Reciters can be assigned across teams and students.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="reciter-form">Save Reciter</button>
    `,
  });
}

export function studentFormModal({ student = {}, teams = [], reciters = [] }) {
  const body = `
    <form class="form-grid" id="student-form" data-form="student">
      ${baseFields(student)}
      <label class="field field-span-2"><span>Full Name</span><input name="fullName" required value="${safeText(student.fullName || '')}" placeholder="Muhammad Yusuf"></label>
      <label class="field"><span>Assigned Team</span><select name="teamId">${optionList(teams, student.teamId, { labelKey: 'name', placeholder: 'Assign to a team' })}</select></label>
      <label class="field"><span>Assigned Reciter</span><select name="reciterId">${optionList(reciters, student.reciterId, { labelKey: 'fullName', placeholder: 'Assign a reciter' })}</select></label>
      ${imagePicker('photo', 'Profile Picture', student.photo)}
      <label class="field field-span-2"><span>Student Notes / Bio</span><textarea name="bio" rows="4" placeholder="Short profile, strengths, or focus areas">${safeText(student.bio || '')}</textarea></label>
    </form>
  `;
  return modalFrame({
    title: student.id ? 'Edit Student' : 'Add Student',
    subtitle: 'Student records persist locally and update all dashboards instantly.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="student-form">Save Student</button>
    `,
  });
}

export function reviewFormModal({ review = {}, teams = [], students = [] }) {
  const participantsText = (review.participants || [])
    .map((participant) => [participant.name || '', participant.role || '', participant.status || ''].join(' | '))
    .join('\n');

  const body = `
    <form class="form-grid" id="review-form" data-form="review">
      ${baseFields(review)}
      <label class="field"><span>Scope</span><select name="scope">
        <option value="team" ${review.scope === 'team' ? 'selected' : ''}>Team</option>
        <option value="student" ${review.scope === 'student' ? 'selected' : ''}>Student</option>
      </select></label>
      <label class="field"><span>Linked Team</span><select name="teamEntityId">${optionList(teams, review.scope === 'team' ? review.entityId : '', { labelKey: 'name', placeholder: 'Select team' })}</select></label>
      <label class="field"><span>Linked Student</span><select name="studentEntityId">${optionList(students, review.scope === 'student' ? review.entityId : '', { labelKey: 'fullName', placeholder: 'Select student' })}</select></label>
      <label class="field"><span>Review Status</span><select name="status">
        <option value="excellent" ${review.status === 'excellent' ? 'selected' : ''}>Excellent</option>
        <option value="steady" ${review.status === 'steady' ? 'selected' : ''}>Steady</option>
        <option value="needs-attention" ${review.status === 'needs-attention' ? 'selected' : ''}>Needs Attention</option>
      </select></label>
      <label class="field"><span>Review Date</span><input name="reviewDate" type="date" value="${safeText(review.reviewDate || today())}"></label>
      <label class="field field-span-2"><span>Review Title</span><input name="title" required value="${safeText(review.title || '')}" placeholder="Weekly team review"></label>
      <label class="field field-span-2"><span>Review Summary</span><textarea name="content" rows="5" required placeholder="Write the review details">${safeText(review.content || '')}</textarea></label>
      <label class="field field-span-2"><span>Participants (one per line)</span><textarea name="participantsText" rows="6" placeholder="Abdul Hadi | Student | Present&#10;Ustadh Abdullah | Reciter | Completed">${safeText(participantsText)}</textarea><small>Format each line as: Name | Role | Status</small></label>
    </form>
  `;
  return modalFrame({
    title: review.id ? 'Edit Review' : 'Create Review',
    subtitle: 'Write team-wise or individual reviews with visible participant names, roles, and statuses.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="review-form">Save Review</button>
    `,
  });
}

export function feedbackFormModal({ feedback = {}, teams = [], students = [], isAdmin = false, defaults = {} }) {
  const scope = feedback.scope || defaults.scope || 'global';
  const entityId = feedback.entityId || defaults.entityId || '';
  const body = `
    <form class="form-grid" id="feedback-form" data-form="feedback">
      ${baseFields(feedback)}
      <label class="field"><span>Your Name</span><input name="authorName" required value="${safeText(feedback.authorName || '')}" placeholder="Parent / Student / Visitor"></label>
      <label class="field"><span>Your Role</span><input name="authorRole" value="${safeText(feedback.authorRole || '')}" placeholder="Parent, Student, Guardian, Visitor"></label>
      <label class="field"><span>Scope</span><select name="scope">
        <option value="global" ${scope === 'global' ? 'selected' : ''}>General</option>
        <option value="team" ${scope === 'team' ? 'selected' : ''}>Team</option>
        <option value="student" ${scope === 'student' ? 'selected' : ''}>Student</option>
      </select></label>
      <label class="field"><span>Linked Team</span><select name="teamEntityId">${optionList(teams, scope === 'team' ? entityId : '', { labelKey: 'name', placeholder: 'Optional team' })}</select></label>
      <label class="field"><span>Linked Student</span><select name="studentEntityId">${optionList(students, scope === 'student' ? entityId : '', { labelKey: 'fullName', placeholder: 'Optional student' })}</select></label>
      ${isAdmin ? `<label class="field"><span>Status</span><select name="status"><option value="new" ${(feedback.status || 'new') === 'new' ? 'selected' : ''}>New</option><option value="reviewed" ${feedback.status === 'reviewed' ? 'selected' : ''}>Reviewed</option><option value="closed" ${feedback.status === 'closed' ? 'selected' : ''}>Closed</option></select></label>` : `<input type="hidden" name="status" value="new">`}
      <label class="field field-span-2"><span>Title</span><input name="title" required value="${safeText(feedback.title || '')}" placeholder="Feedback title"></label>
      <label class="field field-span-2"><span>Feedback</span><textarea name="message" rows="5" required placeholder="Share your feedback">${safeText(feedback.message || '')}</textarea></label>
    </form>
  `;
  return modalFrame({
    title: feedback.id ? 'Edit Feedback' : 'Give Feedback',
    subtitle: isAdmin ? 'Administrators can manage and update feedback status.' : 'Viewers can submit feedback while everything else stays read-only.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="feedback-form">${feedback.id ? 'Save Feedback' : 'Submit Feedback'}</button>
    `,
  });
}

export function noteFormModal({ note = {}, teams = [], students = [] }) {
  const body = `
    <form class="form-grid" id="note-form" data-form="note">
      ${baseFields(note)}
      <label class="field"><span>Scope</span><select name="scope">
        <option value="global" ${note.scope === 'global' ? 'selected' : ''}>Global</option>
        <option value="team" ${note.scope === 'team' ? 'selected' : ''}>Team</option>
        <option value="student" ${note.scope === 'student' ? 'selected' : ''}>Student</option>
      </select></label>
      <label class="field"><span>Linked Team</span><select name="teamEntityId">${optionList(teams, note.scope === 'team' ? note.entityId : '', { labelKey: 'name', placeholder: 'Optional team' })}</select></label>
      <label class="field"><span>Linked Student</span><select name="studentEntityId">${optionList(students, note.scope === 'student' ? note.entityId : '', { labelKey: 'fullName', placeholder: 'Optional student' })}</select></label>
      <label class="field"><span>Severity</span><select name="severity">
        <option value="info" ${note.severity === 'info' ? 'selected' : ''}>Info</option>
        <option value="warning" ${note.severity === 'warning' ? 'selected' : ''}>Warning</option>
        <option value="success" ${note.severity === 'success' ? 'selected' : ''}>Success</option>
      </select></label>
      <label class="field field-span-2"><span>Title</span><input name="title" required value="${safeText(note.title || '')}" placeholder="Weekly observation"></label>
      <label class="field field-span-2"><span>Content</span><textarea name="content" rows="5" required placeholder="Write a clear note">${safeText(note.content || '')}</textarea></label>
    </form>
  `;
  return modalFrame({
    title: note.id ? 'Edit Note' : 'Write Note',
    subtitle: 'Capture team or student observations for quick review later.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="note-form">Save Note</button>
    `,
  });
}

export function complaintFormModal({ complaint = {}, teams = [], students = [] }) {
  const body = `
    <form class="form-grid" id="complaint-form" data-form="complaint">
      ${baseFields(complaint)}
      <label class="field"><span>Scope</span><select name="scope">
        <option value="team" ${complaint.scope === 'team' ? 'selected' : ''}>Team</option>
        <option value="student" ${complaint.scope === 'student' ? 'selected' : ''}>Student</option>
      </select></label>
      <label class="field"><span>Linked Team</span><select name="teamEntityId">${optionList(teams, complaint.scope === 'team' ? complaint.entityId : '', { labelKey: 'name', placeholder: 'Select team' })}</select></label>
      <label class="field"><span>Linked Student</span><select name="studentEntityId">${optionList(students, complaint.scope === 'student' ? complaint.entityId : '', { labelKey: 'fullName', placeholder: 'Select student' })}</select></label>
      <label class="field"><span>Status</span><select name="status">
        <option value="open" ${complaint.status === 'open' ? 'selected' : ''}>Open</option>
        <option value="reviewing" ${complaint.status === 'reviewing' ? 'selected' : ''}>Reviewing</option>
        <option value="resolved" ${complaint.status === 'resolved' ? 'selected' : ''}>Resolved</option>
      </select></label>
      <label class="field"><span>Severity</span><select name="severity">
        <option value="low" ${complaint.severity === 'low' ? 'selected' : ''}>Low</option>
        <option value="medium" ${complaint.severity === 'medium' ? 'selected' : ''}>Medium</option>
        <option value="high" ${complaint.severity === 'high' ? 'selected' : ''}>High</option>
      </select></label>
      <label class="field field-span-2"><span>Title</span><input name="title" required value="${safeText(complaint.title || '')}" placeholder="Issue title"></label>
      <label class="field field-span-2"><span>Details</span><textarea name="content" rows="5" required placeholder="Describe the complaint or concern">${safeText(complaint.content || '')}</textarea></label>
    </form>
  `;
  return modalFrame({
    title: complaint.id ? 'Edit Complaint' : 'Record Complaint',
    subtitle: 'Keep structured records of concerns and resolution status.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="complaint-form">Save Complaint</button>
    `,
  });
}

export function achievementFormModal({ achievement = {}, teams = [], students = [] }) {
  const body = `
    <form class="form-grid" id="achievement-form" data-form="achievement">
      ${baseFields(achievement)}
      <label class="field"><span>Scope</span><select name="scope">
        <option value="team" ${achievement.scope === 'team' ? 'selected' : ''}>Team</option>
        <option value="student" ${achievement.scope === 'student' ? 'selected' : ''}>Student</option>
      </select></label>
      <label class="field"><span>Linked Team</span><select name="teamEntityId">${optionList(teams, achievement.scope === 'team' ? achievement.entityId : '', { labelKey: 'name', placeholder: 'Select team' })}</select></label>
      <label class="field"><span>Linked Student</span><select name="studentEntityId">${optionList(students, achievement.scope === 'student' ? achievement.entityId : '', { labelKey: 'fullName', placeholder: 'Select student' })}</select></label>
      <label class="field"><span>Points Awarded</span><input name="points" type="number" value="${safeText(String(achievement.points || 10))}"></label>
      <label class="field field-span-2"><span>Title</span><input name="title" required value="${safeText(achievement.title || '')}" placeholder="Memorization milestone"></label>
      <label class="field field-span-2"><span>Description</span><textarea name="description" rows="5" required placeholder="Describe the achievement">${safeText(achievement.description || '')}</textarea></label>
    </form>
  `;
  return modalFrame({
    title: achievement.id ? 'Edit Achievement' : 'Add Achievement',
    subtitle: 'Celebrate milestones and automatically reflect them in rankings.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="achievement-form">Save Achievement</button>
    `,
  });
}

export function pointsFormModal({ students = [], teams = [], point = {} }) {
  const body = `
    <form class="form-grid" id="points-form" data-form="points">
      ${baseFields(point)}
      <label class="field"><span>Target Type</span><select name="entityType">
        <option value="student" ${point.entityType === 'student' ? 'selected' : ''}>Student</option>
        <option value="team" ${point.entityType === 'team' ? 'selected' : ''}>Team</option>
      </select></label>
      <label class="field"><span>Student</span><select name="studentEntityId">${optionList(students, point.entityType === 'student' ? point.entityId : '', { labelKey: 'fullName', placeholder: 'Choose student' })}</select></label>
      <label class="field"><span>Team</span><select name="teamEntityId">${optionList(teams, point.entityType === 'team' ? point.entityId : '', { labelKey: 'name', placeholder: 'Choose team' })}</select></label>
      <label class="field"><span>Points</span><input name="points" type="number" required value="${safeText(String(point.points || 0))}" placeholder="Use negative values to remove points"></label>
      <label class="field field-span-2"><span>Reason</span><textarea name="reason" rows="4" required placeholder="Why are points being added or removed?">${safeText(point.reason || '')}</textarea></label>
    </form>
  `;
  return modalFrame({
    title: point.id ? 'Edit Point Adjustment' : 'Adjust Points',
    subtitle: 'Award or remove points independently from progress records.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="points-form">Save Adjustment</button>
    `,
  });
}

export function progressFormModal({ progress = {}, students = [], teams = [] }) {
  const body = `
    <form class="form-grid" id="progress-form" data-form="progress">
      ${baseFields(progress)}
      <label class="field"><span>Date</span><input name="date" type="date" required value="${safeText(progress.date || today())}"></label>
      <label class="field"><span>Student</span><select name="studentId" required>${optionList(students, progress.studentId, { labelKey: 'fullName', placeholder: 'Select student' })}</select></label>
      <label class="field"><span>Team</span><select name="teamId">${optionList(teams, progress.teamId, { labelKey: 'name', placeholder: 'Select team' })}</select></label>
      <label class="field"><span>Surah</span><input name="surah" value="${safeText(progress.surah || '')}" placeholder="Surah name"></label>
      <label class="field"><span>Juz</span><input name="juz" type="number" min="1" max="30" value="${safeText(String(progress.juz || ''))}" placeholder="1"></label>
      <label class="field"><span>Page</span><input name="page" type="number" min="1" value="${safeText(String(progress.page || ''))}" placeholder="Page number"></label>
      <label class="field"><span>Memorization</span><input name="memorization" value="${safeText(progress.memorization || '')}" placeholder="e.g. 2 pages"></label>
      <label class="field"><span>Revision</span><input name="revision" value="${safeText(progress.revision || '')}" placeholder="e.g. 4 pages"></label>
      <label class="field"><span>Fluency</span><input name="fluency" type="number" min="1" max="5" value="${safeText(String(progress.fluency || 3))}"></label>
      <label class="field"><span>Tajweed</span><input name="tajweed" type="number" min="1" max="5" value="${safeText(String(progress.tajweed || 3))}"></label>
      <label class="field"><span>Mistakes</span><input name="mistakes" type="number" min="0" value="${safeText(String(progress.mistakes || 0))}"></label>
      <label class="field"><span>Attendance</span><select name="attendanceStatus">
        <option value="present" ${progress.attendanceStatus === 'present' ? 'selected' : ''}>Present</option>
        <option value="late" ${progress.attendanceStatus === 'late' ? 'selected' : ''}>Late</option>
        <option value="absent" ${progress.attendanceStatus === 'absent' ? 'selected' : ''}>Absent</option>
        <option value="excused" ${progress.attendanceStatus === 'excused' ? 'selected' : ''}>Excused</option>
      </select></label>
      <label class="field"><span>Points</span><input name="points" type="number" value="${safeText(String(progress.points || 0))}" placeholder="Daily points"></label>
      <label class="field field-span-2"><span>Notes</span><textarea name="notes" rows="4" placeholder="Observations, corrections, and reminders">${safeText(progress.notes || '')}</textarea></label>
    </form>
  `;
  return modalFrame({
    title: progress.id ? 'Edit Daily Progress' : 'Record Daily Progress',
    subtitle: 'Memorization, revision, attendance, and point changes in one flow.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="progress-form">Save Progress</button>
    `,
    size: 'xl',
  });
}

export function announcementFormModal({ announcement = {} }) {
  const body = `
    <form class="form-grid" id="announcement-form" data-form="announcement">
      ${baseFields(announcement)}
      <label class="field field-span-2"><span>Title</span><input name="title" required value="${safeText(announcement.title || '')}" placeholder="Weekly announcement"></label>
      <label class="field field-span-2"><span>Content</span><textarea name="content" rows="5" required placeholder="Write the announcement">${safeText(announcement.content || '')}</textarea></label>
    </form>
  `;
  return modalFrame({
    title: announcement.id ? 'Edit Announcement' : 'Create Announcement',
    subtitle: 'Announcements appear on the dashboard for all viewers.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="announcement-form">Save Announcement</button>
    `,
  });
}

export function bulkAttendanceModal({ teams = [], students = [], selectedDate = today() }) {
  const groupedRows = students
    .map(
      (student) => `
      <tr>
        <td>${safeText(student.fullName)}</td>
        <td>${safeText(student.team?.name || 'Unassigned')}</td>
        <td>
          <select name="status-${safeText(student.id)}">
            <option value="present">Present</option>
            <option value="late">Late</option>
            <option value="absent">Absent</option>
            <option value="excused">Excused</option>
          </select>
        </td>
        <td><input name="notes-${safeText(student.id)}" placeholder="Optional note"></td>
      </tr>`,
    )
    .join('');

  const body = `
    <form class="form-grid" id="bulk-attendance-form" data-form="attendance-bulk">
      <label class="field"><span>Date</span><input name="date" type="date" value="${safeText(selectedDate)}"></label>
      <label class="field"><span>Team Focus</span><select name="teamFilter">${optionList(teams, '', { labelKey: 'name', placeholder: 'All teams' })}</select></label>
      <div class="field field-span-2 table-field">
        <span>Attendance Roster</span>
        <div class="table-wrap">
          <table class="data-table compact-table">
            <thead><tr><th>Student</th><th>Team</th><th>Status</th><th>Note</th></tr></thead>
            <tbody>${groupedRows}</tbody>
          </table>
        </div>
      </div>
    </form>
  `;
  return modalFrame({
    title: 'Record Attendance',
    subtitle: 'Bulk save attendance for all visible students.',
    body,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-primary" type="submit" form="bulk-attendance-form">Save Attendance</button>
    `,
    size: 'xl',
  });
}

export function confirmModal({ title, description, confirmAction, confirmLabel = 'Confirm', tone = 'danger' }) {
  return modalFrame({
    title,
    body: `<p class="confirm-text">${safeText(description)}</p>`,
    actions: `
      <button class="button button-ghost" type="button" data-close-modal>Cancel</button>
      <button class="button button-${tone}" type="button" data-action="${safeText(confirmAction)}">${safeText(confirmLabel)}</button>
    `,
    size: 'sm',
  });
}

export function fabConfig(section, isAdmin) {
  if (!isAdmin) return null;
  const mapping = {
    dashboard: { label: 'Announcement', action: 'open-announcement-modal', iconName: 'plus' },
    teams: { label: 'Team', action: 'open-team-modal', iconName: 'plus' },
    students: { label: 'Student', action: 'open-student-modal', iconName: 'plus' },
    reciters: { label: 'Reciter', action: 'open-reciter-modal', iconName: 'plus' },
    attendance: { label: 'Attendance', action: 'open-attendance-modal', iconName: 'plus' },
    memorization: { label: 'Progress', action: 'open-progress-modal', iconName: 'plus' },
    revision: { label: 'Progress', action: 'open-progress-modal', iconName: 'plus' },
    leaderboard: { label: 'Points', action: 'open-points-modal', iconName: 'plus' },
    reviews: { label: 'Review', action: 'open-review-modal', iconName: 'plus' },
    notes: { label: 'Note', action: 'open-note-modal', iconName: 'plus' },
    complaints: { label: 'Complaint', action: 'open-complaint-modal', iconName: 'plus' },
    achievements: { label: 'Achievement', action: 'open-achievement-modal', iconName: 'plus' },
    reports: { label: 'Export', action: 'export-report', iconName: 'download' },
    settings: { label: 'Backup', action: 'export-data', iconName: 'download' },
    profile: { label: 'Profile', action: 'focus-profile', iconName: 'edit' },
  };
  return mapping[section] || { label: 'Add', action: 'noop', iconName: 'plus' };
}

export function quickActionGroup(section, isAdmin) {
  const config = fabConfig(section, isAdmin);
  if (!config) return '';
  return actionButton({ label: config.label, action: config.action, iconName: config.iconName });
}
