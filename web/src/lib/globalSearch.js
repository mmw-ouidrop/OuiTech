// Recherche transversale : fiches d'intervention de l'appareil, méthodes, machines (copies locales) et racks / casiers (serveur).
const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
export const words = (q) => fold(q).trim().split(/\s+/).filter(Boolean)
const matches = (q, parts) => { const ws = words(q); if (!ws.length) return false; const hay = fold(parts.join(' ')); return ws.every((w) => hay.includes(w)) }

export const searchMissions = (list, q) =>
  list.filter((m) => matches(q, [m.reference, m.title])).slice(0, 20)
    .map((m) => ({ id: m.id, reference: m.reference, title: m.title || m.reference }))

export const searchMethods = (items, q) =>
  items.filter((it) => matches(q, [it.title, it.summary, ...(it.groups || [])])).slice(0, 30)
    .map((it) => ({ id: it.id, title: it.title, sub: (it.groups || []).join(' · ') || it.summary || '' }))

export const searchMachines = (items, q) =>
  items.filter((it) => it.active !== false && matches(q, [it.title, it.city, it.address, it.project, it.region, it.status])).slice(0, 30)
    .map((it) => ({ id: it.id, title: it.title, sub: [it.city, it.project].filter(Boolean).join(' · ') }))
