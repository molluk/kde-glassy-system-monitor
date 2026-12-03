<p align="center">
  <img src="./package/icon.png" width="160" alt="Значок Glassy System Monitor">
</p>

<h1 align="center">Glassy System Monitor</h1>

[English](README.md) · Русский

Форк оригинального проекта [Muddyblack/kde-glassy-system-monitor](https://github.com/Muddyblack/kde-glassy-system-monitor). Автор оригинала — **Muddyblack**. Лицензия — [GPL-3.0-or-later](LICENSE). Русская локализация и дополнительные показатели разрабатываются в форке [molluk/kde-glassy-system-monitor](https://github.com/molluk/kde-glassy-system-monitor).

[Интерактивная студия оригинала](https://muddyblack.github.io/kde-glassy-system-monitor/) · [Оригинал в KDE Store](https://www.opendesktop.org/p/2360341)

<p align="center">
  <img src="./docs/readme/look-dashboard.png" alt="Dashboard: ЦП, память, сеть, диски и видеокарта в одной карточке" width="640"/>
</p>

Один виджет для ЦП, памяти, сети, пинга, дисков, видеокарты, накопителей, процессов, нагрузки, вентиляторов, датчиков, питания, служб systemd, контейнеров и подов Kubernetes, информации о системе и пользовательских команд. Настраивайте порядок и расположение разделов, наблюдайте за локальной или удалённой машиной через SSH. Графики рисуются на ГП, настройки имеют живой предпросмотр. Поддерживаются KDE Plasma 6 и Hyprland через Quickshell.

## Темы оформления

<p align="center">
  <img src="./docs/readme/look-gauges.png" alt="Шкалы" width="45%"/>
  <img src="./docs/readme/look-laptop.png" alt="Ноутбук" width="45%"/>
</p>

<details>
  <summary><b>Другие темы</b></summary>
  <p align="center">
    <img src="./docs/readme/look-liquid.png" alt="Жидкое стекло" width="45%"/>
    <img src="./docs/readme/look-paper.png" alt="Бумага" width="45%"/>
    <img src="./docs/readme/look-atmosphere.png" alt="Атмосфера" width="45%"/>
    <img src="./docs/readme/look-neon.png" alt="Неон" width="45%"/>
    <img src="./docs/readme/look-gaming.png" alt="Игровая" width="45%"/>
    <img src="./docs/readme/look-minimal.png" alt="Минимализм" width="45%"/>
  </p>
</details>

## Студия настроек

<p align="center">
  <img src="./docs/readme/studio-layout.png" alt="Студия настроек и предпросмотр" width="820"/>
</p>

Нажмите правой кнопкой мыши на виджет и выберите настройку. Выберите тему, перетащите разделы в нужном порядке и просмотрите результат на реальных или демонстрационных данных. Темами можно обмениваться в JSON с [браузерной студией оригинала](https://muddyblack.github.io/kde-glassy-system-monitor/).

### Дополнения форка

- **Компоновка → Язык → Язык интерфейса:** English или Русский. Выбор сохраняется для экземпляра виджета; изменения видны в предпросмотре. Непереведённые строки остаются на английском.
- **Разделы → ЦП → Загрузка каждого ядра:** процент загрузки каждого логического процессора, независимо от графических линий.
- **Разделы → ГП → Температура ГП:** текущая температура выбранной видеокарты.
- **Разделы → ГП → Скорость вентиляторов ГП:** процент скорости, сообщаемый драйвером NVIDIA, или RPM отдельных вентиляторов через hwmon, если доступны.
- Все три показателя включаются независимо; недоступное показание отображается как «—». Вентилятор с 0% или 0 RPM не считается недоступным.

## Сетевое окно

<p align="center">
  <img src="./docs/readme/network-overview.png" alt="Обзор сети" width="45%"/>
  <img src="./docs/readme/network-apps.png" alt="Сетевые приложения" width="45%"/>
</p>

Соединения приложений, открытые порты, интерфейсы, контейнеры, VPN, история трафика без root и страница угроз (локальные проверки и добровольно включаемые публичные списки блокировок). При наличии Wireshark можно открыть захват соединения. [Подробнее](docs/ru/network.md).

## Установка форка

```bash
git clone https://github.com/molluk/kde-glassy-system-monitor.git
cd kde-glassy-system-monitor
git switch feature/ru-localization-hardware-metrics
kpackagetool6 -t Plasma/Applet -i package
```

Для обновления уже установленного виджета используйте `-u` вместо `-i`. Идентификатор пакета сохранён; форк обновляет исходный виджет, а не устанавливается рядом с ним. Тестовая ветка не является стабильным релизом.

## Документация

- [Установка и зависимости](docs/ru/installation.md)
- [Возможности](docs/ru/features.md)
- [Сетевое окно](docs/ru/network.md)
- [Как это работает](docs/ru/how-it-works.md)
- [Участие в разработке](CONTRIBUTING.ru.md)

Англоязычная документация и оригинальные иллюстрации сохранены.
