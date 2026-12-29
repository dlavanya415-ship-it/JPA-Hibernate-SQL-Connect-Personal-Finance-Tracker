/**
 * Faithful TypeScript mirror of com.finance.tracker.service.InputHygiene
 * used by the interactive Hygiene Sandbox.
 */

const WHITESPACE_CONTROL = /[\t\n\x0B\f\r]+/g;
// eslint-disable-next-line no-control-regex
const OTHER_CONTROL_CHARS = /[\u0000-\u001F\u007F]+/g;
const MULTI_SPACE = / {2,}/g;
const MAX_INTEGER_DIGITS = 12;

export interface HygieneTrace {
  raw: string;
  sanitized: string;
  likeEscaped: string;
  controlCharsRemoved: number;
  wasTruncated: boolean;
  maxLength: number;
  escapedCount: number;
}

export function sanitizeTextWithTrace(raw: string, maxLength: number): HygieneTrace {
  const safeMax = Math.max(1, Math.min(500, Math.floor(maxLength)));
  if (!raw) {
    return {
      raw: '',
      sanitized: '',
      likeEscaped: '',
      controlCharsRemoved: 0,
      wasTruncated: false,
      maxLength: safeMax,
      escapedCount: 0,
    };
  }

  const controlMatches = raw.match(OTHER_CONTROL_CHARS);
  const controlCharsRemoved = controlMatches
    ? controlMatches.reduce((acc, m) => acc + m.length, 0)
    : 0;

  let normalized = raw.replace(WHITESPACE_CONTROL, ' ');
  normalized = normalized.replace(OTHER_CONTROL_CHARS, '');
  normalized = normalized.replace(MULTI_SPACE, ' ').trim();

  const wasTruncated = normalized.length > safeMax;
  const sanitized = wasTruncated ? normalized.slice(0, safeMax).trim() : normalized;

  let escapedCount = 0;
  const likeEscaped = sanitized.replace(/[\\_%]/g, (ch) => {
    escapedCount += 1;
    return `\\${ch}`;
  });

  return {
    raw,
    sanitized,
    likeEscaped,
    controlCharsRemoved,
    wasTruncated,
    maxLength: safeMax,
    escapedCount,
  };
}

export interface AmountValidation {
  valid: boolean;
  normalized: string | null;
  error: string | null;
}

export function validateNonNegativeAmount(raw: string): AmountValidation {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalized: null, error: 'amount must not be null' };
  }
  if (!/^[+-]?\d+(\.\d+)?$/.test(trimmed)) {
    return { valid: false, normalized: null, error: 'amount must be a valid decimal number' };
  }
  if (trimmed.startsWith('-')) {
    return { valid: false, normalized: null, error: 'amount must be non-negative' };
  }

  const unsigned = trimmed.replace(/^\+/, '');
  const [intPartRaw, fracPartRaw = ''] = unsigned.split('.');
  const intPart = intPartRaw.replace(/^0+(?=\d)/, '');

  // Scale to 2 decimal places using HALF_UP rounding.
  const thirdDigit = fracPartRaw.length > 2 ? Number(fracPartRaw[2]) : 0;
  let cents = BigInt(intPart) * 100n + BigInt((fracPartRaw + '00').slice(0, 2));
  if (thirdDigit >= 5) {
    cents += 1n;
  }

  const roundedInt = (cents / 100n).toString();
  const roundedFrac = (cents % 100n).toString().padStart(2, '0');

  if (roundedInt !== '0' && roundedInt.length > MAX_INTEGER_DIGITS) {
    return {
      valid: false,
      normalized: null,
      error: `amount exceeds maximum integer precision of ${MAX_INTEGER_DIGITS} digits`,
    };
  }

  return {
    valid: true,
    normalized: `${roundedInt}.${roundedFrac}`,
    error: null,
  };
}

export function visualizeControlChars(raw: string): string {
  return raw.replace(/[\u0000-\u001F\u007F]/g, (ch) => {
    switch (ch) {
      case '\n':
        return '\\n';
      case '\r':
        return '\\r';
      case '\t':
        return '\\t';
      case '\0':
        return '\\0';
      case '\x7f':
        return '\\x7F';
      default:
        return `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0').toUpperCase()}`;
    }
  });
}
