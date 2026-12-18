/* Ethiket — volet entreprises.
   N'entrent ici que les rattachements marque → groupe vérifiés sur source
   institutionnelle : communiqué de transaction, rapport annuel, ou décision
   d'autorité publique. Tout rattachement incertain est absent, et non affiché
   avec une réserve : mieux vaut ne rien dire que dire faux sur une entreprise
   réelle. Voir CHARTE.md, section 4.
   Un rattachement non revérifié depuis plus d'un an s'affiche comme tel. */


/* v = date de vérification du rattachement. s = source institutionnelle. */
const MARQUES=[
{g:"Danone",v:"16.12.2026",s:"Danone Belgique, page « Nos marques »",
 u:"https://www.danone.com/be/fr/marques.html",
 m:["danone","danone france","danone belgique","danone belgie","actimel","activia","alpro","danette","danonino","danio","dan'up","danup","hipro","oikos","vitalinea","evian","volvic","badoit","nutricia","olvarit"]},
{g:"Bel",v:"16.12.2026",s:"Groupe Bel, « Nos marques »",
 u:"https://www.groupe-bel.com/fr/nos-marques/",
 m:["fromageries bel","groupe bel","babybel","boursin","kiri","la vache qui rit","vache qui rit","pom'potes","pom potes","gogo squeez"]},
{g:"Lactalis",v:"16.12.2026",s:"Lactalis, rapport annuel 2024",
 u:"https://www.lactalis.com/wp-content/uploads/2025/04/LACTALIS-RA-2024_FR.pdf",
 m:["lactalis","president","président","président france","galbani","parmalat","leerdammer","lactel","siggi's","stonyfield","dukat","ambrosi","delical","apurna"]},
{g:"Mondelez",v:"16.12.2026",s:"Mondelez, page Belgique-Luxembourg-Pays-Bas",
 u:"https://www.mondelezinternational.com/Belgium-Luxembourg-Netherlands/",
 m:["mondelez","mondelez france","cote d'or","côte d'or","côte d'or belgie","milka","melo cakes","prince","tuc","liga","pim's","pims","bastogne"]},
{g:"Perfetti Van Melle",v:"16.12.2026",s:"Mondelez, communiqué de cession du 2 octobre 2023",
 u:"https://ir.mondelezinternational.com/news-releases/news-release-details/mondelez-international-completes-sale-developed-market-gum",
 m:["stimorol","trident","dentyne","hollywood","chiclets","cachou lajaunie","la vosgienne"],
 n:"Cédées par Mondelez le 2 octobre 2023. Une source antérieure les attribuerait encore à Mondelez."},
{g:"Nestlé",v:"16.12.2026",s:"Nestlé, « Which products and brands do you own »",
 u:"https://www.nestle.com/ask-nestle/our-company/answers/which-products-and-brands-do-you-own",
 m:["nestlé","nestle","nestlé france","nestle france","nestlé waters","nestle waters","kitkat","kit kat","nescafe","nescafé","nesquik","maggi","nespresso","milo","aero","smarties","thomy","perrier","s.pellegrino","san pellegrino","acqua panna","garden gourmet","haagen-dazs","häagen-dazs","purina","felix","friskies","vittel","contrex"]},
{g:"The Magnum Ice Cream Company",v:"16.12.2026",s:"Unilever, page du démerger",
 u:"https://www.unilever.com/investors/the-magnum-ice-cream-company-demerger/",
 m:["magnum","ben & jerry's","ben and jerry's","wall's","cornetto"],
 n:"Séparées d'Unilever le 6 décembre 2025. Ce ne sont plus des marques Unilever."},
{g:"Bonduelle",v:"16.12.2026",s:"Bonduelle, « Activities & brands »",
 u:"https://bonduelle.com/en/activities-brands/",
 m:["bonduelle","bonduelle europe","bonduelle france","cassegrain","globus"]},
{g:"Lotus Bakeries",v:"16.12.2026",s:"Lotus Bakeries, résultats annuels 2025",
 u:"https://live.euronext.com/sites/default/files/company_press_releases/attachments/2026/02/06/Connect_pb2025jaarresultatenlotusbakeriesnl.pdf",
 m:["lotus","biscoff","dinosaurus","nakd","trek","bear","kiddylicious","peter's yard","peijnenburg","annas"]},
{g:"Ferrero",v:"16.12.2026",s:"Ferrero, communiqué d'acquisition du 5 décembre 2016",
 u:"https://www.ferrero.com/it/it/comunicati-stampa/acquisition-belgian-biscuit-manufacturer-delacre",
 m:["delacre","delichoc","délichoc"]},
{g:"Mars",v:"16.12.2026",s:"Kellanova, formulaire 8-K déposé auprès de la SEC",
 u:"https://www.sec.gov/Archives/edgar/data/55067/000119312525315130/d90636dex991.htm",
 m:["pringles","kellogg's","kelloggs","special k","nutri-grain","pop-tarts","cheez-it","rxbar","snickers","m&m's","m&ms","twix","dove","skittles","extra","kind","nature's bakery"],
 n:"Mars a absorbé Kellanova le 11 décembre 2025. Les céréales Kellogg's vendues en Europe relèvent donc de Mars, et non de Ferrero, qui n'a racheté que la branche nord-américaine."},
{g:"PepsiCo",v:"16.12.2026",s:"PepsiCo, rapport annuel 2024",
 u:"https://www.sec.gov/Archives/edgar/data/77476/000130817925000292/pep4354281-ars.pdf",
 m:["lay's","lays","doritos","cheetos","ruffles","walkers","quaker","pepsi","7up","mirinda","sodastream","sabra","obela"]},
{g:"AB InBev",v:"16.12.2026",s:"AB InBev Belgique, document ESG 2024",
 u:"https://ab-inbev.be/sites/default/files/2024-04/2024_esg_belgium_franch.pdf",
 m:["jupiler","stella artois","leffe","hoegaarden","corona cero"]},
{g:"Colruyt Group",v:"16.12.2026",s:"Colruyt Group, rapport d'activités 2025-2026",
 u:"https://www.colruytgroup.com/content/dam/colruytgroup/investeren/overzicht-jaarverslag/2025-2026/pdf/JV26_FR_ACTIVITEITEN_light.pdf",
 m:["boni selection","boni","everyday","culino","belle france"],
 n:"Marque de distributeur. Le groupe est l'enseigne ; le fabricant réel change par appel d'offres et n'est pas public."},
{g:"Keurig Dr Pepper",v:"16.12.2026",s:"Keurig Dr Pepper, communiqué du 1er avril 2026",
 u:"https://investors.keurigdrpepper.com/2026-04-01-Keurig-Dr-Pepper-Acquires-JDE-Peets-and-Announces-Rafael-Oliveira-as-CEO-of-Future-Global-Coffee-Co",
 m:["l'or","jacobs","peet's"],
 n:"Rachat de JDE Peet's. Douwe Egberts, Senseo et Jacqmotte ne sont pas nommés dans le communiqué : leur rattachement n'est pas vérifié et ils sont volontairement absents d'Ethiket."},
{g:"Unilever",v:"17.12.2026",s:"Unilever, rapport annuel et comptes 2025",
 u:"https://www.unilever.com/investors/annual-report-and-accounts/",
 m:["knorr","hellmann's","hellmanns","amora","maille"],
 n:"Magnum, Ben & Jerry's, Wall's et Cornetto ont été séparés d'Unilever le 6 décembre 2025 (The Magnum Ice Cream Company)."},
{g:"The Coca-Cola Company",v:"17.12.2026",s:"The Coca-Cola Company, formulaire 10-K 2025 déposé à la SEC le 20 février 2026",
 u:"https://www.sec.gov/Archives/edgar/data/21344/000162828026010047/ko-20251231.htm",
 m:["coca-cola","coca cola","coca-cola france","coca cola france","coca-cola zero","coca-cola zero sugars","diet coke","coca-cola light","fanta","sprite","fuze tea","minute maid"]},
{g:"Ahold Delhaize",v:"17.12.2026",s:"Ahold Delhaize, rapport annuel 2025 publié le 25 février 2026",
 u:"https://www.aholddelhaize.com/investors/annual-reports/",
 m:["delhaize","delhaize le lion","delhaize belgie","albert heijn","albert heijn b.v."],
 n:"Marque de distributeur. Le groupe est l'enseigne ; le fabricant réel change par appel d'offres et n'est pas public."},
{g:"The Kraft Heinz Company",v:"17.12.2026",s:"The Kraft Heinz Company, formulaire 10-K 2025 déposé à la SEC",
 u:"https://www.sec.gov/Archives/edgar/data/1637459/000163745926000009/khc-20251227.htm",
 m:["heinz","kraft","philadelphia","oscar mayer","velveeta"]},
{g:"Lindt & Sprüngli",v:"17.12.2026",s:"Chocoladefabriken Lindt & Sprüngli AG, rapport annuel intégré 2024",
 u:"https://www.lindt-spruengli.com/media/foikcbl4/annual-report-2024_.pdf",
 m:["lindt","lindor","ghirardelli","russell stover","caffarel"]},
{g:"Carrefour",v:"17.12.2026",s:"Carrefour, rapport annuel et publications financières",
 u:"https://www.carrefour.com/fr/finance/publications-financieres",
 m:["carrefour","carrefour bio","carrefour classic","carrefour extra","simpl","carrefour market"],
 n:"Marque de distributeur. Le groupe est l'enseigne ; le fabricant réel change par appel d'offres et n'est pas public."},
{g:"Barilla",v:"17.12.2026",s:"Barilla Group, rapport annuel et de durabilité 2025",
 u:"https://www.barillagroup.com/en/press-room/reports/",
 m:["barilla","mulino bianco","harrys","wasa","pavesi","voiello"]}
];

/* Les cinq domaines de la charte. Le cinquième, les atteintes aux
   consommateurs constatées par une autorité, a été ajouté le 16 décembre 2026 :
   une entrave au commerce qui fait payer plus cher est un préjudice réel,
   constaté par une autorité publique, et il n'y avait pas de raison de
   l'écarter alors que la charte retient des manquements bien moins établis. */
const DOM={env:"Environnement",trav:"Main-d'œuvre",terr:"Territoire occupé",
           conso:"Consommateurs",autre:"Autre domaine"};

/* st : le stade procédural exact. Jamais « condamné » hors condamnation. */
const ST={
cond1:"Condamnation de première instance",
transac:"Transaction, sans reconnaissance de culpabilité",
examen:"Mise en examen, instruction en cours",
renvoi:"Renvoyé pour nouveau procès, aucune condamnation",
mesure:"Mesure d'autorité administrative",
condef:"Décision d'autorité, faits reconnus par l'entreprise",
condec:"Décision d'autorité",
rejet:"Action rejetée"};

const DOSSIERS={
"AB InBev":[
 {dom:"conso",st:"condef",t:"Entrave à l'importation de Jupiler moins cher depuis les Pays-Bas",
  d:"13 mai 2019",v:"16.12.2026",
  q:"La Commission européenne a sanctionné un abus de position dominante au sens de l'article 102 du traité, commis du 9 février 2009 au 31 octobre 2016, par quatre pratiques : modifier l'emballage du Jupiler vendu aux Pays-Bas, notamment en retirant les mentions obligatoires en français, pour le rendre plus difficile à écouler en Belgique ; limiter les volumes livrés à un grossiste néerlandais ; refuser de fournir des produits clés à un détaillant belge s'il n'y renonçait pas ; et subordonner des promotions accordées à un détaillant néerlandais à ce qu'il ne les propose pas en Belgique. Amende de 200 409 000 €, après une réduction de 15 % pour coopération.",
  rep:"L'entreprise a expressément reconnu les faits et l'infraction et proposé un remède d'étiquetage pendant cinq ans (source Commission européenne).",
  r:"L'entreprise a expressément reconnu les faits et l'infraction, et proposé elle-même un remède : faire figurer pendant cinq ans les informations alimentaires obligatoires en français et en néerlandais sur tous ses emballages en Belgique, en France et aux Pays-Bas. C'est une décision administrative de la Commission, non un jugement pénal.",
  s:"Commission européenne, communiqué IP/19/2488, affaire AT.40134",
  u:"https://ec.europa.eu/commission/presscorner/api/files/document/print/en/ip_19_2488/IP_19_2488_EN.pdf"}],
"Mondelez":[
 {dom:"conso",st:"condec",t:"Entrave au commerce transfrontalier de chocolat, biscuits et café",
  d:"23 mai 2024",v:"17.12.2026",
  q:"La Commission européenne a sanctionné des pratiques empêchant les détaillants de s'approvisionner dans les États membres où les prix sont plus bas, ce qui permettait à l'entreprise de maintenir des prix élevés. Décision C(2024) 3313 final, rendue au titre des articles 101 et 102 du traité. Amende de 337,5 millions d'euros. Selon la Commission, le préjudice a porté sur les consommateurs, qui ont payé le chocolat, les biscuits et le café plus cher qu'ils n'auraient dû.",
  rep:"L'entreprise a coopéré à la procédure (réduction d'amende de 15 % avec reconnaissance de responsabilité) et indiqué publiquement que les faits concernaient des « incidents historiques et isolés », pour la plupart cessés ou corrigés avant l'ouverture de l'enquête.",
  r:"Décision administrative de la Commission, non un jugement pénal. Nous n'avons pas vérifié si un recours a été formé devant le Tribunal de l'Union européenne.",
  s:"Commission européenne, communiqué IP/24/2727, affaire AT.40632",
  u:"https://ec.europa.eu/commission/presscorner/detail/en/ip_24_2727"}],
"Danone":[
 {dom:"env",st:"cond1",t:"Allégations environnementales trompeuses sur l'eau Volvic",
  d:"23 juin 2026",v:"17.12.2026",
  q:"Le tribunal judiciaire de Paris juge trompeuses les mentions « neutre en carbone » et « certifié neutre en carbone », et inexactes les mentions « 100 % recyclé », « 100 % recyclable » et « toujours recyclable », retenant qu'elles ont altéré le comportement du consommateur. Condamnation de la Société des Eaux de Volvic à 75 000 € au titre de l'intérêt collectif des consommateurs, et à la publication d'un encart sur son site pendant six mois. Les demandes d'interdiction future sont rejetées, le tribunal relevant que les formules litigieuses avaient cessé d'être employées.",
  rep:"Danone a contesté le raisonnement du tribunal, affirmant que les campagnes menées entre 2021 et 2024 respectaient les textes et usages alors en vigueur, et Volvic a annoncé faire appel du jugement.",
  r:"Jugement rendu en premier ressort, susceptible d'appel : ne pas lire ce dossier comme définitif tant que la procédure d'appel est en cours.",
  s:"Tribunal judiciaire de Paris, jugement intégral",
  u:"https://www.gossement-avocats.com/wp-content/uploads/2026/06/TJ-paris-volvic-23-juin-2026.pdf"}],
"Nestlé":[
 {dom:"env",st:"transac",t:"Forages sans autorisation et traitements non autorisés sur des eaux minérales",
  d:"septembre 2024",v:"17.12.2026",
  q:"Convention judiciaire d'intérêt public signée avec le parquet d'Épinal, portant sur des forages exploités sans autorisation et sur l'emploi de traitements non autorisés, ultraviolets et filtres à charbon actif, sur des eaux vendues comme minérales naturelles. Deux millions d'euros d'amende, 516 800 € d'indemnisation, et un programme de restauration de cours d'eau sous contrôle de l'Office français de la biodiversité. Exécution constatée et action publique éteinte en octobre 2026.",
  rep:"Dans son communiqué, Nestlé Waters indique que l'usage passé de traitements non conformes a pris fin, que la qualité de ses eaux reste propre à la consommation et que le plan de restauration écologique se poursuit.",
  r:"Une convention judiciaire d'intérêt public n'emporte pas reconnaissance pénale de culpabilité et n'est pas une condamnation.",
  s:"Nestlé Waters, communiqué sur la CJIP avec le parquet d'Épinal",
  u:"https://www.nestle.fr/media/pressreleases/nestle-waters-parquet-epinal"},
 {dom:"env",st:"renvoi",t:"Décharges près des sites d'embouteillage de Vittel et Contrexéville",
  d:"17 septembre 2026",v:"17.12.2026",
  q:"Procès devant le tribunal correctionnel de Nancy en mars 2026 pour l'exploitation de décharges contenant, selon l'accusation, plus de 473 000 m³ de déchets. Le parquet a requis 750 000 € d'amende, maximum encouru, et la remise en état des sites. Le tribunal avait annulé les expertises sur les microplastiques ; la cour d'appel de Nancy a infirmé cette annulation le 17 septembre 2026 et renvoyé l'affaire au fond.",
  rep:"Nestlé Waters a contesté l'infirmation du jugement et indiqué former un pourvoi en cassation (rapporté par Ouest-France le 17 septembre 2026).",
  r:"Aucune condamnation à ce jour. Un nouveau procès doit se tenir devant un tribunal recomposé, à une date non fixée. Écrire que Nestlé est condamné pour ces décharges serait faux. Le texte intégral de l'arrêt n'étant pas publié en ligne, la source liée est un compte rendu de presse.",
  s:"Ouest-France, 17 septembre 2026",
  u:"https://www.ouest-france.fr/environnement/pollution/nestle-devra-etre-rejuge-pour-ses-decharges-sauvages-pres-de-ses-usines-deau-en-bouteille-tranche-la-justice-francaise-457db33a-b295-11f1-bc32-13ddcee9efa7"},
 {dom:"trav",st:"rejet",t:"Action pour travail forcé d'enfants dans la filière cacao",
  d:"17 juin 2021",v:"17.12.2026",
  q:"Six ressortissants maliens, affirmant avoir été emmenés enfants et contraints de travailler sur des plantations de cacao en Côte d'Ivoire, reprochaient à la branche américaine de Nestlé et à Cargill d'avoir aidé et encouragé cet esclavage. La Cour suprême des États-Unis a rejeté l'action par huit voix contre une.",
  rep:"Dans le cadre de la procédure, Nestlé USA a contesté l'application extraterritoriale de l'Alien Tort Statute et la recevabilité de l'action devant les juridictions américaines (voir l'arrêt).",
  r:"Le rejet porte sur la compétence : les faits s'étant produits en Côte d'Ivoire, la Cour a jugé que la loi invoquée ne permettait pas l'action. Elle ne s'est pas prononcée sur la véracité des allégations. Ce n'est donc ni une absolution ni une condamnation.",
  s:"Cour suprême des États-Unis, arrêt Nestlé USA, Inc. v. Doe, 593 U.S. 628 (texte intégral)",
  u:"https://www.supremecourt.gov/opinions/20pdf/19-416_i4dj.pdf"}],
"Lactalis":[
 {dom:"autre",st:"examen",t:"Lait infantile contaminé aux salmonelles",
  d:"16 février 2023",v:"17.12.2026",
  q:"Le groupe Lactalis et la société Celia Laiterie de Craon ont été mis en examen par un juge du pôle santé publique du tribunal judiciaire de Paris pour tromperie aggravée, blessures involontaires et inexécution de mesures de retrait et de rappel, dans l'affaire du lait infantile contaminé de fin 2017. Les deux sociétés ont été placées sous contrôle judiciaire avec un cautionnement de 300 000 € chacune. Santé publique France a recensé 36 nourrissons atteints.",
  rep:"Dans une déclaration rapportée par la presse le 16 février 2023, Lactalis a indiqué « prendre acte de la mise en examen et vouloir participer activement et sereinement à l'instruction pour contribuer à l'établissement précis des faits ».",
  r:"Une mise en examen n'est pas une condamnation. Nos recherches n'ont trouvé ni ordonnance de renvoi, ni procès, ni jugement postérieurs : l'instruction peut être close, classée ou toujours ouverte, nous ne le savons pas. L'acte de mise en examen n'étant pas public en France, la source liée est une dépêche d'agence.",
  s:"France 24 et AFP, 16 février 2023",
  u:"https://www.france24.com/fr/info-en-continu/20230216-cinq-ans-apr%C3%A8s-le-scandale-du-lait-contamin%C3%A9-lactalis-mis-en-examen"}],
"Ferrero":[
 {dom:"autre",st:"mesure",t:"Salmonelle à l'usine d'Arlon : retrait de l'autorisation de production",
  d:"8 avril 2022",v:"17.12.2026",
  q:"L'Agence fédérale pour la sécurité de la chaîne alimentaire a ordonné le rappel de la totalité des produits Kinder fabriqués à Arlon et retiré l'autorisation de production du site, alors que des cas de salmonellose liés au site étaient identifiés en Belgique et en Europe. La reprise a été autorisée sous conditions en juin 2022. Un juge d'instruction a par ailleurs été saisi le 19 avril 2022 par le parquet du Luxembourg belge, notamment pour lésions corporelles involontaires et non-assistance à personne en danger ; six perquisitions ont eu lieu le 8 juin 2022.",
  rep:"Dans un communiqué officiel, Ferrero a reconnu des « défaillances internes » et présenté ses excuses aux consommateurs et partenaires commerciaux avant d'engager les opérations de nettoyage et de réouverture conditionnelle.",
  r:"Mesure administrative, levée sous conditions deux mois plus tard. Sur le volet judiciaire, nous n'avons trouvé aucune information sur l'issue de l'instruction : elle peut être close, classée ou toujours ouverte.",
  s:"AFSCA, décision de retrait d'autorisation du site de production d'Arlon (8 avril 2022)",
  u:"https://favv-afsca.be/fr/publication/salmonelles-chez-ferrero-decision-de-lafsca-de-retrait-dautorisation-du-site-de-production-darlon"}]
};

/* Engagements vérifiés par un tiers indépendant. Les déclarations d'intention
   et les autoévaluations sont écartées. */
const VERTUEUX={
"Bonduelle":[{t:"Certification B Corp de l'ensemble du groupe",d:"12 janvier 2026",v:"17.12.2026",
 q:"Certification délivrée par B Lab, portant sur l'ensemble des activités mondiales et non sur une filiale ou un produit. Processus engagé en 2018.",
 r:"Le score obtenu n'est pas publié dans le communiqué, qui rappelle seulement le seuil de 80 points. B Lab est un organisme privé : la certification atteste d'une évaluation par un tiers, pas d'un contrôle public.",
 s:"Bonduelle, communiqué du 12 janvier 2026",
 u:"https://www.bonduelle.com/app/uploads/2026/01/Press-Release-FR-Bonduelle-B-Corp-100-final.pdf"}],
"Danone":[{t:"Certification B Corp au niveau du groupe",d:"25 novembre 2025",v:"17.12.2026",
 q:"Plus de 200 entités juridiques dans plus de 60 pays, société mère comprise. Évaluation portant sur la gouvernance, les conditions de travail, l'engagement communautaire et l'environnement. Parcours engagé en 2015.",
 r:"Aucun score publié, aucune durée de validité indiquée. B Lab est un organisme privé. Cette certification ne compense pas le dossier Volvic ci-dessus et ne s'en déduit pas : Ethiket n'établit aucun solde entre les deux.",
 s:"Danone, communiqué de certification",
 u:"https://www.danone.com/fr/newsroom/communiques-de-presse/b-corp-full-certification.html"}]
};

/* Territoires occupés : ce qui existe comme liste officielle, et ce qui
   n'existe pas. Le principe de la charte vaut pour tous les territoires
   occupés ; les outils disponibles, eux, ne sont pas symétriques, et il faut
   le dire plutôt que de laisser croire à une couverture inexistante. */
const TERR_NOTE="Aucun des groupes rattachés dans Ethiket ne figure sur la base de données du Haut-Commissariat des Nations unies aux droits de l'homme recensant les entreprises actives dans les colonies israéliennes en Cisjordanie. Dans sa mise à jour du 25 septembre 2026, elle compte 214 entreprises de 11 pays, mais aucune multinationale de l'agroalimentaire : ses entrées alimentaires sont des producteurs israéliens, essentiellement des vins, des dattes et des produits frais, que l'on ne trouve en Belgique que dans des rayons spécialisés.\n\nPour les autres territoires occupés, aucune liste officielle d'entreprises n'existe, ni pour le Sahara occidental, ni pour la Crimée, ni pour les régions ukrainiennes occupées. L'Organisation internationale du travail n'en publie pas non plus. La règle d'Ethiket vaut pour tous les territoires occupés quels qu'ils soient et par qui que ce soit, mais les outils, eux, ne sont pas symétriques : pour ces situations, c'est le contrôle de l'origine du produit, et non du propriétaire de la marque, qui s'applique — et Ethiket l'effectue pour les quatre.";
const TERR_SRC={t:"Haut-Commissariat des Nations unies aux droits de l'homme, mise à jour du 25 septembre 2026",
 u:"https://www.ohchr.org/en/business/bhr-database"};
