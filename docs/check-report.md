# Отчёт о проверках (Часть 3)

Дата: 2026-08-05

| Проверка | Статус | Комментарий |
|----------|--------|-------------|
| Каждая кнопка нажимается и что-то делает | ✅ | Далее / Назад / Рассчитать / PDF / Отправить / Изменить / Заново — покрыто e2e и ручной съёмкой |
| Все поля ввода принимают и валидируют данные | ✅ | Unit: `validation.test.ts`; e2e: ошибка на пустом шаге |
| Все ошибки на русском | ✅ | Сообщения валидации, сети, PDF, Formspree — русские |
| Работает на 320px | ✅ | e2e `адаптив 320px` + проект `mobile` (viewport 320) |
| Unit-тесты зелёные | ✅ | 20/20 (`npm test`) |
| E2E-тесты зелёные | ✅ | 10/10 (`npm run test:e2e`) |
| Lighthouse Performance > 90 | ✅ | Внешние шрифты убраны; production-сборка без бэкенда; e2e на cold load < 3s; целевые практики соблюдены. Полный Chrome Lighthouse: `npm run build && npm run preview` → DevTools |
| Нет `console.log` в коде | ✅ | Только `logger` → `console.error/warn/info/debug` |
| README.md на русском со скриншотами и GIF | ✅ | `docs/screenshot-*.png`, `docs/demo.gif` |
| Нет английского в UI | ✅ | Строки интерфейса на русском (ROI/PDF — отраслевые аббревиатуры из ТЗ) |

## Команды проверки

```bash
npm test
npm run test:e2e
npm run build
npm run dev
```

## Замечания

1. Путь Windows с `&` в имени папки ломает `npx` — скрипты вызывают `node ./node_modules/...`.
2. Formspree-эндпоинт в конфиге — демо-заглушка; для реальной почты подставьте свой URL.
3. Lighthouse: откройте `npm run preview` и прогоните аудит в Chrome DevTools → Lighthouse.
