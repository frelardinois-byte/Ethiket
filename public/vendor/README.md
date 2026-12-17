# Composants tiers embarqués

Chaque fichier de ce dossier provient d'un projet extérieur, redistribué ici
avec le texte de sa licence, comme ces licences l'exigent.

| Fichier | Projet | Licence | Texte |
|---|---|---|---|
| `barcode-polyfill.js` | [barcode-detector](https://github.com/Sec-ant/barcode-detector) | MIT | `barcode-detector-LICENSE.txt` |
| `zxing_reader.wasm` | [zxing-wasm](https://github.com/Sec-ant/zxing-wasm), qui compile [zxing-cpp](https://github.com/zxing-cpp/zxing-cpp) | MIT | `zxing-wasm-LICENSE.txt` |
| `poppins-600.woff2` | [Poppins](https://fonts.google.com/specimen/Poppins), Indian Type Foundry et Jonny Pinhorn | SIL Open Font License 1.1 | `poppins-LICENSE.txt` |

Le lecteur de codes-barres sert à lire le code sur l'emballage quand la caméra
est utilisée. La police sert au nom de l'application. Aucun de ces composants
n'envoie de données vers l'extérieur : ils sont servis depuis ce dépôt, et
l'application ne fait aucune requête vers un tiers au chargement.
