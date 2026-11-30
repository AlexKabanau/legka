import { describe, it, expect } from 'vitest';
import { GATE_HASH, GATE_ITERATIONS, GATE_SALT, checkKey, hashKey, isRemembered, lockoutSeconds, safeEqual } from './auth';

// Тестовые значения посчитаны независимо (python hashlib.pbkdf2_hmac, те же соль и число итераций).
const TEST_PASSWORD = 'test-password';
const TEST_HASH = 'cc55972ff0a215c4a4fa20aae6a4ceefd6bbda8880e80d690266f2b9c77e4a85';

describe('замок: хэш', () => {
  it('PBKDF2 совпадает с независимой реализацией', async () => {
    expect(await hashKey(TEST_PASSWORD)).toBe(TEST_HASH);
  });
  it('параметры не менялись (иначе все запомненные входы и хэш в коде станут неверными)', () => {
    expect(GATE_SALT).toBe('legka-gate-v1');
    expect(GATE_ITERATIONS).toBe(150_000);
  });
  it('хэш в коде — 64 hex-символа', () => expect(GATE_HASH).toMatch(/^[0-9a-f]{64}$/));
  it('верный ключ принимается, неверный нет', async () => {
    expect(await checkKey(TEST_PASSWORD, TEST_HASH)).toBe(true);
    expect(await checkKey('другой', TEST_HASH)).toBe(false);
    expect(await checkKey('test-passwor', TEST_HASH)).toBe(false);
    expect(await checkKey('Test-password', TEST_HASH)).toBe(false);
  });
  it('пустой ключ не принимается', async () => expect(await checkKey('', TEST_HASH)).toBe(false));
  it('в репозитории не хранится сам ключ: хэш не равен хэшу тривиальных значений', async () => {
    for (const bad of ['', 'password', '123456', '12345678']) expect(await hashKey(bad)).not.toBe(GATE_HASH);
  });
});

describe('замок: сравнение и память входа', () => {
  it('safeEqual', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
    expect(safeEqual('', '')).toBe(true);
  });
  it('запомненный вход действует только под текущим хэшем', () => {
    expect(isRemembered(TEST_HASH, TEST_HASH)).toBe(true);
    expect(isRemembered('старый-хэш', TEST_HASH)).toBe(false);
    expect(isRemembered(null, TEST_HASH)).toBe(false);
    expect(isRemembered('', TEST_HASH)).toBe(false);
  });
});

describe('замок: пауза после неверных попыток', () => {
  it.each([[0, 0], [1, 0], [2, 0], [3, 2], [4, 4], [5, 8], [6, 16], [7, 30], [20, 30]])('%i попыток → %i с', (n, s) => {
    expect(lockoutSeconds(n)).toBe(s);
  });
});
