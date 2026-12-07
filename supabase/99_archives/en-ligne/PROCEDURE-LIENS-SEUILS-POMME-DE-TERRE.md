# Procédure : appliquer les liens d'intrants, les seuils des contrôles et la fiche de la pomme de terre sur la base en ligne

Préparée le 27/11/2026. **Rien de ce qui suit n'a été exécuté en ligne.** Chaque étape qui touche la base en ligne attend le feu vert explicite de Remyaga (règle 02 du dépôt). Projet : `redtuedpnhbqziqmyyjc`.

| Fichier | Rôle |
|---|---|
| `20261127_ref_liens_seuils_pomme_de_terre.sql` | Crée `ref.lien_modele_intrant` et `ref.seuils_controles` (**vides**, avec règles de sécurité), ajoute la spéculation `pomme_de_terre` (sans cycle ni modèles) et 7 valeurs de `ref.fiche_technique` (DOC-00015 p. 18-21), tout en `brouillon_ia`. Une transaction. **Refuse de se rejouer.** Assemblé depuis les migrations locales `20261127220000_ref_liens_seuils.sql` et `20261127230000_ref_pomme_de_terre.sql`. |
| `20261127_ref_liens_seuils_pomme_de_terre_retour_arriere.sql` | Supprime les deux tables, la fiche et la spéculation de la pomme de terre. |

La base en ligne n'a pas d'historique de migrations : ne jamais lancer `supabase db push`.

Vérifié sur la base locale le 27/11/2026 : retour arrière, application, refus du rejeu, puis `src/referentiel/__tests__/controles-base-locale.test.ts` (3 tests, dont le refus par la base d'un seuil sans source, d'une valeur hors de 0 à 1, d'un lien en « forfait » et d'unités incomparables).

## Ce que cela change pour les utilisateurs

- **Un nouvel élément dans le catalogue** : « Pomme de terre ». Il n'a aucun modèle de charges ni de revenus (le document ne donne pas de budget comparable) : un plan qui le choisit est « sans modèle » et le dit. Si tu ne veux pas l'afficher avant la validation d'un expert, retire du script le bloc `INSERT INTO ref.speculations` et les trois `INSERT INTO ref.fiche_technique` (la fiche ne peut pas exister sans la spéculation).
- Les deux tables sont vides : **aucun contrôle ne change** tant qu'une source ne les remplit pas.

## 0. Dépendances

R1 et R4 en ligne (`PROCEDURE-CALENDRIER.md`, déjà appliquée). Le code est tolérant : sans ces tables, aucun seuil et aucun lien ne sont lus.

## 1. Vérifier l'état en ligne (lecture seule)

```powershell
npx supabase db query --remote=redtuedpnhbqziqmyyjc "select to_regclass('ref.lien_modele_intrant') as liens, to_regclass('ref.seuils_controles') as seuils, to_regclass('ref.fiche_technique') as fiche, (select count(*) from ref.speculations where code = 'pomme_de_terre') as pdt"
```

Attendu : `liens` et `seuils` nuls, `fiche` non nul, `pdt` égal à 0.

## 2. Sauvegarder

Rien avant la première application (tables nouvelles). Avant un retour arrière, exporter ce qu'un expert aurait saisi (hors du dépôt) :

```powershell
npx supabase db query --remote=redtuedpnhbqziqmyyjc "select * from ref.lien_modele_intrant" -o json > sauvegarde-liens-intrants.json
npx supabase db query --remote=redtuedpnhbqziqmyyjc "select * from ref.seuils_controles" -o json > sauvegarde-seuils-controles.json
```

## 3. Appliquer

```powershell
npx supabase db query --remote=redtuedpnhbqziqmyyjc --file supabase/en-ligne/20261127_ref_liens_seuils_pomme_de_terre.sql
```

## 4. Recharger l'API

```powershell
npx supabase db query --remote=redtuedpnhbqziqmyyjc "notify pgrst, 'reload schema'"
```

## 5. Vérifier après application

```powershell
npx supabase db query --remote=redtuedpnhbqziqmyyjc "select code, count(*) from ref.fiche_technique where speculation_code = 'pomme_de_terre' group by 1 order by 1"
```

Attendu : `delai_recolte` 1, `duree_conservation` 1, `fumure_couverture` 2, `fumure_fond` 2, `perte_apres_recolte` 1.

## 6. Après l'application

Toutes les valeurs sont des brouillons : voir la note de validation pour l'agroéconomiste (`NOTE-VALIDATION-DONNEES-LOT.md`). Les seuils ne s'appliquent qu'à partir du moment où une source les justifie : une ligne de `ref.seuils_controles` demande la valeur, sa source, sa date et son statut.
