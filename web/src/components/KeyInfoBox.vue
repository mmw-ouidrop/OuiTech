<script setup>
// Encadré « À savoir pour l'intervention » : support, technicien, date, horaires, adresse, Dropper.
// Données lues dans la fiche Notion (jamais modifiées ici) ; l'encadré n'apparaît que s'il y a quelque chose à montrer.
import { computed } from 'vue'

const props = defineProps({ items: { type: Array, default: () => [] } })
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
  <section v-if="rows.length" class="key card" aria-labelledby="key-title">
    <h3 id="key-title" class="key__title">À savoir pour l’intervention</h3>
    <dl class="key__list">
      <div v-for="r in rows" :key="r.id" class="key__row">
        <dt>{{ r.label }}</dt>
        <dd>{{ r.value }}</dd>
      </div>
    </dl>
  </section>
</template>

<style scoped>
.key { border-left: 4px solid var(--accent); }
.key__title { margin: 0 0 var(--s-2); font-size: var(--fs-body); }
.key__list { margin: 0; display: grid; gap: var(--s-2); grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); }
.key__row { display: grid; gap: 2px; }
.key__row dt { font-size: var(--fs-small); color: var(--muted, inherit); opacity: .75; }
.key__row dd { margin: 0; font-weight: 600; overflow-wrap: anywhere; }
</style>
