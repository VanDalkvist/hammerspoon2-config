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

## Memory Guardian — план итерации

- [x] Раздельно показывать оценку доступной RAM, SSD и текущий swap; kernel pressure сохраняется отдельным показателем.
- [x] Добавить эвристический уровень риска: Critical kernel / SSD < 5 GiB / Elevated + SSD < 10 GiB — высокий; Elevated / SSD < 20 GiB — повышенный. Недоступные данные маркировать явно. Пороги предварительные.
- [x] Замерять изменение объёма swap и скорость swapout по счётчикам vm_stat; хранить только предыдущий снимок в памяти, без фонового логирования на переполненный SSD.
- [x] Добавить уведомление при переходе в высокий риск с ограничением частоты, и ручной вызов Force Quit через Option+Command+Escape.
- [ ] Проверить на реальном устройстве, включая разрешения уведомлений и Accessibility.

Сохранять текущий 5s/30s cadence, не запускать нагрузочные тесты, не завершать приложения и не менять swap. Источники API: https://github.com/Hammerspoon/Hammerspoon2/blob/1.0.0-beta.4/Hammerspoon%202/Modules/hs.eventtap/HSEventTapModule.swift ; https://github.com/Hammerspoon/Hammerspoon2/blob/1.0.0-beta.4/Hammerspoon%202/Modules/hs.notify/HSNotifyModule.swift .

Проверки: JS synthetic runtime PASS, включая исходно высокий риск при 7.1 GiB SSD / Elevated, отсутствие повторного уведомления, неизвестный SSD, delta swapout, сохранение app grouping. Доступная память — free+inactive, speculative отдельно не прибавляется. macOS runtime NOT_RUN; пороги и доставка уведомлений требуют фактической проверки. История пока только один предыдущий замер, долговременная запись инцидентов отложена до освобождения SSD.

## Quiet menu bar — план

Два нативных NSStatusItem с системными SF Symbols memorychip/internaldrive, числом и единицами. Общий приглушённый цвет по существующему уровню риска, без названий, разделителей и знаков восклицания. Иконки окрашиваются через offscreen canvas sourceIn, кэш по символу и цвету; normal — системный template. При недоступности окрашивания использовать системный template и нейтральный текст для обоих. Оба элемента открывают одно логическое меню. Сбор метрик и пороги сохраняются. API beta.4: https://github.com/Hammerspoon/Hammerspoon2/blob/1.0.0-beta.4/docs/canvas-guide.md и HSMenuBarItem.swift.

JS fixture PASS: два элемента, числа без подписей и !, совпадение цветов текста/иконок, общий menu callback, кэш и освобождение canvas. macOS визуальная проверка NOT_RUN; порядок элементов зависит от сохранённых NSStatusItem positions, оттенки выбраны агентом.

## Brave footprint

Добавлен отдельный NSStatusItem с SF Symbol shield.lefthalf.filled, размером памяти Brave и общей приглушённой палитрой. Используется текущий snapshot (30s), bundle ID stable/beta/nightly/dev и существующая группировка helper; при отсутствии приложения или ошибке — прочерк. Новый системный сбор не запускается. Тест: RED на прежнем коде (нет третьего item), GREEN — main+helpers 3.5 GB, синхронный цвет, общий menu callback, восстановление. macOS NOT_RUN. Overflow `«` исследуется отдельно: вероятный штатный control macOS 27, постоянное раскрытие пока не подтверждено.

## RAM priority — 2026-11-30
RAM is created first inside the resource group and memory-monitor loads first among desktop utilities so the native insertion order favors RAM at the right edge of our items. Existing values, icons, palette and shared menu unchanged. Previous synthetic runtime RED/GREEN (old order fails grouped footprint; new passes), loader order fixture PASS. Actual native position may depend on macOS persisted order and menu managers; verify on reload. User screenshot accepted the existing visual style. No global menu-bar reordering or third-party changes.

## 2026-12-01 · Независимые цвета и оптическое выравнивание (WIP)

План/решение: [x] развести состояние RAM (kernel pressure), SSD (<5 GiB High, <20 GiB Elevated) и Brave (>=8 GiB High, >=4 GiB Elevated — предварительные пороги для текущего 16 GiB Mac); [x] сохранить общий assessRisk для меню и уведомлений; [x] поднять символы на 1 pt внутри прежнего 16×16 canvas; [x] проверять переходы каждой метрики и stale Brave независимо. Кэш по symbol/tone сохраняется, применённый цвет хранится отдельно для каждого item. Новых таймеров и зависимостей нет.

Синтетический RED/GREEN: исходная версия нарушает независимый цвет; обновлённый полный fixture проходит в JS isolate с адаптером assert, включая отдельные переходы RAM/SSD/Brave, geometry, stale/recovery, общий callback и lifecycle canvas. Node/macOS runtime NOT_RUN (локальный clone недоступен, DNS). Визуальный сдвиг и пороги Brave требуют проверки на устройстве. Источник API: https://www.hammerspoon.org/2/main/js/HSMenuBarItem.html ; https://www.hammerspoon.org/2/main/js/canvas-guide.html . База: 4694ed1768a3def9e725218f8ef2f1eb55ab85e5.

## 2026-12-01 · Настраиваемые пороги (WIP)

По указанию владельца: SSD yellow при 5–10 GiB включительно, red ниже 5; Brave green ниже 5, yellow от 5 до 10 (10 исключено), red от 10. RAM — системный pressure. Общая сводка использует тот же SSD warning; комбинированный высокий риск сохраняет свой отдельный порог и существующую задержку уведомлений. Normal Brave имеет приглушённый зелёный #929C91; неизвестный/устаревший — системный цвет. Считывание при Reload Config, без нового polling. Локальный файл `~/.config/Hammerspoon2/memory-monitor.local.json` вне Git; частичные overrides допустимы, некорректные настройки целиком заменяются встроенными с предупреждением без содержимого файла.

```json
{"ssdWarningGB":10,"ssdCriticalGB":5,"braveWarningGB":5,"braveCriticalGB":10,"combinedCriticalSSDGB":10}
```

Значения в GiB (как существующий UI GB). Пороги положительные и конечные; critical SSD < warning SSD, warning Brave < critical Brave, combined SSD >= critical SSD. Пример частичного override: `{"braveWarningGB":6}`. API hs.fs.read: https://www.hammerspoon.org/2/main/js/hs.fs.html. RED/GREEN в JS isolate с assert adapter: независимые цвета, точные границы SSD/Brave, общий риск, валидные/невалидные/частичные override. macOS NOT_RUN. Вертикальное выравнивание оставлено для отдельной итерации.

## 2026-12-04 · Адаптивная читаемость menu bar (INC-HS-001, WIP)

Числа используют системный foreground (titleColor=null), SF Symbols сохраняют независимую индикацию риска. Светлая палитра: #9B3835 / #77510C / #406044; тёмная: #F0A6A2 / #E6C17E / #A4C6A4. AppleInterfaceStyle читается внутри существующего 5s health sample, отсутствие ключа трактуется как Light; неизвестное значение или ошибка health — native template. Изменение темы перерисовывает иконки даже при неизменном риске; кэш переиспользует образы. Пороги и частота прежние. Цвет меню убран, текстовые состояния сохранены. Глобальная тема может отличаться от фона menu bar из-за обоев; числовой foreground передан macOS. Источник: https://github.com/Hammerspoon/Hammerspoon2/blob/1.0.0-beta.4/Hammerspoon%202/Modules/hs.menubar/HSMenuBarItem.swift .

Synthetic fixture RED: Error: Brave normal independently; GREEN: PASS в JS isolate, включая тему, unknown, восстановление, кэш, прежние пороги и stale. Контраст расчетный на #D8D8D8 / #222222: [{"bg":"#D8D8D8","ratios":[4.89,4.97,4.95]},{"bg":"#222222","ratios":[8.09,9.31,8.48]}]. Реальный macOS, независимые S9 reviewers и local gitleaks NOT_RUN. Публичный diff ограничен логикой, fixture и документацией; приватные значения не добавлены. Статус WIP, incident awaiting device verification.
