/* Ethiket — second axe de lecture des additifs : « ce qui est en jeu ».
   Distinct du niveau de preuve, et jamais fusionné avec lui.
   Ne contient que des faits attribués à une autorité nommée et datée.
   Aucune note, aucune graduation, aucune couleur : voir CHARTE.md, section 3.
   La recherche académique indépendante reste dans le champ "assoc" de data.js,
   clairement étiquetée comme telle. */

/* Vocabulaire fermé. Toute entrée doit être traçable à une source institutionnelle. */
const ENJ_VOC={
"Dose dépassée":"L'EFSA a conclu que l'exposition dépasse la dose journalière admissible pour au moins un groupe de population. La ligne précise toujours lequel et à quel niveau de consommation.",
"Dose non dépassée":"L'EFSA a évalué l'exposition et n'a relevé de dépassement de la dose admissible dans aucun groupe.",
"DJA jugée inutile":"L'EFSA a conclu qu'une dose chiffrée n'était pas nécessaire, les données de toxicité étant jugées adéquates et l'exposition sans préoccupation. C'est une conclusion positive, à ne pas confondre avec l'absence de dose faute de données.",
"Non tranché":"Aucune dose n'a pu être fixée faute de données, ou l'additif n'a pas encore été réévalué, ou l'application n'a pas pu vérifier de quel cas il s'agit. Ce n'est pas un signe de sécurité.",
"Retiré du marché":"L'autorisation a été retirée dans l'Union européenne par un règlement de la Commission.",
"Cancer":"Classement du Centre international de recherche sur le cancer, ou conclusion de génotoxicité ou de cancérogénicité de l'EFSA.",
"Intestin":"Effets inflammatoires digestifs relevés par l'EFSA.",
"Rein":"Effet d'un apport élevé sur le rein, ou dose admissible déclarée non applicable aux personnes en insuffisance rénale.",
"Système nerveux":"Effets sur le système nerveux central relevés par l'EFSA.",
"Allergie ou intolérance":"Déclaration obligatoire comme allergène, ou réactions d'intolérance documentées.",
"Attention et activité chez l'enfant":"Mention obligatoire sur l'étiquette au titre de l'annexe V du règlement (CE) n° 1333/2008.",
"Diabète et cœur":"Recommandation de l'Organisation mondiale de la santé fondée sur une revue systématique.",
"Non renseigné":"L'application n'a retenu aucune conclusion d'autorité pour cet additif. Ce n'est pas un signe de sécurité, c'est une absence dans notre base."};

/* Les 92 numéros E que l'ANSES range parmi ses « additifs d'intérêt » (rapport Oqali,
   validé le 6 septembre 2019). Quatre critères publiés : dose dépassée par une partie
   des consommateurs, dose fixée sans quantité maximale d'incorporation, dose abaissée
   après réévaluation de l'EFSA entre 2011 et 2015, ou existence avérée d'au moins une
   dimension nanométrique. Le drapeau ne dit rien de la gravité. */
const ANSES_INT=["e100","e104","e110","e124","e129","e141","e150a","e150b","e150c","e150d",
"e160a","e160b","e160e","e160f","e161b","e170","e171","e172","e174","e180","e210","e211",
"e212","e213","e220","e221","e222","e223","e224","e225","e226","e227","e228","e243","e249",
"e250","e321","e334","e335","e336","e337","e338","e339","e340","e341","e343","e354","e407",
"e432","e433","e434","e435","e436","e450","e451","e452","e460","e472e","e473","e474","e475",
"e481","e482","e483","e491","e492","e493","e494","e495","e520","e521","e522","e523","e535",
"e536","e538","e541","e551","e554","e555","e556","e558","e559","e620","e621","e622","e623",
"e624","e625","e950","e955","e960"];

const ENJ_RIEN="Aucune conclusion d'autorité portant sur un organe ou sur un dépassement de dose n'est retenue dans la base de l'application pour cet additif. Cela ne veut pas dire qu'il n'y a rien à savoir : sur les 315 additifs autorisés avant 2009 que l'Europe doit réévaluer, 70 ne l'ont toujours pas été, et 137 avis seulement ont été publiés (Commission européenne, état au 10 septembre 2026).";

const ENJEUX={
"e249":{enj:["Dose dépassée","Cancer"],txt:"L'EFSA a rétabli en 2017 une dose journalière admissible de 0,07 mg par kilo de poids corporel. Pour les nitrites ajoutés pris seuls, l'exposition reste dans les limites sûres pour tous les groupes, sauf les enfants fortement exposés, qui peuvent la dépasser légèrement ; toutes sources confondues, elle peut être dépassée chez les nourrissons, les tout-petits et les enfants dès une consommation moyenne (EFSA, 15 juin 2017). Les nitrosamines présentes dans les aliments soulèvent une préoccupation sanitaire pour tous les groupes d'âge : dix d'entre elles sont cancérogènes et génotoxiques, l'effet critique retenu étant des tumeurs du foie chez les rongeurs, et la viande en est la source la plus importante (EFSA, 28 mars 2023). Les teneurs autorisées ont été abaissées par le règlement (UE) 2023/2108, applicable aux produits carnés et de la pêche depuis le 9 octobre 2025."},

"e251":{enj:["Dose dépassée"],txt:"Dose journalière admissible maintenue à 3,7 mg par kilo de poids corporel. Elle peut être dépassée à tous les âges dès une consommation moyenne à élevée, toutes sources confondues — mais les additifs comptent pour moins de 5 % de l'exposition totale aux nitrates, qui vient surtout des légumes et de l'eau (EFSA, 15 juin 2017). Teneurs autorisées abaissées par le règlement (UE) 2023/2108."},

"e951":{enj:["Cancer","Dose non dépassée","Diabète et cœur"],txt:"Classé groupe 2B, « peut-être cancérogène pour l'homme », sur des indications limitées portant sur le carcinome hépatocellulaire. Le classement reflète la force des indications, pas le degré de risque à une exposition donnée (CIRC, 14 juillet 2023). La même semaine, le JECFA a réaffirmé la dose journalière admissible de 0 à 40 mg par kilo de poids corporel, ne trouvant pas d'indications convaincantes d'effets indésirables (JECFA, juillet 2023). L'EFSA n'avait relevé aucun dépassement de cette dose en 2013 (EFSA, 10 décembre 2013) et l'a réaffirmée en septembre 2026 lors de la réévaluation du sel E 962, les estimations d'exposition restant en dessous pour tous les groupes d'âge. Deux organismes de l'OMS, deux questions différentes : le danger d'un côté, le risque à la dose d'usage de l'autre. Par ailleurs, l'OMS recommande de ne pas utiliser d'édulcorants non sucrés pour contrôler son poids, une revue systématique suggérant chez l'adulte un risque accru de diabète de type 2, de maladies cardiovasculaires et de mortalité en cas d'usage prolongé — recommandation conditionnelle, qui ne vise pas les personnes déjà diabétiques (OMS, 15 mai 2023)."},

"e950":{enj:["Dose non dépassée","Diabète et cœur"],txt:"Dans sa réévaluation complète, l'EFSA a relevé la dose journalière admissible de 9 à 15 mg par kilo de poids corporel et conclu que l'estimation d'exposition la plus élevée reste généralement en dessous de cette dose dans tous les groupes de population ; elle recommande toutefois de réviser les spécifications européennes sur une impureté (EFSA, 30 avril 2025 ; confirmé en septembre 2026). Par ailleurs, l'OMS recommande de ne pas utiliser d'édulcorants non sucrés pour contrôler son poids ou réduire le risque de maladies non transmissibles : une revue systématique suggère chez l'adulte un risque accru de diabète de type 2, de maladies cardiovasculaires et de mortalité en cas d'usage prolongé. La recommandation est conditionnelle et ne vise pas les personnes déjà diabétiques (OMS, 15 mai 2023)."},

"e955":{enj:["Diabète et cœur","Dose non dépassée"],txt:"L'OMS recommande de ne pas utiliser d'édulcorants non sucrés pour contrôler son poids ou réduire le risque de maladies non transmissibles : une revue systématique suggère chez l'adulte un risque accru de diabète de type 2, de maladies cardiovasculaires et de mortalité en cas d'usage prolongé. La recommandation est conditionnelle et ne vise pas les personnes déjà diabétiques (OMS, 15 mai 2023). En février 2026, l'EFSA a réévalué le sucralose : elle maintient la dose journalière admissible de 15 mg par kilo de poids corporel fixée en 2000, constate que l'exposition estimée ne la dépasse dans aucun groupe pour les usages autorisés, et conclut à l'absence de préoccupation de sécurité à ces usages. Elle n'a en revanche pas pu conclure sur un usage proposé dans les pâtisseries industrielles, faute de données sur les composés chlorés qui pourraient se former à la cuisson (EFSA, 17 février 2026)."},

"e407":{enj:["Intestin","Dose dépassée"],txt:"Dose journalière admissible de groupe fixée à titre temporaire à 75 mg par kilo de poids corporel, la base de données devant être améliorée dans les cinq ans suivant l'avis. L'EFSA retient ici comme le plus réaliste le scénario « fidèle à la marque », calculé sur les doses d'emploi déclarées par l'industrie : il suppose qu'un consommateur prend durablement, dans une catégorie d'aliments, le produit le plus dosé, ce qu'elle a observé par exemple pour les laits fermentés aromatisés des jeunes enfants. Dans ce scénario, la dose est dépassée par tous les groupes au 95e percentile, et par tous sauf les nourrissons et les personnes âgées dès la consommation moyenne, jusqu'à environ dix fois dans certains cas ; l'EFSA juge qu'un tel dépassement peut constituer un problème de sécurité, tout en notant que l'exposition est peut-être surestimée. La fraction de bas poids moléculaire ressemble, par sa structure et sa taille, au carraghénane dégradé, qui provoque chez l'animal des inflammations et des tumeurs du côlon ; l'EFSA précise toutefois que l'identité entre les deux n'a pas été démontrée. Des résultats suggérant que les carraghénanes pourraient aggraver les maladies inflammatoires de l'intestin chez l'humain demandent à être clarifiés (EFSA, 26 avril 2018)."},

"e466":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas besoin de dose journalière admissible chiffrée pour la carboxyméthylcellulose de sodium (E 466), avec les autres celluloses : les données de toxicité ont été jugées adéquates et aucune préoccupation de sécurité n'a été retenue pour la population générale aux usages déclarés (EFSA, 16 janvier 2018). C'est une conclusion positive, et non une absence de conclusion. Une réserve subsiste pour les nourrissons et les jeunes enfants consommant certains aliments destinés à des fins médicales spéciales, qui a fait l'objet d'avis distincts."},

"e433":{enj:["Dose dépassée"],txt:"Dose journalière admissible de 25 mg par kilo de poids corporel. Aucun groupe ne la dépasse à la consommation moyenne, mais elle est dépassée par les adultes, les personnes âgées, les enfants et les tout-petits les plus fortement consommateurs, au 95e percentile (EFSA, 17 juillet 2015)."},

"e471":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas besoin de dose journalière admissible chiffrée pour mono- et diglycérides d'acides gras (E 471) : les données de toxicité ont été jugées adéquates et aucune préoccupation de sécurité n'a été retenue pour la population générale aux usages déclarés (EFSA, 10 novembre 2017). C'est une conclusion positive, et non une absence de conclusion. Une réserve subsiste pour les nourrissons et les jeunes enfants consommant certains aliments destinés à des fins médicales spéciales, qui a fait l'objet d'avis distincts."},
"e460":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas besoin de dose journalière admissible chiffrée pour les celluloses (E 460 à E 466) : les données de toxicité ont été jugées adéquates et aucune préoccupation de sécurité n'a été retenue pour la population générale aux usages déclarés (EFSA, 16 janvier 2018). C'est une conclusion positive, et non une absence de conclusion. Une réserve subsiste pour les nourrissons et les jeunes enfants consommant certains aliments destinés à des fins médicales spéciales, qui a fait l'objet d'avis distincts."},
"e412":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas besoin de dose journalière admissible chiffrée pour la gomme guar (E 412) : les données de toxicité ont été jugées adéquates et aucune préoccupation de sécurité n'a été retenue pour la population générale aux usages déclarés (EFSA, 24 février 2017). C'est une conclusion positive, et non une absence de conclusion. Une réserve subsiste pour les nourrissons et les jeunes enfants consommant certains aliments destinés à des fins médicales spéciales, qui a fait l'objet d'avis distincts."},

"e415":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas besoin de dose journalière admissible chiffrée pour la gomme xanthane : les estimations d'exposition ont été affinées, les données de toxicité jugées adéquates, et aucune préoccupation de sécurité n'a été retenue pour la population générale (EFSA, 14 juillet 2017). C'est une conclusion positive, et non une absence de conclusion."},

"e414":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas besoin de dose journalière admissible chiffrée pour la gomme arabique (E 414) : les données de toxicité ont été jugées adéquates et aucune préoccupation de sécurité n'a été retenue pour la population générale aux usages déclarés (EFSA, 6 avril 2017). C'est une conclusion positive, et non une absence de conclusion."},
"e440":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas besoin de dose journalière admissible chiffrée pour les pectines (E 440i et E 440ii) : les données de toxicité ont été jugées adéquates et aucune préoccupation de sécurité n'a été retenue pour la population générale aux usages déclarés (EFSA, 6 juillet 2017). C'est une conclusion positive, et non une absence de conclusion."},

"e339":{enj:["Rein","Dose dépassée"],txt:"Première dose journalière admissible de groupe pour les phosphates, fixée à 40 mg par kilo de poids corporel exprimés en phosphore, soit environ 2,8 g par jour pour un adulte de 70 kg. L'exposition alimentaire totale peut la dépasser chez les nourrissons, les tout-petits et les enfants dès une consommation moyenne, ainsi que chez les adolescents dont le régime est riche en phosphates ; les additifs y contribuent pour 6 à 30 % de l'apport total en phosphore. Cette dose ne s'applique pas aux personnes atteintes d'insuffisance rénale modérée à sévère, sur la base de l'effet connu d'un apport élevé en phosphate sur le rein (EFSA, 12 juin 2019)."},

"e331":{enj:["Non tranché"],txt:ENJ_RIEN},

"e202":{enj:["Dose non dépassée"],txt:"Dose journalière admissible de groupe de 11 mg par kilo de poids corporel. L'EFSA avait d'abord retenu une dose provisoire de 3 mg en 2015, dépassée par tous les groupes ; de nouvelles données de toxicité de la reproduction l'ont conduite à la relever à 11 mg et à conclure que les usages autorisés ne la font pas dépasser. Les estimations les plus hautes, chez les enfants de 3 à 9 ans, sont de 1,7 mg au moyen et 3,7 mg au 95e percentile (EFSA, 30 juin 2015 et 1er mars 2019). La Commission en a tiré les conséquences réglementaires en 2020. C'est une dose relevée, c'est-à-dire une conclusion moins inquiétante qu'en 2015, et non l'inverse."},

"e220":{enj:["Allergie ou intolérance","Système nerveux","Non tranché"],txt:"Déclaration obligatoire comme allergène au-delà de 10 mg/kg pour les solides ou 10 mg/l pour les liquides, exprimés en SO2 total (règlement (UE) n° 1169/2011, annexe II). En dessous de ce seuil, l'additif figure dans la liste des ingrédients mais n'est pas mis en exergue. L'EFSA avait fixé en 2016 une dose journalière admissible provisoire de 0,7 mg par kilo de poids corporel, exprimée en SO2, et estimait l'exposition supérieure à cette dose dans tous les groupes. En 2022, elle a retiré cette dose provisoire : les données de toxicité ne permettent pas d'en fixer une. Elle compare désormais l'exposition à une dose associée à un effet chez le rat, l'allongement d'un signal nerveux visuel (38 mg par kilo), et considère que l'exposition devrait rester au moins 80 fois plus basse (marge d'exposition d'au moins 80). Chez les forts consommateurs (95e percentile), cette marge tombe sous 80 dans tous les groupes d'âge sauf les adolescents, ce qui, pour l'EFSA, soulève une préoccupation de sécurité. Des effets sur le système nerveux central sont rapportés de façon concordante dans les études chez l'animal, et des lacunes subsistent sur l'hypersensibilité des consommateurs sensibles (EFSA, 14 avril 2016 et 24 novembre 2022)."},

"e316":{enj:["Dose non dépassée"],txt:"Dose journalière admissible de 6 mg par kilo de poids corporel. L'EFSA n'a relevé de dépassement ni à la consommation moyenne ni chez les forts consommateurs (EFSA, 20 janvier 2016)."},

"e260":{enj:["Non tranché"],txt:ENJ_RIEN},

"e282":{enj:["Non tranché"],txt:"L'EFSA a conclu que les données toxicologiques disponibles ne permettaient pas de fixer une dose journalière admissible chiffrée : le seul effet nocif observé était une irritation locale réversible de l'œsophage chez le chien à 1 % du régime, sans préoccupation de génotoxicité ni de cancérogénicité. Cette concentration irritante étant trois fois supérieure aux teneurs maximales autorisées dans l'alimentation, l'EFSA conclut à l'absence de préoccupation de sécurité aux usages autorisés (EFSA Journal 2014;12(7):3779)."},

"e300":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas de préoccupation de sécurité ni besoin de dose journalière admissible chiffrée pour l'acide ascorbique (E 300) et ses sels (E 301, E 302) aux usages déclarés, les données de toxicité étant jugées adéquates sans génotoxicité ni cancérogénicité (EFSA, 6 mai 2015, EFSA Journal 2015;13(5):4087). C'est une conclusion positive, et non une absence de conclusion."},

"e307":{enj:["Non tranché"],txt:ENJ_RIEN},

"e330":{enj:["Non tranché"],txt:ENJ_RIEN+" Aucune autorité ne relie par ailleurs un additif nommé à l'hypertension : les sources institutionnelles sur ce point portent sur le sel, pas sur les additifs."},

"e621":{enj:["Dose dépassée"],txt:"L'EFSA a fixé en 2017 une dose journalière admissible de groupe de 30 mg par kilo de poids corporel et par jour, exprimée en acide glutamique. En ne comptant que l'additif, les plus forts consommateurs (95e percentile) la dépassent dans tous les groupes d'âge, la consommation moyenne restant en dessous ; ces mêmes forts consommateurs dépassent aussi la dose que l'EFSA associe chez l'humain à l'ensemble de symptômes attribué au glutamate (plus de 42,9 mg par kilo). En comptant aussi le glutamate naturellement présent dans les aliments, la dose admissible est dépassée par tous les groupes, en moyenne comme chez les forts consommateurs, sauf les personnes âgées en moyenne ; chez les forts consommateurs parmi les nourrissons, les tout-petits et les enfants, l'exposition dépasse alors aussi les doses associées aux maux de tête (85,8 mg par kilo), à une hausse de la tension (150 mg) et à une hausse de l'insuline (plus de 143 mg). Il s'agit de doses associées à des effets chez l'humain, et non de doses sans effet : le constat est plus fort qu'un dépassement de la dose admissible, qui intègre un facteur de sécurité de 100 (EFSA, 12 juillet 2017)."},

"e150a":{het:true,enj:["Dose dépassée","Dose non dépassée"],txt:"Les quatre caramels colorants n'ont pas le même statut. Pour le caramel ammoniacal E150c, dose journalière admissible de 100 mg par kilo de poids corporel, dépassée par les adultes et les tout-petits les plus fortement consommateurs, au 95e percentile. Pour E150a, E150b et E150d, dose de 300 mg et aucun dépassement relevé (EFSA, 8 mars 2011 et 3 décembre 2012)."},

"e100":{het:true,enj:["Dose non dépassée","Dose dépassée","Non tranché"],txt:"Le dioxyde de titane E171 et les six colorants à mention obligatoire ont chacun leur fiche. Pour quatre autres colorants, l'EFSA a relevé un dépassement de la dose admissible : le brun HT E155 chez les enfants et les tout-petits dès la consommation moyenne, et chez les adultes, adolescents, enfants et tout-petits au 95e percentile (28 mai 2014) ; le bleu patenté V E131, le bleu brillant FCF E133 et le vert S E142 chez les enfants et les tout-petits les plus fortement consommateurs seulement (1er mars 2013 et 22 novembre 2010). À l'inverse, aucun dépassement n'a été relevé pour l'indigotine E132, le noir brillant BN E151 et le carbonate de calcium E170. Les oxydes et hydroxydes de fer E172 sont le seul additif de la base dont la sécurité est signalée comme non évaluée : rien n'y est tranché. Pour les autres colorants de ce groupe, aucune conclusion d'autorité n'est retenue dans la base de l'application."},

"e171":{enj:["Retiré du marché"],dec:"Autorisation retirée dans l'Union (règlement (UE) 2022/63, en vigueur depuis le 7 août 2022)",txt:"L'EFSA a conclu que le dioxyde de titane ne pouvait plus être considéré comme sûr en tant qu'additif alimentaire (6 mai 2021). Une préoccupation de génotoxicité n'a pas pu être écartée, et aucune dose journalière admissible n'a pu être fixée (EFSA Journal 2021;19(5):6585). La Commission en a retiré l'autorisation par le règlement (UE) 2022/63 du 14 janvier 2022 : depuis le 7 août 2022, aucun aliment contenant de l'E171 ne peut être mis sur le marché de l'Union ; ceux qui l'étaient déjà pouvaient y rester jusqu'à leur date de durabilité. Si Open Food Facts en signale dans un produit, la fiche du produit peut être ancienne, ou le produit venir d'un pays hors de l'Union."},

"e102":{het:true,enj:["Attention et activité chez l'enfant","Allergie ou intolérance","Dose non dépassée"],dec:"Mention obligatoire sur l'emballage (règlement (CE) n° 1333/2008, annexe V, depuis le 20 juillet 2010)",txt:"Six colorants — jaune orangé S E110, jaune de quinoléine E104, carmoisine E122, rouge allura E129, tartrazine E102 et ponceau 4R E124 — portent une mention obligatoire sur l'étiquette : « peut avoir des effets indésirables sur l'activité et l'attention chez les enfants » (règlement (CE) n° 1333/2008, annexe V). C'est une décision de précaution du législateur, et non la traduction d'une conclusion forte : l'EFSA, en examinant l'étude de Southampton, avait conclu à des indications limitées d'un effet faible, non cohérent entre les deux tranches d'âge et les deux mélanges testés, et insuffisant pour modifier les doses admissibles (EFSA, 2008). Le mélange testé contenait aussi un conservateur, le benzoate de sodium, si bien que l'effet n'est attribuable à aucun colorant pris isolément. Les doses admissibles de E104, E110 et E124 ont par ailleurs été abaissées en 2009 et inscrites en droit par le règlement (UE) n° 232/2012. La tartrazine E102 entraîne des réactions d'intolérance, dont des irritations cutanées, chez une petite partie de la population (EFSA, 12 novembre 2009). Pour la carmoisine E122, la dose admissible est de 4 mg par kilo de poids corporel : en 2009, l'EFSA envisageait un dépassement possible chez certains enfants au 95e percentile (EFSA Journal 2009;7(11):1332), puis son évaluation affinée de mars 2015 a conclu qu'aux niveaux d'usage déclarés et mesurés, la dose n'était dépassée pour aucun groupe de population (EFSA Journal 2015;13(3):4072). Aucun dépassement n'a par ailleurs été relevé pour le rouge allura E129."},

"e1404":{enj:["DJA jugée inutile"],txt:"L'EFSA a évalué douze amidons modifiés (E 1404 à E 1452) et conclu qu'il n'y a pas de préoccupation de sécurité aux usages et doses déclarés pour la population générale, ni besoin de dose journalière admissible chiffrée : ces amidons sont hydrolysés dans l'intestin et fermentés par le microbiote comme l'amidon ordinaire (EFSA, 5 octobre 2017, EFSA Journal 2017;15(10):e04911). C'est une conclusion positive, et non une absence de conclusion."},

"e296":{het:true,enj:["Rein","Dose dépassée"],txt:"L'acide phosphorique E338 relève de la dose journalière admissible de groupe des phosphates, 40 mg par kilo de poids corporel en phosphore, qui peut être dépassée chez les nourrissons, les tout-petits et les enfants dès une consommation moyenne et qui ne s'applique pas aux personnes atteintes d'insuffisance rénale modérée à sévère (EFSA, 12 juin 2019). Pour l'acide malique E296, l'extrait de romarin E392 et la cire de carnauba E903, aucune conclusion d'autorité n'est retenue dans la base de l'application."},

"e322":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas de préoccupation de sécurité ni besoin de dose journalière admissible chiffrée pour les lécithines (E322) dans la population générale aux usages déclarés (EFSA, 7 avril 2017, EFSA Journal 2017;15(4):4742). Des avis distincts portent sur les préparations pour nourrissons. Lorsqu'elle vient du soja, la lécithine reste un allergène majeur à mentionner (règlement (UE) n° 1169/2011)."},

"e420":{het:true,enj:["Intestin","Dose dépassée"],txt:"Tout aliment contenant plus de 10 % de polyols ajoutés doit obligatoirement porter la mention : « une consommation excessive peut avoir des effets laxatifs » (règlement (CE) n° 1333/2008, annexe III). Pour l'érythritol (E968), l'EFSA a fixé le 20 décembre 2023 une dose journalière admissible de 0,5 g par kilo de poids corporel par jour pour prévenir l'effet laxatif, dépassée chez les forts consommateurs, tout en indiquant qu'un lien causal avec les événements cardiovasculaires n'est pas établi à ce stade (EFSA, 20 décembre 2023)."},

"e960":{enj:["Dose dépassée","Diabète et cœur"],txt:"L'EFSA maintient la dose journalière admissible de 4 mg par kilo de poids corporel par jour, exprimée en équivalents stéviol, fixée en 2010, et a refusé en 2024 de la relever faute de justification suffisante. Dans son estimation la plus récente, qui suppose les teneurs maximales autorisées, l'exposition des tout-petits forts consommateurs (95e percentile) atteint 4,8 mg par kilo et dépasse donc cette dose ; ce dépassement ne concerne qu'un pays, et l'EFSA juge l'estimation surestimée. La consommation moyenne reste en dessous dans tous les groupes (EFSA, novembre 2024, EFSA Journal 2024;22(11):e9045). Par ailleurs, l'OMS recommande de ne pas utiliser d'édulcorants non sucrés pour contrôler son poids (OMS, 15 mai 2023)."},

"e210":{enj:["Dose dépassée"],txt:"L'EFSA a établi une dose journalière admissible de groupe de 5 mg par kilo de poids corporel par jour pour l'acide benzoïque et les benzoates (E210 à E213), dépassée chez les tout-petits et les enfants fortement consommateurs de boissons aromatisées (EFSA, 31 mars 2016)."},

"e500":{enj:["Non tranché"],txt:ENJ_RIEN+" Le bicarbonate de sodium (E500ii) est également utilisé en cuisine domestique."},

"e551":{enj:["Non tranché"],txt:"L'EFSA n'a pas établi de toxicité aiguë aux usages autorisés, mais relève dans son avis de 2018 et sa réévaluation du 17 octobre 2024 une caractérisation insuffisante de la fraction nanométrique du dioxyde de silicium (E551) et l'impossibilité de conclure sur la sécurité pour les nourrissons de moins de 16 semaines (EFSA, 17 octobre 2024)."},

"e476":{enj:["Dose non dépassée"],txt:"Dans sa réévaluation complète, l'EFSA a relevé la dose journalière admissible du polyricinoléate de polyglycérol (E476) de 7,5 à 25 mg par kilo de poids corporel et conclu que l'exposition alimentaire estimée ne dépasse cette dose dans aucun groupe de population (EFSA, 24 mars 2017, EFSA Journal 2017;15(3):4743)."},

"e410":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas besoin de dose journalière admissible chiffrée pour la gomme de caroube (E410) : les données de toxicité ont été jugées adéquates et aucune préoccupation de sécurité n'a été retenue pour la population générale aux usages déclarés (EFSA, 20 janvier 2017, EFSA Journal 2017;15(1):4646). Des avis distincts portent sur l'usage chez les nourrissons de moins de 16 semaines."},

"e418":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas besoin de dose journalière admissible chiffrée pour la gomme gellane (E418) : les données disponibles ont été jugées suffisantes et aucune préoccupation de sécurité n'a été retenue pour la population générale aux usages déclarés (EFSA, 20 juin 2018, EFSA Journal 2018;16(6):5296)."},

"e422":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas besoin de dose journalière admissible chiffrée pour le glycérol (E422) et n'a identifié aucune préoccupation de sécurité aux usages et niveaux déclarés pour la population générale (EFSA, 15 mars 2017, EFSA Journal 2017;15(3):4720)."},

"e270":{enj:["Non tranché"],txt:ENJ_RIEN+" L'acide lactique et ses sels se forment naturellement lors de la fermentation (yaourt, levain) ; leur réévaluation post-2009 dans le programme européen n'est pas encore publiée dans la base retenue ici."},

"e508":{enj:["DJA jugée inutile"],txt:"L'EFSA a conclu qu'il n'y a pas besoin de dose journalière admissible chiffrée pour les chlorures de potassium (E508), de calcium (E509) et de magnésium (E511), sans préoccupation de sécurité aux usages déclarés dans la population générale (EFSA, 3 juillet 2019, EFSA Journal 2019;17(7):5751). L'apport élevé en potassium reste toutefois à surveiller médicalement en cas d'insuffisance rénale sévère."},

"e904":{enj:["Non tranché"],txt:"Dans sa réévaluation publiée le 1er août 2024, l'EFSA a retiré l'ancienne dose journalière admissible temporaire de la gomme-laque (E904) et n'a pas pu fixer de nouvelle dose admissible ni écarter les incertitudes faute de données toxicologiques et chimiques suffisantes sur sa composition, notamment selon la présence ou non de cires (EFSA, 1er août 2024, EFSA Journal 2024;22(8):e8897)."},

"e952":{enj:["Diabète et cœur","Non tranché"],txt:"L'OMS recommande de ne pas utiliser d'édulcorants non sucrés pour contrôler son poids : une revue systématique suggère chez l'adulte un risque accru de diabète de type 2, de maladies cardiovasculaires et de mortalité en cas d'usage prolongé, recommandation conditionnelle qui ne vise pas les personnes déjà diabétiques (OMS, 15 mai 2023). Au niveau européen, l'acide cyclamique et ses sels (E952) conservent la dose journalière admissible de 7 mg par kilo de poids corporel fixée par le Comité scientifique de l'alimentation humaine (SCF, 2000), dans l'attente de la publication de la réévaluation complète par l'EFSA."},

"e954":{enj:["Dose non dépassée","Diabète et cœur"],txt:"Dans sa réévaluation complète publiée le 15 novembre 2024, l'EFSA a relevé la dose journalière admissible des saccharines (E954) de 5 à 9 mg par kilo de poids corporel par jour et conclu que l'exposition estimée reste en dessous de cette dose dans tous les groupes de population (EFSA, 15 novembre 2024, EFSA Journal 2024;22(11):e9044). Par ailleurs, l'OMS recommande de ne pas utiliser d'édulcorants non sucrés pour contrôler son poids (OMS, 15 mai 2023)."},

"e961":{enj:["Dose non dépassée","Diabète et cœur"],txt:"Dans sa réévaluation publiée le 4 juillet 2025, l'EFSA a relevé la dose journalière admissible du néotame de 2 à 10 mg par kilo de poids corporel par jour, et conclu que l'exposition estimée ne la dépasse dans aucun groupe de population, quel que soit le scénario, ni aucune préoccupation de sécurité aux usages autorisés (EFSA, 4 juillet 2025, EFSA Journal 2025;23(7):e9480). Par ailleurs, l'OMS recommande de ne pas utiliser d'édulcorants non sucrés pour contrôler son poids (OMS, 15 mai 2023)."}
};

/* Second axe au niveau du code, pour les fiches qui regroupent des substances
   aux statuts différents. Sans entrée ici, un code d'une fiche marquée het
   n'affiche aucune étiquette : mieux vaut ne rien dire que dire faux. */
const ENJ_CODE={
"e102":["Attention et activité chez l'enfant","Allergie ou intolérance"],
"e104":["Attention et activité chez l'enfant"],
"e110":["Attention et activité chez l'enfant"],
"e122":["Attention et activité chez l'enfant","Dose non dépassée"],
"e124":["Attention et activité chez l'enfant"],
"e129":["Attention et activité chez l'enfant","Dose non dépassée"],
"e131":["Dose dépassée"],
"e133":["Dose dépassée"],
"e142":["Dose dépassée"],
"e155":["Dose dépassée"],
"e132":["Dose non dépassée"],
"e151":["Dose non dépassée"],
"e170":["Dose non dépassée"],
"e171":["Retiré du marché"],
"e172":["Non tranché"],
"e100":["Non renseigné"],
"e101":["Non renseigné"],
"e120":["Non renseigné"],
"e141":["Non renseigné"],
"e153":["Non renseigné"],
"e160a":["Non renseigné"],
"e160c":["Non renseigné"],
"e161b":["Non renseigné"],
"e162":["Non renseigné"],
"e163":["Non renseigné"],
"e150":["Non tranché"],
"e150a":["Dose non dépassée"],
"e150b":["Dose non dépassée"],
"e150c":["Dose dépassée"],
"e150d":["Dose non dépassée"],
"e338":["Rein","Dose dépassée"],
"e296":["Non tranché"],
"e392":["Non tranché"],
"e903":["Non tranché"],
"e420":["Intestin"],
"e421":["Intestin"],
"e953":["Intestin"],
"e965":["Intestin"],
"e966":["Intestin"],
"e967":["Intestin"],
"e968":["Intestin","Dose dépassée"]};

/* Pourquoi aucune note de gravité n'est affichée. */
const ENJ_POURQUOI="Les deux lectures ne se combinent jamais. Le niveau de preuve dit à quel point une chose est établie ; l'enjeu dit ce qui est en cause. Les additionner produirait une note, et aucune autorité publique n'en publie : ni l'EFSA, ni la Commission européenne, ni l'ANSES ne classent les additifs du moins grave au plus grave. L'EFSA publie des avis additif par additif, avec une dose, une marge d'exposition ou une absence de conclusion, et le seul classement du règlement (UE) n° 257/2010 est un ordre de passage pour la réévaluation, pas une gravité. La FDA publie bien un score de priorisation, mais précise elle-même qu'il n'évalue pas si une substance présente un risque pour la santé publique. Toute note de gravité serait donc la nôtre, car la pondération entre un cancer possible et un inconfort digestif n'est publiée par personne. Nous préférons nommer qui dit quoi, et vous laisser graduer.";
