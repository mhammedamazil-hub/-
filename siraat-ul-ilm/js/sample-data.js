import { nowIso, today, uid } from './utils.js';

const SURAHS = ['Al-Fatihah', 'Al-Baqarah', 'Ali Imran', 'An-Nisa', 'Al-Ma’idah', 'Al-An’am', 'Yusuf', 'Maryam', 'Taha', 'Yaseen'];

function daysAgo(count) {
  const date = new Date();
  date.setDate(date.getDate() - count);
  return date.toISOString().slice(0, 10);
}

function createdAtFromDate(date, hour = 7) {
  const full = new Date(`${date}T${String(hour).padStart(2, '0')}:30:00`);
  return full.toISOString();
}

export function createSampleDataset() {
  const reciterA = uid('reciter');
  const reciterB = uid('reciter');
  const reciterC = uid('reciter');

  const teamA = uid('team');
  const teamB = uid('team');
  const teamC = uid('team');

  const students = [
    ['Muhammad Zayan', teamA, reciterA],
    ['Abdul Hadi', teamA, reciterA],
    ['Aisha Fathima', teamA, reciterA],
    ['Hafsah Noor', teamB, reciterB],
    ['Muhammad Rayyan', teamB, reciterB],
    ['Zainab Mariyam', teamB, reciterB],
    ['Ahmad Sinan', teamC, reciterC],
    ['Faris Nihad', teamC, reciterC],
    ['Safa Mehreen', teamC, reciterC],
  ].map(([fullName, teamId, reciterId], index) => ({
    id: uid('student'),
    fullName,
    teamId,
    reciterId,
    bio: 'Consistent learner focused on hifz, adab, and tajweed excellence.',
    photo: '',
    createdAt: createdAtFromDate(daysAgo(18 - index), 8),
    updatedAt: createdAtFromDate(daysAgo(2), 17),
  }));

  const teams = [
    {
      id: teamA,
      name: 'Team Sidr',
      reciterId: reciterA,
      logo: '',
      description: 'A focused foundational hifz circle emphasising fluency, consistency, and strong revision habits.',
      createdAt: createdAtFromDate(daysAgo(30), 7),
      updatedAt: createdAtFromDate(daysAgo(3), 16),
    },
    {
      id: teamB,
      name: 'Team Noor',
      reciterId: reciterB,
      logo: '',
      description: 'A balanced team with strong discipline and collaborative peer revision sessions.',
      createdAt: createdAtFromDate(daysAgo(28), 7),
      updatedAt: createdAtFromDate(daysAgo(4), 16),
    },
    {
      id: teamC,
      name: 'Team Fajr',
      reciterId: reciterC,
      logo: '',
      description: 'An advanced memorization group focusing on retention, precision, and confident recitation.',
      createdAt: createdAtFromDate(daysAgo(27), 7),
      updatedAt: createdAtFromDate(daysAgo(1), 16),
    },
  ];

  const reciters = [
    {
      id: reciterA,
      fullName: 'Ustadh Abdullah Nafees',
      speciality: 'Foundational Hifz & Tajweed',
      bio: 'Patient reciter guiding new learners with calm structure and detailed tajweed correction.',
      phone: '+91 98765 11001',
      email: 'abdullah@siraat.local',
      photo: '',
      createdAt: createdAtFromDate(daysAgo(40), 9),
      updatedAt: createdAtFromDate(daysAgo(2), 12),
    },
    {
      id: reciterB,
      fullName: 'Ustadhah Ruqayyah Sameera',
      speciality: 'Retention & Daily Revision',
      bio: 'Known for strong revision planning and motivational mentoring.',
      phone: '+91 98765 11002',
      email: 'ruqayyah@siraat.local',
      photo: '',
      createdAt: createdAtFromDate(daysAgo(39), 9),
      updatedAt: createdAtFromDate(daysAgo(5), 12),
    },
    {
      id: reciterC,
      fullName: 'Qari Ibrahim Yousuf',
      speciality: 'Advanced Fluency & Muraja’ah',
      bio: 'Supports advanced students through structured muraja’ah cycles and fluency drills.',
      phone: '+91 98765 11003',
      email: 'ibrahim@siraat.local',
      photo: '',
      createdAt: createdAtFromDate(daysAgo(38), 9),
      updatedAt: createdAtFromDate(daysAgo(1), 12),
    },
  ];

  const attendance = [];
  const progress = [];
  const reviews = [];
  const feedback = [];
  const notes = [];
  const complaints = [];
  const achievements = [];
  const points = [];
  const announcements = [];
  const activity = [];

  for (let offset = 0; offset < 8; offset += 1) {
    const date = daysAgo(offset);
    students.forEach((student, index) => {
      const present = (index + offset) % 7 !== 0;
      const late = (index + offset) % 8 === 0;
      const status = present ? (late ? 'late' : 'present') : 'absent';
      attendance.push({
        id: uid('attendance'),
        date,
        studentId: student.id,
        teamId: student.teamId,
        status,
        notes: status === 'absent' ? 'Family commitment informed.' : '',
        createdAt: createdAtFromDate(date, 6),
        updatedAt: createdAtFromDate(date, 6),
      });

      const pointsEarned = status === 'absent' ? -2 : 6 - (index % 3) - offset % 2;
      progress.push({
        id: uid('progress'),
        date,
        studentId: student.id,
        teamId: student.teamId,
        surah: SURAHS[(index + offset) % SURAHS.length],
        juz: ((index + offset) % 10) + 1,
        page: 10 + index + offset,
        memorization: `${1 + (index % 2)} page${index % 2 ? 's' : ''}`,
        revision: `${2 + (offset % 3)} pages`,
        fluency: 3 + ((index + offset) % 3),
        tajweed: 3 + ((index + offset + 1) % 3),
        mistakes: status === 'absent' ? 0 : (index + offset) % 4,
        attendanceStatus: status,
        points: pointsEarned,
        notes: status === 'absent' ? 'No oral lesson recorded.' : 'Steady progress with room for retention strengthening.',
        createdAt: createdAtFromDate(date, 8),
        updatedAt: createdAtFromDate(date, 8),
      });
    });
  }

  reviews.push(
    {
      id: uid('review'),
      scope: 'team',
      entityId: teamA,
      title: 'Weekly Team Performance Review',
      content: 'Team Sidr maintained a calm revision rhythm, strong adab, and improved collective readiness. Two members showed visible fluency gains.',
      status: 'excellent',
      reviewDate: daysAgo(1),
      participants: [
        { name: 'Ustadh Abdullah Nafees', role: 'Lead Reciter', status: 'Completed' },
        { name: 'Muhammad Zayan', role: 'Student Representative', status: 'Present' },
        { name: 'Aisha Fathima', role: 'Student Participant', status: 'Present' },
      ],
      createdAt: createdAtFromDate(daysAgo(1), 13),
      updatedAt: createdAtFromDate(daysAgo(1), 13),
    },
    {
      id: uid('review'),
      scope: 'student',
      entityId: students[4].id,
      title: 'Individual Retention Review',
      content: 'Rayyan is progressing with better retention but still benefits from slower openings and confidence-focused revision recitation.',
      status: 'needs-attention',
      reviewDate: daysAgo(2),
      participants: [
        { name: 'Ustadhah Ruqayyah Sameera', role: 'Review Lead', status: 'Completed' },
        { name: 'Muhammad Rayyan', role: 'Student', status: 'Reviewed' },
        { name: 'Parent Follow-Up', role: 'Guardian', status: 'Pending' },
      ],
      createdAt: createdAtFromDate(daysAgo(2), 13),
      updatedAt: createdAtFromDate(daysAgo(2), 13),
    },
  );

  feedback.push(
    {
      id: uid('feedback'),
      scope: 'team',
      entityId: teamB,
      title: 'Parent appreciation',
      message: 'The revision structure this week felt very organized and encouraging for the students.',
      authorName: 'Parent of Hafsah Noor',
      authorRole: 'Parent',
      status: 'new',
      createdAt: createdAtFromDate(daysAgo(1), 18),
      updatedAt: createdAtFromDate(daysAgo(1), 18),
    },
    {
      id: uid('feedback'),
      scope: 'student',
      entityId: students[0].id,
      title: 'Positive feedback',
      message: 'Zayan seemed more confident this week and enjoyed the daily targets.',
      authorName: 'Guardian',
      authorRole: 'Parent',
      status: 'reviewed',
      createdAt: createdAtFromDate(daysAgo(3), 17),
      updatedAt: createdAtFromDate(daysAgo(2), 17),
    },
  );

  notes.push(
    {
      id: uid('note'),
      scope: 'team',
      entityId: teamA,
      title: 'Morning revision rhythm improved',
      content: 'Team Sidr is showing stronger consistency in the first 20 minutes of supervised revision.',
      severity: 'info',
      createdAt: createdAtFromDate(daysAgo(1), 10),
      updatedAt: createdAtFromDate(daysAgo(1), 10),
    },
    {
      id: uid('note'),
      scope: 'student',
      entityId: students[4].id,
      title: 'Needs confidence support',
      content: 'Rayyan has improved retention but benefits from slower start before recitation check-in.',
      severity: 'warning',
      createdAt: createdAtFromDate(daysAgo(2), 11),
      updatedAt: createdAtFromDate(daysAgo(2), 11),
    },
    {
      id: uid('note'),
      scope: 'global',
      entityId: 'global',
      title: 'Friday parent update',
      content: 'Send weekly progress digest to families after Jumu’ah.',
      severity: 'info',
      createdAt: createdAtFromDate(daysAgo(3), 14),
      updatedAt: createdAtFromDate(daysAgo(3), 14),
    },
  );

  complaints.push(
    {
      id: uid('complaint'),
      scope: 'student',
      entityId: students[1].id,
      title: 'Late arrival pattern',
      content: 'Three late arrivals this week affected the recitation slot consistency.',
      severity: 'medium',
      status: 'open',
      createdAt: createdAtFromDate(daysAgo(1), 12),
      updatedAt: createdAtFromDate(daysAgo(1), 12),
    },
    {
      id: uid('complaint'),
      scope: 'team',
      entityId: teamC,
      title: 'Revision noise management',
      content: 'Peer revision corner became distracted near the end of the session.',
      severity: 'low',
      status: 'reviewing',
      createdAt: createdAtFromDate(daysAgo(4), 12),
      updatedAt: createdAtFromDate(daysAgo(3), 12),
    },
  );

  achievements.push(
    {
      id: uid('achievement'),
      scope: 'student',
      entityId: students[0].id,
      title: 'Perfect Attendance Week',
      description: 'Completed the week with full attendance and strong tajweed corrections.',
      points: 12,
      createdAt: createdAtFromDate(daysAgo(2), 9),
      updatedAt: createdAtFromDate(daysAgo(2), 9),
    },
    {
      id: uid('achievement'),
      scope: 'team',
      entityId: teamB,
      title: 'Top Revision Circle',
      description: 'Highest average revision volume for the week.',
      points: 25,
      createdAt: createdAtFromDate(daysAgo(3), 9),
      updatedAt: createdAtFromDate(daysAgo(3), 9),
    },
  );

  points.push(
    {
      id: uid('point'),
      entityType: 'student',
      entityId: students[6].id,
      points: 8,
      reason: 'Excellent fluency breakthrough',
      createdAt: createdAtFromDate(daysAgo(1), 15),
      updatedAt: createdAtFromDate(daysAgo(1), 15),
    },
    {
      id: uid('point'),
      entityType: 'team',
      entityId: teamA,
      points: 10,
      reason: 'Collective adab and readiness bonus',
      createdAt: createdAtFromDate(daysAgo(1), 16),
      updatedAt: createdAtFromDate(daysAgo(1), 16),
    },
  );

  announcements.push({
    id: uid('announcement'),
    title: 'Weekly Muraja’ah Focus',
    content: 'This week all teams will emphasise retention quality before quantity. Keep revision logs current.',
    createdAt: createdAtFromDate(daysAgo(1), 7),
    updatedAt: createdAtFromDate(daysAgo(1), 7),
  });

  activity.push(
    {
      id: uid('activity'),
      title: 'Sample institution dataset loaded',
      detail: 'Teams, students, reciters, attendance, and progress have been added.',
      tone: 'info',
      createdAt: nowIso(),
    },
    {
      id: uid('activity'),
      title: 'Attendance updated',
      detail: 'Today’s student attendance has been recorded for all teams.',
      tone: 'success',
      createdAt: createdAtFromDate(today(), 6),
    },
  );

  return {
    reciters,
    teams,
    students,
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
  };
}
