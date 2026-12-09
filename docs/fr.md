# Domintell / Teletask

Pilotez depuis Gladys, en local, les sorties (lumières, relais) d'une installation domotique filaire Domintell.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le catalogue des intégrations externes.
2. Cherchez **Domintell / Teletask** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Renseignez l'**Adresse de la passerelle** (DGQG02/04 ou DNET01/02 de votre réseau local), le **Port** (17481 par défaut), et le **Nom d'utilisateur** / le **Mot de passe** si la passerelle gère des utilisateurs. Listez vos sorties dans **Sorties**, séparées par `;`, chacune sous la forme `MODULE:SÉRIE:CANAL:light|switch:Nom`, par exemple `BIR:0A1B2C:1:light:Cuisine; BIR:0A1B2C:2:switch:Pompe`. `light` ou `switch` est facultatif (switch par défaut). Utilisez **Tester la connexion** pour vérifier l'identification, puis enregistrez : les sorties apparaissent dans l'onglet de découverte.

## Scènes et tableaux de bord

- Déclencheur **Sortie modifiée** : une sortie s'est allumée ou éteinte (filtre par sortie et état ; variables `name`, `state`).
- Déclencheur **Connexion passerelle modifiée** : la passerelle s'est connectée ou est devenue injoignable.
- Action **Piloter une sortie** : allumer, éteindre ou inverser une sortie.
- Action **Rafraîchir les états** : demander à la passerelle de renvoyer toutes les sorties.
- Widget **Passerelle Domintell** : connexion, sorties en direct et bouton de rafraîchissement.

## Limites

L'intégration ne parle à la passerelle que sur votre réseau local. Seules les sorties tout-ou-rien sont gérées ; variateurs, volets, capteurs et **Teletask** ne sont pas encore implémentés. La syntaxe des commandes suit la documentation LightProtocol de Domintell et n'a pas encore été vérifiée sur du matériel réel : signalez toute différence dans les issues.

## Aide

Signalez les problèmes dans les issues du dépôt ; n'y publiez jamais votre mot de passe.
