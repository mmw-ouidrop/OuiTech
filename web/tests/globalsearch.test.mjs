import test from 'node:test'
import assert from 'node:assert/strict'
import { searchMissions, searchMethods, searchMachines, words } from '../src/lib/globalSearch.js'

test('recherche globale : sans accent ni casse, tous les mots doivent correspondre', () => {
  assert.deepEqual(words('  Réparer  Casier '), ['reparer', 'casier'])
  assert.equal(searchMethods([{ id: '1', title: 'Réparer un verrou', groups: ['Casiers'] }, { id: '2', title: 'Autre' }], 'reparer casier').length, 1)
  assert.equal(searchMethods([{ id: '1', title: 'A' }], '').length, 0)
  assert.deepEqual(searchMachines([{ id: 'm', title: 'Dropper 7', city: 'Lyon' }, { id: 'n', title: 'Dropper 8', active: false }], 'dropper').map((x) => x.id), ['m'])
  assert.equal(searchMissions([{ id: 'x', reference: 'FI-252', title: 'Panne' }], 'fi-252')[0].reference, 'FI-252')
})
