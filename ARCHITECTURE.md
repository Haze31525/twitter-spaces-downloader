# Архитектура расширения

## Как работает Twitter Spaces Audio Downloader

### 🏗️ Три компонента

```
┌────────────────────────────────────────────────────────────┐
│ 1. POPUP (popup.html, popup.js)                            │
│    - Интерфейс пользователя                                │
│    - Ввод URL Space                                        │
│    - Отображение прогресса                                 │
│    - Работает только когда открыт                          │
└────────────────────────────────────────────────────────────┘
                          ↓ отправляет сообщение
┌────────────────────────────────────────────────────────────┐
│ 2. BACKGROUND SERVICE WORKER (background.js)               │
│    - Работает постоянно в фоне Chrome                      │
│    - НЕТ доступа к DOM страниц                             │
│    - Создает временные вкладки                             │
│    - Скачивает m3u8 сегменты через fetch()                 │
│    - Объединяет сегменты и сохраняет файл                  │
└────────────────────────────────────────────────────────────┘
                          ↓ создает вкладку
┌────────────────────────────────────────────────────────────┐
│ 3. CONTENT SCRIPT (content.js)                             │
│    - Автоматически инжектируется на страницы Twitter/X     │
│    - ЕСТЬ доступ к DOM (document, window)                  │
│    - Ищет и кликает кнопку Play                            │
│    - Перехватывает сетевые запросы (XHR, Fetch)            │
│    - Отправляет m3u8 URL в background                      │
└────────────────────────────────────────────────────────────┘
```

---

## 📋 Пошаговый процесс

### Шаг 1: Пользователь вводит URL

```
Пользователь → Popup
  1. Открывает popup расширения
  2. Вставляет URL: https://x.com/i/spaces/123456
  3. Нажимает "Download Audio"
```

**Код (popup.js)**:
```javascript
chrome.runtime.sendMessage({
  type: 'START_DOWNLOAD',
  spaceUrl: 'https://x.com/i/spaces/123456'
});
```

---

### Шаг 2: Background создает временную вкладку

```
Background Script
  1. Получает сообщение START_DOWNLOAD
  2. Создает скрытую вкладку с URL Space
  3. Ждет m3u8 URL от content script
```

**Код (background.js)**:
```javascript
const tab = await chrome.tabs.create({
  url: spaceUrl,
  active: false  // Скрытая вкладка
});
```

**Результат**: Открывается вкладка `https://x.com/i/spaces/123456`

---

### Шаг 3: Content script инжектируется на страницу

```
Chrome автоматически (через manifest.json)
  1. Видит что открылась страница x.com
  2. Инжектирует content.js на эту страницу
  3. Content script начинает выполняться
```

**Конфигурация (manifest.json)**:
```json
"content_scripts": [{
  "matches": ["https://twitter.com/*", "https://x.com/*"],
  "js": ["content.js"],
  "run_at": "document_start"
}]
```

**Что это значит**: Content script выполняется КАК БУДТО он часть самой страницы Space!

---

### Шаг 4: Content script ищет кнопку Play

```
Content Script (на странице Space)
  1. document.querySelectorAll('button[aria-label*="Play"]')
  2. Проверяет каждую кнопку
  3. Находит нужную
  4. button.click() ← ПРОГРАММНЫЙ КЛИК!
```

**Код (content.js)**:
```javascript
function findAndClickPlayButton() {
  const selectors = [
    'button[aria-label*="Play"]',
    'button[data-testid*="play"]',
    ...
  ];

  for (const selector of selectors) {
    const buttons = document.querySelectorAll(selector);

    for (const button of buttons) {
      const ariaLabel = button.getAttribute('aria-label') || '';

      if (ariaLabel.toLowerCase().includes('play')) {
        button.click();  // ← КЛИК!
        return true;
      }
    }
  }
}
```

**Почему это работает**:
- Content script имеет доступ к `document`
- `document.querySelectorAll()` ищет элементы в DOM страницы
- `button.click()` симулирует клик мышкой
- Это равносильно тому, что пользователь сам нажал

---

### Шаг 5: Space начинает воспроизведение

```
Twitter Space
  1. Получает клик на кнопку Play
  2. Начинает воспроизведение
  3. Делает XHR запрос за playlist:
     GET https://.../playlist_123456.m3u8
```

**Обычно** этот запрос сделала бы страница Space, и мы бы его не увидели.

**НО**: Content script перехватывает!

---

### Шаг 6: Content script перехватывает m3u8 запрос

```
Content Script (monkey patching)
  1. Заменили XMLHttpRequest.prototype.send
  2. Все XHR запросы проходят через нашу функцию
  3. Видим URL: https://.../playlist_123456.m3u8
  4. Проверяем: filename.startsWith('playlist_')
  5. Это он! Отправляем в background
```

**Код (content.js)**:
```javascript
// Сохраняем оригинальную функцию
const originalSend = XMLHttpRequest.prototype.send;

// Заменяем своей
XMLHttpRequest.prototype.send = function(...args) {
  this.addEventListener('load', function() {
    if (this._url && isValidPlaylistUrl(this._url)) {
      // Нашли playlist!
      chrome.runtime.sendMessage({
        type: 'M3U8_FOUND',
        url: this._url
      });
    }
  });

  // Вызываем оригинальную (чтобы запрос реально ушел)
  return originalSend.call(this, ...args);
};
```

**Визуально**:
```
Twitter Space код:
  xhr.open('GET', 'https://.../playlist_123.m3u8')
  xhr.send()  ← Мы перехватили здесь!
           ↓
  Наша функция видит URL
           ↓
  Отправляем в background
           ↓
  Вызываем оригинальный send()
           ↓
  Запрос идет на сервер как обычно
```

---

### Шаг 7: Background получает m3u8 URL

```
Background Service Worker
  1. Получает сообщение M3U8_FOUND
  2. Закрывает временную вкладку
  3. Скачивает playlist файл
  4. Парсит список сегментов
  5. Скачивает все сегменты
  6. Объединяет в AAC файл
  7. Сохраняет через chrome.downloads API
```

**Код (background.js)**:
```javascript
chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.type === 'M3U8_FOUND') {
    // Получили URL!
    const m3u8Url = message.url;

    // Закрываем вкладку
    await chrome.tabs.remove(sender.tab.id);

    // Скачиваем playlist
    const playlist = await fetch(m3u8Url).then(r => r.text());

    // Парсим сегменты
    const segments = parseM3u8(playlist, m3u8Url);

    // Скачиваем все
    for (let segment of segments) {
      const data = await fetch(segment).then(r => r.arrayBuffer());
      audioChunks.push(new Uint8Array(data));
    }

    // Объединяем и сохраняем
    const merged = mergeSegments(audioChunks);
    await saveAsAudioFile(merged, 'space.aac');
  }
});
```

---

## 🔍 Ключевые концепции

### Content Script vs Background Script

| Аспект | Content Script | Background Script |
|--------|----------------|-------------------|
| **Где выполняется** | На странице Space | В фоне Chrome |
| **Доступ к DOM** | ✅ Да | ❌ Нет |
| **Доступ к `document`** | ✅ Да | ❌ Нет |
| **Может кликать кнопки** | ✅ Да | ❌ Нет |
| **Перехват XHR/Fetch** | ✅ Да (monkey patch) | ❌ Нет |
| **Скачивание файлов** | ❌ Нет (CORS) | ✅ Да |
| **Создание вкладок** | ❌ Нет | ✅ Да |
| **chrome.downloads API** | ❌ Нет | ✅ Да |

### Почему нужны оба

**Content script** нужен для:
- Взаимодействия с DOM (клик Play)
- Перехвата сетевых запросов страницы
- Обнаружения m3u8 URL

**Background script** нужен для:
- Создания временных вкладок
- Скачивания сегментов (обход CORS)
- Сохранения файлов

---

## 💬 Коммуникация между компонентами

```
Popup ←→ Background ←→ Content Script
        (chrome.runtime.sendMessage)
```

### Сообщения

**Popup → Background**:
```javascript
chrome.runtime.sendMessage({ type: 'START_DOWNLOAD', spaceUrl: '...' });
```

**Content → Background**:
```javascript
chrome.runtime.sendMessage({ type: 'M3U8_FOUND', url: '...' });
```

**Background → Popup**:
```javascript
chrome.runtime.sendMessage({
  type: 'DOWNLOAD_PROGRESS',
  progress: 50,
  message: 'Downloading segment 100/200...'
});
```

---

## 🎯 Почему именно так

### Альтернатива 1: Только Background

**Проблема**: Background не может:
- Искать кнопку Play (нет доступа к DOM)
- Кликать на нее
- Перехватывать XHR запросы страницы

### Альтернатива 2: Только Content Script

**Проблема**: Content script не может:
- Создавать вкладки
- Скачивать с других доменов (CORS блокирует)
- Сохранять файлы через downloads API

### Наше решение: Оба вместе

✅ Content script - взаимодействие со страницей
✅ Background script - системные операции
✅ Коммуникация между ними - передача данных

---

## 🔧 Технические детали

### Monkey Patching (Перехват запросов)

**До**:
```javascript
// Стандартный XHR
var xhr = new XMLHttpRequest();
xhr.open('GET', 'https://.../file.m3u8');
xhr.send();
```

**После нашего перехвата**:
```javascript
// XMLHttpRequest.prototype.send был заменен
var xhr = new XMLHttpRequest();
xhr.open('GET', 'https://.../file.m3u8');
xhr.send(); // ← Вызывает НАШУ функцию!
           // ↓
           // Мы видим URL
           // Отправляем в background
           // Вызываем оригинальный send()
```

### DOM Access (Поиск кнопки)

**Что видит content script**:
```html
<!-- Реальный HTML страницы Space -->
<div class="space-player">
  <button
    aria-label="Play this recording"
    data-testid="audioSpacesButton"
    class="css-xyz"
  >
    <svg>...</svg>
    Play
  </button>
</div>
```

**Наш код**:
```javascript
// Ищем в реальном DOM
const button = document.querySelector('button[aria-label*="Play"]');

// Кликаем
button.click();

// Это равносильно:
// - Пользователь навел мышь
// - Пользователь нажал левую кнопку
// - Twitter Space получил событие "click"
// - Начал воспроизведение
```

---

## 📝 Пример: Трассировка одного запроса

```
Шаг 1: Background создает вкладку
  chrome.tabs.create({ url: 'https://x.com/i/spaces/123' })

Шаг 2: Chrome инжектирует content.js на страницу
  (автоматически, по manifest.json)

Шаг 3: Content script ищет Play
  document.querySelectorAll('button[aria-label*="Play"]')
  → Находит: <button aria-label="Play this recording">

Шаг 4: Content script кликает
  button.click()

Шаг 5: Twitter Space начинает воспроизведение
  (код Twitter внутри страницы)
  var xhr = new XMLHttpRequest();
  xhr.open('GET', 'https://prod-fastly.../playlist_123.m3u8');
  xhr.send();  ← Наш перехват сработал!

Шаг 6: Наш перехват видит URL
  XMLHttpRequest.prototype.send = function() {
    // this._url = 'https://prod-fastly.../playlist_123.m3u8'
    if (isValidPlaylistUrl(this._url)) {  // true!
      chrome.runtime.sendMessage({
        type: 'M3U8_FOUND',
        url: this._url
      });
    }
    originalSend.call(this);  // Оригинальный запрос идет дальше
  }

Шаг 7: Background получает сообщение
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'M3U8_FOUND') {
      // msg.url = 'https://prod-fastly.../playlist_123.m3u8'
      downloadPlaylist(msg.url);
    }
  });

Шаг 8: Background скачивает
  fetch('https://prod-fastly.../playlist_123.m3u8')
  → Получает список сегментов
  → Скачивает каждый сегмент
  → Объединяет
  → Сохраняет как AAC
```

---

## 🎓 Итого

**Вопрос**: Как расширение кликает кнопку?
**Ответ**: Content script инжектируется на страницу и имеет доступ к DOM, поэтому может вызвать `button.click()`

**Вопрос**: Как оно перехватывает запросы?
**Ответ**: Content script заменяет `XMLHttpRequest.prototype.send` своей функцией (monkey patching)

**Вопрос**: Почему не через API?
**Ответ**: Twitter не предоставляет публичное API для скачивания Spaces. Мы эмулируем действия пользователя.

---

**Создано**: 2026-02-02
**Версия расширения**: 1.0.1
