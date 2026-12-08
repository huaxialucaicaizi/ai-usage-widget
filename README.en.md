# AI Usage Widget

[中文](README.md)

A small desktop widget for macOS, built for [Übersicht](https://tracesof.net/uebersicht/). It shows how much of your Claude, Grok Bot and ChatGPT quota you have used, stacked top to bottom on a card of about 360×170 pt. Drag it by the title bar and it remembers where you put it.

![Preview (sample data)](docs/preview.png)

*The preview uses the sample data in `usage.example.json`.*

## How it relates to CodexBar

[CodexBar](https://github.com/steipete/CodexBar) is a menu bar app that reads AI usage limits itself, and it ships a command-line tool called `codexbar`.

This project is an Übersicht widget that sits on the desktop. Every 5 minutes the ChatGPT section runs `codexbar usage --provider codex --json` to get the used percentage for the 5-hour and weekly windows. The Claude and Grok Bot sections read `usage.json` in the same folder. You can edit that file by hand or update it with `scripts/set-usage.py`, for example by copying numbers from a Claude screenshot. CodexBar does not support Grok Bot, so that section is filled in this way.

If the CodexBar call fails or CodexBar is not installed, the ChatGPT section falls back to the values in `usage.json` without showing an error.

## Install

1. Install Übersicht and CodexBar with Homebrew:

   ```bash
   brew install --cask ubersicht
   brew install --cask codexbar
   ```

   The macOS CodexBar app bundles the `codexbar` CLI. The widget also works without CodexBar; the ChatGPT section then shows the values from `usage.json`.

2. Check that `codexbar usage --provider codex --json` runs in Terminal and returns data. If the command is not found, check the paths in `CODEXBAR_CANDIDATES` or link `codexbar` to one of them.

3. Put `usage.jsx` and `usage.example.json` into an `ai-usage-widget` subfolder inside the Übersicht widgets folder:

   ```bash
   git clone https://github.com/huaxialucaicaizi/ai-usage-widget.git /tmp/ai-usage-widget
   mkdir -p "$HOME/Library/Application Support/Übersicht/widgets/ai-usage-widget"
   cp /tmp/ai-usage-widget/usage.jsx /tmp/ai-usage-widget/usage.example.json \
      "$HOME/Library/Application Support/Übersicht/widgets/ai-usage-widget/"
   cd "$HOME/Library/Application Support/Übersicht/widgets/ai-usage-widget"
   mv usage.example.json usage.json
   ```

   You can also open the widgets folder from the Übersicht icon in the menu bar ("Open Widgets Folder").

4. If the widget does not appear, choose "Refresh All Widgets" from the Übersicht menu.

## Configuration

The constants at the top of `usage.jsx` can be changed:

| Constant | Default | Description |
| --- | --- | --- |
| `WIDGET_FOLDER` | `"ai-usage-widget"` | Name of the subfolder that holds the widget |
| `DIR` | `./ai-usage-widget` | Folder where `usage.json` is read and `position.json` is saved. Übersicht runs commands from the widgets folder, so this is a relative path. Change it if you rename the folder |
| `READ_CODEXBAR` | `true` | Whether to call CodexBar for ChatGPT usage |
| `CODEXBAR_CANDIDATES` | `/opt/homebrew/bin/codexbar`, `/usr/local/bin/codexbar` | CodexBar CLI locations, tried in order; then `PATH` |
| `CODEXBAR_TIMEOUT` | `20` | Timeout in seconds for the CodexBar call (uses the perl that ships with macOS) |
| `WIDTH` / `HEIGHT` | `360` / `170` | Card size in pt |
| `DEFAULT_POS` | `{ top: 40, left: 40 }` | Default position; double-click the title bar to go back to it |

The refresh interval is `refreshFrequency`, 5 minutes by default.

Drag the title bar to move the widget. The position is kept in Übersicht's local storage and also written to `position.json` in the widget folder.

## usage.json format

See `usage.example.json` for a full sample.

- `sections`: the array order is the display order, top to bottom.
- `id`: section key used by `scripts/set-usage.py`.
- `name`: section title. `plan` is optional small text after the title.
- `updated`: shown at the top right of the section as "更新于 …".
- `warning`: optional orange note at the top right of the section.
- `sub_meters`: if present, the section shows several small meters side by side. If absent, the section shows one large bar from its own `used_pct`, `period` and `reset`.
- In a small meter, `detail` is optional text under the bar (for example remaining credit), and `flex` is its relative width.
- `used_pct`: used percentage, 0 to 100. `null` shows "待截图" and a dashed empty bar. Bars are blue below 70%, orange from 70%, red from 90%.
- `codexbar_provider`: a section set to `"codex"` tries to use CodexBar's Codex data.
- `codexbar_window`: which CodexBar window a small meter maps to, `session` (5 hours) or `weekly` (1 week). When CodexBar returns data it overrides `used_pct`, and the section's `updated` becomes CodexBar's update time (Beijing time).

## Updating data with the script

`scripts/set-usage.py` only needs the Python 3 standard library.

```bash
# Update the Grok Bot section
python3 scripts/set-usage.py grokbot --used-pct 35 --reset "1/8 14:00 北京" --updated "1/5 09:00 北京"

# Update "本周" inside the Claude section
python3 scripts/set-usage.py claude --meter 本周 --used-pct 42 --reset "周四 13:00 重置"

# Mark a value as unknown
python3 scripts/set-usage.py claude --meter 当前会话 --clear-pct
```

By default it edits `usage.json` in the repository root; use `--file` to point at the copy in the widget folder. `--updated` is always written on the section. The script writes a temporary file and then replaces the original, so a failure does not leave a half-written JSON file. It can be called from a scheduled job.

## Credits

Thanks to [CodexBar](https://github.com/steipete/CodexBar) (MIT) for the ChatGPT/Codex usage data, and to [Übersicht](https://github.com/felixhageloh/uebersicht) for the desktop widget runtime. This project is not affiliated with either.

## License

[MIT](LICENSE) © 华夏路菜菜子
