import { SCHEMA } from './schema.js';
import { hashPassword } from './auth.js';

/*
 * NextecStore — données de démonstration.
 * Spécialiste uniquement des marques Dell, HP et Lenovo (portables, PC de bureau,
 * stations de travail). Tous les montants sont exprimés en francs CFA (XOF) ;
 * le plus petit montant manipulé étant 1 FCFA, il est stocké en « centièmes »
 * comme partout ailleurs dans l’application (1 000 FCFA = 100000).
 */

const categories = [
  { slug: 'ordinateurs-portables', name: 'Ordinateurs portables', description: 'Ultraportables, convertibles et portables gaming Dell, HP et Lenovo.', image: 'accessoires', sort_order: 1 },
  { slug: 'portables-pro', name: 'Portables professionnels', description: 'ThinkPad, ProBook et Latitude : fiabilité et sécurité pour l’entreprise.', image: 'pc-de-bureau', sort_order: 2 },
  { slug: 'pc-de-bureau', name: 'PC de bureau & tout-en-un', description: 'Mini PC, tours et tout-en-un Optimax, EliteDesk et ThinkCentre.', image: 'pc-de-bureau', sort_order: 3 },
  { slug: 'stations-de-travail', name: 'Stations de travail', description: 'Precision, ZBook et ThinkPad P pour la CAO, la 3D et l’IA.', image: 'pc-gaming', sort_order: 4 }
];

const brands = [
  { slug: 'dell', name: 'Dell', tagline: 'XPS, Latitude, Precision : du portable élégant à la station de travail.' },
  { slug: 'hp', name: 'HP', tagline: 'Spectre, EliteBook, ZBook et OMEN : créativité, entreprise et jeu.' },
  { slug: 'lenovo', name: 'Lenovo', tagline: 'ThinkPad, ThinkBook, Legion et ThinkCentre : la référence pro.' }
];

const products = [
  /* ------------------------- Ordinateurs portables ------------------------- */
  {
    slug: 'hp-spectre-x360-14', name: 'HP Spectre x360 14', brand: 'hp', category: 'ordinateurs-portables',
    sku: 'HP-SPX360-14', price: 1199000, old_price: 1299000, stock: 6, rating: 4.8, reviews: 64, featured: 1, is_new: 1,
    short: 'Convertible 2-en-1 OLED tactile, stylet inclus, Core Ultra 7.',
    description: 'Le Spectre x360 14 se transforme en tablette grâce à sa charnière 360°. Écran OLED tactile 2,8K 120 Hz, stylet rechargeable rangé dans le châssis, châssis aluminium et audio Poly Studio : l’ultraportable le plus élégant de la gamme HP.',
    specs: { 'Processeur': 'Intel Core Ultra 7 155H', 'Mémoire': '16 Go LPDDR5X', 'Stockage': 'SSD 1 To', 'Écran': '14" OLED 2,8K tactile 120 Hz', 'Autonomie': 'Jusqu’à 13 h', 'Poids': '1,44 kg', 'Connectique': '2 × Thunderbolt 4, USB-A, HDMI 2.1' },
    highlights: ['Charnière 360° et stylet inclus', 'Écran OLED tactile 120 Hz', 'Caméra 9 Mpx avec suivi AI', 'Audio Poly Studio'],
    images: 3
  },
  {
    slug: 'dell-xps-13-9340', name: 'Dell XPS 13 (9340)', brand: 'dell', category: 'ordinateurs-portables',
    sku: 'DEL-XPS13-9340', price: 1049000, old_price: 1149000, stock: 8, rating: 4.6, reviews: 57, featured: 1, is_new: 1,
    short: 'Ultraportable aluminium, Core Ultra 7 et dalle 3K tactile.',
    description: 'Le XPS 13 de nouvelle génération mise sur un châssis aluminium usiné, un clavier bord à bord et une rangée de touches fonction capacitive. Sous le capot, un Core Ultra 7 épaulé par une NPU pour les outils d’IA.',
    specs: { 'Processeur': 'Intel Core Ultra 7 155H', 'Mémoire': '16 Go LPDDR5X', 'Stockage': 'SSD 512 Go', 'Écran': '13,4" 3K OLED tactile', 'Autonomie': 'Jusqu’à 14 h', 'Poids': '1,19 kg', 'Connectique': '2 × Thunderbolt 4, adaptateur USB-A fourni' },
    highlights: ['Châssis aluminium usiné', 'Écran 3K OLED tactile', 'Windows Hello et lecteur d’empreintes', 'Norme MIL-STD-810H'],
    images: 2
  },
  {
    slug: 'lenovo-ideapad-slim-5', name: 'Lenovo IdeaPad Slim 5 14"', brand: 'lenovo', category: 'ordinateurs-portables',
    sku: 'LEN-IPS5-14', price: 449000, old_price: 499000, stock: 24, rating: 4.2, reviews: 118,
    short: 'Le portable étudiant fiable : Ryzen 7, 16 Go, SSD 512 Go.',
    description: 'Le IdeaPad Slim 5 vise juste : un Ryzen 7 performant, 16 Go de mémoire, un SSD rapide et un écran OLED 2,8K 120 Hz. Léger, sobre et doté d’une bonne autonomie pour les cours et le télétravail.',
    specs: { 'Processeur': 'AMD Ryzen 7 8845HS', 'Mémoire': '16 Go LPDDR5X', 'Stockage': 'SSD 512 Go', 'Écran': '14" OLED 2,8K 120 Hz', 'Autonomie': 'Jusqu’à 11 h', 'Poids': '1,48 kg', 'Connectique': 'USB-C, 2 × USB-A, HDMI, SD' },
    highlights: ['Excellent rapport qualité-prix', 'Écran OLED 2,8K', 'Clavier rétroéclairé', 'Caméra avec obturateur'],
    images: 2
  },
  {
    slug: 'hp-pavilion-plus-14', name: 'HP Pavilion Plus 14', brand: 'hp', category: 'ordinateurs-portables',
    sku: 'HP-PAVPL14', price: 575000, stock: 15, rating: 4.3, reviews: 79,
    short: 'Core Ultra 5, OLED 2,8K et 1,4 kg pour le quotidien.',
    description: 'Un portable élégant et bien équilibré : Core Ultra 5, 16 Go de mémoire et écran OLED 2,8K 120 Hz pour la bureautique, la photo et le streaming, dans un châssis aluminium de 1,4 kg.',
    specs: { 'Processeur': 'Intel Core Ultra 5 125H', 'Mémoire': '16 Go DDR5', 'Stockage': 'SSD 512 Go', 'Écran': '14" OLED 2,8K 120 Hz', 'Autonomie': 'Jusqu’à 10 h', 'Poids': '1,40 kg', 'Connectique': 'USB-C, 2 × USB-A, HDMI 2.1' },
    highlights: ['Écran OLED 2,8K', 'Charge rapide USB-C', 'Webcam 5 Mpx', 'Repose-poignet frais'],
    images: 2
  },
  {
    slug: 'dell-inspiron-14-5440', name: 'Dell Inspiron 14 (5440)', brand: 'dell', category: 'ordinateurs-portables',
    sku: 'DEL-INS14-5440', price: 499000, old_price: 549000, stock: 18, rating: 4.1, reviews: 96,
    short: 'Le portable polyvalent : Core 5, 16 Go, SSD 512 Go.',
    description: 'L’Inspiron 14 est le portable familial par excellence : Core 5, 16 Go de mémoire et SSD NVMe pour la bureautique, les cours et le divertissement. Clavier rétroéclairé et webcam avec obturateur.',
    specs: { 'Processeur': 'Intel Core 5 120U', 'Mémoire': '16 Go DDR5', 'Stockage': 'SSD 512 Go', 'Écran': '14" WUXGA 1920 × 1200', 'Autonomie': 'Jusqu’à 10 h', 'Poids': '1,60 kg', 'Connectique': 'USB-C, 2 × USB-A, HDMI 1.4, SD' },
    highlights: ['Clavier rétroéclairé', 'Webcam avec obturateur', 'SSD NVMe évolutif', 'Garantie 1 an sur site'],
    images: 2
  },
  {
    slug: 'lenovo-legion-slim-5', name: 'Lenovo Legion Slim 5 16"', brand: 'lenovo', category: 'ordinateurs-portables',
    sku: 'LEN-LEG5-16', price: 1399000, old_price: 1499000, stock: 9, rating: 4.7, reviews: 73, featured: 1,
    short: '16" WQXGA 165 Hz, Ryzen 7 et RTX 4060 : le gaming nomade.',
    description: 'Le Legion Slim 5 associe une dalle 16" WQXGA 165 Hz, un refroidissement Legion ColdFront et une RTX 4060 capable de faire tourner les AAA en QHD. Clavier rétroéclairé 4 zones et batterie 80 Wh.',
    specs: { 'Processeur': 'AMD Ryzen 7 8845HS', 'Carte graphique': 'NVIDIA GeForce RTX 4060 8 Go', 'Mémoire': '16 Go DDR5', 'Stockage': 'SSD 1 To', 'Écran': '16" WQXGA 2560 × 1600, 165 Hz', 'Poids': '2,40 kg', 'Autonomie': 'Jusqu’à 7 h' },
    highlights: ['Dalle 165 Hz compatible G-SYNC', 'RTX 4060 à 140 W TGP', 'Clavier 4 zones RGB', 'Caméra 1080p avec obturateur'],
    images: 2
  },
  {
    slug: 'hp-omen-16', name: 'HP OMEN 16', brand: 'hp', category: 'ordinateurs-portables',
    sku: 'HP-OMEN16', price: 1349000, stock: 7, rating: 4.5, reviews: 48,
    short: '16" QHD 165 Hz, Ryzen 7 et RTX 4060 : le jeu sans compromis.',
    description: 'L’OMEN 16 est pensé pour le jeu : dalle 16" QHD 165 Hz, Ryzen 7, RTX 4060 et refroidissement OMEN Tempest Cooling. Le clavier RGB par touche et le logiciel OMEN Gaming Hub permettent de tout régler.',
    specs: { 'Processeur': 'AMD Ryzen 7 8845HS', 'Carte graphique': 'NVIDIA GeForce RTX 4060 8 Go', 'Mémoire': '16 Go DDR5 5600', 'Stockage': 'SSD 1 To Gen4', 'Écran': '16" QHD 2560 × 1600, 165 Hz', 'Poids': '2,35 kg', 'Autonomie': 'Jusqu’à 6 h' },
    highlights: ['Dalle QHD 165 Hz', 'Clavier RGB par touche', 'OMEN Tempest Cooling', 'Wi-Fi 6E et HDMI 2.1'],
    images: 2
  },
  {
    slug: 'dell-g15-5530', name: 'Dell G15 5530', brand: 'dell', category: 'ordinateurs-portables',
    sku: 'DEL-G15-5530', price: 899000, old_price: 999000, stock: 12, rating: 4.2, reviews: 61,
    short: '15" Full HD 120 Hz, Core i5 et RTX 3050 : le jeu étudiante.',
    description: 'Le G15 rend le jeu PC accessible : Core i5 de 13e génération, RTX 3050 et dalle Full HD 120 Hz. Refroidissement Alienware-inspired et mémoire évolutive pour durer pendant les études.',
    specs: { 'Processeur': 'Intel Core i5-13450HX', 'Carte graphique': 'NVIDIA GeForce RTX 3050 6 Go', 'Mémoire': '16 Go DDR5', 'Stockage': 'SSD 512 Go', 'Écran': '15,6" Full HD 1920 × 1080, 120 Hz', 'Poids': '2,65 kg', 'Autonomie': 'Jusqu’à 5 h' },
    highlights: ['RTX 3050 pour les e-sports', 'Dalle 120 Hz', 'Essentiels Dell Alienware Command Center', 'Trappe d’accès mémoire et SSD'],
    images: 2
  },

  /* ------------------------ Portables professionnels ----------------------- */
  {
    slug: 'lenovo-thinkpad-x1-carbon-g12', name: 'Lenovo ThinkPad X1 Carbon Gen 12', brand: 'lenovo', category: 'portables-pro',
    sku: 'LEN-X1C-G12', price: 1699000, old_price: 1799000, stock: 7, rating: 4.9, reviews: 52, featured: 1,
    short: 'Le standard des professionnels nomades : 1,09 kg, Core Ultra 7 vPro.',
    description: 'Certifié MIL-STD-810H et construit en carbone recyclé, le ThinkPad X1 Carbon Gen 12 embarque un Core Ultra 7 vPro, un écran 2,8K OLED et une sécurité d’entreprise (détection de présence, caméra avec obturateur). Un clavier considéré comme le meilleur du marché.',
    specs: { 'Processeur': 'Intel Core Ultra 7 155U vPro', 'Mémoire': '32 Go LPDDR5X', 'Stockage': 'SSD 1 To', 'Écran': '14" 2,8K OLED', 'Autonomie': 'Jusqu’à 14 h', 'Poids': '1,09 kg', 'Sécurité': 'Lecteur d’empreintes, TPM 2.0, caméra à obturateur' },
    highlights: ['Châssis certifié MIL-STD-810H', 'Clavier déporté et TrackPoint', 'Connectivité 4G en option', 'Garantie 3 ans sur site'],
    images: 3
  },
  {
    slug: 'dell-latitude-7440', name: 'Dell Latitude 7440', brand: 'dell', category: 'portables-pro',
    sku: 'DEL-LAT7440', price: 979000, stock: 10, rating: 4.5, reviews: 34,
    short: '14" 2,5K vPro : sécurité et autonomie pour les flottes.',
    description: 'Le Latitude 7440 est taillé pour l’entreprise : Core i7 vPro, écran 2,5K antireflet, lecteur d’empreintes, caméra IR avec obturateur et batterie longue durée. Déployable et gérable à grande échelle.',
    specs: { 'Processeur': 'Intel Core i7-1355U vPro', 'Mémoire': '16 Go LPDDR5', 'Stockage': 'SSD 512 Go', 'Écran': '14" 2,5K antireflet', 'Autonomie': 'Jusqu’à 13 h', 'Poids': '1,33 kg', 'Sécurité': 'TPM 2.0, Dell SafeBIOS, caméra à obturateur' },
    highlights: ['Processeur vPro gérable à distance', 'Windows Hello (empreinte + IR)', 'Châssis aluminium', 'Garantie 3 ans sur site'],
    images: 2
  },
  {
    slug: 'hp-elitebook-840-g11', name: 'HP EliteBook 840 G11', brand: 'hp', category: 'portables-pro',
    sku: 'HP-EB840-G11', price: 1049000, old_price: 1099000, stock: 11, rating: 4.6, reviews: 39,
    short: '14" WUXGA, Core Ultra 7 vPro et sécurité HP Wolf.',
    description: 'L’EliteBook 840 G11 est le portable d’entreprise de référence : Core Ultra 7 vPro, écran 400 nits, audio Poly Studio et protection matérielle HP Wolf Security. Léger, robuste et réparable.',
    specs: { 'Processeur': 'Intel Core Ultra 7 155U vPro', 'Mémoire': '16 Go DDR5', 'Stockage': 'SSD 512 Go', 'Écran': '14" WUXGA 1920 × 1200, 400 nits', 'Autonomie': 'Jusqu’à 12 h', 'Poids': '1,36 kg', 'Sécurité': 'HP Wolf Security, TPM 2.0, caméra à obturateur' },
    highlights: ['HP Wolf Security', 'Audio Poly Studio', 'Ports RJ45 et HDMI', 'Garantie 3 ans'],
    images: 2
  },
  {
    slug: 'lenovo-thinkbook-14', name: 'Lenovo ThinkBook 14 Gen 6', brand: 'lenovo', category: 'portables-pro',
    sku: 'LEN-TB14-G6', price: 549000, stock: 20, rating: 4.3, reviews: 45,
    short: 'Le pro accessible : Ryzen 7, 16 Go, lecteur d’empreintes.',
    description: 'Le ThinkBook 14 offre l’essentiel professionnel sans le prix : Ryzen 7, 16 Go, SSD rapide, lecteur d’empreintes sur le bouton d’alimentation et écran 2,2K. Parfait pour les PME et les indépendants.',
    specs: { 'Processeur': 'AMD Ryzen 7 7730U', 'Mémoire': '16 Go DDR4', 'Stockage': 'SSD 512 Go', 'Écran': '14" 2,2K 2240 × 1400', 'Autonomie': 'Jusqu’à 10 h', 'Poids': '1,40 kg', 'Sécurité': 'Lecteur d’empreintes, TPM 2.0' },
    highlights: ['Bouton d’alimentation avec empreinte', 'Écran 2,2K', 'Clavier rétroéclairé', 'Garantie 2 ans'],
    images: 2
  },

  /* -------------------------- PC de bureau / tout-en-un -------------------- */
  {
    slug: 'hp-prodesk-400-g9', name: 'HP ProDesk 400 G9', brand: 'hp', category: 'pc-de-bureau',
    sku: 'HP-PD400-G9', price: 429000, stock: 16, rating: 4.3, reviews: 29,
    short: 'Mini-tour professionnelle : i5-13500, 16 Go, SSD 512 Go.',
    description: 'Conçue pour les parcs informatiques, la ProDesk 400 G9 embarque un Core i5 de 13e génération, 16 Go de mémoire et un SSD NVMe. Châssis évolutif, TPM 2.0 et Windows 11 Pro préinstallé.',
    specs: { 'Processeur': 'Intel Core i5-13500', 'Carte graphique': 'Intel UHD 770', 'Mémoire': '16 Go DDR4', 'Stockage': 'SSD 512 Go + emplacement HDD', 'Sécurité': 'TPM 2.0, HP Sure Start', 'Système': 'Windows 11 Pro' },
    highlights: ['Windows 11 Pro inclus', 'Format mini-tour évolutif', 'Sécurité matérielle HP Wolf', 'Garantie 3 ans'],
    images: 2
  },
  {
    slug: 'dell-optiplex-7010', name: 'Dell OptiPlex 7010 SFF', brand: 'dell', category: 'pc-de-bureau',
    sku: 'DEL-OPT7010', price: 479000, old_price: 529000, stock: 14, rating: 4.4, reviews: 37,
    short: 'Format compact : i5-13500, 16 Go, SSD 512 Go, Windows 11 Pro.',
    description: 'L’OptiPlex 7010 Small Form Factor tient sur un bureau et se fixe sous une table. Core i5, 16 Go, SSD NVMe et gestion à distance pour les entreprises. Jusqu’à trois écrans 4K.',
    specs: { 'Processeur': 'Intel Core i5-13500', 'Carte graphique': 'Intel UHD 770', 'Mémoire': '16 Go DDR4', 'Stockage': 'SSD 512 Go + baie 3,5"', 'Connectique': '2 × DisplayPort, HDMI, 6 × USB', 'Système': 'Windows 11 Pro' },
    highlights: ['Format Small Form Factor', 'Trois écrans 4K', 'Gestion Dell Optimizer', 'Garantie 3 ans sur site'],
    images: 2
  },
  {
    slug: 'lenovo-thinkcentre-m70q', name: 'Lenovo ThinkCentre M70q Gen 5', brand: 'lenovo', category: 'pc-de-bureau',
    sku: 'LEN-M70Q-G5', price: 399000, old_price: 449000, stock: 22, rating: 4.5, reviews: 41, is_new: 1,
    short: 'Mini PC 1 L, i5-13400T, idéal bureautique et affichage.',
    description: 'Un mini PC de 1 litre à fixer derrière un écran. Le ThinkCentre M70q reste silencieux et consomme peu, tout en offrant un Core i5 et deux sorties vidéo 4K.',
    specs: { 'Processeur': 'Intel Core i5-13400T', 'Carte graphique': 'Intel UHD 730', 'Mémoire': '16 Go DDR4', 'Stockage': 'SSD 512 Go', 'Format': 'Mini PC 1 L (VESA)', 'Système': 'Windows 11 Pro' },
    highlights: ['Format 1 litre, fixation VESA', 'Double affichage 4K', 'Très faible consommation', 'Garantie 3 ans'],
    images: 2
  },
  {
    slug: 'hp-omnistudio-24', name: 'HP OmniStudio 24 tout-en-un', brand: 'hp', category: 'pc-de-bureau',
    sku: 'HP-OMNI24', price: 649000, stock: 8, rating: 4.2, reviews: 18,
    short: 'Tout-en-un 23,8" Full HD tactile, Core i5 et clavier-souris inclus.',
    description: 'Un seul câble d’alimentation pour tout : écran 23,8" Full HD tactile, Core i5, 16 Go de mémoire et webcam escamotable. Idéal pour l’accueil, les familles ou un point de vente.',
    specs: { 'Processeur': 'Intel Core i5-1335U', 'Carte graphique': 'Intel Iris Xe', 'Mémoire': '16 Go DDR4', 'Stockage': 'SSD 512 Go', 'Écran': '23,8" Full HD tactile', 'Système': 'Windows 11 Home' },
    highlights: ['Écran tactile tout-en-un', 'Webcam escamotable', 'Clavier et souris sans fil inclus', 'Wi-Fi 6 et Bluetooth'],
    images: 2
  },
  {
    slug: 'dell-optiplex-micro-plus', name: 'Dell OptiPlex Micro Plus', brand: 'dell', category: 'pc-de-bureau',
    sku: 'DEL-OPTMICRO', price: 365000, stock: 19, rating: 4.1, reviews: 23,
    short: 'Mini PC 1 L, i5-13500T et double écran 4K.',
    description: 'Le format Micro de Dell se glisse derrière un écran : 1 litre, Core i5-13500T économe et double sortie 4K. Livré avec support VESA et Windows 11 Pro.',
    specs: { 'Processeur': 'Intel Core i5-13500T', 'Carte graphique': 'Intel UHD 770', 'Mémoire': '16 Go DDR4', 'Stockage': 'SSD 256 Go', 'Format': 'Micro 1 L (VESA)', 'Système': 'Windows 11 Pro' },
    highlights: ['Fixation VESA fournie', 'Double écran 4K', 'Silencieux au bureau', 'Garantie 3 ans'],
    images: 2
  },

  /* ---------------------------- Stations de travail ------------------------ */
  {
    slug: 'dell-precision-3591', name: 'Dell Precision 3591', brand: 'dell', category: 'stations-de-travail',
    sku: 'DEL-PREC3591', price: 2199000, stock: 4, rating: 4.8, reviews: 21, featured: 1,
    short: 'Station mobile 15,6" : Core Ultra 9, RTX 2000 Ada, 32 Go.',
    description: 'La Precision 3591 est certifiée pour les logiciels de CAO et de calcul scientifique. Core Ultra 9, RTX 2000 Ada et 32 Go de mémoire pour la 3D, la simulation et l’IA en local.',
    specs: { 'Processeur': 'Intel Core Ultra 9 185H vPro', 'Carte graphique': 'NVIDIA RTX 2000 Ada 8 Go', 'Mémoire': '32 Go DDR5', 'Stockage': 'SSD 1 To', 'Écran': '15,6" FHD+ 1920 × 1200', 'Poids': '2,05 kg', 'Certifications': 'ISV : SolidWorks, AutoCAD, Catia' },
    highlights: ['Certifié ISV pour la CAO', 'RTX 2000 Ada professionnelle', '32 Go extensibles à 64 Go', 'Garantie 3 ans sur site'],
    images: 3
  },
  {
    slug: 'hp-zbook-firefly-16-g11', name: 'HP ZBook Firefly 16 G11', brand: 'hp', category: 'stations-de-travail',
    sku: 'HP-ZBF16-G11', price: 1799000, old_price: 1899000, stock: 5, rating: 4.6, reviews: 27,
    short: 'Station de travail mobile 16" WUXGA, RTX A500 et 32 Go.',
    description: 'La ZBook Firefly est la station de travail la plus légère de HP : RTX A500 professionnelle, Core Ultra 7 et écran 16" WUXGA. Certifiée pour les logiciels métiers et la gestion à distance.',
    specs: { 'Processeur': 'Intel Core Ultra 7 155H vPro', 'Carte graphique': 'NVIDIA RTX A500 4 Go', 'Mémoire': '32 Go DDR5', 'Stockage': 'SSD 1 To', 'Écran': '16" WUXGA 1920 × 1200, 300 nits', 'Poids': '1,79 kg', 'Certifications': 'ISV : Revit, SolidWorks, V-Ray' },
    highlights: ['Station de travail de 1,79 kg', 'Drivers certifiés ISV', 'Connecteur RJ45 et Thunderbolt', 'Garantie 3 ans'],
    images: 2
  },
  {
    slug: 'lenovo-thinkpad-p16s', name: 'Lenovo ThinkPad P16s Gen 3', brand: 'lenovo', category: 'stations-de-travail',
    sku: 'LEN-P16S-G3', price: 1899000, stock: 3, rating: 4.7, reviews: 19,
    short: 'Station mobile 16" : Core Ultra 7, RTX 500 Ada et 32 Go.',
    description: 'Le ThinkPad P16s combine la robustesse ThinkPad et une carte graphique professionnelle RTX 500 Ada. Un écran 16" WQXGA, un clavier mythique et une certification ISV pour les métiers de l’ingénierie.',
    specs: { 'Processeur': 'Intel Core Ultra 7 165H vPro', 'Carte graphique': 'NVIDIA RTX 500 Ada 4 Go', 'Mémoire': '32 Go DDR5', 'Stockage': 'SSD 1 To', 'Écran': '16" WQXGA 2560 × 1600', 'Poids': '2,20 kg', 'Certifications': 'ISV : AutoCAD, Cinema 4D, Creo' },
    highlights: ['Écran 16" WQXGA', 'Certification ISV', 'Clavier ThinkPad et TrackPoint', 'Garantie 3 ans sur site'],
    images: 2
  },
  {
    slug: 'dell-precision-3680', name: 'Dell Precision 3680 Tour', brand: 'dell', category: 'stations-de-travail',
    sku: 'DEL-PREC3680', price: 2599000, stock: 4, rating: 4.5, reviews: 13, is_new: 1,
    short: 'Tour de travail : i9-14900K, RTX 4000 Ada et 64 Go.',
    description: 'La Precision 3680 est une station de travail fixe pour le rendu 3D, la vidéo 8K et l’IA générative. Core i9-14900K, RTX 4000 Ada 20 Go, 64 Go de mémoire et 1 To de SSD Gen4, dans un châssis tour évolutif et silencieux.',
    specs: { 'Processeur': 'Intel Core i9-14900K', 'Carte graphique': 'NVIDIA RTX 4000 Ada 20 Go', 'Mémoire': '64 Go DDR5', 'Stockage': 'SSD 1 To Gen4 + baie HDD', 'Alimentation': '1000 W 80+ Platinum', 'Système': 'Windows 11 Pro', 'Certifications': 'ISV : Blender, Maya, Revit' },
    highlights: ['RTX 4000 Ada 20 Go', '64 Go de mémoire DDR5', 'Châssis évolutif et silencieux', 'Garantie 3 ans sur site'],
    images: 2
  },
  {
    slug: 'lenovo-thinkpad-p14s', name: 'Lenovo ThinkPad P14s Gen 5', brand: 'lenovo', category: 'stations-de-travail',
    sku: 'LEN-P14S-G5', price: 1149000, old_price: 1249000, stock: 6, rating: 4.4, reviews: 24,
    short: 'Station mobile 14" accessible : Ryzen 7 Pro, RTX 500 Ada.',
    description: 'La P14s offre une carte graphique professionnelle et une certification ISV dans un châssis ThinkPad de 1,4 kg. Avec son Ryzen 7 Pro et 32 Go de mémoire, elle emporte la CAO partout.',
    specs: { 'Processeur': 'AMD Ryzen 7 PRO 8840HS', 'Carte graphique': 'NVIDIA RTX 500 Ada 4 Go', 'Mémoire': '32 Go DDR5', 'Stockage': 'SSD 1 To', 'Écran': '14" WUXGA 1920 × 1200', 'Poids': '1,41 kg', 'Certifications': 'ISV : SolidWorks, AutoCAD' },
    highlights: ['Station de travail de 1,41 kg', 'Carte graphique professionnelle', 'Sécurité et gestion vPro', 'Garantie 3 ans'],
    images: 2
  }
];

const reviewsSeed = {
  'lenovo-thinkpad-x1-carbon-g12': [
    { author: 'Awa T.', rating: 5, title: 'Le meilleur clavier, tout simplement', body: 'Deux ans de déplacements dans la journée et il ne bouge pas. L’autonomie tient largement la journée.', verified: 1 },
    { author: 'Moussa D.', rating: 5, title: 'Léger et solide', body: '1,1 kg réellement, et la coque ne craque pas dans le sac. Durée de vie de la batterie excellente.', verified: 1 },
    { author: 'Fatou K.', rating: 4, title: 'Très bien, un peu cher', body: 'La qualité se paye, mais le clavier et l’écran OLED valent le prix.', verified: 0 }
  ],
  'hp-spectre-x360-14': [
    { author: 'Camille R.', rating: 5, title: 'Superbe convertible', body: 'L’écran OLED est magnifique et le stylet se range dans le châssis. Parfait pour la prise de notes.', verified: 1 },
    { author: 'Ismaël B.', rating: 4, title: 'Élégant et rapide', body: 'Très réactif au quotidien, seule réserve : les touches sont un peu basses.', verified: 0 }
  ],
  'dell-precision-3591': [
    { author: 'Ibrahim S.', rating: 5, title: 'Idéale pour Blender', body: 'Les rendus sont deux fois plus rapides qu’avec mon ancien portable. Le GPU Ada fait une vraie différence.', verified: 1 },
    { author: 'Aminata D.', rating: 5, title: 'Certifiée et fiable', body: 'Revit et AutoCAD tournent sans le moindre plantage de pilote. Le service sur site est rassurant.', verified: 1 }
  ],
  'lenovo-legion-slim-5': [
    { author: 'Khadija M.', rating: 5, title: 'Excellente machine gaming', body: 'La dalle 165 Hz est superbe et le refroidissement reste discret en jeu.', verified: 1 },
    { author: 'Sory C.', rating: 4, title: 'Puissant, un peu lourd', body: 'Parfait à la maison, le chargeur reste volumineux si on doit l’emporter.', verified: 1 }
  ],
  'lenovo-ideapad-slim-5': [
    { author: 'Aïcha N.', rating: 4, title: 'Parfait pour mes cours', body: 'Léger, bonne autonomie et l’écran OLED est un vrai plus pour le prix.', verified: 1 },
    { author: 'Cheikh F.', rating: 4, title: 'Bon rapport qualité-prix', body: 'Rien à redire pour le prix, sauf le chargeur un peu encombrant.', verified: 0 }
  ],
  'hp-omnistudio-24': [
    { author: 'Mariam O.', rating: 4, title: 'Pratique en famille', body: 'Un seul câble, pas d’encombrement et l’écran tactile amuse les enfants.', verified: 1 },
    { author: 'Bakary D.', rating: 4, title: 'Simple et efficace', body: 'Suffisant pour la bureautique et le streaming. La webcam escamotable est une bonne idée.', verified: 0 }
  ]
};

/*
 * Composants du configurateur. Les marques sont indiquées à titre d’information
 * technique : NextecStore ne vend que des machines complètes Dell, HP et Lenovo.
 * Les montants sont en francs CFA (stockés × 100).
 */
const parts = [
  // CPU
  { role: 'cpu', slug: 'intel-i5-13400t', name: 'Intel Core i5-13400T', brand: 'Intel', price: 129000, sort: 1, specs: { 'Cœurs / Threads': '10 / 16', 'Fréquence': '1,3 → 4,4 GHz', 'Socket': 'LGA1700', 'TDP': '35 W' }, meta: { socket: 'LGA1700', tdp: 35, score: 62, igpu: true, ram: 'DDR5' } },
  { role: 'cpu', slug: 'intel-i7-14700', name: 'Intel Core i7-14700', brand: 'Intel', price: 295000, sort: 2, specs: { 'Cœurs / Threads': '20 / 28', 'Fréquence': '2,1 → 5,4 GHz', 'Socket': 'LGA1700', 'TDP': '65 W' }, meta: { socket: 'LGA1700', tdp: 65, score: 86, igpu: true, ram: 'DDR5' } },
  { role: 'cpu', slug: 'amd-ryzen-7-8845hs', name: 'AMD Ryzen 7 8845HS', brand: 'AMD', price: 185000, sort: 3, specs: { 'Cœurs / Threads': '8 / 16', 'Fréquence': '3,8 → 5,1 GHz', 'Socket': 'AM5', 'TDP': '45 W' }, meta: { socket: 'AM5', tdp: 45, score: 78, igpu: true, ram: 'DDR5' } },
  { role: 'cpu', slug: 'intel-ultra-7-155h', name: 'Intel Core Ultra 7 155H', brand: 'Intel', price: 245000, sort: 4, specs: { 'Cœurs / Threads': '16 / 22', 'Fréquence': '1,4 → 4,8 GHz', 'Socket': 'LGA1851', 'TDP': '28 W' }, meta: { socket: 'LGA1851', tdp: 28, score: 82, igpu: true, ram: 'DDR5' } },
  { role: 'cpu', slug: 'intel-i9-14900k', name: 'Intel Core i9-14900K', brand: 'Intel', price: 420000, sort: 5, specs: { 'Cœurs / Threads': '24 / 32', 'Fréquence': '3,2 → 6,0 GHz', 'Socket': 'LGA1700', 'TDP': '125 W' }, meta: { socket: 'LGA1700', tdp: 125, score: 96, igpu: true, ram: 'DDR5' } },
  // Carte mère
  { role: 'motherboard', slug: 'hp-prodesk-board', name: 'Carte HP ProDesk (LGA1700)', brand: 'HP', price: 95000, sort: 1, specs: { 'Format': 'Micro-ATX', 'Socket': 'LGA1700', 'Mémoire': 'DDR5', 'Wi-Fi': 'Wi-Fi 6E' }, meta: { socket: 'LGA1700', ddr: 'DDR5', atx: false, wifi: true, maxRam: 128 } },
  { role: 'motherboard', slug: 'dell-optiplex-board', name: 'Carte Dell OptiPlex (LGA1700)', brand: 'Dell', price: 110000, sort: 2, specs: { 'Format': 'Micro-ATX', 'Socket': 'LGA1700', 'Mémoire': 'DDR5', 'Wi-Fi': 'Wi-Fi 6' }, meta: { socket: 'LGA1700', ddr: 'DDR5', atx: false, wifi: true, maxRam: 128 } },
  { role: 'motherboard', slug: 'lenovo-thinkcentre-board', name: 'Carte Lenovo ThinkCentre (LGA1851)', brand: 'Lenovo', price: 135000, sort: 3, specs: { 'Format': 'ATX', 'Socket': 'LGA1851', 'Mémoire': 'DDR5', 'Wi-Fi': 'Wi-Fi 7' }, meta: { socket: 'LGA1851', ddr: 'DDR5', atx: true, wifi: true, maxRam: 192 } },
  { role: 'motherboard', slug: 'hp-z-board', name: 'Carte HP Z Workstation', brand: 'HP', price: 158000, sort: 4, specs: { 'Format': 'ATX', 'Socket': 'LGA1700', 'Mémoire': 'DDR5', 'Wi-Fi': 'Wi-Fi 6E' }, meta: { socket: 'LGA1700', ddr: 'DDR5', atx: true, wifi: true, maxRam: 192 } },
  // GPU
  { role: 'gpu', slug: 'igpu', name: 'Graphique intégré (aucune carte)', brand: '—', price: 0, sort: 0, specs: { 'Type': 'GPU intégré au processeur', 'Usage': 'Bureautique, streaming, jeux légers' }, meta: { tdp: 0, score: 8, length: 0, requiresIgpu: true } },
  { role: 'gpu', slug: 'nvidia-rtx-3050', name: 'NVIDIA GeForce RTX 3050 6 Go', brand: 'NVIDIA', price: 210000, sort: 1, specs: { 'Mémoire': '8 Go GDDR6', 'Boost': '1,78 GHz', 'TDP': '70 W', 'Longueur': '200 mm' }, meta: { tdp: 70, score: 48, length: 200, requiresIgpu: false } },
  { role: 'gpu', slug: 'nvidia-rtx-4060', name: 'NVIDIA GeForce RTX 4060 8 Go', brand: 'NVIDIA', price: 335000, sort: 2, specs: { 'Mémoire': '8 Go GDDR6', 'Boost': '2,46 GHz', 'TDP': '115 W', 'Longueur': '245 mm' }, meta: { tdp: 115, score: 58, length: 245, requiresIgpu: false } },
  { role: 'gpu', slug: 'nvidia-rtx-a500', name: 'NVIDIA RTX A500 Ada 4 Go (pro)', brand: 'NVIDIA', price: 420000, sort: 3, specs: { 'Mémoire': '4 Go GDDR6', 'Boost': '2,10 GHz', 'TDP': '60 W', 'Longueur': '240 mm' }, meta: { tdp: 60, score: 55, length: 240, requiresIgpu: false } },
  { role: 'gpu', slug: 'nvidia-rtx-2000-ada', name: 'NVIDIA RTX 2000 Ada 8 Go (pro)', brand: 'NVIDIA', price: 890000, sort: 4, specs: { 'Mémoire': '8 Go GDDR6 ECC', 'Boost': '2,13 GHz', 'TDP': '70 W', 'Longueur': '260 mm' }, meta: { tdp: 70, score: 78, length: 260, requiresIgpu: false } },
  { role: 'gpu', slug: 'nvidia-rtx-4000-ada', name: 'NVIDIA RTX 4000 Ada 20 Go (pro)', brand: 'NVIDIA', price: 1650000, sort: 5, specs: { 'Mémoire': '20 Go GDDR6 ECC', 'Boost': '2,17 GHz', 'TDP': '130 W', 'Longueur': '305 mm' }, meta: { tdp: 130, score: 94, length: 305, requiresIgpu: false } },
  // RAM
  { role: 'ram', slug: 'ram-16-ddr5', name: '16 Go DDR5-5600', brand: 'Samsung', price: 32000, sort: 1, specs: { 'Capacité': '2 × 8 Go', 'Fréquence': '5600 MHz', 'Type': 'DDR5' }, meta: { ddr: 'DDR5', gb: 16 } },
  { role: 'ram', slug: 'ram-32-ddr5', name: '32 Go DDR5-5600', brand: 'Samsung', price: 58000, sort: 2, specs: { 'Capacité': '2 × 16 Go', 'Fréquence': '5600 MHz', 'Type': 'DDR5' }, meta: { ddr: 'DDR5', gb: 32 } },
  { role: 'ram', slug: 'ram-64-ddr5', name: '64 Go DDR5-5200 ECC', brand: 'Samsung', price: 125000, sort: 3, specs: { 'Capacité': '2 × 32 Go', 'Fréquence': '5200 MHz', 'Type': 'DDR5 ECC' }, meta: { ddr: 'DDR5', gb: 64 } },
  // Stockage
  { role: 'storage', slug: 'ssd-512', name: 'SSD NVMe 512 Go', brand: 'Samsung', price: 28000, sort: 1, specs: { 'Capacité': '512 Go', 'Lecture': '3500 Mo/s' }, meta: { gb: 512 } },
  { role: 'storage', slug: 'ssd-1to', name: 'SSD NVMe 1 To', brand: 'Samsung', price: 45000, sort: 2, specs: { 'Capacité': '1 To', 'Lecture': '5000 Mo/s' }, meta: { gb: 1000 } },
  { role: 'storage', slug: 'ssd-2to', name: 'SSD NVMe 2 To', brand: 'Samsung', price: 82000, sort: 3, specs: { 'Capacité': '2 To', 'Lecture': '7000 Mo/s' }, meta: { gb: 2000 } },
  { role: 'storage', slug: 'ssd-4to', name: 'SSD NVMe 4 To', brand: 'Samsung', price: 175000, sort: 4, specs: { 'Capacité': '4 To', 'Lecture': '6900 Mo/s' }, meta: { gb: 4000 } },
  // Boîtier
  { role: 'case', slug: 'dell-optiplex-sff', name: 'Châssis Dell OptiPlex SFF', brand: 'Dell', price: 35000, sort: 1, specs: { 'Format': 'SFF', 'Ventilateurs': '1 × 80 mm' }, meta: { atx: false, maxGpu: 240 } },
  { role: 'case', slug: 'hp-prodesk-tower', name: 'Châssis HP ProDesk Tour', brand: 'HP', price: 42000, sort: 2, specs: { 'Format': 'ATX', 'Ventilateurs': '2 × 120 mm' }, meta: { atx: true, maxGpu: 320 } },
  { role: 'case', slug: 'lenovo-thinkcentre-tower', name: 'Châssis Lenovo ThinkCentre Tour', brand: 'Lenovo', price: 48000, sort: 3, specs: { 'Format': 'ATX', 'Ventilateurs': '3 × 120 mm' }, meta: { atx: true, maxGpu: 360 } },
  { role: 'case', slug: 'dell-precision-3680-tower', name: 'Châssis Dell Precision 3680', brand: 'Dell', price: 88000, sort: 4, specs: { 'Format': 'Tour workstation', 'Ventilateurs': '4 × 120 mm' }, meta: { atx: true, maxGpu: 400 } },
  // Alimentation
  { role: 'psu', slug: 'psu-300', name: 'Alimentation 300 W 80+ Bronze', brand: 'HP', price: 22000, sort: 1, specs: { 'Puissance': '300 W', 'Certification': '80+ Bronze' }, meta: { watts: 300 } },
  { role: 'psu', slug: 'psu-500', name: 'Alimentation 500 W 80+ Gold', brand: 'Dell', price: 45000, sort: 2, specs: { 'Puissance': '500 W', 'Certification': '80+ Gold' }, meta: { watts: 500 } },
  { role: 'psu', slug: 'psu-750', name: 'Alimentation 750 W 80+ Gold', brand: 'Lenovo', price: 72000, sort: 3, specs: { 'Puissance': '750 W', 'Certification': '80+ Gold' }, meta: { watts: 750 } },
  { role: 'psu', slug: 'psu-1000', name: 'Alimentation 1000 W 80+ Platinum', brand: 'Dell', price: 115000, sort: 4, specs: { 'Puissance': '1000 W', 'Certification': '80+ Platinum' }, meta: { watts: 1000 } },
  // Refroidissement
  { role: 'cooling', slug: 'air-stock', name: 'Ventirad d’origine 92 mm', brand: 'HP', price: 12000, sort: 1, specs: { 'Type': 'Air', 'TDP max': '95 W' }, meta: { tdp: 95 } },
  { role: 'cooling', slug: 'air-tower', name: 'Ventirad tour 120 mm', brand: 'Lenovo', price: 24000, sort: 2, specs: { 'Type': 'Air', 'TDP max': '150 W' }, meta: { tdp: 150 } },
  { role: 'cooling', slug: 'aio-240', name: 'Watercooling AIO 240 mm', brand: 'Dell', price: 58000, sort: 3, specs: { 'Type': 'AIO', 'TDP max': '250 W' }, meta: { tdp: 250 } },
  { role: 'cooling', slug: 'aio-360', name: 'Watercooling AIO 360 mm', brand: 'Dell', price: 86000, sort: 4, specs: { 'Type': 'AIO', 'TDP max': '300 W' }, meta: { tdp: 300 } },
  // OS
  { role: 'os', slug: 'os-none', name: 'Sans système d’exploitation', brand: '—', price: 0, sort: 0, specs: { 'Installation': 'Aucune', 'Support': '—' }, meta: {} },
  { role: 'os', slug: 'os-win11-home', name: 'Windows 11 Home', brand: 'Microsoft', price: 48000, sort: 1, specs: { 'Édition': 'Famille', 'Licence': 'OEM liée à la machine' }, meta: {} },
  { role: 'os', slug: 'os-win11-pro', name: 'Windows 11 Pro', brand: 'Microsoft', price: 92000, sort: 2, specs: { 'Édition': 'Professionnelle', 'Licence': 'OEM liée à la machine' }, meta: {} },
  { role: 'os', slug: 'os-ubuntu', name: 'Ubuntu 24.04 LTS', brand: 'Canonical', price: 0, sort: 3, specs: { 'Édition': 'LTS', 'Licence': 'Libre' }, meta: {} }
];

const coupons = [
  { code: 'BIENVENUE10', type: 'percent', value: 10, min: 0, description: '-10 % sur votre première commande' },
  { code: 'NEXTEC25', type: 'fixed', value: 25000, min: 500000, description: '-25 000 FCFA dès 500 000 FCFA d’achat' },
  { code: 'PRO15', type: 'percent', value: 15, min: 2000000, description: '-15 % dès 2 000 000 FCFA d’achat' }
];

export function initDatabase(db) {
  db.exec(SCHEMA);
  const count = db.prepare('SELECT COUNT(*) AS n FROM products').get().n;
  if (count > 0) return false;

  const insertCategory = db.prepare('INSERT INTO categories (slug, name, description, image, sort_order) VALUES (?, ?, ?, ?, ?)');
  const categoryIds = {};
  for (const c of categories) {
    const res = insertCategory.run(c.slug, c.name, c.description, `/media/categories/${c.image}.svg`, c.sort_order);
    categoryIds[c.slug] = Number(res.lastInsertRowid);
  }

  const insertBrand = db.prepare('INSERT INTO brands (slug, name, tagline) VALUES (?, ?, ?)');
  const brandIds = {};
  for (const b of brands) {
    const res = insertBrand.run(b.slug, b.name, b.tagline);
    brandIds[b.slug] = Number(res.lastInsertRowid);
  }

  const insertProduct = db.prepare(`
    INSERT INTO products (slug, name, brand_id, category_id, sku, price_cents, old_price_cents,
      short_description, description, image, gallery, specs, highlights, stock, rating, review_count,
      is_featured, is_new, warranty_months)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const productIds = {};
  for (const p of products) {
    const gallery = [];
    for (let i = 1; i <= (p.images || 2); i++) gallery.push(`/media/products/${p.slug}-${i}.svg`);
    const res = insertProduct.run(
      p.slug, p.name, brandIds[p.brand], categoryIds[p.category], p.sku,
      p.price, p.old_price || null, p.short, p.description,
      `/media/products/${p.slug}-1.svg`, JSON.stringify(gallery), JSON.stringify(p.specs),
      JSON.stringify(p.highlights || []), p.stock, p.rating || 4.5, p.reviews || 0,
      p.featured ? 1 : 0, p.is_new ? 1 : 0, p.category === 'stations-de-travail' ? 36 : 24
    );
    productIds[p.slug] = Number(res.lastInsertRowid);
  }

  const insertReview = db.prepare('INSERT INTO reviews (product_id, author, rating, title, body, verified, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const now = Date.now();
  let offset = 0;
  for (const [slug, list] of Object.entries(reviewsSeed)) {
    for (const r of list) {
      offset += 86400000 * 3;
      insertReview.run(productIds[slug], r.author, r.rating, r.title, r.body, r.verified || 0,
        new Date(now - offset).toISOString().replace('T', ' ').slice(0, 19));
    }
  }

  const insertPart = db.prepare('INSERT INTO parts (role, slug, name, brand, price_cents, specs, meta, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  for (const part of parts) {
    // Les tarifs sont exprimés en FCFA : on stocke des centièmes (× 100) comme pour les produits.
    insertPart.run(part.role, part.slug, part.name, part.brand, part.price * 100, JSON.stringify(part.specs), JSON.stringify(part.meta), part.sort);
  }

  const insertCoupon = db.prepare('INSERT INTO coupons (code, type, value, min_subtotal_cents, description) VALUES (?, ?, ?, ?, ?)');
  for (const c of coupons) insertCoupon.run(c.code, c.type, c.value, c.min, c.description);

  const insertUser = db.prepare('INSERT INTO users (email, password_hash, first_name, last_name, phone, role) VALUES (?, ?, ?, ?, ?, ?)');
  insertUser.run('admin@nextecstore.com', hashPassword('Admin1234!'), 'Admin', 'NextecStore', '+225 07 08 09 10 11', 'admin');
  const demoId = Number(insertUser.run('demo@nextecstore.com', hashPassword('Demo1234!'), 'Camille', 'Kouassi', '+225 07 12 34 56 78', 'customer').lastInsertRowid);

  const ts = (days) => new Date(now - 86400000 * days).toISOString().replace('T', ' ').slice(0, 19);

  const order1 = Number(db.prepare(`
    INSERT INTO orders (number, user_id, email, first_name, last_name, phone, address, postal_code, city,
      shipping_method, shipping_cents, subtotal_cents, discount_cents, total_cents, coupon_code, payment_method,
      status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run('NXS-2025-1042', demoId, 'demo@nextecstore.com', 'Camille', 'Kouassi', '+225 07 12 34 56 78',
    'Riviera 3, rue des Jardins', '00225', 'Abidjan', 'pickup', 0, 1699000, 0, 1699000, null, 'mobile', 'delivered',
    ts(21), ts(16)).lastInsertRowid);

  const getOrderItem = db.prepare('SELECT id, name, sku, image, price_cents FROM products WHERE slug = ?');
  for (const slug of ['lenovo-thinkpad-x1-carbon-g12']) {
    const prod = getOrderItem.get(slug);
    db.prepare('INSERT INTO order_items (order_id, product_id, name, sku, image, unit_price_cents, quantity) VALUES (?, ?, ?, ?, ?, ?, 1)')
      .run(order1, prod.id, prod.name, prod.sku, prod.image, prod.price_cents);
  }
  const insertEvent = db.prepare('INSERT INTO order_events (order_id, status, message, created_at) VALUES (?, ?, ?, ?)');
  insertEvent.run(order1, 'pending', 'Commande enregistrée', ts(21));
  insertEvent.run(order1, 'paid', 'Paiement mobile confirmé', ts(21));
  insertEvent.run(order1, 'shipped', 'Colis expédié — suivi 6A12NXS4589', ts(18));
  insertEvent.run(order1, 'delivered', 'Colis livré', ts(16));

  const order2 = Number(db.prepare(`
    INSERT INTO orders (number, user_id, email, first_name, last_name, phone, address, postal_code, city,
      shipping_method, shipping_cents, subtotal_cents, discount_cents, total_cents, coupon_code, payment_method,
      status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run('NXS-2025-1178', demoId, 'demo@nextecstore.com', 'Camille', 'Kouassi', '+225 07 12 34 56 78',
    'Riviera 3, rue des Jardins', '00225', 'Abidjan', 'express', 350000, 1399000, 139900, 1335000, 'BIENVENUE10', 'mobile', 'shipped',
    ts(3), ts(2)).lastInsertRowid);

  for (const [slug, qty] of [['lenovo-legion-slim-5', 1]]) {
    const prod = getOrderItem.get(slug);
    db.prepare('INSERT INTO order_items (order_id, product_id, name, sku, image, unit_price_cents, quantity) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(order2, prod.id, prod.name, prod.sku, prod.image, prod.price_cents, qty);
  }
  insertEvent.run(order2, 'pending', 'Commande enregistrée', ts(3));
  insertEvent.run(order2, 'paid', 'Paiement mobile confirmé', ts(3));
  insertEvent.run(order2, 'shipped', 'Colis expédié — suivi 6A12NXS7821', ts(2));

  db.prepare("UPDATE orders SET tracking_number = '6A12NXS7821' WHERE id = ?").run(order2);
  db.prepare("UPDATE orders SET tracking_number = '6A12NXS4589' WHERE id = ?").run(order1);

  db.prepare('INSERT INTO newsletter (email) VALUES (?)').run('camille.kouassi@example.com');

  return true;
}
