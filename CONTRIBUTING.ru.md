# Участие в разработке

[English](CONTRIBUTING.md) · [На главную](README.ru.md)

Приветствуются задачи и pull request. Для крупных изменений сначала согласуйте подход. Автор оригинального проекта — Muddyblack; лицензия [GPL-3.0-or-later](LICENSE).

## Подготовка

```bash
nix develop            # Qt, qsb, plasmoidviewer, Quickshell
make help
```

Без Nix нужны Qt 6.7+, qmltestrunner, qmllint, qmlformat, qsb и Plasma 6.

## Запуск и проверки

```bash
make view
make view-hyprland
make network
make install
make test
make lint
make parity
make benchmark
make soak
```

Pre-commit запускает qmlformat -i и qmllint для подготовленных QML; CI оригинала выполняет lint. Используйте tools/qml.sh или Makefile, чтобы не смешивать Qt окружений. QT_FORCE_STDERR_LOGGING=1 включает предупреждения QML. GPU-рендер не проверяется offscreen/в программном режиме, шейдеры и стекло проверяйте в настоящем окне.

## Структура

- package/contents/ui/MonitorCore.qml — сбор данных всех хостов.
- MonitorView.qml — карточка и компоновка.
- diagram/ — графики GPU/Canvas.
- studio/ — настройки.
- network/ — сетевое окно.
- hyprland/ — хост Quickshell.
- docs/website/ — веб-сайт (make docs).

Общая логика JavaScript: studio/Schema.js, studio/Looks.js, Sections.js, SectionModels.js, diagram/DiagramData.js. Она используется виджетом, студиями и сайтом; не дублируйте её в QML или app.js. Переводы интерфейса хранятся в Sections.js, ключи конфигурации и команды остаются неизменными.

## Другие цели

```bash
make shaders
make config
make gallery
make docs
make pack
```

В форке разработка ведётся в feature-ветках от dev, стабильная ветка master не изменяется до проверки. Вклад распространяется под GPL-3.0.
