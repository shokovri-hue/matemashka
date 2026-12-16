# Шаблон обращения по ложному срабатыванию антивируса

Файл можно приложить к обращению в форму вендора антивируса (ссылка обычно есть на странице детекта на VirusTotal) или в Microsoft Security Intelligence → File submission → «I believe this file is incorrectly detected (false positive)».

## Данные о файле

- Название: `Matemashka-<версия>-setup.exe` / `Matemashka-<версия>-portable.exe` / `Matemashka-<версия>-windows-portable.zip`
- Версия: 1.2.0
- Источник: https://github.com/shokovri-hue/matemashka/releases/tag/v1.2.0
- Исходный код: https://github.com/shokovri-hue/matemashka
- Сборка: GitHub Actions (публичный workflow `.github/workflows/build.yml`)
- Разработчик: открытый учебный проект «Матемашка» (математика для 1–2 класса), не коммерческое ПО
- Цифровая подпись: отсутствует (сертификат подписи кода не используется)

Контрольные суммы SHA-256 (версия 1.2.0):

```
Matemashka-1.2.0-setup.exe             <подставить SHA-256 из релиза или вывода Get-FileHash>
Matemashka-1.2.0-portable.exe          <подставить SHA-256 из релиза или вывода Get-FileHash>
Matemashka-1.2.0-windows-portable.zip  <подставить SHA-256 из релиза или вывода Get-FileHash>
```

## Текст обращения (русский)

Здравствуйте!

Прошу проверить файл на ложное срабатывание. Обнаружение имеет эвристический характер (например, `Trojan.Kryptik@AI` / `ML.Attribute...`).

Что это за файл: десктопное учебное приложение «Матемашка» для детей 1–2 класса (примеры по математике). Это стандартное приложение на Electron (Chromium + упакованные ресурсы `app.asar`), собранное официальным `electron-builder` в публичном GitHub Actions из открытого исходного кода. В приложении нет загрузчиков, автозапуска, обфускации, майнеров, сетевых бэкдоров или обращения к посторонним серверам: оно работает только с адресом сервера аккаунтов, который указывает сам пользователь (по HTTPS), и хранит данные только в локальном хранилище приложения.

Файл не подписан сертификатом кода, поэтому эвристики реагируют на упаковку Electron/NSIS и отсутствие репутации. Прошу добавить файл (и его будущие версии с тем же происхождением) в белый список или уточнить сигнатуру.

Спасибо!

## Text for the vendor (English)

Hello,

Please review the file below as a likely false positive. The detection looks heuristic (e.g. `Trojan.Kryptik@AI` / `ML.Attribute...`).

What the file is: "Matemashka", a small educational math app for 1st–2nd grade children. It is a standard Electron application (Chromium runtime plus bundled `app.asar` assets) built with the official `electron-builder` in a public GitHub Actions workflow from open source code. It contains no droppers, persistence, obfuscation, miners, backdoors or hard-coded third-party servers. The app only connects to the account server URL entered by the user (HTTPS enforced) and keeps data in the app's own local storage.

The binaries are not code-signed, so heuristic engines commonly flag Electron/NSIS packaging and lack of reputation. Please whitelist the file and future builds from this repository, or adjust the heuristic signature.

Thank you!
