# Plan de développement LaTchopLaLa (4 jours)

Membres : **A = @kingrio48** (backend cœur) · **B = @iram2004** (paiement, livraison, admin) · **C = @jasonkana0** (frontend).
(Rôles à échanger librement : mettre à jour `.github/CODEOWNERS` et ce fichier.)

## Périmètre

- **À livrer (Must)** : F-01 à F-04, F-10 à F-14, F-20 à F-22, F-24, F-25, F-30, F-31, F-40 à F-43, F-45, F-47, F-52
- **Si le temps le permet (Should)** : F-23, F-32, F-46, F-50, F-51, F-54
- **Écartés** : F-05, F-15, F-33, F-34, F-35, F-44, F-53, F-55, F-56

## Jalons

| Jalon                                       | Fin de | Critère                                    |
| ------------------------------------------- | ------ | ------------------------------------------ |
| J1 Fondations et authentification           | Jour 1 | F-01 à F-04, F-52                          |
| J2 Paiement fonctionnel (adaptateur simulé) | Jour 2 | F-10 à F-14, F-20 à F-24, F-30, F-31       |
| J3 Version bêta (parcours complet)          | Jour 3 | F-25, F-40 à F-43, F-45, F-47              |
| J4 Livraison finale                         | Jour 4 | Recette, tests, documentation, déploiement |

## Répartition par jour

| Jour | A (@kingrio48)                                 | B (@iram2004)                                        | C (@jasonkana0)                                                              |
| ---- | ---------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| J1   | Auth : F-01, F-02, F-03 ; seed ; migrations    | F-04, F-52 ; squelette paiement ; CI                 | Layout, routage, client API, connexion/inscription, liste restaurants (mock) |
| J2   | F-11 à F-14, F-20, F-21, F-22, F-24            | F-30, F-31 (webhook signé idempotent), F-32 si temps | Menu, panier, récapitulatif, paiement simulé, gestion du menu restaurateur   |
| J3   | F-41, F-42, F-25 (machine à états, annulation) | F-43, F-45 (course, code à 4 chiffres), F-40, F-47   | Interfaces restaurateur, livreur, client (suivi), admin                      |
| J4   | F-51 ; tests transitions et totaux ; recette   | F-23 ; tests webhook et auth ; doc API               | F-50, F-54 ; test Cypress ; README ; déploiement                             |

## Rythme

`git pull --rebase origin develop` chaque matin · fusion dans `develop` à midi et le soir · un rapport d'avancement à la fin de chaque jour dans `docs/reports/rapport-0N.md` (à partir de `TEMPLATE.md`).
