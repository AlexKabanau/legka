# Лёгка

Семейное PWA для контроля веса, питания и активности. Next.js 14 (статический экспорт), TypeScript, Zustand.
Данные хранятся на устройстве (localStorage); облачной синхронизации пока нет.

## Запуск

```
rm -rf node_modules
npm install --registry=https://registry.npmjs.org/ --userconfig=/dev/null
npm run dev          # http://localhost:3000
npm test             # 186 тестов расчётного ядра и данных
npm run lint         # проверка типов
```

`--userconfig=/dev/null` нужен, если в `~/.npmrc` прописан рабочий реестр или токен.

## Публикация (GitHub Pages)

1. На GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Любой push в `master` запускает `.github/workflows/deploy.yml`: проверка типов, тесты, сборка, публикация.
3. Адрес: `https://<ваш-логин>.github.io/legka/`.

Локальная проверка сборки как на Pages:

```
NEXT_PUBLIC_BASE_PATH=/legka npm run build     # результат в out/
```

## Установка на телефон
- **Android (Chrome):** меню ⋮ → «Установить приложение».
- **iPhone (Safari):** «Поделиться» → «На экран „Домой“».

## Данные
- `docs/reference/extracted/` — разобранные из PDF планы питания и сборники (без КБЖУ там, где его нет в PDF).
- `npm run recipes` пересобирает `public/data/recipes.json` из этих файлов.
- Справочник продуктов: `src/data/food-groups.ts` (овощи — USDA FoodData Central) и `src/data/food-reference.ts` (из PDF).
- Источники и допущения расчётов: `docs/research/step-goal.md`.

## Что не входит
Приложение справочное и не заменяет врача. Данные анализов и личные документы в репозиторий не кладутся.
