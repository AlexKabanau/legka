/**
 * Замок на входе. Это «мягкий» замок, а не защита: приложение статическое, код открыт,
 * хэш лежит в сборке, и проверку можно обойти из консоли браузера. Он нужен, чтобы
 * случайный человек с разблокированным телефоном или чужой по ссылке не увидел данные.
 * Данные при этом остаются в localStorage устройства и этим замком не шифруются.
 *
 * Хэш: PBKDF2-SHA256, 150 000 итераций, соль зашита в код. Сам ключ нигде не хранится.
 */
export const GATE_SALT = 'legka-gate-v1';
export const GATE_ITERATIONS = 150_000;

/** Хэш ключа семьи. Заменить: `node scripts/make-hash.mjs` и вставить результат сюда. */
export const GATE_HASH = '63eda0e6a28b98d80f258f729451302b3649e28ed2ec4b4fc6fe6d921c02eeec';

export const AUTH_KEY = 'legka-auth-v1';

const enc = new TextEncoder();

export function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashKey(
  password: string,
  salt: string = GATE_SALT,
  iterations: number = GATE_ITERATIONS,
): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations }, key, 256);
  return toHex(bits);
}

/** Сравнение без раннего выхода по первому несовпавшему символу. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function checkKey(password: string, expected: string = GATE_HASH): Promise<boolean> {
  if (!password) return false;
  return safeEqual(await hashKey(password), expected);
}

/** Пауза после неверных попыток: 0, 0, 0, 2, 4, 8 … до 30 секунд. Защита от подбора в самом окне, не от обхода. */
export function lockoutSeconds(failedAttempts: number): number {
  if (failedAttempts < 3) return 0;
  return Math.min(30, 2 ** (failedAttempts - 2));
}

/** Запомненный вход валиден, только если он сделан под текущий хэш: при смене ключа все устройства попросят пароль заново. */
export function isRemembered(stored: string | null, expected: string = GATE_HASH): boolean {
  return !!stored && safeEqual(stored, expected);
}
