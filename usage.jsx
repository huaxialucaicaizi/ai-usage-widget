// 「AI 用量」· Übersicht 桌面小组件 · 默认 360×170 pt
// 数据：同目录 usage.json（sections 按显示顺序排列），每 5 分钟重读。
// READ_CODEXBAR=true 时，另外调用 CodexBar 自带的命令行 `codexbar usage --provider codex --json`，
//   只给 codexbar_provider 为 "codex" 的那一栏（ChatGPT）用；读不到时用 usage.json 里的数。
import { css, run } from "uebersicht";

// ======================= 可配置项 =======================
// 小组件文件夹名：放在 Übersicht widgets 文件夹下的这个子文件夹里（命令从 widgets 文件夹运行）
const WIDGET_FOLDER = "ai-usage-widget";
// 数据目录。默认是 widgets 文件夹下的 WIDGET_FOLDER；
// 如果小组件文件夹放在别处、只做了软链接，改成那个真实目录，例如 "$HOME/Widgets/ai-usage-widget"
const DIR = `./${WIDGET_FOLDER}`;

// ChatGPT 栏是否读取 CodexBar 的 Codex 数据
const READ_CODEXBAR = true;
// CodexBar 命令行：按顺序找，找到第一个可执行的就用（Apple Silicon 的 Homebrew 在 /opt/homebrew，Intel 在 /usr/local）
const CODEXBAR_CANDIDATES = ["/opt/homebrew/bin/codexbar", "/usr/local/bin/codexbar"];
const CODEXBAR_TIMEOUT = 20; // 秒

// 尺寸（pt）与默认位置（距屏幕左上角，pt）
const WIDTH = 360;
const HEIGHT = 170;
const DEFAULT_POS = { top: 40, left: 40 };
// ========================================================

const codexbarCmd = CODEXBAR_CANDIDATES.map((p, i) =>
  `${i ? "elif" : "if"} [ -x "${p}" ]; then exec "${p}" usage --provider codex --json; `
).join("") + `elif command -v codexbar >/dev/null 2>&1; then exec codexbar usage --provider codex --json; fi`;
// 超时：macOS 自带 perl，不用额外装 timeout
const PERL_TIMEOUT = `'my $t=shift; setpgrp(0,0); my $p=fork; if(!$p){exec @ARGV} $SIG{TERM}=q(IGNORE); $SIG{ALRM}=sub{kill "TERM",-$$; exit 124}; alarm $t; waitpid($p,0); exit($? >> 8)'`;

export const command =
  `cat "${DIR}/usage.json"; echo; echo "@@CODEXBAR@@"; ` +
  (READ_CODEXBAR ? `perl -e ${PERL_TIMEOUT} ${CODEXBAR_TIMEOUT} /bin/sh -c '${codexbarCmd}' 2>/dev/null; ` : ``) +
  `echo; echo "@@POS@@"; cat "${DIR}/position.json" 2>/dev/null; exit 0`;

export const refreshFrequency = 5 * 60 * 1000;

// ---- 拖动 & 记住位置 ----
const LS_KEY = "ai-usage-pos-v1";
const clampPos = (p, el) => {
  const w = (el && el.offsetWidth) || WIDTH, h = 40;
  const W = window.innerWidth || 2240, H = window.innerHeight || 1260;
  return { top: Math.round(Math.min(Math.max(p.top, 0), H - h)), left: Math.round(Math.min(Math.max(p.left, 0), Math.max(0, W - w))) };
};
const readPos = (filePos) => {
  try { const v = JSON.parse(window.localStorage.getItem(LS_KEY)); if (v && isFinite(v.top) && isFinite(v.left)) return v; } catch (e) {}
  if (filePos && isFinite(filePos.top) && isFinite(filePos.left)) return filePos;
  return DEFAULT_POS;
};
const savePos = (p) => {
  try { window.localStorage.setItem(LS_KEY, JSON.stringify(p)); } catch (e) {}
  try { run(`mkdir -p "${DIR}" && printf '%s' '${JSON.stringify(p)}' > "${DIR}/position.json"`); } catch (e) {}
};
const widgetEl = (node) => {
  let el = node;
  while (el && el.parentElement && getComputedStyle(el).position !== "absolute" && getComputedStyle(el).position !== "fixed") el = el.parentElement;
  return el;
};
const applyPos = (el, p) => { if (!el) return; const c = clampPos(p, el); el.style.top = c.top + "px"; el.style.left = c.left + "px"; el.style.right = "auto"; };
const onDragStart = (e) => {
  if (e.button !== 0) return;
  const el = widgetEl(e.currentTarget); if (!el) return;
  e.preventDefault();
  const now = Date.now();
  if (now - (window.__aiUsageLastDown || 0) < 400) { window.__aiUsageLastDown = 0; applyPos(el, DEFAULT_POS); savePos(DEFAULT_POS); return; }
  window.__aiUsageLastDown = now;
  const sx = e.clientX, sy = e.clientY, st = el.offsetTop, sl = el.offsetLeft;
  const handle = e.currentTarget; handle.style.cursor = "grabbing";
  try { handle.setPointerCapture(e.pointerId); } catch (_) {}
  const move = (ev) => applyPos(el, { top: st + ev.clientY - sy, left: sl + ev.clientX - sx });
  const up = () => {
    handle.removeEventListener("pointermove", move); handle.removeEventListener("pointerup", up); handle.removeEventListener("pointercancel", up);
    handle.style.cursor = "grab";
    savePos({ top: el.offsetTop, left: el.offsetLeft });
  };
  handle.addEventListener("pointermove", move); handle.addEventListener("pointerup", up); handle.addEventListener("pointercancel", up);
};

const ACCENT = "#F26B1D";
const OK = "#3B82F6";      // <70%
const WARN = "#F26B1D";    // ≥70%
const DANGER = "#FF3B30";  // ≥90%
const barColor = (pct) => (pct >= 90 ? DANGER : pct >= 70 ? WARN : OK);

export const className = `
  top: ${DEFAULT_POS.top}px; left: ${DEFAULT_POS.left}px; width: ${WIDTH}px; height: ${HEIGHT}px; box-sizing: border-box;
  font-family: -apple-system, "SF Pro Text", "PingFang SC", "Helvetica Neue", sans-serif;
  -webkit-font-smoothing: antialiased;
  --fg: #1d1d1f; --fg2: rgba(60,60,67,.72); --fg3: rgba(60,60,67,.5);
  --line: rgba(60,60,67,.12); --track: rgba(120,120,128,.2);
  color: var(--fg);
  background: rgba(246,246,248,.72);
  -webkit-backdrop-filter: blur(28px) saturate(180%); backdrop-filter: blur(28px) saturate(180%);
  border: .5px solid rgba(255,255,255,.55);
  border-radius: 20px;
  box-shadow: 0 10px 40px rgba(0,0,0,.18), 0 1px 2px rgba(0,0,0,.08);
  padding: 9px 14px 8px;
  overflow: hidden;
  @media (prefers-color-scheme: dark) {
    --fg: #f5f5f7; --fg2: rgba(235,235,245,.7); --fg3: rgba(235,235,245,.45);
    --line: rgba(255,255,255,.1); --track: rgba(255,255,255,.16);
    background: rgba(30,30,32,.62); border-color: rgba(255,255,255,.12);
  }
`;

const root = css`display:flex; flex-direction:column; height:100%;`;
const head = css`flex:0 0 auto; display:flex; align-items:center; justify-content:space-between; padding: 0 1px 2px; cursor: grab; user-select: none; -webkit-user-select: none; touch-action: none;`;
const title = css`font-size:12px; font-weight:700; letter-spacing:-.2px;`;
const dot = css`display:inline-block; width:6px; height:6px; border-radius:3px; background:${ACCENT}; margin-right:6px; box-shadow:0 0 0 2.5px rgba(242,107,29,.18); vertical-align:1px;`;
const sections = css`flex:1 1 auto; display:flex; flex-direction:column; min-height:0;`;
const section = css`flex:1 1 0; min-height:0; display:flex; flex-direction:column; justify-content:center; & + & { border-top:.5px solid var(--line); }`;
const sTop = css`display:flex; justify-content:space-between; align-items:baseline; line-height:1.15; gap:8px;`;
const sName = css`font-size:11.5px; font-weight:600; white-space:nowrap;`;
const sTag = css`font-size:9px; font-weight:500; color:var(--fg2); margin-left:5px;`;
const sRight = css`display:flex; align-items:baseline; gap:6px; min-width:0; white-space:nowrap;`;
const sPct = css`font-size:13px; font-weight:700; letter-spacing:-.3px; font-variant-numeric: tabular-nums; white-space:nowrap;`;
const meta = css`font-size:9px; color:var(--fg3); font-variant-numeric: tabular-nums; white-space:nowrap;`;
const warn = css`font-size:9px; color:${WARN}; white-space:nowrap;`;
const track = css`height:5px; border-radius:2.5px; background:var(--track); overflow:hidden; margin-top:3px;`;
const emptyTrack = css`height:5px; border-radius:2.5px; margin-top:3px; background: repeating-linear-gradient(90deg, var(--track) 0 4px, transparent 4px 7px);`;
const sLab = css`display:flex; justify-content:space-between; gap:8px; font-size:9px; color:var(--fg2); margin-top:2px; font-variant-numeric: tabular-nums; white-space:nowrap; line-height:1.2;`;

// 多条进度的分区（Claude 三条、ChatGPT 两条）：横排小栏，每栏 = 名称+百分比 / 细条 / 重置
const grid = css`display:flex; gap:12px; margin-top:2px;`;
const cell = css`flex:1 1 0; min-width:0;`;
const cTop = css`display:flex; justify-content:space-between; align-items:baseline; gap:4px; line-height:1.15;`;
const cLab = css`font-size:9.5px; color:var(--fg2); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;`;
const cVal = css`font-size:10px; font-weight:600; font-variant-numeric: tabular-nums; white-space:nowrap;`;
const cTrack = css`height:4px; border-radius:2px; background:var(--track); overflow:hidden; margin-top:2px;`;
const cEmpty = css`height:4px; border-radius:2px; margin-top:2px; background: repeating-linear-gradient(90deg, var(--track) 0 4px, transparent 4px 7px);`;
const cSubCol = css`flex-direction:column; align-items:flex-end; gap:0;`;
const cSub = css`display:flex; justify-content:space-between; gap:4px; font-size:8.5px; color:var(--fg3); margin-top:2px; white-space:nowrap; line-height:1.2; font-variant-numeric: tabular-nums;`;

const fmtPct = (p) => (Math.round(p * 10) / 10).toString().replace(/\.0$/, "") + "%";
const isNum = (v) => typeof v === "number" && isFinite(v);
const pctColor = (p) => (isNum(p) && p >= 70 ? barColor(p) : isNum(p) ? "var(--fg)" : "var(--fg3)");

const Bar = ({ pct, small }) => {
  const t = small ? cTrack : track, e = small ? cEmpty : emptyTrack, r = small ? 2 : 2.5;
  return isNum(pct)
    ? <div className={t}><div style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: "100%", borderRadius: r, background: barColor(pct) }} /></div>
    : <div className={e} />;
};

// CodexBar JSON → ChatGPT 的两条：5 小时（primary）、1 周（secondary），已用百分比；重置时间换成北京时间
const bjFromIso = (iso, withDate) => {
  const t = Date.parse(iso); if (!isFinite(t)) return null;
  const d = new Date(t + 8 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  const hm = `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
  return withDate ? `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${hm} 北京` : hm;
};
const parseCodexBar = (txt, provider) => {
  try {
    const arr = JSON.parse(txt);
    const e = (Array.isArray(arr) ? arr : [arr]).find((x) => x && x.provider === provider && x.usage && !x.error);
    if (!e) return null;
    const out = {};
    if (e.usage.primary && isNum(e.usage.primary.usedPercent)) out.session = { used_pct: e.usage.primary.usedPercent };
    if (e.usage.secondary && isNum(e.usage.secondary.usedPercent)) out.weekly = { used_pct: e.usage.secondary.usedPercent };
    if (!out.session && !out.weekly) return null;
    out.updated = bjFromIso(e.usage.updatedAt, true);
    return out;
  } catch (_) { return null; }
};

const Cell = ({ m }) => (
  <div className={cell} style={m.flex ? { flexGrow: m.flex } : undefined}>
    <div className={cTop}>
      <span className={cLab}>{m.name}</span>
      <span className={cVal} style={{ color: pctColor(m.used_pct) }}>{isNum(m.used_pct) ? fmtPct(m.used_pct) : "待截图"}</span>
    </div>
    <Bar pct={m.used_pct} small />
    {m.detail
      ? <div className={cSub}><span>{m.detail}</span><span>{m.reset || ""}</span></div>
      : <div className={cSub}><span /><span>{m.reset || ""}</span></div>}
  </div>
);

const Section = ({ s }) => {
  const subs = s.sub_meters || [];
  const name = <span className={sName}>{s.name}{s.plan ? <span className={sTag}>{s.plan}</span> : null}</span>;
  const upd = s.updated ? <span className={meta}>更新于 {s.updated}</span> : null;
  if (subs.length) {
    return (
      <div className={section}>
        <div className={sTop}>
          {name}
          <span className={sRight}>{s.warning ? <span className={warn}>{s.warning}</span> : null}{upd}</span>
        </div>
        <div className={grid}>{subs.map((m, i) => <Cell key={i} m={m} />)}</div>
      </div>
    );
  }
  return (
    <div className={section}>
      <div className={sTop}>
        {name}
        <span className={sPct} style={{ color: pctColor(s.used_pct) }}>{isNum(s.used_pct) ? fmtPct(s.used_pct) : "待截图"}</span>
      </div>
      <Bar pct={s.used_pct} />
      <div className={sLab}>
        <span>{s.period ? `${s.period}已用` : ""}</span>
        <span>{[s.reset ? `重置 ${s.reset}` : "", s.updated ? `更新于 ${s.updated}` : ""].filter(Boolean).join(" · ")}</span>
      </div>
    </div>
  );
};

export const render = ({ output, error }) => {
  const [dataTxt, rest] = String(output || "").split("@@CODEXBAR@@");
  const [cbTxt, posTxt] = String(rest || "").split("@@POS@@");
  let filePos = null;
  try { filePos = JSON.parse((posTxt || "").trim()); } catch (_) {}
  const keepPos = (node) => { if (node) applyPos(widgetEl(node), readPos(filePos)); };
  let d;
  try { d = JSON.parse(dataTxt); } catch (e) {
    return <div ref={keepPos} className={root}><div className={head}><span className={title}><span className={dot} />AI 用量</span></div>
      <div className={meta}>读不到 usage.json：{String(error || e)}</div></div>;
  }
  const sectionsData = (d.sections || []).map((s) => {
    const live = s.codexbar_provider ? parseCodexBar(cbTxt, s.codexbar_provider) : null;
    if (!live) return s;
    const subs = (s.sub_meters || []).map((m) => (m.codexbar_window && live[m.codexbar_window] ? { ...m, used_pct: live[m.codexbar_window].used_pct } : m));
    return { ...s, sub_meters: subs, updated: live.updated || s.updated };
  });
  return (
    <div ref={keepPos} className={root}>
      <div className={head} onPointerDown={onDragStart} title="按住拖动；双击回到默认位置">
        <span className={title}><span className={dot} />{d.title || "AI 用量"}</span>
      </div>
      <div className={sections}>
        {sectionsData.map((s) => <Section key={s.id || s.name} s={s} />)}
      </div>
    </div>
  );
};
