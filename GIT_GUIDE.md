# Git Guide для Twitter Spaces Downloader

## 📚 Быстрая справка по Git

### Текущий статус проекта

Проект уже инициализирован с Git:
- ✅ Репозиторий создан (`git init`)
- ✅ Начальный коммит сделан (v1.0.0)
- ✅ Критическое исправление закоммичено (v1.0.1)

### Проверка состояния

```bash
# Посмотреть что изменилось
git status

# Посмотреть детали изменений
git diff

# Посмотреть историю коммитов
git log

# Посмотреть историю в кратком виде
git log --oneline
```

### Добавление изменений

```bash
# Добавить конкретный файл
git add background.js

# Добавить все измененные файлы
git add .

# Добавить все файлы определенного типа
git add *.js
```

### Создание коммита

```bash
# Простой коммит
git commit -m "Краткое описание изменений"

# Коммит с подробным описанием
git commit -m "$(cat <<'EOF'
Заголовок изменения

Подробное описание:
- Что изменено
- Почему изменено
- Какие проблемы решает

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>
EOF
)"
```

### Просмотр истории

```bash
# Все коммиты с подробностями
git log

# Короткий формат
git log --oneline

# Последние 5 коммитов
git log -5

# С графиком веток (если есть)
git log --graph --oneline --all
```

### Просмотр изменений в коммите

```bash
# Показать что изменилось в последнем коммите
git show

# Показать конкретный коммит
git show ed822e0

# Показать только измененные файлы
git show --name-only ed822e0
```

### Отмена изменений

```bash
# Отменить изменения в файле (до git add)
git checkout -- background.js

# Убрать файл из staging (после git add, но до commit)
git reset HEAD background.js

# Отменить последний коммит (сохранив изменения)
git reset --soft HEAD~1

# Отменить последний коммит (удалив изменения) - ОПАСНО!
git reset --hard HEAD~1
```

### Работа с ветками (для будущего)

```bash
# Создать новую ветку
git branch feature/new-feature

# Переключиться на ветку
git checkout feature/new-feature

# Создать и переключиться одной командой
git checkout -b feature/new-feature

# Список всех веток
git branch

# Слить ветку в текущую
git merge feature/new-feature

# Удалить ветку
git branch -d feature/new-feature
```

### Работа с удаленным репозиторием (GitHub/GitLab)

```bash
# Добавить удаленный репозиторий
git remote add origin https://github.com/username/twitter-spaces-downloader.git

# Посмотреть удаленные репозитории
git remote -v

# Отправить изменения на GitHub
git push -u origin master

# Получить изменения с GitHub
git pull origin master

# Клонировать репозиторий
git clone https://github.com/username/twitter-spaces-downloader.git
```

## 🔄 Типичный рабочий процесс

### 1. Начало работы над новой функцией

```bash
# Проверить текущее состояние
git status

# Создать ветку для новой функции (опционально)
git checkout -b feature/batch-download

# Внести изменения в код...
```

### 2. Сохранение изменений

```bash
# Посмотреть что изменилось
git status
git diff

# Добавить измененные файлы
git add background.js popup/popup.js

# Или добавить все
git add .

# Создать коммит
git commit -m "Add batch download feature

- Users can now download multiple Spaces at once
- Added queue management in background.js
- Updated UI with queue display

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

### 3. Просмотр истории

```bash
# Посмотреть что было сделано
git log --oneline -5
```

## 📋 История проекта (текущая)

```bash
git log --oneline
```

Вывод:
```
ed822e0 Fix: Auto-play and filter playlist_*.m3u8 files
b70026d Initial commit: Twitter Spaces Audio Downloader
```

### Коммит b70026d (Initial commit)
- Начальная версия расширения
- Все основные файлы
- Версия 1.0.0

### Коммит ed822e0 (Auto-play fix)
- Добавлен авто-клик кнопки Play
- Фильтрация только playlist_*.m3u8
- Версия 1.0.1

## 🎯 Рекомендуемые практики

### Частота коммитов

**Хорошо**:
- Логически завершенное изменение → коммит
- Исправление бага → коммит
- Новая функция → коммит

**Плохо**:
- Много несвязанных изменений в одном коммите
- Коммиты каждые 5 минут
- Незавершенный код в коммите

### Сообщения коммитов

**Хорошие примеры**:
```
Add download history feature
Fix timeout error on long Spaces
Update README with new installation steps
Refactor m3u8 parser for better performance
```

**Плохие примеры**:
```
fix
update
changes
asdfasdf
work in progress
```

### Формат сообщения

```
Заголовок (до 50 символов)

Подробное описание (если нужно):
- Что изменено
- Почему изменено
- Какой эффект

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>
```

## 🚀 Публикация на GitHub

### 1. Создать репозиторий на GitHub

1. Зайти на https://github.com
2. Нажать "New repository"
3. Назвать: `twitter-spaces-downloader`
4. НЕ инициализировать с README (уже есть)
5. Создать репозиторий

### 2. Подключить локальный репозиторий

```bash
cd twitter-spaces-downloader

# Добавить GitHub как remote
git remote add origin https://github.com/ВАШ_USERNAME/twitter-spaces-downloader.git

# Отправить код на GitHub
git push -u origin master
```

### 3. Последующие обновления

```bash
# Внести изменения, закоммитить
git add .
git commit -m "Add new feature"

# Отправить на GitHub
git push
```

## 🔧 Полезные команды

### Просмотр конкретного файла из коммита

```bash
# Посмотреть content.js из предыдущего коммита
git show b70026d:content.js

# Сравнить текущую версию с версией из коммита
git diff b70026d:content.js content.js
```

### Поиск в истории

```bash
# Найти коммиты с словом "playlist"
git log --grep="playlist"

# Найти коммиты, изменившие конкретный файл
git log content.js

# Найти когда была добавлена строка кода
git log -S "isValidPlaylistUrl" --source --all
```

### Статистика

```bash
# Сколько строк изменено в каждом коммите
git log --stat

# Кто и когда менял каждую строку файла
git blame content.js
```

## 📚 Дополнительные ресурсы

- [Git Documentation](https://git-scm.com/doc)
- [GitHub Guides](https://guides.github.com/)
- [Git Cheat Sheet](https://education.github.com/git-cheat-sheet-education.pdf)
- [Interactive Git Tutorial](https://learngitbranching.js.org/)

## ❓ FAQ

**Q: Как отменить последний коммит?**
```bash
# Отменить коммит, но оставить изменения
git reset --soft HEAD~1
```

**Q: Как изменить сообщение последнего коммита?**
```bash
git commit --amend -m "Новое сообщение"
```

**Q: Как удалить файл из Git, но оставить локально?**
```bash
git rm --cached filename
```

**Q: Как посмотреть изменения до коммита?**
```bash
git diff
```

**Q: Как сохранить изменения без коммита?**
```bash
# Сохранить
git stash

# Восстановить
git stash pop
```

## ✅ Текущее состояние

```bash
# Проверить статус
cd C:\Users\qweio\Documents\x_prjs\twitter-spaces-downloader
git status
```

Должно показать:
```
On branch master
nothing to commit, working tree clean
```

Если есть изменения:
```
On branch master
Changes not staged for commit:
  modified:   manifest.json
  modified:   CHANGELOG.md
  ...
```

Тогда нужно закоммитить:
```bash
git add .
git commit -m "Update version to 1.0.1 and add CHANGELOG"
```

---

**Создано**: 2026-02-01
**Версия проекта**: 1.0.1
**Git commits**: 2
