/** Префикс для обращений к файлам из public/ (fetch, <img>). Ссылки next/link префикс добавляют сами. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
export const withBase = (p: string): string => `${BASE_PATH}${p.startsWith('/') ? p : `/${p}`}`;
