# Tango Nîmes

Réseau de bus Tango de Nîmes Métropole : alertes de service et véhicules en circulation, via les flux publics temps réel.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Tango Nîmes** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l’intégration apparaît dans la liste.

## Configuration

Ni compte ni clé d’API : les valeurs par défaut lisent les flux publics GTFS-RT du réseau (publiés sur transport.data.gouv.fr). Vous pouvez changer l’**URL du flux des alertes**, l’**URL du flux des positions**, les **lignes suivies** (identifiants de lignes séparés par des virgules, vide pour tout le réseau) et l’**intervalle de rafraîchissement**. Le bouton **Tester les flux** les vérifie.

## Utilisation

Ajoutez l’appareil **Tango Nîmes network** depuis l’onglet de découverte : il a deux compteurs, _Alertes actives_ et _Véhicules en service_, conservés dans l’historique.

## Scènes et tableaux de bord

- **Déclencheur** « Nouvelle alerte » : se déclenche quand une nouvelle alerte apparaît (filtre par ligne ; variables `line`, `title`, `description`). Les alertes déjà actives au démarrage ne le déclenchent pas.
- **Action** « Actualiser le réseau Tango » : lit les flux maintenant et renvoie `alerts` et `vehicles`.
- **Widget** « Réseau Tango » : compteurs, dernière alerte et bouton d’actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-tango-nimes/issues).
