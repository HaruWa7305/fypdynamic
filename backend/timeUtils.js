const KL_TIMEZONE = 'Asia/Kuala_Lumpur';

function getKLDateParts(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: KL_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const parts = {};
  formatter.formatToParts(date).forEach(p => {
    if (p.type !== 'literal') parts[p.type] = p.value;
  });
  if (parts.hour === '24') parts.hour = '00';
  return parts;
}

/**
 * Returns current GMT+8 Kuala Lumpur timestamp formatted as 'YYYY-MM-DD HH:MM:SS'
 */
function getKLTimestamp(input = new Date()) {
  const p = getKLDateParts(input);
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

/**
 * Returns current GMT+8 Kuala Lumpur date formatted as 'YYYY-MM-DD'
 */
function getKLDate(input = new Date()) {
  const p = getKLDateParts(input);
  return `${p.year}-${p.month}-${p.day}`;
}

/**
 * Returns ISO-8601 string in GMT+8 Kuala Lumpur timezone ('YYYY-MM-DDTHH:MM:SS+08:00')
 */
function getKLISO(input = new Date()) {
  const p = getKLDateParts(input);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}+08:00`;
}

module.exports = {
  KL_TIMEZONE,
  getKLTimestamp,
  getKLDate,
  getKLISO
};
