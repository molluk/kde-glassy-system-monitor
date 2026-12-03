# Установка

[English](../installation.md) · [На главную](../../README.ru.md)

## Требования

| Зависимость | Примечание |
|---|---|
| KDE Plasma 6.2+ (Qt 6.7+) | Индивидуальные радиусы углов используют возможности Rectangle из Qt 6.7 |
| plasma5support | DataEngine executable для пинга и резервного сбора статистики |
| ping (iputils) | Стандартный инструмент |

Необязательные зависимости:

| Инструмент | Возможность |
|---|---|
| ksystemstats + libksysguard | Статистика ЦП, памяти, сети и дисков без собственного опроса; при отсутствии используется /proc |
| nvidia-smi | Загрузка NVIDIA, кодирование/декодирование, VRAM, температура и скорость вентилятора |
| sensors (lm-sensors) | Температуры и вентиляторы |
| iwgetid / iw / nmcli | SSID при резервном сборе через /proc |
| mmdblookup и база GeoIP | Страны и владельцы в сетевом окне |
| wireshark / tshark | Захват трафика и определение имён хостов |

## KDE Plasma

Оригинал доступен в [KDE Store](https://www.opendesktop.org/p/2360341). Для тестирования дополнений форка:

```bash
git clone https://github.com/molluk/kde-glassy-system-monitor.git
cd kde-glassy-system-monitor
git switch feature/ru-localization-hardware-metrics
kpackagetool6 -t Plasma/Applet -i package   # -u для обновления
```

Затем правой кнопкой по рабочему столу → Добавить виджеты → Glassy System Monitor. Для удаления:

```bash
kpackagetool6 -t Plasma/Applet -r org.muddyblack.glassySystemMonitor
```

## NixOS (flake)

Пример конфигурации оригинала:

```nix
{
  inputs.glassy.url = "github:Muddyblack/kde-glassy-system-monitor";
  outputs = { nixpkgs, glassy, ... }: {
    nixosConfigurations.mybox = nixpkgs.lib.nixosSystem {
      modules = [
        glassy.nixosModules.default        # или glassy.homeManagerModules.default
        { programs.glassy-system-monitor = { enable = true; geoip = true; }; }
      ];
    };
  };
}
```

Или пакет: `glassy.packages.${pkgs.system}.default`.

## Hyprland (Quickshell)

Виджет также запускается как слой рабочего стола на Hyprland или другом композиторе с wlr-layer-shell через [Quickshell](https://quickshell.outfoxxed.me/), с той же студией.

```bash
make view-hyprland      # запуск (Ctrl+C — остановка)
make settings-hyprland  # настройки запущенного виджета
make network-hyprland   # сетевое окно
```

Значения по умолчанию в [shell.qml](../../shell.qml) используют те же имена, что и Plasma. Apply сохраняет изменения в `~/.config/glassy-system-monitor/hyprland.json`. Размещение (экран, сторона, высота, отступы, ширина, слой) находится в настройках компоновки. Для панели добавьте [hyprland/MonitorPill.qml](../../hyprland/MonitorPill.qml) в панель Quickshell.

**Несколько карточек:** кнопка + Card добавляет карточку со своими разделами, оформлением, компоновкой и положением. Кнопки рядом переключают карточки, правый клик открывает их настройки. Устройства, хосты, команды и выбранные датчики общие, один комплект опросов обслуживает все карточки. В hyprland.json первая карточка сохраняется как раньше, остальные — в массиве cards с отличиями:

```json
{ "sections": "cpu,memory", "cards": [{ "sections": "sensors,power", "hAnchor": "left" }] }
```

**Размещение на рабочем столе** (или `qs ipc call settings arrange` и `qs ipc call settings done`): перемещайте карточку за верхнюю полосу и меняйте размер за края или угол. Можно также перемещать и изменять размеры разделов. Карточка сохраняет точное положение X/Y.

## Проверка новых показателей

```bash
nvidia-smi --query-gpu=index,name,pci.bus_id,temperature.gpu,fan.speed --format=csv
```

fan.speed — процент, а не RPM. На неподдерживаемых устройствах возможен N/A. Для AMD/Intel данные зависят от доступности temp1_input и fan*_input в hwmon выбранного DRM-устройства. Отдельные вентиляторы NVIDIA могут не быть доступны через этот интерфейс.

### Расширенные показатели NVIDIA

```bash
nvidia-smi --query-gpu=pci.bus_id,name,utilization.gpu,memory.used,memory.total,temperature.gpu,fan.speed,power.draw,enforced.power.limit,clocks.current.memory,pcie.link.gen.current,pcie.link.width.current --format=csv
nvidia-smi -q -d TEMPERATURE
```

Обе команды только читают данные. N/A и Not Supported — нормальный результат для неподдерживаемых датчиков. Для системных уведомлений нужен notify-send (пакет libnotify в Arch/CachyOS). Для работы самого виджета он необязателен.
