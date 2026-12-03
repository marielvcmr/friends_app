export function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

export function ageFromBirthDate(birthDate, now = new Date()) {
  const [year, month, day] = birthDate.split('-').map(Number);
  const currentMonth = now.getUTCMonth() + 1;
  const currentDay = now.getUTCDate();
  const birthdayPassed = currentMonth > month ||
    (currentMonth === month && currentDay >= day);

  return now.getUTCFullYear() - year - (birthdayPassed ? 0 : 1);
}