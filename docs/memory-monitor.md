# Монитор памяти Hammerspoon 2

Цель: видеть крупнейших потребителей памяти в menu bar, с группировкой helper-процессов браузеров. Источник: системный `/usr/bin/top` (MEM, physical footprint), PID/PPID и `/bin/ps` (путь executable); приложения из `hs.application.runningApplications()`. UI — штатный `hs.menubar`, асинхронный `hs.task.runAsync`, таймер 30 секунд; один запрос одновременно. Без внешних зависимостей и автоматического завершения приложений.

## План
- [ ] Разбор снимка top/ps, группировка по PID, bundle path и родительским процессам; синтетические тесты Chromium helpers, фоновых процессов, ошибок и единиц измерения.
- [ ] Меню с сортировкой, крупнейшим потребителем в заголовке, свежестью снимка, переходом к приложению; сохранение предыдущего снимка при ошибке с явной пометкой.
- [ ] Подключить модуль через init.js и установщик, сохранить существующие настройки и скриншоты.
- [ ] Проверить на macOS Hammerspoon 2: актуальный список и соответствие Activity Monitor, отсутствие наложения запросов, reload.

Источники: https://www.hammerspoon.org/2/main/js/hs.menubar.html ; https://www.hammerspoon.org/2/main/js/hs.task.html ; https://github.com/apple-oss-distributions/top/blob/main/top.1

Контекст: исходная ревизия `360dfe785ca74dddd00b6c7925c6318e2223a9a3`. Проверка на реальном Mac пока не выполнена.
