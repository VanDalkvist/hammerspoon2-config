# VPN-18 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax.

**Goal:** Перенести однострочную композицию VPN-16 в рабочий VPN с существующим подтверждаемым контрактом.
**Architecture:** Локальное React-представление поверх действующего controller.request(command); чистая проекция списка и доступности; бизнес-правила и I/O остаются в mihomo-daemon.
**Tech Stack:** React 19, Node 26, Vite, существующий WebKit bridge, Playwright/native Cloudflare Builds.
**Spec:** [VPN-18](../specs/2026-12-11-vpn-compact-design.md).

## Global Constraints
Только презентационный срез; один источник Snapshot, одно целевое действие, максимум один PUT; прежние security/readback/lock контракты; не менять live config, Ultimate, зависимости или глобальную DS. Custom presentation разрешён владельцем в VPN; lint/Markup/доступность проверять честно. Main-first, без legacy UI. Архитектурные gates по spec. Сохранить исходные оракулы поведения при изменении DOM локаторов, отдельно фиксировать новую композицию.

## Review Focus
1. AI-кандидат отсутствует в обычной группе (не потерять и не выдумать latency).
2. selected=null при canDisable=true; selected=true при canEnable=false; независимость scope и команды.
3. Cold error и обе gates missing: узнаваемые controls, ручной список в доступном случае.
4. Unknown write/late reply и двойной клик: сохранить lock, readback и блокировку.
5. Длинные Unicode labels, narrow viewport, focus/escape, light/dark.

### Slice 0 — baseline и оракул
Files: vpn-app/modules/pack/browser.audit.mjs, startup.test.mjs, built.test.mjs; vpn-app/AGENTS.md, vanya-ui.config.json (только проверить действующую политику).
- [ ] Сверить точные source pin/package/provider tag, source-owned DS lint + Markup доступность; задокументировать минимальное локальное разрешение, если нужно.
- [ ] Сохранить baseline 0.6.1, fixture 16 ordinary nodes и независимый AI-only candidate, правила exact PUT; новый red: toolbar <=48 CSS px, first row <=55 CSS px и >=14 полностью видимых из 16 при 370×540, missing state сохраняет ту же высоту; 320×480 >=12 строк в ready и без horizontal overflow. Пороги — предложенный реализационный бюджет, прототип y47/15 и y47/13; не считать универсальным стандартом. Если браузер/политика не позволяет, задокументировать blocker.
- [ ] Запустить baseline и сохранить фактический red (не ослаблять действующие функциональные проверки).
### Slice 1 — shared server list и toolbar
Files: vpn-app/modules/ui/VpnPanel.jsx, style.css, новый локальный presentation.js + presentation.test.js (в том же модуле UI); main.jsx только если нужен wiring.
Interfaces: deriveList(snapshot, scope, providerId, query) → {rows, providerOptions, count, selected}; deriveRoute(control, stale, pending) → {selected, canEnable, canDisable, nextAction}; nextAction=null когда нет известного безопасного переключения. Pure view projection; row содержит name, delay|null, selected, eligible; не импортировать провайдер/bridge.
- [ ] Тесты pure: обычные providers и AI candidates независимо, AI-only name присутствует, delay null для AI, scope search/selected, missing/partial capabilities и stale.
- [ ] Реализовать функции и compact VpnPanel, удалить старую RouteRow/duplicated header. Одна строка и один список; знакомые доступные имена controls; сохранить injected controller и async lock.
- [ ] Packed/browser: смена scope без PUT, обычный/AI select дают строго собственный PUT, pills переключают только свой gate; pending/rejected/late response и отсутствие побочных операций. Не подменять fixture service в production.
- [ ] Run npm run test:vpn; npm --prefix vpn-app run build; npm --prefix vpn-app run test:built; проверить CSS/компонент без document/window и отсутствие новых циклов.
### Slice 2 — диагностика, ошибки и accessibility
- [ ] Тесты холодного старта, обеих/одной недоступных групп, mode!=rule, no eligible node, explicit available command при selected=null, stale readable list, probe failure with fresh snapshot vs read failure. Refresh возвращает управление только с подтверждёнными данными.
- [ ] Реализовать отдельный diagnostics view, явные команды при partial/unknown, Back/refresh, focus restoration, доступные подписи и long label reveal. AI ping disabled with reason. Не показывать проверенную защиту.
- [ ] Выполнить реальные браузерные сценарии через built helper, actual synthetic HTTP; сравнить geometry 370×540, 320×480, обе темы, long labels, keyboard Tab/Enter/Escape, scroll ownership и contrast; синтетический Markup только с поддерживаемым shared renderer. Тестировать captured rendered DOM и exact writes, не body с inline scripts.
### Slice 3 — gates / delivery
- [ ] Полный существующий Cloudflare build и browser audit на точном коммите; дождаться terminal result, прочитать paginated logs, проверить screenshots. Если временная build command — вернуть и сверить штатную; без deploy.
- [ ] Независимые architecture/product S9, сравнение diff и сохранённых оракулов. Реальный macOS WebKit + read-only /rules и sample traffic отдельно по VPN-12/AI-GATE.md; отсутствие факта = NOT_VERIFIED. Не менять живой YAML.
- [ ] Обновить журнал, память только при новом уроке, версии по действующей политике при actual code change. Не объявлять device acceptance по CI. Stop на неразрешимом critical guard или open P1/P2 в selected slice.

## S7 review (проектная)
Проверены зависимости и текущие контракты Snapshot/bridge/CommandHandler; AI latency и provider metadata вынесены за slice, unknown partial action сохранена, пороги geometry отделены от functional oracle, stale и no-auto-mutation invariants сохранены. План не выполнялся. Реальные DS/Markup возможности и S9 независимая приёмка остаются execution prerequisites, не доказательствами. Дополнительное согласование новых бизнес-поведенческих решений не требуется для проектирования; реализация и выпуск отдельно. 
