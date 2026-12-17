// window-marks: keeps "🪟 " at the start of the title of every Claude desktop
// session that is open in its own (pop-out) window, and takes it off again when
// the window closes or the session goes back into the main window.
//
// It loads in every session, but only one session at a time does the work: they
// share a lease in $.store, renewed every tick, and a session without the
// desktop app's tools (a terminal session) never takes it.
//
// Which sessions carry a mark is kept in $.store ("marked"), so a check never
// needs the whole session list (too long for one tool answer): it looks at the
// sessions in windows, the ones it marked, and the 40 most recent sessions
// (for a mark typed by hand).

import type { EngineInterface, Register } from 'claude-code'

const MARK = '🪟 '
const MARKED = /^🪟\s*/u
const TICK_MS = 4000 // how often the leader looks at the windows
const LEASE_MS = 15000 // a lease not renewed for this long is free
const FULL_MS = 5 * 60 * 1000 // wider check this often
const RECENT = 40 // sessions the wider check lists
const PROBE_BACKOFF_MS = 60 * 1000 // a session without the app's tools waits this long
const WIN = 'ccd_window'
const SESS = 'ccd_session_mgmt'

type Session = { sessionId: string; title?: string; isArchived?: boolean }
type Layout = {
  popout_windows?: { sessions?: { session_id: string }[] }
  this_session?: { session_id?: string }
}

const me = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
let last: Set<string> | undefined // pop-out sessions at the last tick (leader only)
let lastFull = 0
let busy = false
let probeAfter = 0
// Renames that failed (e.g. one the person declined), by session, with the
// title wanted: not tried again until the wanted title changes.
const failed = new Map<string, string>()

function text(r: { content: { type: string; text?: string }[] }): string {
  return r.content
    .filter(b => b.type === 'text')
    .map(b => b.text ?? '')
    .join('')
}

async function callJson<T>($: EngineInterface, server: string, tool: string, args: Record<string, unknown> = {}): Promise<T> {
  const r = await $.mcp.call(server, tool, args)
  const t = text(r)
  if (r.isError) throw new Error(`${tool}: ${t.slice(0, 300)}`)
  try {
    return JSON.parse(t) as T
  } catch {
    throw new Error(`${tool} answered: ${t.slice(0, 300)}`)
  }
}

// Returns whether the session carries the mark afterwards.
async function setTitle($: EngineInterface, id: string, title: string | undefined, want: boolean): Promise<boolean> {
  if (typeof title !== 'string') return false
  const has = MARKED.test(title)
  if (has === want) return has
  const base = title.replace(MARKED, '')
  const wanted = want ? MARK + base : base
  if (!wanted.trim() || failed.get(id) === wanted) return has
  try {
    const r = await $.mcp.call(SESS, 'set_session_title', { session_id: id, title: wanted })
    if (r.isError) throw new Error(text(r).slice(0, 300))
    failed.delete(id)
    $.ui.log(`window-marks: "${title}" -> "${wanted}"`, { to: 'debug' })
    return want
  } catch (err) {
    failed.set(id, wanted)
    await note($, `rename of ${id} to "${wanted}" failed: ${String(err)}`)
    return has
  }
}

async function fixOne($: EngineInterface, id: string, want: boolean): Promise<boolean> {
  try {
    const s = await callJson<Session>($, SESS, 'get_session', { session_id: id })
    if (s.isArchived) return false
    return await setTitle($, id, s.title, want)
  } catch (err) {
    await note($, `checking ${id} failed: ${String(err)}`)
    return want // unknown: keep it on the list to look at again
  }
}

async function note($: EngineInterface, msg: string): Promise<void> {
  $.ui.log(`window-marks: ${msg}`, { to: 'debug' })
  try {
    await $.store.set('lastError', { at: new Date(await $.clock.now()).toISOString(), by: me, msg })
  } catch {}
}

async function tick($: EngineInterface): Promise<void> {
  if (busy) return
  busy = true
  try {
    const now = await $.clock.now()
    const held = await $.store.get('leader', { isVersioned: true })
    const lease = held.value as { id: string; until: number } | undefined
    if (lease && lease.id !== me && lease.until > now) {
      last = undefined // someone else leads; look wider if this one takes over
      return
    }
    if (lease?.id !== me && now < probeAfter) return

    let layout: Layout
    try {
      layout = await callJson<Layout>($, WIN, 'get_window_layout')
    } catch {
      probeAfter = now + PROBE_BACKOFF_MS // no desktop app here (or not yet)
      return
    }
    const claim = await $.store.set('leader', { id: me, until: now + LEASE_MS }, { ifVersion: held.version })
    if (!claim.isSet) return

    const pop = new Set((layout.popout_windows?.sessions ?? []).map(s => s.session_id))
    const stored = new Set(((await $.store.get('marked')) as string[] | undefined) ?? [])
    const marked = new Set(stored)
    const check = new Map<string, boolean>() // session -> should carry the mark

    if (!last || now - lastFull > FULL_MS) {
      for (const id of [...stored, ...pop]) check.set(id, pop.has(id))
      try {
        const recent = await callJson<Session[]>($, SESS, 'list_sessions', { limit: RECENT })
        for (const s of recent) {
          if (s.isArchived) continue
          const want = pop.has(s.sessionId)
          if (MARKED.test(s.title ?? '') !== want) check.set(s.sessionId, want)
        }
      } catch (err) {
        await note($, String(err))
      }
      lastFull = now
    } else {
      for (const id of pop) if (!last.has(id)) check.set(id, true)
      for (const id of last) if (!pop.has(id)) check.set(id, false)
    }

    for (const [id, want] of check) {
      if (await fixOne($, id, want)) marked.add(id)
      else marked.delete(id)
    }
    last = pop
    const list = [...marked]
    if (list.length !== stored.size || list.some(id => !stored.has(id))) await $.store.set('marked', list)
    await $.store.set('status', { leader: me, at: new Date(now).toISOString(), windows: [...pop], marked: list })
  } catch (err) {
    await note($, `tick failed: ${String(err)}`)
  } finally {
    busy = false
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    $.clock.every(TICK_MS, () => void tick($))
    return next(e)
  })
}
