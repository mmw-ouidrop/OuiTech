<script setup>
// Recherche dans toute la base : fiches d'intervention, méthodes, machines, racks et casiers.
import { ref, computed, onMounted, watch } from 'vue'
import { methods, machines } from '../lib/methodsApp.js'
import { racks } from '../lib/racksApp.js'
import { listInterventions } from '../db.js'
import { overlayPending } from '../lib/racks.js'
import { pendingEntries } from '../lib/outboxApp.js'
import { searchMissions, searchMethods, searchMachines, words } from '../lib/globalSearch.js'
import { online } from '../lib/online.js'
import { formatDateTime } from '../lib/format.js'
import RackItem from '../components/RackItem.vue'

const q = ref('')
const missionsAll = ref([])
const methodsAll = ref([])
const machinesAll = ref([])
const res = ref(null)
const loadingRacks = ref(false)
const error = ref('')
let timer = null
let seq = 0

const has = computed(() => words(q.value).length > 0)
const missions = computed(() => (has.value ? searchMissions(missionsAll.value, q.value) : []))
const methodsHit = computed(() => (has.value ? searchMethods(methodsAll.value, q.value) : []))
const machinesHit = computed(() => (has.value ? searchMachines(machinesAll.value, q.value) : []))
const meta = computed(() => ({ diagState: res.value ? res.value.diagState : '', koStates: res.value ? res.value.koStates || [] : [] }))
const rackHits = computed(() => overlayPending(res.value ? res.value.items : [], pendingEntries.value, res.value ? res.value.states : [], (ts) => formatDateTime(ts), meta.value))
const options = computed(() => (res.value && res.value.stateOptions) || [])
const nothing = computed(() => has.value && !loadingRacks.value && !missions.value.length && !methodsHit.value.length && !machinesHit.value.length && !rackHits.value.length)

async function runRacks() {
  if (!has.value) { res.value = null; return }
  const mine = ++seq
  loadingRacks.value = true
  error.value = ''
  try {
    const r = await racks.search({ q: q.value.trim(), site: '', state: '*', kind: '' })
    if (mine === seq) res.value = r
  } catch (e) {
    if (mine === seq) error.value = e.message
  } finally {
    if (mine === seq) loadingRacks.value = false
  }
}
function later() { clearTimeout(timer); timer = setTimeout(runRacks, 350) }

onMounted(async () => {
  missionsAll.value = await listInterventions()
  // Copies locales d'abord (instantané) ; si l'appareil n'a encore rien, on les demande au serveur.
  const [pm, pc] = await Promise.all([methods.peekList(), machines.peekList()])
  methodsAll.value = pm ? pm.items : []
  machinesAll.value = pc ? pc.items : []
  if (online.value) {
    if (!pm) methods.loadList().then((r) => { methodsAll.value = r.items }).catch(() => {})
    if (!pc) machines.loadList().then((r) => { machinesAll.value = r.items }).catch(() => {})
  }
})
watch(online, (on) => { if (on) runRacks() })
</script>

<template>
  <h2>Rechercher</h2>
  <form class="sf" role="search" @submit.prevent="runRacks">
    <label class="sr-only" for="gq">Rechercher</label>
    <input id="gq" v-model="q" class="input sf__q" type="search" inputmode="search" placeholder="Fiche, méthode, machine, rack, casier…" autocomplete="off" enterkeyhint="search" autofocus @input="later" />
  </form>
  <p v-if="!has" class="muted">Tapez un mot : la recherche couvre les fiches d’intervention de cet appareil, les méthodes, les machines, les racks et les casiers. <router-link :to="{ name: 'rack-search' }">Recherche avancée de racks et casiers</router-link></p>
  <p v-if="error" class="alert" role="alert">{{ error }}</p>
  <p v-if="nothing" class="card muted">Aucun résultat.</p>

  <section v-if="missions.length" class="grp">
    <h3>Fiches d’intervention</h3>
    <ul class="list"><li v-for="m in missions" :key="m.id"><router-link class="hit" :to="{ name: 'mission', params: { reference: m.reference } }"><strong>{{ m.reference }}</strong><span class="muted"> {{ m.title }}</span></router-link></li></ul>
  </section>
  <section v-if="methodsHit.length" class="grp">
    <h3>Méthodes</h3>
    <ul class="list"><li v-for="m in methodsHit" :key="m.id"><router-link class="hit" :to="{ name: 'methode', params: { id: m.id } }"><strong>{{ m.title }}</strong><span v-if="m.sub" class="muted small"> {{ m.sub }}</span></router-link></li></ul>
  </section>
  <section v-if="machinesHit.length" class="grp">
    <h3>Machines</h3>
    <ul class="list"><li v-for="m in machinesHit" :key="m.id"><router-link class="hit" :to="{ name: 'machine', params: { id: m.id } }"><strong>{{ m.title }}</strong><span v-if="m.sub" class="muted small"> {{ m.sub }}</span></router-link></li></ul>
  </section>
  <section v-if="has && (rackHits.length || loadingRacks)" class="grp">
    <h3>Racks et casiers</h3>
    <p v-if="loadingRacks" class="muted" role="status">Recherche…</p>
    <p v-if="res && res.offline" class="note small" role="status">Hors ligne : racks et casiers limités aux sites déjà ouverts sur cet appareil.</p>
    <ul v-if="rackHits.length" class="list">
      <RackItem v-for="it in rackHits" :key="it.id" :item="it" :show-site="true" :states="res.states || []" :state-options="options" :diag-state="res.diagState || 'Diag tech'" :ko-states="res.koStates || ['KO']" />
    </ul>
    <p v-if="res && res.truncated" class="small muted">Seuls les 100 premiers sont affichés, précisez la recherche.</p>
  </section>
</template>

<style scoped>
.sf { margin: var(--s-3) 0 var(--s-4); }
.sf__q { width: 100%; font-size: 22px; min-height: 56px; }
.grp { margin-top: var(--s-5); }
.grp h3 { margin: 0 0 var(--s-2); }
.list { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--s-2); }
.hit { display: block; padding: var(--s-3); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); color: inherit; text-decoration: none; overflow-wrap: anywhere; }
.hit:hover { border-color: var(--accent); }
.sr-only { position: absolute; left: -9999px; }
</style>
