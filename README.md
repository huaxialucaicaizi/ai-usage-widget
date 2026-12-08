# AI 用量小组件

[English](README.en.md)

macOS 桌面上的「AI 用量」小组件，用 [Übersicht](https://tracesof.net/uebersicht/) 运行。一张约 360×170 pt 的小卡片，从上到下显示 Claude、Grok Bot、ChatGPT 的已用额度，可以按住标题拖动，位置会记住。

![预览（示例数据）](docs/preview.png)

*预览图用的是 `usage.example.json` 里的示例数据。*

## 和 CodexBar 的关系

[CodexBar](https://github.com/steipete/CodexBar) 是菜单栏 App，自己读取各家 AI 服务的用量，也带一个命令行工具 `codexbar`。

本项目是放在桌面上的 Übersicht 小组件。ChatGPT 这一栏每 5 分钟调用一次 `codexbar usage --provider codex --json`，拿 5 小时和 1 周两个窗口的已用百分比。Claude 和 Grok Bot 两栏读同目录的 `usage.json`，由你手动改，或者用 `scripts/set-usage.py` 写入。比如 Claude 的数可以从截图里抄过来。Grok Bot 目前 CodexBar 不支持，这一栏只能这样填。

CodexBar 调用失败或没装时，ChatGPT 栏会用 `usage.json` 里写的数，小组件不会报错。

## 安装

1. 安装 Übersicht 和 CodexBar（Homebrew）：

   ```bash
   brew install --cask ubersicht
   brew install --cask codexbar
   ```

   macOS 版 CodexBar 自带命令行工具 `codexbar`。没装 CodexBar 也能用这个小组件，ChatGPT 栏就显示 `usage.json` 里的数。

2. 确认终端能运行 `codexbar usage --provider codex --json` 并返回数据。如果提示找不到命令，检查 `CODEXBAR_CANDIDATES` 里的路径，或者把 `codexbar` 链接到其中一个路径。

3. 把本仓库的 `usage.jsx` 和 `usage.example.json` 放进 Übersicht widgets 文件夹下的 `ai-usage-widget` 子文件夹：

   ```bash
   git clone https://github.com/huaxialucaicaizi/ai-usage-widget.git /tmp/ai-usage-widget
   mkdir -p "$HOME/Library/Application Support/Übersicht/widgets/ai-usage-widget"
   cp /tmp/ai-usage-widget/usage.jsx /tmp/ai-usage-widget/usage.example.json \
      "$HOME/Library/Application Support/Übersicht/widgets/ai-usage-widget/"
   cd "$HOME/Library/Application Support/Übersicht/widgets/ai-usage-widget"
   mv usage.example.json usage.json
   ```

   widgets 文件夹也可以从菜单栏的 Übersicht 图标里点「Open Widgets Folder」打开。

4. 桌面上没出现小组件时，在 Übersicht 菜单里点「Refresh All Widgets」。

## 配置

打开 `usage.jsx`，顶部「可配置项」一段可以改：

| 常量 | 默认值 | 说明 |
| --- | --- | --- |
| `WIDGET_FOLDER` | `"ai-usage-widget"` | 小组件所在的子文件夹名 |
| `DIR` | `./ai-usage-widget` | 读取 `usage.json`、保存 `position.json` 的目录。Übersicht 的命令从 widgets 文件夹运行，所以默认写成相对路径。文件夹改了名就同步改这里 |
| `READ_CODEXBAR` | `true` | 是否调用 CodexBar 读 ChatGPT 用量 |
| `CODEXBAR_CANDIDATES` | `/opt/homebrew/bin/codexbar`、`/usr/local/bin/codexbar` | 按顺序查找 CodexBar 命令行，都没有时再从 `PATH` 里找 |
| `CODEXBAR_TIMEOUT` | `20` | 调用 CodexBar 的超时秒数（超时后 ChatGPT 栏用 usage.json 里的数） |
| `WIDTH` / `HEIGHT` | `360` / `170` | 卡片尺寸（pt） |
| `DEFAULT_POS` | `{ top: 40, left: 40 }` | 默认位置，双击标题回到这里 |

刷新间隔是 `refreshFrequency`，默认 5 分钟。

拖动：按住标题栏拖到想要的位置。位置存在 Übersicht 的本地存储里，同时写一份到同目录的 `position.json`。双击标题栏回到默认位置。

## usage.json 格式

```json
{
  "title": "AI 用量",
  "sections": [
    {
      "id": "claude",
      "name": "Claude",
      "plan": "Pro",
      "updated": "1/5 09:00 北京",
      "warning": "",
      "sub_meters": [
        { "name": "本周", "used_pct": 42, "reset": "周四 13:00 重置", "flex": 1 }
      ]
    },
    {
      "id": "grokbot",
      "name": "Grok Bot",
      "period": "本周",
      "used_pct": 35,
      "reset": "1/8 14:00 北京",
      "updated": "1/5 09:00 北京"
    },
    {
      "id": "chatgpt",
      "name": "ChatGPT",
      "codexbar_provider": "codex",
      "sub_meters": [
        { "name": "5 小时", "codexbar_window": "session", "used_pct": 12 },
        { "name": "1 周", "codexbar_window": "weekly", "used_pct": 8 }
      ]
    }
  ]
}
```

- `sections`：数组顺序就是从上到下的显示顺序。
- `id`：分区标识，`scripts/set-usage.py` 用它定位分区。
- `name`：分区标题。`plan` 是标题后面的小字，可以不写。
- `updated`：分区右上角的「更新于 …」。
- `warning`：分区右上角的橙色提醒文字，可以不写。
- `sub_meters`：写了就横排显示多条小进度。不写就显示分区本身的一条大进度（用分区的 `used_pct`、`period`、`reset`）。
- 小进度里的 `detail` 是进度条下面左边的补充文字，比如剩余额度。`flex` 是这一栏的相对宽度。
- `used_pct`：已用百分比，0 到 100。填 `null` 时显示「待截图」和虚线空条。进度条低于 70% 是蓝色，70% 起变橙色，90% 起变红色。
- `codexbar_provider`：填 `"codex"` 的分区会尝试用 CodexBar 的 Codex 数据。
- `codexbar_window`：小进度对应 CodexBar 的哪个窗口，`session` 是 5 小时，`weekly` 是 1 周。CodexBar 读到数时覆盖这里的 `used_pct`，分区的 `updated` 也换成 CodexBar 的更新时间（北京时间）。

## 用脚本更新数据

`scripts/set-usage.py` 只依赖 Python 3 标准库。

```bash
# 更新 Grok Bot 分区
python3 scripts/set-usage.py grokbot --used-pct 35 --reset "1/8 14:00 北京" --updated "1/5 09:00 北京"

# 更新 Claude 分区里的「本周」
python3 scripts/set-usage.py claude --meter 本周 --used-pct 42 --reset "周四 13:00 重置"

# 标记为未知
python3 scripts/set-usage.py claude --meter 当前会话 --clear-pct
```

默认改仓库根目录的 `usage.json`，用 `--file` 指定小组件目录里的那个文件。`--updated` 总是写在分区上。脚本先写临时文件再替换，中途出错不会留下半截 JSON。放进定时任务里就能定期写入。

## 致谢

感谢 [CodexBar](https://github.com/steipete/CodexBar)（MIT 许可）提供 ChatGPT/Codex 的用量数据，以及 [Übersicht](https://github.com/felixhageloh/uebersicht) 提供桌面小组件的运行环境。本项目和这两个项目没有隶属关系。

## 许可证

[MIT](LICENSE) © 华夏路菜菜子
