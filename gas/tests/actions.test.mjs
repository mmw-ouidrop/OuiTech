// Actions à réaliser (Actions.gs) : lecture des pages liées, état + commentaire déposés dans les commentaires Notion.
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { makeWorld, run, api, phone, PAGE } from './fake-notion.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = ['Code.gs', 'Report.gs', 'Auth.gs', 'Methods.gs', 'Machines.gs', 'Racks Casiers.gs', 'Actions.gs', 'Summary.gs'].map((f) => fs.readFileSync(path.join(here, '..', f), 'utf8'));
const t = (s) => [{ plain_text: s }];

function seed() {
  const w = makeWorld(); SRC.forEach((s) => run(w.ctx, s));
  const casier = w.addRelated('Casier 85'); const ticket = w.addRelated('Ticket 10/11/2026');
  w.addFile('https://files/plan.pdf', [1, 2, 3], 'application/pdf');
  const action = w.addMachine({ props: {
    Name: { type: 'title', title: t('Action exemple') },
    Type: { type: 'select', select: { name: 'Maintenance physique' } },
    Status: { type: 'status', status: { name: 'Planned' } },
    'Temps nécessaire': { type: 'select', select: { name: '15min' } },
    Description: { type: 'rich_text', rich_text: t('Voici la description') },
    'Matériel ou outillage spécifique': { type: 'rich_text', rich_text: t('Tournevis') },
    'Datasheet / Plans': { type: 'files', files: [{ name: 'plan.pdf', type: 'file', file: { url: 'https://files/plan.pdf' } }] },
    '☠️ Casiers et Racks KO': { type: 'relation', relation: [{ id: casier }] },
    Tickets: { type: 'relation', relation: [{ id: ticket }] }
  } });
  const other = w.addMachine({ props: { Name: { type: 'title', title: t('Action non liée') } } });
  w.pageProps = { 'Actions prévues': { type: 'relation', relation: [{ id: action.id }] } };
  return { w, action, other };
}

test('getIntervention : les actions liées sont jointes (titre, type, durée, fichiers, éléments liés)', () => {
  const { w, action } = seed(); const { get } = api(w);
  const r = get({ action: 'getIntervention', id: 'FI-252' });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.data.actions.length, 1);
  const a = r.data.actions[0];
  assert.equal(a.id, action.nid);
  assert.deepEqual([a.title, a.type, a.time, a.description, a.tools], ['Action exemple', 'Maintenance physique', '15min', 'Voici la description', 'Tournevis']);
  assert.deepEqual(a.files.map((f) => [f.name, f.kind]), [['plan.pdf', 'pdf']]);
  assert.deepEqual(a.links.map((l) => [l.label, l.items]), [['Casiers et Racks KO', ['Casier 85']], ['Tickets', ['Ticket 10/11/2026']]]);
});

test('actionComment : état + texte dans les commentaires de l’action, rien d’autre modifié, sans doublon', () => {
  const { w, action } = seed(); const { post } = api(w);
  const body = { action: 'actionComment', id: 'e1', missionId: PAGE, pageId: action.nid, reference: 'FI-282', name: 'Mathis M', state: 'done', text: 'Remplacé sur place' };
  const r = post(body);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(w.comments.length, 1);
  const txt = w.comments[0].rich_text.map((x) => x.plain_text || x.text.content).join('');
  assert.equal(txt, '[Mathis M] État : Terminée · FI-282\nRemplacé sur place');
  assert.equal(post(body).data.duplicate, true);
  assert.equal(w.comments.length, 1);
  assert.equal(w.calls.filter((c) => c.method === 'PATCH').length, 0);
  assert.equal(post({ ...body, id: 'e2', state: '', text: 'Juste une remarque' }).ok, true);
  assert.match(w.comments[1].rich_text.map((x) => x.plain_text || x.text.content).join(''), /^\[Mathis M\] Commentaire · FI-282\nJuste/);
});

test('actionComment : refus (action non liée, état inconnu, vide, auteur manquant)', () => {
  const { w, action, other } = seed(); const { post } = api(w);
  const ok = { action: 'actionComment', missionId: PAGE, pageId: action.nid, name: 'Ana', state: 'doing' };
  assert.equal(post({ ...ok, id: 'a', pageId: other.nid }).error.code, 'FORBIDDEN');
  assert.equal(post({ ...ok, id: 'b', state: 'fini' }).error.code, 'BAD_REQUEST');
  assert.equal(post({ ...ok, id: 'c', state: '', text: ' ' }).error.code, 'BAD_REQUEST');
  assert.equal(post({ ...ok, id: 'd', name: '' }).error.code, 'AUTHOR_REQUIRED');
  assert.equal(w.comments.length, 0);
});

test('getActions : état et commentaires de tous les techniciens, filtrés sur la fiche', () => {
  const { w, action } = seed(); const { get, post } = api(w);
  const mk = (id, state, text) => post({ action: 'actionComment', id, missionId: PAGE, pageId: action.nid, reference: 'FI-252', name: 'Romane Perez', state, text });
  assert.equal(mk('c1', 'doing', 'Début').ok, true);
  assert.equal(mk('c2', 'done', 'Pas d\u2019amorces de rupture\nRAS').ok, true);
  assert.equal(mk('c3', '', 'Remarque après coup').ok, true);
  w.addNotionComment(action.nid, '[Autre] État : Terminée · FI-999\nautre fiche');
  w.addNotionComment(action.nid, 'commentaire libre sans format');
  const r = get({ action: 'getActions', id: 'FI-252' });
  assert.equal(r.ok, true, JSON.stringify(r));
  const e = r.data.actions[0].entries;
  assert.deepEqual(e.map((x) => [x.by, x.state, x.text]), [
    ['Romane Perez', 'doing', 'Début'], ['Romane Perez', 'done', 'Pas d\u2019amorces de rupture\nRAS'], ['Romane Perez', '', 'Remarque après coup']]);
  assert.equal(get({ action: 'getIntervention', id: 'FI-252' }).data.actions[0].entries.length, 3);
});

test('missionMedia : fichier d’une action liée servi si `mission` est fourni et cohérent', () => {
  const { w, action, other } = seed(); const { get } = api(w);
  const r = get({ action: 'missionMedia', page: action.nid, mission: PAGE, key: 'p:Datasheet / Plans:0', mode: 'data' });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(get({ action: 'missionMedia', page: other.nid, mission: PAGE, key: 'p:x:0' }).error.code, 'FORBIDDEN');
});

test('actions : colonnes fichiers vides absentes, groupes par colonne ; outillage vide ignoré', () => {
  const { w } = seed(); const { get } = api(w);
  const a = get({ action: 'getIntervention', id: 'FI-252' }).data.actions[0];
  assert.deepEqual(a.fileGroups.map((g) => g.label), ['Datasheet / Plans']);   // « Photos / Vidéos » et « Méthodes » absentes ou vides : rien
  w.addFile('https://files/v.mp4', [1], 'video/mp4');
});

test('infos essentielles : colonnes de la fiche, repli sur la formule « Data OuiTech »', () => {
  const { w } = seed(); const { get } = api(w);
  const tech = w.addRelated('Karim Benali'); const addr = w.addRelated('12 rue des Lilas 69000 Lyon');
  w.pageProps = {
    ...w.pageProps,
    'Support technique': { type: 'people', people: [{ name: 'Sophie Martin' }] },
    Technicien: { type: 'relation', relation: [{ id: tech }] },
    'Date d’intervention': { type: 'date', date: { start: '2026-12-18' } },
    'Heure de début': { type: 'rich_text', rich_text: t('15h00') },
    'Adresse machine': { type: 'relation', relation: [{ id: addr }] },
    'Data OuiTech': { type: 'formula', formula: { type: 'string', string: 'FI-252|||Sophie X|||Tech X|||2026-01-01|||9h|||16h00|||Adr X|||Dropper 7' } }
  };
  const k = get({ action: 'getIntervention', id: 'FI-252' }).data.keyInfo;
  const m = Object.fromEntries(k.map((x) => [x.id, x.value]));
  assert.deepEqual(m, { support: 'Sophie Martin', tech: 'Karim Benali', date: '18/12/2026', start: '15h00', end: '16h00', address: '12 rue des Lilas 69000 Lyon', dropper: 'Dropper 7' });
});

test('actions : la mise en forme Notion de la description est conservée', () => {
  const { w, action } = seed(); const { get } = api(w);
  action.page.properties.Description = { type: 'rich_text', rich_text: [{ plain_text: 'Remplacer ', annotations: {} }, { plain_text: 'le relais', annotations: { bold: true } }] };
  const a = get({ action: 'getIntervention', id: 'FI-252' }).data.actions[0];
  assert.equal(a.description, 'Remplacer le relais');
  assert.ok(a.descriptionRt.some((s) => s.b && s.t === 'le relais'));
});

test('actionComment avec photos : images ajoutées à la page de l’action, mention dans le commentaire, Drive nettoyé', () => {
  const { w, action } = seed();
  const { post } = api(w); const a = phone(w, 'Karim Benali', 'cA');
  const f1 = a.upload('media-act-001', 'a.jpg', 'image/jpeg');
  const r = post({ action: 'actionComment', id: 'e9', missionId: PAGE, pageId: action.nid, reference: 'FI-282', name: 'Mathis M', text: 'Voir photo', photos: [{ driveFileId: f1, fileName: 'a.jpg' }] });
  assert.equal(r.ok, true, JSON.stringify(r));
  const kids = w.childrenOf(action.id).map((b) => b.type);
  assert.ok(kids.includes('image'));
  assert.match(w.comments[0].rich_text.map((x) => x.text.content).join(''), /1 photo ajoutée/);
  assert.equal(post({ action: 'actionComment', id: 'e10', missionId: PAGE, pageId: action.nid, name: 'Mathis M', photos: [] }).error.code, 'BAD_REQUEST');
});
