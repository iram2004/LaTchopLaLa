# Contrat d'API

- Un fichier `paths/<module>.yaml` par module, modifie uniquement par son proprietaire.
- `openapi.yaml` : elements communs (securite, schema d'erreur).
- Regle : **on ecrit/valide le contrat avant de coder l'endpoint**. Le frontend (C) s'appuie dessus.
- J4 (B) : assembler les fragments en un fichier unique et servir Swagger UI si le temps le permet.
