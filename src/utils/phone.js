export function normalizePhone(input) {
  return String(input || '').replace(/[^0-9]/g, '');
}

export function validatePhone(input) {
  const phone = normalizePhone(input);
  if (!phone) return { valid: false, reason: 'No number given.' };
  if (phone.length < 7 || phone.length > 15) {
    return { valid: false, reason: 'A number needs 7–15 digits with country code.' };
  }
  if (phone.startsWith('0')) {
    return { valid: false, reason: 'Drop the leading 0 and include the country code.' };
  }
  return { valid: true, phone };
}
