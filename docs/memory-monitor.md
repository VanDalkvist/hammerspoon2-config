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

## Единая ветка main

По прямому указанию владельца объединены обе линии истории обычным merge commit. Рабочее дерево берётся из fast-fn с полной конфигурацией и интегрированным RAM-модулем; изменения main по монитору сохранены через эту интеграцию. Live checkout должен перейти на main, fast-fn подлежит удалению после проверки ancestry. Проверка macOS остаётся NOT_RUN, интеграция сохранена как WIP по явному указанию владельца.

## Проверка модуля в main

Исправлен отдельный учёт вложенного accessory helper. Тест полного JS-модуля с подменёнными системными API: RED (grouped footprint), GREEN (3.5 GB, индикатор, запрет перекрытия, меню, активация, Activity Monitor, устаревание и восстановление). Проверен текущий публичный API https://www.hammerspoon.org/2/main/js/hs.menubar.html и https://www.hammerspoon.org/2/main/js/hs.task.html ; точная документация beta.4 недоступна, устройство NOT_RUN. Git clone недоступен (DNS), тест выполнен напрямую с полученным исходником в JS. Только main.

## Индикатор запаса RAM и Hot Reload

Нативные SF Symbols и системные иконки приложений, оценка доступной RAM (free + inactive + speculative из vm_stat; включает потенциально освобождаемые страницы, не гарантия выделения), kernel pressure 1/2/4, swap usage. Лёгкий health sample каждые 5 секунд, процессы каждые 30 секунд. Не использовать симуляцию memory_pressure. Цвет только при предупреждении. Beta.4 API сверены по исходникам HSMenuBarItem, HSImage, HSFSModule и HSPathWatcher. Hot Reload обрабатывает dropped/coalesced events и проверяет содержимое runtime-файлов каждые 10 секунд при отсутствии git lock. Тесты JS на synthetic health, UI/refresh и fallback — PASS; на устройстве NOT_RUN. Источники: https://github.com/Hammerspoon/Hammerspoon2/tree/1.0.0-beta.4 ; https://github.com/apple-oss-distributions/xnu/blob/main/doc/vm/memorystatus_notify.md ; https://man.freebsd.org/cgi/man.cgi?manpath=macOS+26.7&query=vm_stat&sektion=1
