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
Matemashka-1.2.0-setup.exe             b1a6dfe15c957101f80dbcdad78d50d76ad781861dfd48373ff816906cf08739
Matemashka-1.2.0-portable.exe          c09d27f008eab471f9dfd87a2ee8c952d302c800d36cb50fc771b0cccaf6f840
Matemashka-1.2.0-windows-portable.zip  7e6523d7f6f6ca147fd220b79099ce8dfe8ed137926f3334eef3a5b1234f2ab6
Matemashka-android.apk                 11e0842d18cac967b8f0bc4a6ca8b0316c0cc5ea990ece155467395fd3d9d9f0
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
