# Монитор памяти Hammerspoon 2

Цель: видеть крупнейших потребителей памяти в menu bar, с группировкой helper-процессов браузеров. Источник: системный `/usr/bin/top` (MEM, physical footprint), PID/PPID и `/bin/ps` (путь executable); приложения из `hs.application.runningApplications()`. UI — штатный `hs.menubar`, асинхронный `hs.task.runAsync`, таймер 30 секунд; один запрос одновременно. Без внешних зависимостей и автоматического завершения приложений.

## План
- [x] Разбор снимка top/ps, группировка по PID, bundle path и родительским процессам; синтетические проверки Chromium helpers, фоновых процессов, ошибок и единиц измерения.
- [x] Меню с сортировкой, крупнейшим потребителем в заголовке, свежестью снимка, переходом к приложению; сохранение предыдущего снимка при ошибке с явной пометкой.
- [x] Подключить модуль через init.js и установщик, сохранить существующие настройки и скриншоты.
- [ ] Проверить на macOS Hammerspoon 2: актуальный список и соответствие Activity Monitor, отсутствие наложения запросов, reload.

Источники: https://www.hammerspoon.org/2/main/js/hs.menubar.html ; https://www.hammerspoon.org/2/main/js/hs.task.html ; https://github.com/apple-oss-distributions/top/blob/main/top.1

Контекст: исходная ревизия `360dfe785ca74dddd00b6c7925c6318e2223a9a3`. Проверка на реальном Mac пока не выполнена.

## Проверки

Синтетический снимок: Comet 3.5 GB (основной PID и два helper, включая переподчинённый процесс), отдельный Finder и фоновый node, парсинг PhysMem и отказ при пустом снимке — PASS в JavaScript. Реальный macOS runtime и независимые контуры Arch Loop — NOT_RUN. Группировка по PID/пути/предкам эвристическая; расхождение с Force Quit возможно. Автоматическое завершение приложений исключено. Статус: WIP до проверки на устройстве.

## 2026-11-29: live checkout

Причина отсутствия: рабочая ветка fast-fn (f0afbb3), монитор был только в main. Сохранён managed live checkout, добавлена регистрация через desktop-utilities, copy installer расширен отдельно. Проверка реального Mac обязательна до объединения веток по AGENTS.md. Установка в live checkout: git pull --ff-only, Reload Config. Ветку main не переключать до интеграции. Runtime NOT_RUN.
