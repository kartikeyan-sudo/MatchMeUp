const IST_TIMEZONE = 'Asia/Kolkata';

const getIstDateKey = (date = new Date()) => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
};

const calculateAge = (dateOfBirthStr) => {
  const dob = new Date(dateOfBirthStr);
  if (Number.isNaN(dob.getTime())) {
    return null;
  }
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age;
};

module.exports = {
  IST_TIMEZONE,
  getIstDateKey,
  calculateAge
};
