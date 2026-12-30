// dsh-side-advisor — 浏览器那一半（右侧栏「顾问」tab）
//
// 加载方式：window.__ModuleLoader__.load（写法同 dsh-my-guardian / dsh-voice-reader）。
// 数据源：POST /dsh-side-advisor/api  {method: state|ask|history|inject|reset|models|launch}
window.__ModuleLoader__.load({
  id: 'dsh-side-advisor',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })
    const React = require('react')
    const h = React.createElement
    const { createElement, useEffect, useState, useRef, useCallback } = React

    const API = '/dsh-side-advisor/api'
    const TAB_ID_PKG = 'dsh-side-advisor'
    const TAB_ID = 'dsh-side-advisor:panel'
    const TAB_ORDER = 85
    const POLL_MS = 2000
    /** apply 时的 ctx（用来在点击时取 sidebarRight 服务） */
    let hostCtx = null

    const STYLES = `
.dsa-root { display:flex; flex-direction:column; height:100%; min-height:0; font:var(--dsw-font-s-14);
  color:var(--dsw-alias-label-primary); box-sizing:border-box; }
.dsa-root * { box-sizing:border-box; }
.dsa-progress { flex:none; margin:6px 6px 4px; padding:8px 10px; border-radius:10px;
  border:1px solid var(--dsw-alias-border-l1); background:transparent; display:flex; flex-direction:column; gap:4px; }
.dsa-progress-head { display:flex; align-items:center; gap:6px; min-width:0; }
.dsa-dot { flex:none; width:8px; height:8px; border-radius:50%; background:var(--dsw-alias-label-tertiary); }
.dsa-dot-running { background:var(--dsw-alias-state-success-primary); box-shadow:0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-success-primary) 22%, transparent); }
.dsa-progress-title { flex:1; min-width:0; font:var(--dsw-font-s-strong-14); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsa-badge { flex:none; padding:1px 7px; border-radius:999px; font:var(--dsw-font-xxs-12);
  border:1px solid var(--dsw-alias-border-l1); color:var(--dsw-alias-label-secondary); }
.dsa-badge-running { border-color:color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, transparent);
  color:var(--dsw-alias-state-success-primary); }
.dsa-progress-line { font:var(--dsw-font-xxs-12); color:var(--dsw-alias-label-secondary); line-height:1.6; }
.dsa-progress-tool { font:var(--dsw-font-xxs-12); color:var(--dsw-alias-label-tertiary); line-height:1.6;
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsa-progress-lines { margin:2px 0 0; padding-left:16px; font:var(--dsw-font-xxs-12);
  color:var(--dsw-alias-label-secondary); line-height:1.6; max-height:86px; overflow:auto; }
.dsa-progress-toggle { align-self:flex-start; border:none; background:transparent; padding:0; cursor:pointer;
  font:var(--dsw-font-xxs-12); color:var(--dsw-alias-state-business-primary); }
.dsa-chat { flex:1; min-height:0; overflow:auto; padding:4px 6px 6px; display:flex; flex-direction:column; gap:8px; }
.dsa-empty { margin:10px 4px; color:var(--dsw-alias-label-tertiary); font:var(--dsw-font-xxs-12); line-height:1.7; }
.dsa-msg { max-width:94%; padding:7px 10px; border-radius:10px; line-height:1.65; font-size:13px;
  white-space:pre-wrap; word-break:break-word; }
.dsa-msg-user { align-self:flex-end; background:color-mix(in srgb, var(--dsw-alias-state-business-primary) 13%, transparent);
  border:1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 30%, transparent); }
.dsa-msg-assistant { align-self:flex-start; border:1px solid var(--dsw-alias-border-l1); background:transparent; }
.dsa-msg-error { border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent);
  color:var(--dsw-alias-state-error-primary); }
.dsa-msg-meta { display:flex; align-items:center; gap:6px; margin-top:5px; font:var(--dsw-font-xxxs-11);
  color:var(--dsw-alias-label-tertiary); }
.dsa-num { color:var(--dsw-alias-label-dimmed); }
.dsa-inject-btn { margin-left:auto; border:1px solid var(--dsw-alias-border-l1); background:transparent; cursor:pointer;
  border-radius:6px; padding:1px 7px; font:var(--dsw-font-xxxs-11); color:var(--dsw-alias-label-secondary); }
.dsa-inject-btn:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.dsa-inject-btn:disabled { opacity:.5; cursor:default; }
.dsa-inject-btn-armed { border-color:color-mix(in srgb, var(--dsw-alias-state-business-primary) 55%, transparent);
  color:var(--dsw-alias-state-business-primary); }
.dsa-meta-btns { margin-left:auto; display:inline-flex; align-items:center; gap:6px; }
.dsa-meta-btns .dsa-inject-btn { margin-left:0; }
.dsa-say-btn { border:1px solid var(--dsw-alias-border-l1); background:transparent; cursor:pointer;
  border-radius:6px; padding:1px 7px; font:var(--dsw-font-xxxs-11); color:var(--dsw-alias-label-secondary); }
.dsa-say-btn:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.dsa-voice-toggle { display:inline-flex; align-items:center; gap:3px; cursor:pointer;
  font:var(--dsw-font-xxxs-11); color:var(--dsw-alias-label-tertiary); }
.dsa-foot-hint { flex-wrap:wrap; }
.dsa-delivered { color:var(--dsw-alias-state-success-primary); }
.dsa-thinking { align-self:flex-start; color:var(--dsw-alias-label-tertiary); font:var(--dsw-font-xxs-12); padding:2px 6px; }
.dsa-banner { flex:none; margin:0 6px 4px; padding:5px 8px; border-radius:8px; font:var(--dsw-font-xxxs-11);
  line-height:1.6; border:1px solid var(--dsw-alias-border-l1); color:var(--dsw-alias-label-secondary); }
.dsa-banner-ok { border-color:color-mix(in srgb, var(--dsw-alias-state-success-primary) 45%, transparent);
  color:var(--dsw-alias-state-success-primary); }
.dsa-banner-err { border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent);
  color:var(--dsw-alias-state-error-primary); }
.dsa-footer { flex:none; padding:6px 60px 8px 6px; border-top:1px solid var(--dsw-alias-border-l1);
  /* 右侧 60px 留给内置 experimental-inspector 的悬浮球（贴窗口右缘 16px，不能移出右栏），免得挡住「清空顾问记录」和发送按钮 */
  display:flex; flex-direction:column; gap:5px; }
.dsa-input-row { display:flex; gap:6px; align-items:flex-end; }
.dsa-input { flex:1; min-width:0; resize:vertical; min-height:34px; max-height:140px; padding:7px 9px;
  border-radius:8px; border:1px solid var(--dsw-alias-border-l1); background:transparent;
  color:var(--dsw-alias-label-primary); font:var(--dsw-font-s-14); line-height:1.5; outline:none; }
.dsa-input:focus { border-color:color-mix(in srgb, var(--dsw-alias-state-business-primary) 55%, transparent); }
.dsa-send { flex:none; height:34px; padding:0 12px; border-radius:8px; border:none; cursor:pointer;
  background:var(--dsw-alias-button-primary-fill); color:var(--dsw-alias-label-primary-foreground);
  font:var(--dsw-font-s-strong-14); }
.dsa-send:hover:not(:disabled) { background:var(--dsw-alias-button-primary-hover); }
.dsa-send:disabled { opacity:.45; cursor:default; }
.dsa-foot-hint { display:flex; align-items:center; gap:6px; font:var(--dsw-font-xxxs-11); color:var(--dsw-alias-label-tertiary); }
.dsa-reset { margin-left:auto; border:none; background:transparent; cursor:pointer; padding:0;
  font:var(--dsw-font-xxxs-11); color:var(--dsw-alias-label-tertiary); }
.dsa-reset:hover { color:var(--dsw-alias-label-primary); }
.dsa-launch { flex:none; margin:6px 6px 4px; padding:8px 10px; border-radius:10px;
  border:1px solid var(--dsw-alias-border-l1); display:flex; flex-direction:column; gap:6px; }
.dsa-launch-head { display:flex; align-items:center; gap:6px; min-width:0; }
.dsa-launch-title { flex:none; font:var(--dsw-font-s-strong-14); }
.dsa-launch-sub { font:var(--dsw-font-xxxs-11); color:var(--dsw-alias-label-tertiary); line-height:1.55; }
.dsa-launch-row { display:flex; gap:6px; align-items:center; }
.dsa-select { flex:1; min-width:0; height:30px; border-radius:7px; border:1px solid var(--dsw-alias-border-l1);
  background:var(--dsw-alias-bg-layer-1, transparent); color:var(--dsw-alias-label-primary);
  font:var(--dsw-font-xxs-12); padding:0 6px; outline:none; }
.dsa-select-effort { flex:none; width:96px; }
.dsa-select:focus { border-color:color-mix(in srgb, var(--dsw-alias-state-business-primary) 55%, transparent); }
.dsa-select:disabled { opacity:.5; }
.dsa-launch-btn { flex:none; height:30px; padding:0 10px; border-radius:7px; border:none; cursor:pointer;
  background:var(--dsw-alias-button-primary-fill); color:var(--dsw-alias-label-primary-foreground);
  font:var(--dsw-font-xxs-12); font-weight:600; }
.dsa-launch-btn:hover:not(:disabled) { background:var(--dsw-alias-button-primary-hover); }
.dsa-launch-btn:disabled { opacity:.45; cursor:default; }
.dsa-launched { display:flex; flex-direction:column; gap:3px; }
.dsa-launched-row { display:flex; align-items:center; gap:6px; font:var(--dsw-font-xxxs-11);
  color:var(--dsw-alias-label-secondary); min-width:0; }
.dsa-launched-row > span { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsa-open-btn { flex:none; border:1px solid var(--dsw-alias-border-l1); background:transparent; cursor:pointer;
  border-radius:6px; padding:1px 7px; font:var(--dsw-font-xxxs-11); color:var(--dsw-alias-state-business-primary); }
.dsa-open-btn:hover { background:var(--dsw-alias-interactive-bg-hover); }
.dsa-tl { flex:none; margin:4px 6px 6px; padding:8px 10px; border-radius:10px;
  border:1px solid var(--dsw-alias-border-l1); display:flex; flex-direction:column; gap:4px; max-height:200px; overflow:auto; }
.dsa-tl-head { display:flex; align-items:center; gap:6px; min-width:0; }
.dsa-tl-bar { height:5px; border-radius:999px; background:var(--dsw-alias-border-l1); overflow:hidden; }
.dsa-tl-bar-fill { height:100%; border-radius:999px; background:var(--dsw-alias-state-success-primary); }
.dsa-tl-summary { font:var(--dsw-font-xxs-12); color:var(--dsw-alias-label-secondary); line-height:1.6; }
.dsa-tl-tasks { margin:2px 0 0; padding:0; list-style:none; display:flex; flex-direction:column; gap:2px; }
.dsa-tl-task { display:flex; align-items:baseline; gap:5px; font:var(--dsw-font-xxs-12); color:var(--dsw-alias-label-secondary); line-height:1.6; }
.dsa-tl-mark { flex:none; width:12px; text-align:center; }
.dsa-tl-task-done .dsa-tl-title { color:var(--dsw-alias-label-tertiary); text-decoration:line-through; }
.dsa-tl-task-active .dsa-tl-title { color:var(--dsw-alias-label-primary); font-weight:600; }
.dsa-tl-task-active .dsa-tl-mark { color:var(--dsw-alias-state-success-primary); }
.dsa-tl-task-blocked .dsa-tl-title { color:var(--dsw-alias-state-error-primary); }
.dsa-tl-note { color:var(--dsw-alias-label-tertiary); font:var(--dsw-font-xxxs-11); }
.dsa-fold { flex:none; margin:6px 6px 4px; border:1px solid var(--dsw-alias-border-l1); border-radius:10px;
  display:flex; flex-direction:column; overflow:hidden; }
.dsa-fold-head { display:flex; align-items:center; gap:6px; width:100%; padding:6px 10px; border:none; cursor:pointer;
  background:transparent; color:var(--dsw-alias-label-primary); text-align:left; }
.dsa-fold-head:hover { background:var(--dsw-alias-interactive-bg-hover); }
.dsa-fold-bar { display:flex; align-items:center; gap:4px; padding-right:6px; }
.dsa-fold-bar .dsa-fold-head { flex:1; min-width:0; width:auto; }
.dsa-fold-title { flex:none; font:var(--dsw-font-s-strong-14); }
.dsa-fold-summary { flex:1; min-width:0; font:var(--dsw-font-xxs-12); color:var(--dsw-alias-label-tertiary);
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dsa-fold-arrow { flex:none; font:var(--dsw-font-xxs-12); color:var(--dsw-alias-label-secondary); }
.dsa-fold-body { padding:0 6px 6px; display:flex; flex-direction:column; gap:4px;
  max-height:46vh; overflow:auto; }
.dsa-fold-body .dsa-tl, .dsa-fold-body .dsa-launch { margin:0; }
`

    async function api(path, body) {
      const res = await fetch(`${API}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: body === undefined ? { accept: 'application/json' } : { 'content-type': 'application/json' },
        ...(body === undefined ? {} : { body: JSON.stringify({ method: path, ...body }) }),
      })
      const payload = await res.json().catch(() => ({ ok: false, error: { message: 'bad response' } }))
      if (!payload.ok) throw new Error(payload.error?.message ?? 'request failed')
      return payload.value
    }
    /** 保存界面偏好到服务端（跨重启：端口每次变，localStorage 不靠谱） */
    function savePref(patch) { api('savePref', patch).catch(() => {}) }
    // 当前启用的语音朗读服务（dsh-xiaomi-tts 的客户端服务）；没有它时退回 dsh-voice-reader 的 HTTP 接口
    let xiaomiVoice = null
    // 每次说话/停止都换号：等主对话念完期间被「停止朗读」或新的一次朗读打断时，旧的那次就作废
    let speakSeq = 0
    // 顾问自己这次朗读的停止句柄（tryPlay 返回的）；只停自己，不误杀主对话
    let ownVoiceStop = null
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    function stopOwnVoice() {
      if (!ownVoiceStop) return
      const fn = ownVoiceStop
      ownVoiceStop = null
      try { fn() } catch { }
    }
    /** 是不是「别的朗读」（主对话的自动朗读/播报）正在出声：有声音在放、但不是我们在念 */
    function mainIsSpeaking() {
      const v = xiaomiVoice
      if (!v) return false
      try {
        // 小米 TTS 的 getPcmPlaybackSource() 能拿到当前真正在出声的那个播放队列（主对话和顾问共用一个静态队列）
        if (typeof v.getPcmPlaybackSource !== 'function') return false
        if (!v.getPcmPlaybackSource()) return false
        const own = typeof v.isBusy === 'function' ? !!v.isBusy() : false
        return !own   // 是顾问自己在念就不算主对话在念
      } catch { return false }
    }
    /** 主对话那边是不是在读/准备朗读（含还没出声的合成加载期）：先看聊天里的朗读标记，再看音频队列 */
    function mainIsReading() {
      try {
        if (typeof document !== 'undefined' && document.querySelector && document.querySelector('[data-read-aloud="loading"], [data-read-aloud="playing"]')) return true
      } catch { }
      return mainIsSpeaking()
    }
    /** 主对话这一轮是不是还在干活（状态接口实时查） */
    async function mainTurnRunning(sid) {
      if (!sid) return false
      try {
        const st = await api('state', { sessionId: sid })
        return !!(st && st.progress && st.progress.running)
      } catch { return false }
    }
    /**
     * 念一段文字：优先走小米TTS（它通常是开着的那个），否则走 dsh-voice-reader 的 sayText。
     * 优先级：主对话 > 顾问。主对话还在干活、或者正在念/准备念时，顾问都先等着；
     * 等主对话这一轮干完并（若有）念完、连续安静一会儿再开口，避免抢先占住 TTS 通道把主对话的自动朗读挤掉。
     * 主对话中途开口：小米 TTS 的 beforePlayback 会 stop 顾问的朗读，顾问让位。
     */
    async function speakText(text, sid) {
      const s = String(text || '')
      if (!s.trim()) return
      if (xiaomiVoice && typeof xiaomiVoice.play === 'function') {
        const mine = ++speakSeq
        stopOwnVoice()   // 先停掉顾问自己上一条，再等机会念新的
        const t0 = Date.now()
        const WAIT_MAX = 5 * 60 * 1000
        let calm = 0
        let sawBusy = false
        let idleSince = 0
        while (mine === speakSeq && Date.now() - t0 < WAIT_MAX) {
          let busy = mainIsReading()
          if (!busy) busy = await mainTurnRunning(sid)
          if (mine !== speakSeq) break
          if (busy) { sawBusy = true; calm = 0; idleSince = 0 }
          else {
            const now = Date.now()
            if (!idleSince) idleSince = now
            // 主对话刚干完活：留 3 秒给它的自动朗读起播（起播前有一段合成加载期，检测不到）
            if (sawBusy && now - idleSince < 3000) calm = 0
            else calm++
          }
          if (calm >= 3) break
          await sleep(300)
        }
        if (mine !== speakSeq) return
        const v = xiaomiVoice
        if (!v) { await voiceCall('sayText', { text: s }); return }
        if (typeof v.tryPlay === 'function') {
          // tryPlay 走 start(text, false)：不会调用 interruptConversationPlayback，
          // 所以就算刚好撞上主对话在念，也只会返回 null 让路，绝不会把主对话的朗读掐断。
          const started = v.tryPlay(s, () => mainIsReading(), undefined)
          if (started) { ownVoiceStop = started; return }
          // 返回 null = 现在不能念（主对话刚好开口/服务正忙）：这次让路，不硬挤
          return
        }
        if (typeof v.play === 'function') { v.play(s); return }
      }
      await voiceCall('sayText', { text: s })
    }
    async function stopSpeak() {
      speakSeq++
      stopOwnVoice()
      if (xiaomiVoice && typeof xiaomiVoice.isBusy === 'function' && xiaomiVoice.isBusy() && typeof xiaomiVoice.stop === 'function') {
        try { xiaomiVoice.stop() } catch { }
      }
      try { await voiceCall('stop') } catch { }
    }
    /** 调共享的语音朗读插件（dsh-voice-reader）念一段文字；失败抛错 */
    async function voiceCall(method, extra) {
      const res = await fetch('/dsh-voice/api', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ method, ...(extra || {}) }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data || data.ok === false) {
        throw new Error((data && (data.reason || data.error)) || '语音朗读插件没有响应')
      }
      return data
    }

    function fmtTime(t) {
      if (!Number.isFinite(t) || t <= 0) return ''
      const d = new Date(t)
      const p = (n) => String(n).padStart(2, '0')
      return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
    }
    function fmtDur(ms) {
      if (!Number.isFinite(ms) || ms < 0) return '—'
      const s = Math.floor(ms / 1000)
      if (s < 60) return `${s} 秒`
      const m = Math.floor(s / 60)
      if (m < 60) return `${m} 分 ${s % 60} 秒`
      return `${Math.floor(m / 60)} 小时 ${m % 60} 分`
    }

    /** 子代理会话在右侧栏的地址（与官方 subagentChatAddress 一致） */
    function subagentChatAddress(childId, parentId) {
      const q = new URLSearchParams({ parent: parentId, mode: 'continuable' })
      return 'dsh-resource://subagentchat/session/' + encodeURIComponent(childId) + '?' + q.toString()
    }
    function pickModelFrom(models, key) {
      if (!models || !key) return null
      for (const g of models.groups || []) {
        for (const m of g.models || []) {
          if (g.id + '\u0000' + m.id === key) return { provider: g.id, model: m.id }
        }
      }
      return null
    }
    /** 按 pickKey（provider\u0000model）找模型条目（带 reasoning 档位信息） */
    function modelEntryFrom(models, key) {
      if (!models || !key) return null
      for (const g of models.groups || []) {
        for (const m of g.models || []) {
          if (g.id + '\u0000' + m.id === key) return m
        }
      }
      return null
    }
    /** 这个模型的思考档位信息；没有可用档位返回 null */
    function reasoningOf(models, key) {
      const m = modelEntryFrom(models, key)
      const r = m && m.reasoning
      return r && Array.isArray(r.efforts) && r.efforts.length ? r : null
    }
    function sidebarRightOf() {
      try {
        if (!hostCtx || typeof hostCtx.get !== 'function') return null
        return hostCtx.get('sidebarRight', false) || null
      } catch { return null }
    }

    /** 可折叠的外壳：默认收起，把空间让给下面的 AI 回复区；收起时标题栏右侧留一个快捷操作位（如「拉起顾问」） */
    function FoldPanel({ title, summary, children, action }) {
      const [open, setOpen] = useState(false)
      return createElement('div', { className: 'dsa-fold' },
        createElement('div', { className: 'dsa-fold-bar' },
          createElement('button', {
            className: 'dsa-fold-head',
            onClick: () => setOpen(!open),
            title: open ? '收起' : '展开（查看时间线 / 留言信箱 / 子代理顾问启动器）',
          },
            createElement('span', { className: 'dsa-fold-title' }, title),
            createElement('span', { className: 'dsa-fold-summary' }, summary || ''),
            createElement('span', { className: 'dsa-fold-arrow' }, open ? '▾ 收起' : '▸ 展开'),
          ),
          !open ? action || null : null,
        ),
        open ? createElement('div', { className: 'dsa-fold-body' }, children) : null,
      )
    }

    function ProgressBlock({ progress }) {
      const [open, setOpen] = useState(false)
      if (!progress) return null
      const running = !!progress.running
      const lastTool = progress.tools && progress.tools.length ? progress.tools[progress.tools.length - 1] : null
      return createElement('div', { className: 'dsa-progress' },
        createElement('div', { className: 'dsa-progress-head' },
          createElement('span', { className: 'dsa-dot' + (running ? ' dsa-dot-running' : '') }),
          createElement('span', { className: 'dsa-progress-title' }, progress.title || progress.sessionId || '主对话'),
          createElement('span', { className: 'dsa-badge' + (running ? ' dsa-badge-running' : '') }, running ? '主对话进行中' : '主对话空闲'),
        ),
        createElement('div', { className: 'dsa-progress-line' },
          `第 ${progress.turn || 0} 轮 · 第 ${progress.step || 0} 步 · 已用 ${fmtDur(progress.elapsedMs)}`),
        lastTool
          ? createElement('div', { className: 'dsa-progress-tool', title: lastTool.desc || lastTool.name },
              `最近动作 ${fmtTime(lastTool.time)} ${lastTool.name}${lastTool.desc ? '：' + lastTool.desc : ''}`)
          : null,
        progress.progressLines && progress.progressLines.length
          ? createElement(React.Fragment, null,
              createElement('button', { className: 'dsa-progress-toggle', onClick: () => setOpen(!open) },
                open ? '▾ 收起模型自报的进度' : `▸ 展开模型自报的进度（${progress.progressLines.length} 条）`),
              open
                ? createElement('ul', { className: 'dsa-progress-lines' },
                    progress.progressLines.map((line, i) => createElement('li', { key: i }, line)))
                : null)
          : null,
      )
    }

    function TimelineBlock({ timeline }) {
      const [open, setOpen] = useState(false)
      if (!timeline) return null
      const p = timeline.progress || {}
      const tasks = Array.isArray(timeline.tasks) ? timeline.tasks : []
      const mark = { done: '✓', active: '▶', pending: '○', blocked: '⛔' }
      const pct = Number(p.pct) || 0
      return createElement('div', { className: 'dsa-tl' },
        createElement('div', { className: 'dsa-tl-head' },
          createElement('span', { className: 'dsa-launch-title' }, '顾问时间线'),
          createElement('span', { className: 'dsa-launch-sub' }, `完成 ${p.done || 0}/${p.total || 0} · ${pct}%`),
          tasks.length
            ? createElement('button', { className: 'dsa-progress-toggle', style: { marginLeft: 'auto' }, onClick: () => setOpen(!open) },
                open ? '▾ 收起' : '▸ 展开')
            : null,
        ),
        createElement('div', { className: 'dsa-tl-bar' },
          createElement('div', { className: 'dsa-tl-bar-fill', style: { width: pct + '%' } })),
        timeline.summary
          ? createElement('div', { className: 'dsa-tl-summary' }, timeline.summary)
          : null,
        open && tasks.length
          ? createElement('ul', { className: 'dsa-tl-tasks' },
              tasks.map((t) => createElement('li', { key: t.id || t.title, className: 'dsa-tl-task dsa-tl-task-' + (t.status || 'pending') },
                createElement('span', { className: 'dsa-tl-mark' }, mark[t.status] || '·'),
                createElement('span', { className: 'dsa-tl-title' }, t.title),
                t.note ? createElement('span', { className: 'dsa-tl-note' }, t.note) : null)))
          : null,
        !tasks.length && !timeline.summary
          ? createElement('div', { className: 'dsa-launch-sub' }, '顾问还没上报进度（它开始干活或阶段完成时会自己更新）。')
          : null,
      )
    }

    function MailboxBlock({ mailbox }) {
      if (!Array.isArray(mailbox) || !mailbox.length) return null
      return createElement('div', { className: 'dsa-tl' },
        createElement('div', { className: 'dsa-tl-head' },
          createElement('span', { className: 'dsa-launch-title' }, '留言信箱')),
        mailbox.slice(-4).map((m) => createElement('div', { key: m.id, className: 'dsa-progress-tool' },
          `${fmtTime(m.at)} ${m.from === 'main' ? '主对话 → 顾问' : '顾问 → 主对话'}：${m.text}`)),
      )
    }

    function TabBody(props) {
      const sid = String(props?.sessionId || '')
      const info = typeof props?.useTabInfo === 'function' ? props.useTabInfo() : undefined
      const visible = info?.tab?.visible !== false

      const [progress, setProgress] = useState(null)
      const [messages, setMessages] = useState([])
      const [sending, setSending] = useState(false)   // 本页面正在等回答
      const [serverBusy, setServerBusy] = useState(false)  // 服务端还有 ask 在跑
      const busy = sending || serverBusy
      const [loaded, setLoaded] = useState(false)
      const [loadError, setLoadError] = useState('')
      const [question, setQuestion] = useState('')
      const [banner, setBanner] = useState(null)   // {kind:'ok'|'err', text}
      const [armed, setArmed] = useState(0)        // 待二次确认转达的消息编号
      const [models, setModels] = useState(null)   // {groups,current}
      const [modelsError, setModelsError] = useState('')
      const [savedNote, setSavedNote] = useState('')
      const [pickKey, setPickKey] = useState('')   // 'provider\u0000model'
      const [pickEffort, setPickEffort] = useState('')  // 思考档位 id；'' = 不指定（用模型默认）
      const [quickKey, setQuickKey] = useState('')   // 快速问答顾问的模型 'provider\u0000model'（存在 config.json）
      const [quickEffort, setQuickEffort] = useState('')
      const [quickNote, setQuickNote] = useState('')
      const [voiceAuto, setVoiceAuto] = useState(false)  // 新回答自动朗读
      const [sayingN, setSayingN] = useState(0)    // 正在朗读哪条消息编号（0 = 没有）
      const [launching, setLaunching] = useState(false)
      const [launched, setLaunched] = useState([])
      const [timeline, setTimeline] = useState(null)
      const [mailbox, setMailbox] = useState([])
      const scrollRef = useRef(null)
      const voiceAutoRef = useRef(false)
      voiceAutoRef.current = voiceAuto

      const refresh = useCallback(async () => {
        if (!sid) return
        try {
          const v = await api('state', { sessionId: sid })
          setProgress(v.progress || null)
          setMessages(Array.isArray(v.messages) ? v.messages : [])
          setLaunched(Array.isArray(v.launched) ? v.launched : [])
          setTimeline(v.timeline || null)
          setMailbox(Array.isArray(v.mailbox) ? v.mailbox : [])
          // 服务端说还在想就是还在想；服务端说早答完了就一定要解除——否则会永远卡在「思考中」
          setServerBusy(!!v.advisorBusy)
          setLoaded(true)
          setLoadError('')
        } catch (e) {
          setLoadError(String(e?.message || e).slice(0, 200))
          setLoaded(true)
        }
      }, [sid])

      useEffect(() => { refresh() }, [refresh])
      useEffect(() => {
        if (visible === false) return
        const timer = window.setInterval(() => { refresh() }, POLL_MS)
        return () => window.clearInterval(timer)
      }, [refresh, visible])
      useEffect(() => {
        const el = scrollRef.current
        if (el) el.scrollTop = el.scrollHeight
      }, [messages.length, busy])

      // 模型列表：tab 可见时拉一次
      useEffect(() => {
        if (!sid || visible === false || models !== null) return
        let dead = false
        api('models', { sessionId: sid }).then((v) => {
          if (dead) return
          const groups = Array.isArray(v?.groups) ? v.groups : []
          setModels({ groups, current: v?.current || null })
          setModelsError('')
          const keyOf = (x) => (x && x.provider && x.model ? x.provider + '\u0000' + x.model : '')
          const keys = new Set()
          for (const g of groups) for (const m of g.models || []) keys.add(g.id + '\u0000' + m.id)
          const saved = v?.prefs?.launchModel || null
          const savedKey = keyOf(saved)
          const curKey = keyOf(v?.current)
          let chosen = ''
          let fromSaved = false
          if (savedKey && keys.has(savedKey)) { chosen = savedKey; fromSaved = true }
          else if (curKey && keys.has(curKey)) chosen = curKey
          else if (groups.length && groups[0].models && groups[0].models.length) chosen = groups[0].id + '\u0000' + groups[0].models[0].id
          setPickKey(chosen)
          // 上次选的模型不在列表了（官方改名/下架）：不锁死，自动回退到当前可用模型并提示
          if (savedKey && !keys.has(savedKey)) {
            setSavedNote(`上次选的模型「${saved.model || savedKey}」已不在列表里（可能改名或下架了），已自动改用当前可用的模型`)
            const auto = pickModelFrom({ groups }, chosen)
            if (auto) savePref({ launchModel: { provider: auto.provider, model: auto.model } })
          } else setSavedNote('')
          const r = reasoningOf({ groups }, chosen)
          if (r) {
            let want = ''
            if (fromSaved && typeof saved.reasoningEffort === 'string') want = saved.reasoningEffort
            else if (chosen === curKey && v?.current?.reasoningEffort) want = v.current.reasoningEffort
            const ok = want && r.efforts.some((e) => e.id === want)
            setPickEffort(ok ? want : (r.defaultEffort || ''))
          } else setPickEffort('')
          // 快速问答顾问的模型（config.json；和子代理顾问分开选）
          const qc = v?.config || null
          if (qc && qc.provider && qc.model) {
            const qk = keyOf(qc)
            if (keys.has(qk)) {
              setQuickKey(qk)
              setQuickNote('')
              const rq = reasoningOf({ groups }, qk)
              if (rq) {
                const okq = qc.reasoningEffort && rq.efforts.some((e) => e.id === qc.reasoningEffort)
                setQuickEffort(okq ? qc.reasoningEffort : (rq.defaultEffort || ''))
              } else setQuickEffort('')
            } else {
              setQuickKey('')
              setQuickNote(`config.json 里的快速问答模型「${qc.provider}/${qc.model}」不在模型列表里，重新选一个`)
            }
          }
          if (typeof v?.prefs?.voiceAuto === 'boolean') {
            setVoiceAuto(v.prefs.voiceAuto)
            voiceAutoRef.current = v.prefs.voiceAuto
          }
        }).catch((e) => { if (!dead) setModelsError(String(e?.message || e).slice(0, 200)) })
        return () => { dead = true }
      }, [sid, visible, models])

      const changeQuickModel = (key, effortOpt) => {
        const pick = pickModelFrom(models, key)
        if (!pick) return
        const r = reasoningOf(models, key)
        const eff = r ? (effortOpt !== undefined ? effortOpt : (r.defaultEffort || '')) : ''
        setQuickKey(key)
        setQuickEffort(eff)
        setQuickNote('')
        api('saveConfig', { provider: pick.provider, model: pick.model, reasoningEffort: eff })
          .then(() => setBanner({ kind: 'ok', text: `快速问答顾问模型已改：${pick.provider} / ${pick.model}${eff ? ' · 思考 ' + eff : ''}` }))
          .catch((e) => setBanner({ kind: 'err', text: '保存快速问答模型失败：' + String(e?.message || e).slice(0, 160) }))
      }

      /** 「这个模型扣的是哪家额度」：用模型目录里的 provider 组名说清楚（换模型就换扣那家） */
      const quotaText = (key) => {
        if (!models || !key) return ''
        const idx = key.indexOf('\u0000')
        const pid = idx >= 0 ? key.slice(0, idx) : key
        const g = (models.groups || []).find((x) => x.id === pid)
        if (!g) return ''
        return `额度走：${g.name || g.id}（${g.id}）`
      }

      const launch = async () => {
        if (!sid || launching) return
        const pick = pickModelFrom(models, pickKey)
        if (!pick) { setBanner({ kind: 'err', text: '先选一个模型' }); return }
        const r = reasoningOf(models, pickKey)
        const effort = r ? (pickEffort || r.defaultEffort || '') : ''
        setLaunching(true); setBanner(null); setArmed(0)
        try {
          const rec = await api('launch', {
            sessionId: sid, provider: pick.provider, model: pick.model,
            ...(effort ? { reasoningEffort: effort } : {}),
          })
          savePref({ launchModel: { provider: pick.provider, model: pick.model, ...(effort ? { reasoningEffort: effort } : {}) } })
          let opened = false
          try {
            const sr = sidebarRightOf()
            const addr = subagentChatAddress(rec.childId, sid)
            const opts = { kind: 'subagentchat' }
            if (sr && typeof sr.openResource === 'function') { sr.openResource(addr, opts); opened = true }
            else if (sr && typeof sr.openResourceIn === 'function') { sr.openResourceIn(sid, addr, opts); opened = true }
          } catch { }
          setBanner({ kind: opened ? 'ok' : 'err', text: opened
            ? `已拉起子代理顾问（${pick.provider}/${pick.model}${effort ? ' · 思考 ' + effort : ''}），右侧打开了它的会话 tab——继续问它就点那个 tab`
            : '顾问已拉起，但自动打开会话没成功；点下面「已拉起」列表里的「打开会话」重试' })
          try { await refresh() } catch { }
        } catch (e) {
          setBanner({ kind: 'err', text: '拉起顾问失败：' + String(e?.message || e).slice(0, 200) })
        } finally { setLaunching(false) }
      }

      const openAdvisor = (rec) => {
        if (!sid || !rec?.childId) return
        try {
          const sr = sidebarRightOf()
          const addr = subagentChatAddress(rec.childId, sid)
          const opts = { kind: 'subagentchat' }
          if (sr && typeof sr.openResource === 'function') sr.openResource(addr, opts)
          else if (sr && typeof sr.openResourceIn === 'function') sr.openResourceIn(sid, addr, opts)
          else setBanner({ kind: 'err', text: '打不开：拿不到右侧栏服务' })
        } catch (e) {
          setBanner({ kind: 'err', text: '打开顾问会话失败：' + String(e?.message || e).slice(0, 200) })
        }
      }

      const send = async () => {
        const q = question.trim()
        if (!q || busy || !sid) return
        setQuestion('')
        setBanner(null)
        setSending(true)
        setArmed(0)
        // 先把问题乐观地挂上去
        setMessages((prev) => [...prev, { n: -1, role: 'user', text: q, at: Date.now() }])
        try {
          const v = await api('ask', { sessionId: sid, question: q })
          const list = Array.isArray(v.messages) ? v.messages : []
          setMessages(list)
          // 自动朗读：刚答出来的那一条，交给共享的语音朗读插件念
          if (voiceAutoRef.current) {
            const ans = list.find((x) => x.n === v.answerN) || list.filter((x) => x.role === 'assistant' && !x.error).slice(-1)[0]
            if (ans && ans.text) {
              speakText(ans.text, sid).catch((e) => setBanner({ kind: 'err', text: '朗读失败：' + String(e?.message || e).slice(0, 120) }))
            }
          }
        } catch (e) {
          const msg = String(e?.message || e).slice(0, 300)
          setBanner({ kind: 'err', text: '顾问回答失败：' + msg })
          try { await refresh() } catch { }
        } finally {
          setSending(false)
        }
      }

      const inject = async (m) => {
        if (armed !== m.n) { setArmed(m.n); return }
        setArmed(0)
        try {
          const v = await api('inject', { sessionId: sid, text: m.text, refs: [m.n] })
          setBanner({ kind: 'ok', text: v.mode === 'steer'
            ? '已转达给主对话：它会在这步干完的边界看到（不打断当前步骤）'
            : '已转达给主对话：它当时空闲，已作为新消息唤醒它' })
          setMessages((prev) => prev.map((x) => x.n === m.n ? { ...x, delivered: true } : x))
        } catch (e) {
          setBanner({ kind: 'err', text: '转达失败：' + String(e?.message || e).slice(0, 200) })
        }
      }

      const reset = async () => {
        if (!sid || busy) return
        try {
          const v = await api('reset', { sessionId: sid })
          setMessages(Array.isArray(v.messages) ? v.messages : [])
          setBanner(null); setArmed(0)
        } catch (e) {
          setBanner({ kind: 'err', text: '清空失败：' + String(e?.message || e).slice(0, 200) })
        }
      }

      const onKeyDown = (e) => {
        if (e.key !== 'Enter') return
        if (e.nativeEvent?.isComposing || e.isComposing) return
        if (e.shiftKey || e.altKey) return
        e.preventDefault(); send()
      }

      const speakMsg = async (m) => {
        if (!m || !m.text) return
        setSayingN(m.n)
        try {
          await speakText(m.text, sid)
          window.setTimeout(() => setSayingN((cur) => (cur === m.n ? 0 : cur)), 1500)
        } catch (e) {
          setSayingN(0)
          setBanner({ kind: 'err', text: '朗读失败（语音朗读插件没接上？）：' + String(e?.message || e).slice(0, 120) })
        }
      }
      const stopVoice = async () => {
        await stopSpeak()
      }

      return createElement('div', { className: 'dsa-root' },
        createElement('style', null, STYLES),
        createElement(ProgressBlock, { progress }),
        createElement(FoldPanel, {
          title: '顾问工具面板',
          summary: (() => {
            const parts = []
            if (timeline) { const p = timeline.progress || {}; parts.push(`时间线 ${p.done || 0}/${p.total || 0}`) }
            if (Array.isArray(mailbox) && mailbox.length) parts.push(`信箱 ${mailbox.length} 条`)
            if (Array.isArray(launched) && launched.length) parts.push(`子代理顾问 ${launched.length} 个`)
            return parts.join(' · ') || '时间线 · 留言信箱 · 子代理顾问'
          })(),
          action: createElement('button', {
            className: 'dsa-launch-btn',
            disabled: launching || !sid || !pickModelFrom(models, pickKey),
            title: '拉起子代理顾问：新开一个不继承主对话历史的轻量顾问子代理会话（用当前选的模型），在右侧栏打开',
            onClick: launch,
          }, launching ? '拉起中…' : '拉起顾问'),
        },
          createElement(TimelineBlock, { key: 'tl', timeline }),
          createElement(MailboxBlock, { key: 'mb', mailbox }),
          createElement('div', { key: 'launch', className: 'dsa-launch' },
          createElement('div', { className: 'dsa-launch-head' },
          createElement('span', { className: 'dsa-launch-title' }, '子代理顾问'),
          createElement('span', { className: 'dsa-launch-sub' }, '轻量独立会话 · 带进度简报 · 能继续聊 · 能换模型'),
          ),
          modelsError ? createElement('div', { className: 'dsa-launch-sub' }, '模型列表没拿到：' + modelsError) : null,
          savedNote ? createElement('div', { className: 'dsa-launch-sub' }, savedNote) : null,
          createElement('div', { className: 'dsa-launch-row' },
            createElement('select', {
              className: 'dsa-select',
              value: pickKey,
              disabled: launching || !models || !sid,
              onChange: (e) => {
                const key = e.target.value
                setPickKey(key)
                const rr = reasoningOf(models, key)
                const eff = rr ? (rr.defaultEffort || '') : ''
                setPickEffort(eff)
                const pick = pickModelFrom(models, key)
                if (pick) savePref({ launchModel: { provider: pick.provider, model: pick.model, ...(eff ? { reasoningEffort: eff } : {}) } })
              },
              title: '选这个子代理用哪个模型',
            },
              !models
                ? createElement('option', { value: '' }, modelsError ? '模型列表拿不到' : '正在读模型列表…')
                : (models.groups || []).length === 0
                  ? createElement('option', { value: '' }, '没有可用模型')
                  : (models.groups || []).map((g) => createElement('optgroup', { key: g.id, label: g.name || g.id },
                      ((g.models || []).map((m) => createElement('option', { key: g.id + '\u0000' + m.id, value: g.id + '\u0000' + m.id }, m.name || m.id))))),
            ),
            createElement('select', {
              className: 'dsa-select dsa-select-effort',
              value: (() => { const rr = reasoningOf(models, pickKey); return rr ? pickEffort : '' })(),
              disabled: launching || !models || !sid || !reasoningOf(models, pickKey),
              onChange: (e) => {
                const val = e.target.value
                setPickEffort(val)
                const pick = pickModelFrom(models, pickKey)
                if (pick) savePref({ launchModel: { provider: pick.provider, model: pick.model, ...(val ? { reasoningEffort: val } : {}) } })
              },
              title: reasoningOf(models, pickKey) ? '思考档位（越高想得越久）' : '这个模型没有可选思考档位',
            },
              !models
                ? createElement('option', { value: '' }, '思考…')
                : (() => {
                    const rr = reasoningOf(models, pickKey)
                    if (!rr) return createElement('option', { value: '' }, '无思考档位')
                    const opts = rr.efforts.map((e) => createElement('option', { key: e.id, value: e.id },
                      `${e.name || e.id}${rr.defaultEffort && rr.defaultEffort === e.id ? '（默认）' : ''}`))
                    // 没有 defaultEffort 的模型（如 workbuddy 系）保留「不指定」= 由提供方自己定默认
                    if (!rr.defaultEffort) opts.unshift(createElement('option', { key: 'default', value: '' }, '默认（不指定）'))
                    return opts
                  })(),
            ),
            createElement('button', {
              className: 'dsa-launch-btn',
              disabled: launching || !sid || !pickModelFrom(models, pickKey),
              title: '新开一个不继承主对话历史的轻量顾问子代理会话（带最新进度简报），在右侧栏打开',
              onClick: launch,
            }, launching ? '拉起中…' : '拉起顾问'),
          ),
          createElement('div', { className: 'dsa-launch-sub' }, '拉起后不继承主对话历史，只带一份最新进度简报，在右侧栏新开一个子代理会话（上下文很小，不会一开就吃满）；那里可以继续问，官方输入框里还能再换模型。'),
          quotaText(pickKey) ? createElement('div', { className: 'dsa-launch-sub' }, quotaText(pickKey)) : null,
          launched.length
            ? createElement('div', { className: 'dsa-launched' },
                launched.slice(-5).reverse().map((r, i) => createElement('div', { key: r.childId || i, className: 'dsa-launched-row' },
                  createElement('span', null, `已拉起 · ${fmtTime(r.at)} · ${r.provider}/${r.model}${r.reasoningEffort ? ' · 思考:' + r.reasoningEffort : ''}`),
                  createElement('button', { className: 'dsa-open-btn', onClick: () => openAdvisor(r), title: r.childId }, '打开会话'),
                )))
            : null,
          ),
          createElement('div', { key: 'quick', className: 'dsa-launch' },
            createElement('div', { className: 'dsa-launch-head' },
              createElement('span', { className: 'dsa-launch-title' }, '快速问答顾问'),
              createElement('span', { className: 'dsa-launch-sub' }, '「顾问」页签输入框直接提问用的模型 · 改完立即生效'),
            ),
            quickNote ? createElement('div', { className: 'dsa-launch-sub' }, quickNote) : null,
            createElement('div', { className: 'dsa-launch-row' },
              createElement('select', {
                className: 'dsa-select',
                value: quickKey,
                disabled: !models || !sid,
                onChange: (e) => changeQuickModel(e.target.value),
                title: '选快速问答顾问用哪个模型（存在 config.json；换了就扣对应提供方的额度）',
              },
                !models
                  ? createElement('option', { value: '' }, modelsError ? '模型列表拿不到' : '正在读模型列表…')
                  : (models.groups || []).length === 0
                    ? createElement('option', { value: '' }, '没有可用模型')
                    : [
                        !quickKey ? createElement('option', { key: 'none', value: '' }, '没选（config.json 的模型不在列表里）') : null,
                        ...((models.groups || []).map((g) => createElement('optgroup', { key: g.id, label: g.name || g.id },
                          ((g.models || []).map((m) => createElement('option', { key: g.id + '\u0000' + m.id, value: g.id + '\u0000' + m.id }, m.name || m.id)))))),
                      ],
              ),
              createElement('select', {
                className: 'dsa-select dsa-select-effort',
                value: (() => { const rr = reasoningOf(models, quickKey); return rr ? quickEffort : '' })(),
                disabled: !models || !sid || !reasoningOf(models, quickKey),
                onChange: (e) => changeQuickModel(quickKey, e.target.value),
                title: reasoningOf(models, quickKey) ? '快速问答的思考档位（越高想得越久）' : '这个模型没有可选思考档位',
              },
                !models
                  ? createElement('option', { value: '' }, '思考…')
                  : (() => {
                      const rr = reasoningOf(models, quickKey)
                      if (!rr) return createElement('option', { value: '' }, '无思考档位')
                      const opts = rr.efforts.map((e) => createElement('option', { key: e.id, value: e.id },
                        `${e.name || e.id}${rr.defaultEffort && rr.defaultEffort === e.id ? '（默认）' : ''}`))
                      if (!rr.defaultEffort) opts.unshift(createElement('option', { key: 'default', value: '' }, '默认（不指定）'))
                      return opts
                    })(),
              ),
            ),
            createElement('div', { className: 'dsa-launch-sub' }, '快速问答是一次性调用（不派生会话，只带最新进度简报）；调用失败会自动退回主对话当前模型再试一次。'),
            quotaText(quickKey) ? createElement('div', { className: 'dsa-launch-sub' }, quotaText(quickKey)) : null,
          ),
        ),
        loadError ? createElement('div', { className: 'dsa-banner dsa-banner-err' }, '连不上顾问后台：' + loadError) : null,
        banner ? createElement('div', { className: 'dsa-banner ' + (banner.kind === 'ok' ? 'dsa-banner-ok' : 'dsa-banner-err') }, banner.text) : null,
        createElement('div', { className: 'dsa-chat', ref: scrollRef },
          !loaded
            ? createElement('div', { className: 'dsa-empty' }, '加载中…')
            : messages.length === 0
              ? createElement('div', { className: 'dsa-empty' },
                  '这里是侧边「顾问」。主对话在干活时，你可以在这里问它到哪一步了、聊聊思路；聊明白后点某条回答下面的「转达给主对话」，它会在不被打断的情况下收到。')
              : messages.map((m) => createElement('div', {
                  key: m.n,
                  className: 'dsa-msg ' + (m.role === 'user' ? 'dsa-msg-user' : 'dsa-msg-assistant') + (m.error ? ' dsa-msg-error' : ''),
                },
                  createElement('div', { className: 'dsa-msg-text' }, m.text),
                  m.role === 'assistant'
                    ? createElement('div', { className: 'dsa-msg-meta' },
                        createElement('span', { className: 'dsa-num' }, `#${m.n}`),
                        createElement('span', null, fmtTime(m.at)),
                        m.delivered && armed !== m.n
                          ? createElement('span', { className: 'dsa-delivered' }, '✓')
                          : null,
                        m.error
                          ? null
                          : createElement('span', { className: 'dsa-meta-btns' },
                              createElement('button', {
                                className: 'dsa-say-btn',
                                title: '用语音朗读插件念这一条',
                                onClick: () => speakMsg(m),
                              }, sayingN === m.n ? '朗读中…' : '🔊 朗读'),
                              createElement('button', {
                                className: 'dsa-inject-btn' + (armed === m.n ? ' dsa-inject-btn-armed' : ''),
                                disabled: busy,
                                title: '转到主对话：主对话跑着时在下一步边界收到；不打断当前步骤',
                                onClick: () => inject(m),
                              }, m.delivered ? '已转达' : armed === m.n ? '确认转达？' : '转达给主对话')))
                    : null,
                )),
          busy ? createElement('div', { className: 'dsa-thinking' }, '顾问思考中…') : null,
        ),
        createElement('div', { className: 'dsa-footer' },
          createElement('div', { className: 'dsa-input-row' },
            createElement('textarea', {
              className: 'dsa-input',
              rows: 2,
              value: question,
              placeholder: sid ? '问顾问：现在到哪一步了？/ 这个思路怎么样？（Enter 发送，Shift+Enter 换行）' : '先打开一个对话',
              disabled: busy || !sid,
              onChange: (e) => setQuestion(e.target.value),
              onKeyDown,
            }),
            createElement('button', { className: 'dsa-send', disabled: busy || !sid || !question.trim(), onClick: send }, busy ? '…' : '发送'),
          ),
          createElement('div', { className: 'dsa-foot-hint' },
            createElement('label', { className: 'dsa-voice-toggle', title: '顾问每答完一条就用语音朗读插件念出来（共享同一个语音插件）' },
              createElement('input', {
                type: 'checkbox',
                checked: voiceAuto,
                disabled: !sid,
                onChange: (e) => {
                  const on = !!e.target.checked
                  setVoiceAuto(on)
                  voiceAutoRef.current = on
                  savePref({ voiceAuto: on })
                },
              }),
              '自动朗读'),
            createElement('button', { className: 'dsa-reset', style: { marginLeft: 'auto' }, onClick: stopVoice, title: '立刻停止正在念的内容' }, '停止朗读'),
            createElement('button', { className: 'dsa-reset', style: { marginLeft: '0' }, onClick: reset, disabled: busy || !messages.length }, '清空顾问记录'),
          ),
        ),
      )
    }

    function TabTitle(props) {
      const info = typeof props?.useTabInfo === 'function' ? props.useTabInfo() : undefined
      return createElement('span', null, info?.tab?.title ?? '顾问')
    }

    exports.inject = ['slots', 'sidebarRightTabs', 'sidebarRight']
    exports.apply = function apply(ctx) {
      hostCtx = ctx
      // 等当前启用的语音朗读服务就绪：优先共享 dsh-xiaomi-tts 的客户端服务
      try {
        ctx.inject(['xiaomiMimoTts'], (inner) => {
          try { xiaomiVoice = inner.get('xiaomiMimoTts') || null } catch { xiaomiVoice = null }
          try { inner.effect(() => () => { xiaomiVoice = null }, 'dsh-side-advisor: voice service') } catch { }
        })
      } catch { }
      ctx.effect(() => {
        if (typeof document === 'undefined' || document === null || typeof document.head === 'undefined') return () => {}
        const style = document.createElement('style')
        style.setAttribute('data-dsh-side-advisor', 'styles')
        style.textContent = STYLES
        document.head.appendChild(style)
        return () => { if (style.parentNode) style.parentNode.removeChild(style) }
      }, 'dsh-side-advisor: styles')
      const tabs = ctx.get('sidebarRightTabs', false)
      const slots = ctx.get('slots', false)
      if (tabs === undefined || tabs === null) return
      if (slots === undefined || slots === null) return
      ctx.effect(
        () => tabs.register({
          id: TAB_ID_PKG,
          kind: TAB_ID,
          title: () => '顾问',
          guide: [{ id: TAB_ID_PKG, order: TAB_ORDER, title: () => '顾问' }],
        }),
        'dsh-side-advisor: tab type',
      )
      ctx.effect(
        () => slots.inject('sidebar.right.pane.tab', () =>
          slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID_PKG }, TabBody)),
        'dsh-side-advisor: tab body',
      )
      ctx.effect(
        () => slots.inject('sidebar.right.pane.tab.title', () =>
          slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID_PKG }, TabTitle)),
        'dsh-side-advisor: tab title',
      )
    }
    return module.exports
  },
})
