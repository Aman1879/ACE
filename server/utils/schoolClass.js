const MIN_SCHOOL_CLASS = 3;
const MAX_SCHOOL_CLASS = 10;

function extractRawClassDigits(rawGrade) {
  const raw = String(rawGrade ?? '').trim();
  if (!raw) return null;
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return NaN;
  return parseInt(digits, 10);
}

function parseClassNumber(rawGrade) {
  const num = extractRawClassDigits(rawGrade);
  if (num === null || Number.isNaN(num) || num < MIN_SCHOOL_CLASS) {
    return MIN_SCHOOL_CLASS;
  }
  if (num > MAX_SCHOOL_CLASS) {
    return MAX_SCHOOL_CLASS;
  }
  return num;
}

function validateExplicitSchoolClass(rawGrade) {
  const raw = String(rawGrade ?? '').trim();
  if (!raw) {
    return { ok: true, classNumber: MIN_SCHOOL_CLASS };
  }
  const num = extractRawClassDigits(raw);
  if (Number.isNaN(num) || num < MIN_SCHOOL_CLASS || num > MAX_SCHOOL_CLASS) {
    return {
      ok: false,
      message: `Please select a valid school class between Class ${MIN_SCHOOL_CLASS} and Class ${MAX_SCHOOL_CLASS}.`,
    };
  }
  return { ok: true, classNumber: num };
}

module.exports = {
  MIN_SCHOOL_CLASS,
  MAX_SCHOOL_CLASS,
  parseClassNumber,
  validateExplicitSchoolClass,
};
