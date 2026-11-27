// Gros fichiers (vidéos jusqu'à 50 Mo) : morceaux de 5 Mio dans Drive → envoi en plusieurs parties chez Notion.
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { makeWorld, run, api, phone, PAGE } from './fake-notion.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = ['Code.gs', 'Report.gs', 'Auth.gs', 'Methods.gs', 'Machines.gs', 'Racks Casiers.gs', 'Actions.gs', 'Summary.gs'].map((f) => fs.readFileSync(path.join(here, '..', f), 'utf8'));
const MIB = 1024 * 1024;
const b64 = (n) => Buffer.alloc(n, 7).toString('base64');
const fields = (o, at) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { v, at }]));

function seed() {
  const w = makeWorld(); SRC.forEach((s) => run(w.ctx, s));
  w.pageProps = { 'Photos d’intervention': { type: 'files', files: [] } };
  return w;
}
const part = (post, mediaId, index, total, size, mime = 'video/mp4', name = 'film.mp4') =>
  post({ action: 'uploadPart', mediaId, index, total, size, fileName: name, mimeType: mime, reference: 'FI-252', fileData: b64(index < total - 1 ? 5 * MIB : size - 5 * MIB * (total - 1)) });

test('vidéo de 11 Mo : 3 morceaux → un seul fichier vidéo chez Notion (multi_part), copie dans la colonne, transit nettoyé', () => {
  const w = seed(); const { post } = api(w);
  const a = phone(w, 'Karim Benali', 'cA'); a.load();
  a.sync({ fields: fields({ etat_materiel: 'Neuf' }, a.at()) });
  const size = 11 * MIB;
  const ids = [0, 1, 2].map((i) => { const r = part(post, 'media-big-01', i, 3, size); assert.equal(r.ok, true, JSON.stringify(r)); return r.data.fileId; });
  assert.equal(part(post, 'media-big-01', 1, 3, size).data.duplicate, true);           // morceau rejoué : même fichier
  const r = a.sync({ photos: { add: [{ mediaId: 'media-big-01', componentId: 'photo_compteur', driveFileId: ids[0], parts: ids, mimeType: 'video/mp4', fileName: 'film.mp4', at: a.at(1) }] } });
  assert.equal(r.data.applied.photos, 1, JSON.stringify([r.data.photoErrors, r.data.warnings]));
  const kids = w.childrenOf(w.visibleReport().find((b) => w.text(b).startsWith('Prendre en photo')).id).map((b) => b.type);
  assert.ok(kids.includes('video'));
  const multi = Object.values(w.uploads).filter((u) => u.mode === 'multi_part');
  assert.equal(multi.length, 2);                                                         // bloc du CR + colonne
  assert.ok(multi.every((u) => u.number_of_parts === 3 && u.sent));
  assert.equal(w.pageProps['Photos d’intervention'].files.length, 1);
  assert.match(w.pageProps['Photos d’intervention'].files[0].name, /\.mp4$/);
  assert.equal(r.data.cleanup.trashedFiles, 3);
});

test('limites : > 50 Mo refusé, morceau intermédiaire mal dimensionné, type interdit', () => {
  const w = seed(); const { post } = api(w);
  assert.equal(part(post, 'media-big-02', 0, 11, 51 * MIB).error.code, 'TOO_LARGE');
  assert.equal(post({ action: 'uploadPart', mediaId: 'media-big-02', index: 0, total: 2, size: 8 * MIB, fileName: 'f.mp4', mimeType: 'video/mp4', fileData: b64(MIB) }).error.code, 'BAD_REQUEST');
  assert.equal(part(post, 'media-big-02', 0, 2, 8 * MIB, 'application/zip', 'a.zip').error.code, 'UNSUPPORTED_TYPE');
  assert.equal(part(post, 'media-big-02', 0, 13, 40 * MIB).error.code, 'BAD_REQUEST');
});

test('vidéo .webm : posée comme fichier (format vidéo non accepté par Notion) ; PDF et vidéo aussi dans la colonne', () => {
  const w = seed();
  const a = phone(w, 'Karim Benali', 'cA'); a.load();
  a.sync({ fields: fields({ etat_materiel: 'Neuf' }, a.at()) });
  const f1 = a.upload('media-web-01', 'clip.webm', 'video/webm'); const f2 = a.upload('media-pdf-02', 'doc.pdf', 'application/pdf');
  const r = a.sync({ photos: { add: [
    { mediaId: 'media-web-01', componentId: 'photo_compteur', driveFileId: f1, fileName: 'clip.webm', at: a.at(1) },
    { mediaId: 'media-pdf-02', componentId: 'photo_compteur', driveFileId: f2, fileName: 'doc.pdf', at: a.at(2) }] } });
  assert.equal(r.data.applied.photos, 2);
  const kids = w.childrenOf(w.visibleReport().find((b) => w.text(b).startsWith('Prendre en photo')).id).map((b) => b.type);
  assert.ok(kids.includes('file') && kids.includes('pdf'));
  assert.deepEqual(w.pageProps['Photos d’intervention'].files.map((x) => x.name.split('.').pop()).sort(), ['pdf', 'webm']);
});
