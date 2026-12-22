// État « synchronisation en arrière-plan » partagé par toutes les pages :
//  - `revalidating` : voyant allumé tant qu'au moins une relecture (Notion → appareil) est en cours ;
//  - `notice` : message affiché en popup quand des données ont réellement changé (jamais si rien n'a bougé).
import { ref, readonly } from 'vue'

const count = ref(0)
export const revalidating = readonly(count)
const noticeRef = ref(null)
export const notice = readonly(noticeRef)
let timer = null

// Suit une relecture : `fn` renvoie une promesse (ou une valeur) ; le voyant reste allumé pendant ce temps.
export async function track(fn) {
  count.value++
  try { return await fn() } finally { count.value-- }
}

export function notifyUpdated(label) {
  noticeRef.value = { id: Date.now(), text: `${label} : données mises à jour.` }
  clearTimeout(timer)
  timer = setTimeout(() => { noticeRef.value = null }, 6000)
}
export function dismissNotice() { clearTimeout(timer); noticeRef.value = null }
