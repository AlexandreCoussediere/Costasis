# Costasis

[![Ouvrir Costasis](https://img.shields.io/badge/Ouvrir-l'application-blue)](https://costasis.vercel.app)

**Costasis** est une application web de formation permettant d’apprendre, mémoriser et suivre sa progression.

Elle propose un parcours autour de cours, flashcards, fiches de révision, méthodes de mémorisation et statistiques d’apprentissage.

> Application disponible en ligne : [costasis.vercel.app](https://costasis.vercel.app)

## Fonctionnalités

- consultation de cours ;
- recherche et découverte de contenus ;
- fiches de révision ;
- méthode de masquage ;
- flashcards ;
- suivi de progression ;
- statistiques d’apprentissage ;
- recommandations de cours ;
- paramètres et préférences utilisateur ;
- politique de confidentialité intégrée ;
- interface responsive pour ordinateur et mobile.

## Stack technique

- React
- TypeScript
- Vite
- CSS
- ESLint
- Vercel

## Démonstration

L’application est déployée publiquement sur Vercel :

**https://costasis.vercel.app**

Une fois ouverte, vous pouvez parcourir les cours disponibles, consulter les fiches, utiliser les outils de mémorisation et suivre votre progression depuis le tableau de bord.

## Installation locale

### Prérequis

- Node.js
- npm

### Démarrer le projet

```bash
git clone https://github.com/AlexandreCoussediere/Costasis.git
cd Costasis
npm install
npm run dev
```

Vite affichera ensuite l’adresse locale à ouvrir dans le navigateur.

### Construire le projet

```bash
npm run build
```

### Aperçu de la production

```bash
npm run preview
```

### Vérification du code

```bash
npm run lint
```

## Structure du projet

```text
src/
├── components/   Composants réutilisables
├── pages/        Pages de l'application
├── types/        Types TypeScript
├── utils/        Stockage, statistiques et logique métier
└── main.tsx      Point d'entrée React
```

## Principales fonctions

### Parcours de formation

L’application présente des cours sous forme de cartes et propose des vues détaillées permettant d’accéder à leur contenu.

### Flashcards

Les flashcards permettent de réviser des notions à partir de questions courtes et d’utiliser la mémorisation active.

### Méthode de masquage

La méthode de masquage cache une partie d’une information afin d’inciter à retrouver cette information de mémoire.

### Suivi de progression

Le suivi est composé de statistiques calculées à partir de l’activité d’apprentissage enregistrée.

### Stockage

Certaines préférences et données de progression peuvent être conservées dans le navigateur. Les informations exactes sont décrites dans la page de confidentialité de l’application.

## Déploiement

Le projet est actuellement déployé sur Vercel.

À chaque mise à jour de la branche configurée dans Vercel, la plateforme peut reconstruire puis publier une nouvelle version automatiquement.

Les variables secrètes doivent être configurées dans Vercel et non ajoutées au dépôt Git.

## Confidentialité

La politique de confidentialité disponible dans l’application décrit les données concernées :

- [https://costasis.vercel.app/privacy](https://costasis.vercel.app/privacy)

> Vérifiez l’adresse effective de cette page avant publication finale si le routage du projet utilise une autre URL.

## Améliorations possibles

- ajout de tests automatisés ;
- meilleure couverture des erreurs ;
- gestion centralisée de l’état ;
- authentification utilisateur ;
- synchronisation des données côté serveur ;
- prise en charge complète de plusieurs langues ;
- amélioration des parcours d’import et d’export ;
- documentation détaillée des composants ;
- guide de contribution ;
- sauvegarde et restauration plus robustes.

## Licence

Aucune licence n’est actuellement définie. Sans licence explicite, les droits de réutilisation, modification et redistribution du code ne sont pas automatiquement accordés.

Avant une publication open source complète, choisissez une licence adaptée au projet.

## Auteur

**Alexandre Coussediere**

- GitHub : [@AlexandreCoussediere](https://github.com/AlexandreCoussediere)
- Application : [costasis.vercel.app](https://costasis.vercel.app)

## Contributions

Une politique de contribution n’est pas encore définie.

Pour signaler un problème :

1. ouvrez une issue ;
2. décrivez le comportement observé ;
3. indiquez les étapes permettant de reproduire le problème ;
4. ajoutez les informations utiles sur le navigateur ou l’environnement.
