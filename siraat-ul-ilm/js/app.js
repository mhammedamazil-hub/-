import { adminModal, achievementFormModal, announcementFormModal, bulkAttendanceModal, complaintFormModal, confirmModal, feedbackFormModal, noteFormModal, pointsFormModal, progressFormModal, reciterFormModal, reviewFormModal, studentFormModal, teamFormModal } from './forms.js';
import { enrichData, buildSearchIndex, filterSearchIndex, buildPrintableReportHtml, getReportData } from './selectors.js';
import {
  authenticateAdmin,
  changeAdminPassword,
  createAdminAccount,
  deleteEntity,
  exportDataset,
  getAppData,
  importDataset,
  loadSampleData,
  saveAnnouncement,
  saveAttendanceEntries,
  saveEntity,
  savePointAdjustment,
  saveProgressRecord,
  saveSettings,
  updateAdminProfile,
  setTheme,
  resetApplicationData,
} from './store.js';
import { renderAccessGateway, renderCommandPalette, renderFab, renderSection } from './views.js';
import { downloadFile, fileToDataUrl, readJsonFile, safeText, SECTION_TITLES, setDeep, today } from './utils.js';

export class SiraatApp {
  constructor() {
    const persistedMode = sessionStorage.getItem('siraat-session-mode') || (sessionStorage.getItem('siraat-admin-active') === '1' ? 'admin' : '');

    this.state = {
      currentSection: location.hash.replace('#', '') || 'dashboard',
      sessionMode: persistedMode,
      isAdmin: persistedMode === 'admin',
      viewerAlias: sessionStorage.getItem('siraat-viewer-alias') || '',
      authTab: sessionStorage.getItem('siraat-auth-tab') || 'signin',
      currentAdminId: sessionStorage.getItem('siraat-admin-id') || '',
      filters: {
        teams: '',
        students: '',
        reciters: '',
        reviews: '',
        notes: '',
        complaints: '',
        achievements: '',
      },
      selectedTeamId: sessionStorage.getItem('siraat-selected-team') || '',
      selectedStudentId: sessionStorage.getItem('siraat-selected-student') || '',
      attendanceDate: today(),
      reportFilters: {},
    };

    this.installPrompt = null;
    this.pendingAction = null;
    this.commandOpen = false;
    this.searchIndex = [];
  }

  async init() {
    this.cacheDom();
    this.bindEvents();
    await this.refreshData();
    this.applyTheme(this.enriched.settings?.theme || 'dark', false);
    this.hideLoadingScreen();
    this.render();
  }

  cacheDom() {
    this.dom = {
      body: document.body,
      root: document.documentElement,
      authRoot: document.getElementById('auth-root'),
      shell: document.getElementById('app-shell'),
      view: document.getElementById('view'),
      modalRoot: document.getElementById('modal-root'),
      toastRoot: document.getElementById('toast-root'),
      commandRoot: document.getElementById('command-root'),
      loading: document.getElementById('loading-screen'),
      sectionTitle: document.getElementById('current-section-title'),
      sectionSubtitle: document.getElementById('current-section-subtitle'),
      institutionName: document.getElementById('institution-name'),
      roleBadge: document.getElementById('role-badge'),
      adminButton: document.getElementById('admin-toggle-button'),
      installButton: document.getElementById('install-button'),
      themeButton: document.getElementById('theme-toggle-button'),
      sidebar: document.getElementById('sidebar'),
      sidebarBackdrop: document.getElementById('sidebar-backdrop'),
      navItems: Array.from(document.querySelectorAll('[data-nav-section]')),
      menuButton: document.getElementById('mobile-menu-button'),
      fabRoot: document.getElementById('fab-root'),
    };
  }

  bindEvents() {
    window.addEventListener('hashchange', () => {
      const hash = location.hash.replace('#', '') || 'dashboard';
      this.state.currentSection = hash;
      this.render();
    });

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.installPrompt = event;
      this.dom.installButton.hidden = false;
    });

    document.addEventListener('click', (event) => this.handleClick(event));
    document.addEventListener('submit', (event) => this.handleSubmit(event));
    document.addEventListener('input', (event) => this.handleInput(event));
    document.addEventListener('change', (event) => this.handleChange(event));
    document.addEventListener('keydown', (event) => this.handleKeydown(event));
  }

  async refreshData() {
    const data = await getAppData();
    this.rawData = data;
    this.enriched = enrichData(data);
    this.searchIndex = buildSearchIndex(this.enriched);

    const admin = this.enriched.admins.find((item) => item.id === this.state.currentAdminId);
    if (this.state.sessionMode === 'admin' && !admin) {
      this.endSession();
    }
    this.currentAdmin = this.enriched.admins.find((item) => item.id === this.state.currentAdminId) || null;
  }

  render() {
    const { currentSection } = this.state;
    if (!SECTION_TITLES[currentSection]) {
      this.state.currentSection = 'dashboard';
    }

    const institutionName = this.enriched.settings?.institutionName || 'Siraat ul Ilm';
    this.dom.institutionName.textContent = institutionName;
    this.dom.themeButton.innerHTML = `<span>${this.enriched.settings?.theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>`;

    if (!this.state.sessionMode) {
      this.dom.body.classList.add('auth-active');
      this.dom.authRoot.innerHTML = renderAccessGateway({
        institutionName,
        hasAdmin: this.enriched.admins.length > 0,
        authTab: this.state.authTab,
      });
      this.dom.view.innerHTML = '';
      this.dom.fabRoot.innerHTML = '';
      this.dom.roleBadge.textContent = 'Locked';
      this.dom.roleBadge.className = 'role-badge role-viewer';
      this.dom.sectionTitle.textContent = 'Access';
      this.dom.sectionSubtitle.textContent = 'Enter any local credentials to continue in viewer mode, or use the administrator credentials to unlock editing.';
      if (this.dom.adminButton) {
        this.dom.adminButton.hidden = true;
        this.dom.adminButton.setAttribute('aria-hidden', 'true');
      }
      this.closeCommandPalette();
      this.closeSidebar();
      return;
    }

    this.dom.body.classList.remove('auth-active');
    this.dom.authRoot.innerHTML = '';

    this.dom.sectionTitle.textContent = SECTION_TITLES[this.state.currentSection] || 'Dashboard';
    this.dom.sectionSubtitle.textContent = this.state.isAdmin
      ? 'Administrator mode is active. All changes save locally.'
      : 'Viewer mode is active. Public records are visible while editing stays locked.';
    this.dom.roleBadge.textContent = this.state.isAdmin ? 'Administrator' : 'Viewer';
    this.dom.roleBadge.className = `role-badge ${this.state.isAdmin ? 'role-admin' : 'role-viewer'}`;
    if (this.dom.adminButton) {
      this.dom.adminButton.hidden = false;
      this.dom.adminButton.removeAttribute('aria-hidden');
      this.dom.adminButton.innerHTML = '<span>Logout</span>';
      this.dom.adminButton.dataset.action = 'logout-session';
    }

    this.dom.navItems.forEach((item) => item.classList.toggle('is-active', item.dataset.navSection === this.state.currentSection));
    this.dom.view.innerHTML = renderSection(this);
    this.dom.fabRoot.innerHTML = renderFab(this.state.currentSection, this.state.isAdmin);

    if (this.commandOpen) {
      this.openCommandPalette();
    }

    this.closeSidebar();
    this.animateCounters();
  }

  handleInput(event) {
    const filterSection = event.target.dataset.filterInput;
    if (filterSection) {
      const cursor = event.target.selectionStart || event.target.value.length;
      this.state.filters[filterSection] = event.target.value;
      this.render();
      const nextInput = this.dom.view.querySelector(`[data-filter-input="${filterSection}"]`);
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(cursor, cursor);
      }
      return;
    }

    if (event.target.id === 'command-search-input') {
      this.renderCommandResults(event.target.value);
    }
  }

  handleChange(event) {
    if (event.target.dataset.reportFilter) {
      this.state.reportFilters[event.target.dataset.reportFilter] = event.target.value;
      this.render();
      return;
    }

    if (event.target.matches('input[type="file"]')) {
      this.handleFileSelection(event.target);
      return;
    }

    if (event.target.dataset.action === 'set-attendance-date') {
      this.state.attendanceDate = event.target.value || today();
      this.render();
      return;
    }
  }

  async handleClick(event) {
    const actionable = event.target.closest('[data-action], [data-nav-section], [data-close-modal], [data-close-command]');
    if (!actionable) return;

    if (actionable.closest('.button, .icon-button, .fab, .nav-item, .command-result')) {
      this.createRipple(actionable, event);
    }

    if (actionable.dataset.navSection) {
      this.navigate(actionable.dataset.navSection);
      return;
    }

    if (actionable.hasAttribute('data-close-modal')) {
      this.closeModal();
      return;
    }

    if (actionable.hasAttribute('data-close-command')) {
      this.closeCommandPalette();
      return;
    }

    const { action } = actionable.dataset;
    switch (action) {
      case 'toggle-sidebar':
        this.toggleSidebar();
        break;
      case 'toggle-theme':
        await this.toggleTheme();
        break;
      case 'open-command':
        this.openCommandPalette();
        break;
      case 'set-auth-tab':
        this.state.authTab = actionable.dataset.tab || 'signin';
        sessionStorage.setItem('siraat-auth-tab', this.state.authTab);
        this.render();
        break;
      case 'open-admin-modal':
        this.openModal(adminModal({ hasAdmin: this.enriched.admins.length > 0 }));
        break;
      case 'logout-admin':
      case 'logout-session':
        this.endSession();
        this.toast('You have been logged out.', 'info');
        break;
      case 'install-app':
        await this.promptInstall();
        break;
      case 'select-team':
        this.state.selectedTeamId = actionable.dataset.id;
        sessionStorage.setItem('siraat-selected-team', this.state.selectedTeamId);
        this.render();
        break;
      case 'select-student':
        this.state.selectedStudentId = actionable.dataset.id;
        sessionStorage.setItem('siraat-selected-student', this.state.selectedStudentId);
        this.render();
        break;
      case 'jump-student':
        this.state.selectedStudentId = actionable.dataset.id;
        sessionStorage.setItem('siraat-selected-student', this.state.selectedStudentId);
        this.navigate('students');
        break;
      case 'open-team-modal':
        this.requireAdmin() && this.openModal(teamFormModal({ reciters: this.enriched.reciters }));
        break;
      case 'edit-team':
        this.requireAdmin() && this.openModal(teamFormModal({ team: this.enriched.maps.teams.get(actionable.dataset.id), reciters: this.enriched.reciters }));
        break;
      case 'delete-team':
        this.requireAdmin() && this.askDelete('teams', actionable.dataset.id, 'Delete this team? Students will become unassigned and related team records will be removed.');
        break;
      case 'open-student-modal':
        this.requireAdmin() && this.openModal(studentFormModal({ teams: this.enriched.teams, reciters: this.enriched.reciters }));
        break;
      case 'edit-student':
        this.requireAdmin() && this.openModal(studentFormModal({ student: this.enriched.maps.students.get(actionable.dataset.id), teams: this.enriched.teams, reciters: this.enriched.reciters }));
        break;
      case 'delete-student':
        this.requireAdmin() && this.askDelete('students', actionable.dataset.id, 'Delete this student and all linked attendance, progress, points, notes, complaints, and achievements?');
        break;
      case 'open-reciter-modal':
        this.requireAdmin() && this.openModal(reciterFormModal({}));
        break;
      case 'edit-reciter':
        this.requireAdmin() && this.openModal(reciterFormModal({ reciter: this.enriched.maps.reciters.get(actionable.dataset.id) }));
        break;
      case 'delete-reciter':
        this.requireAdmin() && this.askDelete('reciters', actionable.dataset.id, 'Delete this reciter? Linked teams and students will become unassigned.');
        break;
      case 'open-note-modal':
        this.requireAdmin() && this.openModal(noteFormModal({ teams: this.enriched.teams, students: this.enriched.students }));
        break;
      case 'edit-note':
        this.requireAdmin() && this.openModal(noteFormModal({ note: this.enriched.notes.find((item) => item.id === actionable.dataset.id), teams: this.enriched.teams, students: this.enriched.students }));
        break;
      case 'delete-note':
        this.requireAdmin() && this.askDelete('notes', actionable.dataset.id, 'Delete this note permanently?');
        break;
      case 'open-complaint-modal':
        this.requireAdmin() && this.openModal(complaintFormModal({ teams: this.enriched.teams, students: this.enriched.students }));
        break;
      case 'edit-complaint':
        this.requireAdmin() && this.openModal(complaintFormModal({ complaint: this.enriched.complaints.find((item) => item.id === actionable.dataset.id), teams: this.enriched.teams, students: this.enriched.students }));
        break;
      case 'delete-complaint':
        this.requireAdmin() && this.askDelete('complaints', actionable.dataset.id, 'Delete this complaint record permanently?');
        break;
      case 'open-achievement-modal':
        this.requireAdmin() && this.openModal(achievementFormModal({ teams: this.enriched.teams, students: this.enriched.students }));
        break;
      case 'edit-achievement':
        this.requireAdmin() && this.openModal(achievementFormModal({ achievement: this.enriched.achievements.find((item) => item.id === actionable.dataset.id), teams: this.enriched.teams, students: this.enriched.students }));
        break;
      case 'delete-achievement':
        this.requireAdmin() && this.askDelete('achievements', actionable.dataset.id, 'Delete this achievement permanently?');
        break;
      case 'open-points-modal':
        this.requireAdmin() && this.openModal(pointsFormModal({ students: this.enriched.students, teams: this.enriched.teams }));
        break;
      case 'open-review-modal':
        this.requireAdmin() && this.openModal(reviewFormModal({ review: actionable.dataset.scope ? { scope: actionable.dataset.scope, entityId: actionable.dataset.id || '', reviewDate: today() } : {}, teams: this.enriched.teams, students: this.enriched.students }));
        break;
      case 'edit-review':
        this.requireAdmin() && this.openModal(reviewFormModal({ review: this.enriched.reviews.find((item) => item.id === actionable.dataset.id), teams: this.enriched.teams, students: this.enriched.students }));
        break;
      case 'delete-review':
        this.requireAdmin() && this.askDelete('reviews', actionable.dataset.id, 'Delete this review permanently?');
        break;
      case 'open-feedback-modal':
        this.openModal(feedbackFormModal({ teams: this.enriched.teams, students: this.enriched.students, isAdmin: this.state.isAdmin, defaults: this.getFeedbackDefaults(actionable.dataset.scope, actionable.dataset.id) }));
        break;
      case 'edit-feedback':
        this.requireAdmin() && this.openModal(feedbackFormModal({ feedback: this.enriched.feedback.find((item) => item.id === actionable.dataset.id), teams: this.enriched.teams, students: this.enriched.students, isAdmin: true }));
        break;
      case 'delete-feedback':
        this.requireAdmin() && this.askDelete('feedback', actionable.dataset.id, 'Delete this feedback permanently?');
        break;
      case 'open-progress-modal':
        this.requireAdmin() && this.openModal(progressFormModal({ students: this.enriched.students, teams: this.enriched.teams }));
        break;
      case 'open-announcement-modal':
        this.requireAdmin() && this.openModal(announcementFormModal({}));
        break;
      case 'open-attendance-modal':
        this.requireAdmin() && this.openModal(bulkAttendanceModal({ teams: this.enriched.teams, students: this.enriched.students, selectedDate: this.state.attendanceDate }));
        break;
      case 'export-data':
        await this.exportBackup();
        break;
      case 'trigger-import':
        this.requireAdmin() && document.getElementById('backup-import-input')?.click();
        break;
      case 'load-sample-data':
        this.requireAdmin() && this.askSimpleAction('sample', 'Load sample dataset?', 'This will replace current attendance, progress, notes, complaints, achievements, and team records with a realistic sample dataset.');
        break;
      case 'confirm-reset':
        this.requireAdmin() && this.askSimpleAction('reset', 'Reset all application data?', 'This clears application records while preserving the current administrator account and settings.');
        break;
      case 'confirm-delete':
        if (this.pendingAction?.type === 'delete') {
          await deleteEntity(this.pendingAction.store, this.pendingAction.id);
          await this.afterMutation('Record deleted successfully.', this.pendingAction.store);
        }
        this.pendingAction = null;
        this.closeModal();
        break;
      case 'confirm-sample':
        await loadSampleData();
        await this.afterMutation('Sample dataset loaded.', 'dashboard');
        this.pendingAction = null;
        this.closeModal();
        break;
      case 'confirm-reset-run':
        await resetApplicationData({ preserveAdmins: true });
        await this.afterMutation('Application data reset successfully.', 'dashboard');
        this.pendingAction = null;
        this.closeModal();
        break;
      case 'export-report':
        await this.exportReport();
        break;
      case 'clear-report-filters':
        this.state.reportFilters = {};
        this.render();
        break;
      case 'focus-profile':
        this.navigate('profile');
        break;
      case 'command-select':
        this.handleCommandSelection(actionable.dataset.section, actionable.dataset.type, actionable.dataset.id);
        break;
      default:
        break;
    }
  }

  async handleSubmit(event) {
    const form = event.target;
    if (!form.dataset.form) return;
    event.preventDefault();

    try {
      switch (form.dataset.form) {
        case 'access-gateway':
          await this.submitAccessGateway(form);
          break;
        case 'admin-login':
          await this.submitAdminLogin(form);
          break;
        case 'admin-setup':
          await this.submitAdminSetup(form);
          break;
        case 'team':
          await this.submitTeamForm(form);
          break;
        case 'student':
          await this.submitStudentForm(form);
          break;
        case 'reciter':
          await this.submitReciterForm(form);
          break;
        case 'review':
          await this.submitReviewForm(form);
          break;
        case 'feedback':
          await this.submitFeedbackForm(form);
          break;
        case 'note':
          await this.submitNoteForm(form);
          break;
        case 'complaint':
          await this.submitComplaintForm(form);
          break;
        case 'achievement':
          await this.submitAchievementForm(form);
          break;
        case 'points':
          await this.submitPointsForm(form);
          break;
        case 'progress':
          await this.submitProgressForm(form);
          break;
        case 'announcement':
          await this.submitAnnouncementForm(form);
          break;
        case 'attendance-bulk':
          await this.submitAttendanceForm(form);
          break;
        case 'settings':
          await this.submitSettingsForm(form);
          break;
        case 'admin-profile':
          await this.submitAdminProfile(form);
          break;
        case 'admin-password':
          await this.submitAdminPassword(form);
          break;
        default:
          break;
      }
    } catch (error) {
      console.error(error);
      this.toast(error.message || 'Something went wrong.', 'error');
    }
  }

  async submitAccessGateway(form) {
    const data = new FormData(form);
    const username = String(data.get('username') || '').trim();
    const password = String(data.get('password') || '').trim();

    if (this.enriched.admins.length > 0) {
      try {
        const admin = await authenticateAdmin({ username, password });
        this.setAdminSession(admin.id);
        await this.refreshData();
        this.render();
        this.toast(`Administrator mode unlocked. Welcome, ${admin.displayName}.`, 'success');
        return;
      } catch (error) {
        // Fall through to viewer mode intentionally.
      }
    }

    this.startViewerSession(username || 'Guest Viewer');
    this.render();
    this.toast('Viewer session started.', 'info');
  }

  async submitAdminLogin(form) {
    const data = new FormData(form);
    const admin = await authenticateAdmin({ username: data.get('username'), password: data.get('password') });
    this.setAdminSession(admin.id);
    await this.refreshData();
    this.render();
    this.closeModal();
    this.toast(`Welcome back, ${admin.displayName}.`, 'success');
  }

  async submitAdminSetup(form) {
    const data = new FormData(form);
    const password = String(data.get('password') || '');
    if (password !== String(data.get('confirmPassword') || '')) {
      throw new Error('Passwords do not match.');
    }
    const admin = await createAdminAccount({
      username: data.get('username'),
      password,
      displayName: data.get('displayName'),
    });
    this.setAdminSession(admin.id);
    await this.refreshData();
    this.render();
    this.closeModal();
    this.toast('Administrator created and signed in.', 'success');
  }

  async submitTeamForm(form) {
    this.ensureAdminOrThrow();
    const payload = await this.collectEntityForm(form, ['logo']);
    const saved = await saveEntity('teams', payload, { activityTitle: payload.id ? 'Team updated' : 'Team created' });
    this.state.selectedTeamId = saved.id;
    sessionStorage.setItem('siraat-selected-team', saved.id);
    await this.afterMutation('Team saved successfully.', 'teams');
  }

  async submitStudentForm(form) {
    this.ensureAdminOrThrow();
    const payload = await this.collectEntityForm(form, ['photo']);
    if (!payload.reciterId && payload.teamId) {
      payload.reciterId = this.enriched.maps.teams.get(payload.teamId)?.reciterId || '';
    }
    const saved = await saveEntity('students', payload, { activityTitle: payload.id ? 'Student updated' : 'Student created' });
    this.state.selectedStudentId = saved.id;
    sessionStorage.setItem('siraat-selected-student', saved.id);
    await this.afterMutation('Student saved successfully.', 'students');
  }

  async submitReciterForm(form) {
    this.ensureAdminOrThrow();
    const payload = await this.collectEntityForm(form, ['photo']);
    await saveEntity('reciters', payload, { activityTitle: payload.id ? 'Reciter updated' : 'Reciter created' });
    await this.afterMutation('Reciter saved successfully.', 'reciters');
  }

  async submitReviewForm(form) {
    this.ensureAdminOrThrow();
    const payload = this.formDataToObject(form);
    payload.entityId = payload.scope === 'team' ? payload.teamEntityId : payload.studentEntityId;
    payload.participants = String(payload.participantsText || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [name = '', role = '', status = ''] = line.split('|').map((part) => part.trim());
        return { name, role, status };
      })
      .filter((participant) => participant.name || participant.role || participant.status);
    delete payload.participantsText;
    delete payload.teamEntityId;
    delete payload.studentEntityId;
    await saveEntity('reviews', payload, { activityTitle: payload.id ? 'Review updated' : 'Review created' });
    await this.afterMutation('Review saved successfully.', 'reviews');
  }

  async submitFeedbackForm(form) {
    const payload = this.formDataToObject(form);
    payload.entityId = payload.scope === 'team' ? payload.teamEntityId : payload.scope === 'student' ? payload.studentEntityId : 'global';
    if (!this.state.isAdmin) {
      delete payload.id;
      payload.status = 'new';
    }
    delete payload.teamEntityId;
    delete payload.studentEntityId;
    await saveEntity('feedback', payload, { activityTitle: payload.id ? 'Feedback updated' : 'Feedback submitted' });
    await this.afterMutation(this.state.isAdmin ? 'Feedback saved successfully.' : 'Feedback submitted successfully.', 'reviews');
  }

  async submitNoteForm(form) {
    this.ensureAdminOrThrow();
    const payload = this.formDataToObject(form);
    payload.entityId = payload.scope === 'team' ? payload.teamEntityId : payload.scope === 'student' ? payload.studentEntityId : 'global';
    delete payload.teamEntityId;
    delete payload.studentEntityId;
    await saveEntity('notes', payload, { activityTitle: payload.id ? 'Note updated' : 'Note created' });
    await this.afterMutation('Note saved successfully.', 'notes');
  }

  async submitComplaintForm(form) {
    this.ensureAdminOrThrow();
    const payload = this.formDataToObject(form);
    payload.entityId = payload.scope === 'team' ? payload.teamEntityId : payload.studentEntityId;
    delete payload.teamEntityId;
    delete payload.studentEntityId;
    await saveEntity('complaints', payload, { activityTitle: payload.id ? 'Complaint updated' : 'Complaint created' });
    await this.afterMutation('Complaint saved successfully.', 'complaints');
  }

  async submitAchievementForm(form) {
    this.ensureAdminOrThrow();
    const payload = this.formDataToObject(form);
    payload.entityId = payload.scope === 'team' ? payload.teamEntityId : payload.studentEntityId;
    payload.points = Number(payload.points || 0);
    delete payload.teamEntityId;
    delete payload.studentEntityId;
    await saveEntity('achievements', payload, { activityTitle: payload.id ? 'Achievement updated' : 'Achievement created' });
    await this.afterMutation('Achievement saved successfully.', 'achievements');
  }

  async submitPointsForm(form) {
    this.ensureAdminOrThrow();
    const payload = this.formDataToObject(form);
    payload.entityId = payload.entityType === 'team' ? payload.teamEntityId : payload.studentEntityId;
    payload.points = Number(payload.points || 0);
    delete payload.teamEntityId;
    delete payload.studentEntityId;
    await savePointAdjustment(payload);
    await this.afterMutation('Points adjusted successfully.', 'leaderboard');
  }

  async submitProgressForm(form) {
    this.ensureAdminOrThrow();
    const payload = this.formDataToObject(form);
    const student = this.enriched.maps.students.get(payload.studentId);
    payload.teamId = payload.teamId || student?.teamId || '';
    payload.juz = Number(payload.juz || 0);
    payload.page = Number(payload.page || 0);
    payload.fluency = Number(payload.fluency || 0);
    payload.tajweed = Number(payload.tajweed || 0);
    payload.mistakes = Number(payload.mistakes || 0);
    payload.points = Number(payload.points || 0);
    await saveProgressRecord(payload);
    await this.afterMutation('Progress recorded successfully.', this.state.currentSection);
  }

  async submitAnnouncementForm(form) {
    this.ensureAdminOrThrow();
    const payload = this.formDataToObject(form);
    await saveAnnouncement(payload);
    await this.afterMutation('Announcement saved successfully.', 'dashboard');
  }

  async submitAttendanceForm(form) {
    this.ensureAdminOrThrow();
    const data = new FormData(form);
    const date = data.get('date') || this.state.attendanceDate;
    const entries = this.enriched.students.map((student) => ({
      date,
      studentId: student.id,
      teamId: student.teamId,
      status: data.get(`status-${student.id}`) || 'present',
      notes: data.get(`notes-${student.id}`) || '',
    }));
    await saveAttendanceEntries(entries);
    this.state.attendanceDate = date;
    await this.afterMutation('Attendance saved successfully.', 'attendance');
  }

  async submitSettingsForm(form) {
    this.ensureAdminOrThrow();
    const raw = this.formDataToObject(form);
    const patch = {};
    Object.entries(raw).forEach(([key, value]) => setDeep(patch, key, value));
    patch.reportDefaults = patch.reportDefaults || {};
    if (patch.reportDefaults.rangeDays) patch.reportDefaults.rangeDays = Number(patch.reportDefaults.rangeDays);
    const settings = await saveSettings(patch);
    this.applyTheme(settings.theme || 'dark');
    await this.afterMutation('Settings saved successfully.', 'settings', false);
  }

  async submitAdminProfile(form) {
    this.ensureAdminOrThrow();
    const raw = this.formDataToObject(form);
    await updateAdminProfile(raw.id, { displayName: raw.displayName });
    await this.afterMutation('Administrator profile updated.', 'profile');
  }

  async submitAdminPassword(form) {
    this.ensureAdminOrThrow();
    const raw = this.formDataToObject(form);
    if (raw.newPassword !== raw.confirmPassword) {
      throw new Error('New passwords do not match.');
    }
    await changeAdminPassword(raw.id, raw.currentPassword, raw.newPassword);
    form.reset();
    this.toast('Password updated successfully.', 'success');
  }

  formDataToObject(form) {
    const data = new FormData(form);
    const object = {};
    for (const [key, value] of data.entries()) {
      if (key.endsWith('File')) continue;
      object[key] = typeof value === 'string' ? value.trim() : value;
    }
    return object;
  }

  async collectEntityForm(form, imageFields = []) {
    const data = new FormData(form);
    const object = {};
    for (const [key, value] of data.entries()) {
      if (key.endsWith('File')) continue;
      object[key] = typeof value === 'string' ? value.trim() : value;
    }

    for (const fieldName of imageFields) {
      const fileInput = form.querySelector(`[name="${fieldName}File"]`);
      if (fileInput?.files?.[0]) {
        object[fieldName] = await fileToDataUrl(fileInput.files[0]);
      }
    }

    return object;
  }

  async handleFileSelection(input) {
    if (input.id === 'backup-import-input') {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const payload = await readJsonFile(file);
        await importDataset(payload, { preserveAdmins: true });
        await this.afterMutation('Backup imported successfully.', 'dashboard');
        input.value = '';
      } catch (error) {
        console.error(error);
        this.toast(error.message || 'Failed to import backup.', 'error');
      }
      return;
    }

    const hidden = input.parentElement?.querySelector(`input[type="hidden"][name="${input.name.replace('File', '')}"]`);
    if (hidden && input.files?.[0]) {
      hidden.value = await fileToDataUrl(input.files[0]);
      this.toast('Image selected and ready to save.', 'info');
    }
  }

  navigate(section) {
    this.state.currentSection = section;
    location.hash = section;
    this.render();
  }

  handleCommandSelection(section, type, id) {
    if (type === 'team') {
      this.state.selectedTeamId = id;
      sessionStorage.setItem('siraat-selected-team', id);
    }
    if (type === 'student') {
      this.state.selectedStudentId = id;
      sessionStorage.setItem('siraat-selected-student', id);
    }
    this.navigate(section);
    this.closeCommandPalette();
  }

  getFeedbackDefaults(scope, id) {
    if (scope === 'team' && id) return { scope: 'team', entityId: id };
    if (scope === 'student' && id) return { scope: 'student', entityId: id };
    if (this.state.currentSection === 'teams' && this.state.selectedTeamId) return { scope: 'team', entityId: this.state.selectedTeamId };
    if (this.state.currentSection === 'students' && this.state.selectedStudentId) return { scope: 'student', entityId: this.state.selectedStudentId };
    return { scope: 'global', entityId: 'global' };
  }

  async toggleTheme() {
    const nextTheme = this.enriched.settings?.theme === 'light' ? 'dark' : 'light';
    await setTheme(nextTheme);
    await this.refreshData();
    this.applyTheme(nextTheme);
    this.render();
    this.toast(`${nextTheme === 'light' ? 'Light' : 'Dark'} theme activated.`, 'success');
  }

  applyTheme(theme, animate = true) {
    if (animate) {
      this.dom.root.classList.add('theme-transition');
      window.setTimeout(() => this.dom.root.classList.remove('theme-transition'), 450);
    }
    this.dom.root.dataset.theme = theme;
    const themeColor = theme === 'light' ? '#f7f4ec' : '#071013';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
  }

  setAdminSession(adminId) {
    if (!adminId) {
      this.endSession();
      return;
    }
    this.state.sessionMode = 'admin';
    this.state.isAdmin = true;
    this.state.currentAdminId = adminId;
    this.state.viewerAlias = '';
    sessionStorage.setItem('siraat-session-mode', 'admin');
    sessionStorage.setItem('siraat-admin-active', '1');
    sessionStorage.setItem('siraat-admin-id', adminId);
    sessionStorage.removeItem('siraat-viewer-alias');
  }

  startViewerSession(alias = 'Guest Viewer') {
    this.state.sessionMode = 'viewer';
    this.state.isAdmin = false;
    this.state.currentAdminId = '';
    this.state.viewerAlias = alias;
    sessionStorage.setItem('siraat-session-mode', 'viewer');
    sessionStorage.setItem('siraat-viewer-alias', alias);
    sessionStorage.removeItem('siraat-admin-active');
    sessionStorage.removeItem('siraat-admin-id');
  }

  endSession() {
    this.state.sessionMode = '';
    this.state.isAdmin = false;
    this.state.currentAdminId = '';
    this.state.viewerAlias = '';
    sessionStorage.removeItem('siraat-session-mode');
    sessionStorage.removeItem('siraat-admin-active');
    sessionStorage.removeItem('siraat-admin-id');
    sessionStorage.removeItem('siraat-viewer-alias');
    this.closeModal();
    this.closeCommandPalette();
    this.render();
  }

  openModal(content) {
    this.dom.modalRoot.innerHTML = `<div class="modal-shell">${content}</div>`;
    this.dom.body.classList.add('has-modal');
  }

  closeModal() {
    this.dom.modalRoot.innerHTML = '';
    this.dom.body.classList.remove('has-modal');
  }

  askDelete(store, id, description) {
    this.pendingAction = { type: 'delete', store, id };
    this.openModal(confirmModal({ title: 'Please Confirm', description, confirmAction: 'confirm-delete', confirmLabel: 'Delete', tone: 'danger' }));
  }

  askSimpleAction(type, title, description) {
    this.pendingAction = { type };
    const confirmAction = type === 'sample' ? 'confirm-sample' : 'confirm-reset-run';
    const confirmLabel = type === 'sample' ? 'Load Sample Data' : 'Reset Data';
    const tone = type === 'sample' ? 'primary' : 'danger';
    this.openModal(confirmModal({ title, description, confirmAction, confirmLabel, tone }));
  }

  async afterMutation(message, nextSection = this.state.currentSection, closeModal = true) {
    await this.refreshData();
    if (closeModal) this.closeModal();
    if (nextSection) {
      this.state.currentSection = nextSection;
      if (location.hash.replace('#', '') !== nextSection) {
        history.replaceState(null, '', `#${nextSection}`);
      }
    }
    this.render();
    this.toast(message, 'success');
  }

  toast(message, tone = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${tone}`;
    toast.innerHTML = `<strong>${tone[0].toUpperCase()}${tone.slice(1)}</strong><span>${message}</span>`;
    this.dom.toastRoot.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    setTimeout(() => {
      toast.classList.remove('is-visible');
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  requireAdmin() {
    if (!this.state.isAdmin) {
      this.toast('Administrator mode is required for editing actions.', 'warning');
      return false;
    }
    return true;
  }

  ensureAdminOrThrow() {
    if (!this.requireAdmin()) {
      throw new Error('Administrator access required.');
    }
  }

  hideLoadingScreen() {
    setTimeout(() => {
      this.dom.loading.classList.add('hidden');
      this.dom.shell.classList.remove('is-loading');
    }, 250);
  }

  animateCounters() {
    const counters = this.dom.view.querySelectorAll('[data-count]');
    counters.forEach((element) => {
      const target = Number(element.dataset.count || 0);
      if (!Number.isFinite(target)) return;
      const duration = 700;
      const start = performance.now();
      const from = 0;
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const value = Math.round(from + (target - from) * (1 - Math.pow(1 - progress, 3)));
        element.textContent = Number.isInteger(target) ? String(value) : value.toFixed(1);
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  openCommandPalette() {
    if (!this.state.sessionMode) return;
    this.commandOpen = true;
    this.dom.commandRoot.innerHTML = `
      <div class="command-backdrop" data-close-command></div>
      ${renderCommandPalette(filterSearchIndex(this.searchIndex, ''))}
    `;
    this.dom.body.classList.add('has-command');
    const input = document.getElementById('command-search-input');
    input?.focus();
  }

  renderCommandResults(query) {
    const palette = this.dom.commandRoot.querySelector('.command-results');
    if (!palette) return;
    const results = filterSearchIndex(this.searchIndex, query);
    palette.innerHTML = results.length
      ? results
          .map(
            (result) => `
          <button class="command-result" type="button" data-action="command-select" data-section="${safeText(result.section)}" data-id="${safeText(result.id)}" data-type="${safeText(result.type)}">
            <div>
              <strong>${safeText(result.title)}</strong>
              <p>${safeText(result.subtitle)}</p>
            </div>
            <span class="command-tag">${safeText(result.type)}</span>
          </button>`,
          )
          .join('')
      : '<div class="command-empty">No results found.</div>';
  }

  closeCommandPalette() {
    this.commandOpen = false;
    this.dom.commandRoot.innerHTML = '';
    this.dom.body.classList.remove('has-command');
  }

  async exportBackup() {
    const payload = await exportDataset();
    downloadFile(`siraat-ul-ilm-backup-${today()}.json`, JSON.stringify(payload, null, 2), 'application/json');
    this.toast('Backup exported successfully.', 'success');
  }

  async exportReport() {
    const html = buildPrintableReportHtml(getReportData(this.enriched, this.state.reportFilters), this.enriched);
    downloadFile(`siraat-ul-ilm-report-${today()}.html`, html, 'text/html');
    this.toast('Report exported successfully.', 'success');
  }

  async promptInstall() {
    if (!this.installPrompt) {
      this.toast('Install prompt is not available yet.', 'info');
      return;
    }
    this.installPrompt.prompt();
    await this.installPrompt.userChoice;
    this.installPrompt = null;
    this.dom.installButton.hidden = true;
  }

  handleKeydown(event) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      if (!this.state.sessionMode) return;
      event.preventDefault();
      if (this.commandOpen) this.closeCommandPalette();
      else this.openCommandPalette();
      return;
    }

    if (event.key === 'Escape') {
      if (this.commandOpen) this.closeCommandPalette();
      else this.closeModal();
    }
  }

  toggleSidebar() {
    this.dom.sidebar.classList.toggle('is-open');
    this.dom.sidebarBackdrop.hidden = !this.dom.sidebar.classList.contains('is-open');
  }

  closeSidebar() {
    this.dom.sidebar.classList.remove('is-open');
    this.dom.sidebarBackdrop.hidden = true;
  }

  createRipple(target, event) {
    const element = target.closest('.button, .icon-button, .fab, .nav-item, .command-result, .entity-card');
    if (!element) return;
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    const rect = element.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
    element.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  }
}
