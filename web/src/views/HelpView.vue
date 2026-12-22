<script setup>
// Aide : fonctionnement de l'application, par section. Le bouton « ? » de l'en-tête ouvre la section de la page en cours (#ancre).
const sections = [
  { id: 'demarrer', title: 'Démarrer', body: [
    'Connectez-vous avec votre compte. Renseignez votre prénom et nom dans Réglages : ils signent vos commentaires et diagnostics.',
    'L’application fonctionne sans réseau : tout ce que vous saisissez est gardé sur l’appareil et part dès que le réseau revient.',
    'Le voyant en haut de l’écran clignote quand l’application vérifie auprès de Notion si vos données sont à jour. Si quelque chose a changé, un message vous le dit ; sinon, rien ne s’affiche.'
  ] },
  { id: 'fiches', title: 'Fiches d’intervention et compte rendu', body: [
    'Ouvrez une fiche depuis « Fiches et CR » ou par son numéro (ex. FI-252). Elle s’affiche tout de suite depuis l’appareil, puis se met à jour en arrière-plan.',
    '« À savoir pour l’intervention » reprend l’essentiel (date, horaires, Dropper, adresse, technicien, support). « Voir tous les détails » déplie toutes les informations de la fiche Notion.',
    'Remplissez le CR champ par champ : texte, cases, photos, vidéos et PDF. La dictée vocale (micro) remplit un champ texte à la voix. Les saisies sont enregistrées au fil de l’eau.',
    'Un champ manque ? Ajoutez-le vous-même (texte, nombre, case, photos, titre…) ; vous pouvez le déplacer ou le supprimer.',
    'Les boutons flottants à droite : l’avion en papier envoie maintenant les saisies, la flèche circulaire actualise la fiche (vos saisies ne sont jamais écrasées). Le bouton « ⋯ » à droite de « Aller à… » donne accès aux options : masquer les champs remplis, tout replier.',
    'Photos et vidéos : les photos partent d’abord, puis les vidéos, puis les autres fichiers. Une vidéo est compressée avant l’envoi (gardez l’écran allumé) et ne doit pas dépasser 50 Mo.',
    '« Valider le CR » verrouille le compte rendu et l’envoie à Notion. « Télécharger le CR en PDF » produit un document à partager.'
  ] },
  { id: 'actions', title: 'Actions à réaliser', body: [
    'Les actions liées à la fiche listent la consigne, le matériel à prévoir et les documents (photos / vidéos, datasheets et plans, méthodes). Seuls les champs remplis apparaissent.',
    'Choisissez un état (À faire, En cours, Fait…) et/ou écrivez un commentaire. Vous pouvez joindre des photos au commentaire. Tout est déposé dans les commentaires de la page Notion de l’action.'
  ] },
  { id: 'methodes', title: 'Méthodes', body: [
    'Les modes opératoires, étape par étape. Une fiche ouverte une fois avec du réseau reste lisible sans réseau.',
    '« Tout télécharger » garde toutes les fiches et leurs images sur l’appareil avant de partir en déplacement.'
  ] },
  { id: 'machines', title: 'Machines', body: [
    'Liste des machines par région, avec adresse, accès et photos du site. Comme les méthodes, les fiches consultées restent disponibles hors ligne.'
  ] },
  { id: 'racks', title: 'Racks et casiers KO', body: [
    'Choisissez un site : vous voyez ses casiers et racks à diagnostiquer. Ouvrez un élément pour saisir votre diagnostic (réparé, non réparable, laissé en l’état, à surveiller) et un commentaire ; l’état Notion passe alors en « Diag tech ».',
    'États possibles : Sous surveillance, Sacrifice, KO, DEAD, Diag tech, RAS, Remis, Colis. Le support peut changer l’état depuis la fiche de l’élément.'
  ] },
  { id: 'recherche', title: 'Recherche', body: [
    'La loupe en haut cherche dans tout : fiches d’intervention de l’appareil, méthodes, machines, racks et casiers. Pour filtrer les racks par site, état ou type, utilisez « Recherche avancée ».'
  ] },
  { id: 'support', title: 'Profil support', body: [
    'Le support voit en plus le bouton « Ouvrir la fiche dans Notion » (en haut de la fiche) et le lien Notion dans « À savoir pour l’intervention », l’éditeur de modèles de CR et le changement d’état des racks et casiers.'
  ] },
  { id: 'reglages', title: 'Réglages et données de l’appareil', body: [
    'Réglages : votre nom, le thème clair / sombre, et la gestion des données gardées sur l’appareil (méthodes, machines, racks, fiches déjà envoyées).',
    'Supprimer des données locales ne supprime rien dans Notion.'
  ] }
]
</script>

<template>
  <h2>Aide</h2>
  <nav class="toc card" aria-label="Sommaire">
    <a v-for="s in sections" :key="s.id" :href="'#/aide#' + s.id" class="toc__l" @click.prevent="$router.push({ name: 'aide', hash: '#' + s.id })">{{ s.title }}</a>
  </nav>
  <section v-for="s in sections" :id="s.id" :key="s.id" class="sec">
    <h3>{{ s.title }}</h3>
    <p v-for="(t, i) in s.body" :key="i">{{ t }}</p>
  </section>
</template>

<style scoped>
.toc { display: flex; flex-wrap: wrap; gap: var(--s-2) var(--s-4); margin: var(--s-3) 0 var(--s-4); }
.toc__l { color: var(--accent); }
.sec { margin-top: var(--s-5); scroll-margin-top: 80px; }
.sec h3 { margin: 0 0 var(--s-2); }
.sec p { margin: 0 0 var(--s-2); }
</style>
