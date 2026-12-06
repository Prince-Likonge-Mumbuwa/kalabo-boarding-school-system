// The demo school's staff — fictional people, for demonstrations only.
// Read by demoSetup.js. The four entries with `login` get a sign-in
// (password DEMO_PASSWORD) that only works on the demo school.
//
// The same school name and logins are shown in the app:
// client/lib/demoMode.ts (DEMO_SCHOOL, DEMO_LOGINS, DEMO_PASSWORD) — keep
// them in step when changing either file.

const DEMO_DATABASE_ID = 'demo';
const DEMO_PASSWORD = 'SunriseDemo#2026';
const DEMO_SCHOOL = { name: 'Sunrise Secondary School' };
const DOMAIN = 'sunrise-demo.school';

// key, name, gender, subjects, departments, (login role)
const ROWS = [
  ['admin', 'Grace Mubiana', 'female', [], [], 'Admin'],
  ['formteacher', 'Mutinta Hamoonga', 'female', ['Mathematics'], ['Mathematics'], 'Form teacher (Form 2A), Mathematics'],
  ['hod', 'Bwalya Chileshe', 'male', ['Biology', 'Chemistry'], ['Natural Sciences'], 'Head of Department, Natural Sciences'],
  ['teacher', 'Natasha Mwanza', 'female', ['English'], ['Languages'], 'Subject teacher, English'],
  ['t05', 'Kelvin Simasiku', 'male', ['English', 'Literature in English'], ['Languages']],
  ['t06', 'Precious Lungu', 'female', ['English'], ['Languages']],
  ['t07', 'Joseph Mulenga', 'male', ['Mathematics', 'Physics'], ['Mathematics']],
  ['t08', 'Chipo Banda', 'female', ['Mathematics'], ['Mathematics']],
  ['t09', 'Emmanuel Phiri', 'male', ['Biology', 'Agricultural Science'], ['Natural Sciences']],
  ['t10', 'Ruth Nalumino', 'female', ['Chemistry', 'Physics'], ['Natural Sciences']],
  ['t11', 'Patrick Sakala', 'male', ['Physics'], ['Natural Sciences']],
  ['t12', 'Mercy Inambao', 'female', ['Geography'], ['Social Sciences']],
  ['t13', 'Brian Mweemba', 'male', ['Geography', 'History'], ['Social Sciences']],
  ['t14', 'Faith Mukelabai', 'female', ['Civic Education', 'History'], ['Social Sciences']],
  ['t15', 'Charles Tembo', 'male', ['Civic Education'], ['Social Sciences']],
  ['t16', 'Agnes Kalaluka', 'female', ['Religious Education'], ['Social Sciences']],
  ['t17', 'Moses Ngoma', 'male', ['Religious Education', 'Civic Education'], ['Social Sciences']],
  ['t18', 'Sharon Zulu', 'female', ['Computer Science', 'ICT'], ['Practical Subjects']],
  ['t19', 'Daniel Musonda', 'male', ['Agricultural Science'], ['Practical Subjects']],
  ['t20', 'Esther Chanda', 'female', ['Principles of Accounts', 'Commerce'], ['Business Studies']],
  ['t21', 'Lubinda Akapelwa', 'male', ['Silozi'], ['Languages']],
  ['t22', 'Ireen Siame', 'female', ['Music', 'Physical Education'], ['Expressive Arts']],
];

const DEMO_STAFF = ROWS.map(([key, fullName, gender, subjects, departments, loginRole], i) => {
  const n = String(i + 1).padStart(2, '0');
  const login = !!loginRole;
  const first = fullName.split(' ')[0].toLowerCase();
  const last = fullName.split(' ').slice(-1)[0].toLowerCase();
  return {
    key,
    uid: key === 'admin' ? 'demo-admin' : `demo-${key}`,
    fullName,
    gender,
    email: login ? `demo.${key}@${DOMAIN}` : `${first}.${last}@${DOMAIN}`,
    userType: key === 'admin' ? 'admin' : 'teacher',
    subjects,
    departments,
    phone: `+26097000${String(1000 + i * 37).slice(-4)}`,
    tsNumber: key === 'admin' ? null : `TS${String(204100 + i * 17)}`,
    employeeNumber: key === 'admin' ? null : `EC${String(88100 + i * 23)}`,
    firstAppointment: `${2008 + (i % 14)}-0${1 + (i % 9)}-15`,
    login,
    loginRole: loginRole || null,
    order: n,
  };
});

module.exports = { DEMO_DATABASE_ID, DEMO_PASSWORD, DEMO_SCHOOL, DEMO_STAFF, DOMAIN };
