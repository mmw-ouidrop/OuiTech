<script setup>
// Encadré « À savoir pour l'intervention » : support, technicien, date, horaires, adresse, Dropper.
// Données lues dans la fiche Notion (jamais modifiées ici) ; l'encadré n'apparaît que s'il y a quelque chose à montrer.
import { computed, ref } from 'vue'
import PropertiesPanel from './PropertiesPanel.vue'
import NavIcon from './NavIcon.vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
  notionUrl: { type: String, default: '' },          // renseigné seulement pour le support
  properties: { type: Array, default: () => [] },    // toutes les informations de la fiche Notion (détail au clic)
  pageId: { type: String, default: '' }
})
const details = ref(false)
const list = computed(() => (props.items || []).filter((i) => i && i.value))
const byId = computed(() => Object.fromEntries(list.value.map((i) => [i.id, i.value])))
// « 15h00 – 16h00 » quand les deux heures sont connues, sinon l'heure seule.
const hours = computed(() => {
  const { start, end } = byId.value
  return start && end ? `${start} – ${end}` : start || end || ''
})
const rows = computed(() => {
  const b = byId.value
  const out = []
  if (b.date) out.push({ id: 'date', label: 'Date d’intervention', value: b.date })
  if (hours.value) out.push({ id: 'hours', label: b.start && b.end ? 'Horaires' : b.start ? 'Heure de début' : 'Heure de fin', value: hours.value })
  if (b.dropper) out.push({ id: 'dropper', label: 'Dropper', value: b.dropper })
  if (b.address) out.push({ id: 'address', label: 'Adresse machine', value: b.address })
  if (b.tech) out.push({ id: 'tech', label: 'Technicien', value: b.tech })
  if (b.support) out.push({ id: 'support', label: 'Support technique', value: b.support })
  return out
})
</script>

<template>
  <section v-if="rows.length || properties.length" class="key card" aria-labelledby="key-title">
    <h3 id="key-title" class="key__title">À savoir pour l’intervention</h3>
    <dl class="key__list">
      <div v-for="r in rows" :key="r.id" class="key__row">
        <dt>{{ r.label }}</dt>
        <dd>{{ r.value }}</dd>
      </div>
      <div v-if="notionUrl" class="key__row">
        <dt>Lien vers Notion</dt>
        <dd><a :href="notionUrl" target="_blank" rel="noopener noreferrer" class="key__link"><NavIcon name="external" :size="16" /> Ouvrir la fiche d’intervention</a></dd>
      </div>
    </dl>
    <template v-if="properties.length">
      <button type="button" class="key__more" :aria-expanded="details" aria-controls="key-details" @click="details = !details">
        {{ details ? 'Masquer les détails' : 'Voir tous les détails' }}
      </button>
      <div v-if="details" id="key-details" class="key__details">
        <PropertiesPanel :properties="properties" :page-id="pageId" bare />
      </div>
    </template>
  </section>
</template>

<style scoped>
.key { border-left: 4px solid var(--accent); }
.key__title { margin: 0 0 var(--s-2); font-size: var(--fs-body); }
.key__list { margin: 0; display: grid; gap: var(--s-2); grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); }
.key__row { display: grid; gap: 2px; }
.key__link { display: inline-flex; align-items: center; gap: 6px; color: var(--accent); }
.key__more { margin-top: var(--s-3); padding: var(--s-2) 0; min-height: 44px; border: 0; background: transparent; color: var(--accent); font: 600 var(--fs-body)/1.3 var(--f-body); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.key__details { margin-top: var(--s-2); border-top: 1px solid var(--line); padding-top: var(--s-3); }
.key__row dt { font-size: var(--fs-small); color: var(--muted, inherit); opacity: .75; }
.key__row dd { margin: 0; font-weight: 600; overflow-wrap: anywhere; }
</style>
