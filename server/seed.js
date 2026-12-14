import { SCHEMA } from './schema.js';
import { hashPassword } from './auth.js';

const categories = [
  { slug: 'ordinateurs-portables', name: 'Ordinateurs portables', description: 'Ultraportables, PC gaming et stations de travail nomades.', sort_order: 1 },
  { slug: 'pc-de-bureau', name: 'PC de bureau', description: 'Tours gaming, PC créateurs et postes professionnels prêts à l’emploi.', sort_order: 2 },
  { slug: 'pc-gaming', name: 'PC gaming', description: 'Des configurations taillées pour le jeu en haute résolution.', sort_order: 3 },
  { slug: 'ecrans', name: 'Écrans', description: 'Moniteurs QHD, 4K et gaming haute fréquence.', sort_order: 4 },
  { slug: 'composants', name: 'Composants', description: 'Cartes graphiques, processeurs, mémoire et stockage.', sort_order: 5 },
  { slug: 'accessoires', name: 'Accessoires', description: 'Claviers, souris, casques et périphériques.', sort_order: 6 }
];

const brands = [
  { slug: 'apple', name: 'Apple', tagline: 'Puce Apple Silicon, autonomie record et écosystème intégré.' },
  { slug: 'asus', name: 'ASUS', tagline: 'Innovation, écrans OLED et machines gaming ROG.' },
  { slug: 'lenovo', name: 'Lenovo', tagline: 'Fiabilité professionnelle ThinkPad et Legion.' },
  { slug: 'dell', name: 'Dell', tagline: 'Postes de travail et écrans UltraSharp de référence.' },
  { slug: 'hp', name: 'HP', tagline: 'Solutions pro et créatives, du bureau au studio.' },
  { slug: 'msi', name: 'MSI', tagline: 'Puissance gaming et refroidissement avancé.' },
  { slug: 'samsung', name: 'Samsung', tagline: 'Écrans haute résolution et stockage ultra-rapide.' },
  { slug: 'lg', name: 'LG', tagline: 'Dalles OLED et moniteurs UltraGear.' },
  { slug: 'corsair', name: 'Corsair', tagline: 'Composants, boîtiers et périphériques hautes performances.' },
  { slug: 'logitech', name: 'Logitech', tagline: 'Périphériques précis, pensés pour le travail et le jeu.' },
  { slug: 'nvidia', name: 'NVIDIA', tagline: 'Cartes graphiques GeForce RTX et DLSS.' },
  { slug: 'amd', name: 'AMD', tagline: 'Processeurs Ryzen et cartes graphiques Radeon.' },
  { slug: 'intel', name: 'Intel', tagline: 'Processeurs Core et plateformes évolutives.' }
];

const products = [
  /* ------------------------------- Portables ------------------------------- */
  {
    slug: 'macbook-air-13-m3', name: 'MacBook Air 13" M3', brand: 'apple', category: 'ordinateurs-portables',
    sku: 'APL-MBA13-M3-512', price: 129900, old_price: 139900, stock: 14, rating: 4.9, reviews: 128, featured: 1,
    short: 'L’ultraportable de référence : puce M3, 18 h d’autonomie, 1,24 kg.',
    description: 'Le MacBook Air 13" redéfinit l’équilibre entre puissance et mobilité. La puce Apple M3 accélère les tâches créatives, l’écran Liquid Retina offre des couleurs éclatantes et le châssis en aluminium de 1,24 kg disparaît dans un sac. Sans ventilateur, il reste silencieux même sous charge.',
    specs: { 'Processeur': 'Apple M3 (8 cœurs CPU / 10 cœurs GPU)', 'Mémoire': '16 Go mémoire unifiée', 'Stockage': 'SSD 512 Go', 'Écran': '13,6" Liquid Retina 2560 × 1664', 'Autonomie': 'Jusqu’à 18 h', 'Poids': '1,24 kg', 'Connectique': '2 × Thunderbolt / USB 4, MagSafe 3, jack 3,5 mm' },
    highlights: ['Puce M3 avec Neural Engine 16 cœurs', 'Écran Liquid Retina 500 nits, P3', 'Silencieux : refroidissement passif', 'Touch ID et webcam 1080p'],
    images: 3
  },
  {
    slug: 'macbook-pro-14-m3-pro', name: 'MacBook Pro 14" M3 Pro', brand: 'apple', category: 'ordinateurs-portables',
    sku: 'APL-MBP14-M3P-1T', price: 229900, stock: 8, rating: 4.8, reviews: 74, featured: 0, is_new: 1,
    short: 'Station de travail nomade : M3 Pro, écran Liquid Retina XDR 120 Hz.',
    description: 'Pour les monteurs, développeurs et créatifs exigeants. Le MacBook Pro 14" associe la puce M3 Pro à un écran Liquid Retina XDR mini-LED de 120 Hz, une connectique complète (HDMI, SDXC, MagSafe) et une autonomie de 18 heures.',
    specs: { 'Processeur': 'Apple M3 Pro (11 cœurs CPU / 14 cœurs GPU)', 'Mémoire': '18 Go mémoire unifiée', 'Stockage': 'SSD 1 To', 'Écran': '14,2" Liquid Retina XDR 3024 × 1964, 120 Hz', 'Autonomie': 'Jusqu’à 18 h', 'Poids': '1,61 kg', 'Connectique': '3 × Thunderbolt 4, HDMI, SDXC, MagSafe 3' },
    highlights: ['Écran mini-LED 1600 nits en HDR', 'Sexa haut-parleurs avec Spatial Audio', 'Port HDMI et lecteur SDXC', 'Charge rapide MagSafe 3'],
    images: 2
  },
  {
    slug: 'zenbook-14-oled', name: 'Zenbook 14 OLED', brand: 'asus', category: 'ordinateurs-portables',
    sku: 'ASU-UX3404-OLED', price: 119900, old_price: 129900, stock: 21, rating: 4.6, reviews: 56,
    short: 'Ultraportable OLED 3K, Core Ultra 7 et 15 h d’autonomie.',
    description: 'Le Zenbook 14 OLED conjugue un écran 3K OLED 120 Hz, un châssis aluminium de 1,28 kg et la nouvelle génération Intel Core Ultra. Parfait pour la bureautique intensive, la photo et les voyages.',
    specs: { 'Processeur': 'Intel Core Ultra 7 155H', 'Mémoire': '16 Go LPDDR5X', 'Stockage': 'SSD 1 To', 'Écran': '14" OLED 3K 120 Hz', 'Autonomie': 'Jusqu’à 15 h', 'Poids': '1,28 kg', 'Connectique': '2 × Thunderbolt 4, USB-A, HDMI 2.1, microSD' },
    highlights: ['Écran OLED 3K certifié DisplayHDR', 'Clavier rétroéclairé et pavé numérique virtuel', 'Webcam infrarouge Windows Hello', 'Charge USB-C 65 W'],
    images: 2
  },
  {
    slug: 'thinkpad-x1-carbon-g11', name: 'ThinkPad X1 Carbon Gen 11', brand: 'lenovo', category: 'ordinateurs-portables',
    sku: 'LEN-X1C-G11-I7', price: 189900, stock: 12, rating: 4.7, reviews: 41,
    short: 'Le standard des professionnels nomades : clavier mythique, 1,12 kg.',
    description: 'Certifié MIL-STD-810H, le ThinkPad X1 Carbon Gen 11 embarque un Core i7 vPro, un écran 2,8K et une sécurité d’entreprise (détection de présence, caméra avec obturateur). Un clavier considéré comme le meilleur du marché.',
    specs: { 'Processeur': 'Intel Core i7-1365U vPro', 'Mémoire': '16 Go LPDDR5', 'Stockage': 'SSD 512 Go', 'Écran': '14" 2,8K OLED', 'Autonomie': 'Jusqu’à 14 h', 'Poids': '1,12 kg', 'Sécurité': 'Lecteur d’empreintes, TPM 2.0, caméra à obturateur' },
    highlights: ['Châssis carbone certifié MIL-STD-810H', 'Clavier déporté et TrackPoint', 'Connectivité 5G en option', 'Garantie 3 ans sur site'],
    images: 2
  },
  {
    slug: 'dell-xps-13-plus', name: 'XPS 13 Plus', brand: 'dell', category: 'ordinateurs-portables',
    sku: 'DEL-XPS13P-I7', price: 139900, stock: 9, rating: 4.4, reviews: 38,
    short: 'Design épuré, clavier sans bordures et dalle 3,5K tactile.',
    description: 'Le XPS 13 Plus pousse le minimalisme à l’extrême : clavier bord à bord, rangée de touches fonction capacitive et pavé tactile invisible. Sous le capot, un Core i7 de 13e génération et un SSD rapide.',
    specs: { 'Processeur': 'Intel Core i7-1360P', 'Mémoire': '16 Go LPDDR5', 'Stockage': 'SSD 512 Go', 'Écran': '13,4" 3,5K OLED tactile', 'Autonomie': 'Jusqu’à 12 h', 'Poids': '1,26 kg', 'Connectique': '2 × Thunderbolt 4, adaptateur USB-A fourni' },
    highlights: ['Écran OLED tactile 3,5K', 'Clavier zéro bordure', 'Châssis aluminium et verre', 'Webcam 720p avec Windows Hello'],
    images: 2
  },
  {
    slug: 'spectre-x360-14', name: 'Spectre x360 14', brand: 'hp', category: 'ordinateurs-portables',
    sku: 'HP-SPX360-14', price: 159900, old_price: 169900, stock: 7, rating: 4.5, reviews: 29,
    short: 'Convertible 2-en-1 OLED, stylet inclus, Core Ultra 7.',
    description: 'Un convertible premium qui se transforme en tablette. Écran OLED tactile 2,8K, stylet rechargeable rangé dans le châssis et charnière 360°. Idéal pour la création et la prise de notes.',
    specs: { 'Processeur': 'Intel Core Ultra 7 155H', 'Mémoire': '16 Go LPDDR5X', 'Stockage': 'SSD 1 To', 'Écran': '14" OLED 2,8K tactile 120 Hz', 'Autonomie': 'Jusqu’à 13 h', 'Poids': '1,44 kg', 'Connectique': '2 × Thunderbolt 4, USB-A, HDMI 2.1' },
    highlights: ['Charnière 360° et stylet inclus', 'Écran OLED tactile 120 Hz', 'Caméra 9 Mpx avec suivi AI', 'Audio Poly Studio'],
    images: 2
  },
  {
    slug: 'rog-zephyrus-g14', name: 'ROG Zephyrus G14', brand: 'asus', category: 'ordinateurs-portables',
    sku: 'ASU-G14-R9-4070', price: 179900, old_price: 189900, stock: 6, rating: 4.8, reviews: 63, featured: 1,
    short: '14" gaming OLED 120 Hz, Ryzen 9 et RTX 4070, 1,5 kg.',
    description: 'Le Zephyrus G14 concentre une RTX 4070 et un Ryzen 9 dans un châssis aluminium de 1,5 kg. Son écran OLED 3K 120 Hz et son système de refroidissement à chambres à vapeur en font une machine à jouer et à créer.',
    specs: { 'Processeur': 'AMD Ryzen 9 8945HS', 'Carte graphique': 'NVIDIA GeForce RTX 4070 8 Go', 'Mémoire': '32 Go LPDDR5X', 'Stockage': 'SSD 1 To', 'Écran': '14" OLED 3K 120 Hz', 'Poids': '1,50 kg', 'Autonomie': 'Jusqu’à 10 h' },
    highlights: ['RTX 4070 avec DLSS 3.5', 'Écran OLED 3K 120 Hz G-SYNC', 'Châssis aluminium usiné CNC', 'Haut-parleurs 6 transducteurs'],
    images: 2
  },
  {
    slug: 'legion-pro-5', name: 'Legion Pro 5 16"', brand: 'lenovo', category: 'ordinateurs-portables',
    sku: 'LEN-LEG5-R7-4060', price: 149900, old_price: 159900, stock: 11, rating: 4.6, reviews: 52, featured: 1,
    short: '16" WQXGA 240 Hz, Ryzen 7 et RTX 4060 : le rapport qualité-prix gaming.',
    description: 'Le Legion Pro 5 offre une dalle 16" WQXGA à 240 Hz, un refroidissement Legion ColdFront 5.0 et une RTX 4060 capable de faire tourner les AAA en QHD. Clavier rétroéclairé 4 zones et batterie 80 Wh.',
    specs: { 'Processeur': 'AMD Ryzen 7 7745HX', 'Carte graphique': 'NVIDIA GeForce RTX 4060 8 Go', 'Mémoire': '16 Go DDR5', 'Stockage': 'SSD 1 To', 'Écran': '16" WQXGA 2560 × 1600, 240 Hz', 'Poids': '2,55 kg', 'Autonomie': 'Jusqu’à 8 h' },
    highlights: ['Dalle 240 Hz compatible G-SYNC', 'RTX 4060 à 140 W TGP', 'Clavier 4 zones RGB', 'Caméra 1080p avec obturateur'],
    images: 2
  },
  {
    slug: 'raider-ge78-hx', name: 'Raider GE78 HX', brand: 'msi', category: 'ordinateurs-portables',
    sku: 'MSI-GE78-I9-4080', price: 279900, stock: 4, rating: 4.7, reviews: 22,
    short: 'Le portable ultime : i9-14900HX, RTX 4080, 17" QHD+ 240 Hz.',
    description: 'Le Raider GE78 HX est une station de jeu de bureau transportable. Core i9-14900HX, RTX 4080 16 Go, 32 Go DDR5 et dalle 17" QHD+ 240 Hz : aucun compromis. Refroidissement Cooler Boost 5 avec 6 caloducs.',
    specs: { 'Processeur': 'Intel Core i9-14900HX', 'Carte graphique': 'NVIDIA GeForce RTX 4080 12 Go', 'Mémoire': '32 Go DDR5 5600', 'Stockage': 'SSD 2 To Gen4', 'Écran': '17" QHD+ 2560 × 1600, 240 Hz', 'Poids': '3,10 kg', 'Autonomie': 'Jusqu’à 6 h' },
    highlights: ['RTX 4080 175 W TGP', 'Clavier SteelSeries par touche', 'Webcam 1080p 30 fps', 'Wi-Fi 7 et Thunderbolt 4'],
    images: 2
  },
  {
    slug: 'victus-15', name: 'Victus 15"', brand: 'hp', category: 'ordinateurs-portables',
    sku: 'HP-VIC15-R5-4050', price: 79900, old_price: 89900, stock: 25, rating: 4.2, reviews: 96,
    short: 'Premier PC gaming accessible : Ryzen 5 et RTX 4050.',
    description: 'Le Victus 15 est la porte d’entrée idéale vers le jeu PC. Une RTX 4050, un Ryzen 5 et un écran 144 Hz suffisent pour les e-sports et les AAA en Full HD. Évolutif (RAM et SSD accessibles).',
    specs: { 'Processeur': 'AMD Ryzen 5 7535HS', 'Carte graphique': 'NVIDIA GeForce RTX 4050 6 Go', 'Mémoire': '16 Go DDR5', 'Stockage': 'SSD 512 Go', 'Écran': '15,6" Full HD 144 Hz', 'Poids': '2,29 kg', 'Autonomie': 'Jusqu’à 7 h' },
    highlights: ['Excellent rapport performance/prix', 'Dalle 144 Hz', 'Trappe d’accès mémoire et SSD', 'Clavier rétroéclairé'],
    images: 2
  },

  /* ------------------------------- Bureau ---------------------------------- */
  {
    slug: 'novatech-titan-4070-super', name: 'NovaTech Titan RTX 4070 Super', brand: 'corsair', category: 'pc-gaming',
    sku: 'NVT-TITAN-4070S', price: 189900, old_price: 199900, stock: 15, rating: 4.9, reviews: 87, featured: 1,
    short: 'Notre best-seller : i7-14700KF, RTX 4070 Super, 32 Go DDR5.',
    description: 'Configuré et testé dans nos ateliers, le Titan est pensé pour le jeu en 1440p à haute fréquence et la création vidéo. Refroidissement AIO 240 mm, alimentation Gold 850 W et boîtier mesh à trois ventilateurs. Garantie 3 ans pièces et main-d’œuvre.',
    specs: { 'Processeur': 'Intel Core i7-14700KF (20 cœurs)', 'Carte graphique': 'NVIDIA GeForce RTX 4070 Super 12 Go', 'Mémoire': '32 Go DDR5 6000', 'Stockage': 'SSD NVMe 2 To Gen4', 'Carte mère': 'ASUS ROG Strix Z790-A WiFi', 'Alimentation': '850 W 80+ Gold', 'Refroidissement': 'Watercooling AIO 240 mm', 'Système': 'Windows 11 Home' },
    highlights: ['Monté et stress-testé 24 h en atelier', '1440p ultra à plus de 100 fps', 'Wi-Fi 6E et Bluetooth 5.3', 'Garantie 3 ans + hotline FR'],
    images: 3
  },
  {
    slug: 'novatech-pulse-4060', name: 'NovaTech Pulse RTX 4060', brand: 'corsair', category: 'pc-gaming',
    sku: 'NVT-PULSE-4060', price: 119900, stock: 22, rating: 4.5, reviews: 64,
    short: 'Le PC gaming 1080p polyvalent, prêt à jouer.',
    description: 'Le Pulse vise le 1080p à 144 Hz sans se ruiner. Ryzen 5 7600, RTX 4060 et 16 Go DDR5 forment un ensemble équilibré, dans un boîtier compact et silencieux.',
    specs: { 'Processeur': 'AMD Ryzen 5 7600', 'Carte graphique': 'NVIDIA GeForce RTX 4060 8 Go', 'Mémoire': '16 Go DDR5 5600', 'Stockage': 'SSD NVMe 1 To Gen4', 'Carte mère': 'MSI MAG B650 Tomahawk WiFi', 'Alimentation': '650 W 80+ Bronze', 'Refroidissement': 'Ventirad 120 mm', 'Système': 'Windows 11 Home' },
    highlights: ['1080p ultra à 100+ fps', 'Boîtier compact et silencieux', 'Évolutif AM5 jusqu’en 2027', 'Montage et tests inclus'],
    images: 2
  },
  {
    slug: 'novatech-creator-pro', name: 'NovaTech Creator Pro RTX 4070 Ti', brand: 'corsair', category: 'pc-de-bureau',
    sku: 'NVT-CREATOR-4070TI', price: 259900, stock: 6, rating: 4.8, reviews: 31, is_new: 1,
    short: 'Station de travail créateurs : i9, RTX 4070 Ti Super, 64 Go.',
    description: 'Rendu 3D, montage 8K, IA générative : le Creator Pro encaisse les charges lourdes. 64 Go de DDR5, SSD Gen4 de 2 To et RTX 4070 Ti Super 16 Go, dans un boîtier sobre et silencieux.',
    specs: { 'Processeur': 'Intel Core i9-14900K', 'Carte graphique': 'NVIDIA GeForce RTX 4070 Ti Super 16 Go', 'Mémoire': '64 Go DDR5 5600', 'Stockage': 'SSD NVMe 2 To Gen4 + HDD 4 To', 'Carte mère': 'ASUS ProArt Z790-Creator WiFi', 'Alimentation': '1000 W 80+ Gold', 'Refroidissement': 'AIO 360 mm', 'Système': 'Windows 11 Pro' },
    highlights: ['Optimisé Adobe, DaVinci et Blender', '64 Go de mémoire pour la 3D', 'Silence < 30 dB au repos', 'Windows 11 Pro inclus'],
    images: 2
  },
  {
    slug: 'msi-infinite-rs-13', name: 'MSI Infinite RS 13', brand: 'msi', category: 'pc-gaming',
    sku: 'MSI-INFRS-4070', price: 229900, stock: 5, rating: 4.4, reviews: 18,
    short: 'Tour gaming i7-13700F et RTX 4070, refroidissement MSI.',
    description: 'Le Infinite RS 13 associe un Core i7-13700F à une RTX 4070 dans un boîtier MSI MPG Velox. Éclairage RGB adressable, alimentation 750 W Gold et câblage soigné.',
    specs: { 'Processeur': 'Intel Core i7-13700F', 'Carte graphique': 'NVIDIA GeForce RTX 4070 12 Go', 'Mémoire': '32 Go DDR5 5600', 'Stockage': 'SSD 1 To Gen4', 'Alimentation': '750 W 80+ Gold', 'Refroidissement': 'AIO 240 mm', 'Système': 'Windows 11 Home' },
    highlights: ['Boîtier MSI MPG Velox', 'RGB adressable synchronisé', 'RTX 4070 DLSS 3', 'Wi-Fi 6E'],
    images: 2
  },
  {
    slug: 'dell-inspiron-3020', name: 'Dell Inspiron 3020', brand: 'dell', category: 'pc-de-bureau',
    sku: 'DEL-INS3020-I5', price: 89900, stock: 18, rating: 4.3, reviews: 44,
    short: 'PC familial fiable : i5-13400, 16 Go, SSD 512 Go.',
    description: 'Un tour de bureau compacte et silencieuse pour la famille ou le télétravail. Core i5-13400, 16 Go de RAM et SSD NVMe, avec Wi-Fi 6 et Bluetooth intégrés.',
    specs: { 'Processeur': 'Intel Core i5-13400', 'Carte graphique': 'Intel UHD 730 (intégrée)', 'Mémoire': '16 Go DDR4', 'Stockage': 'SSD 512 Go + emplacement HDD', 'Connectique': 'HDMI, DisplayPort, 6 × USB', 'Système': 'Windows 11 Home' },
    highlights: ['Format compact', 'Wi-Fi 6 et Bluetooth', 'Clavier et souris inclus', 'Garantie 2 ans sur site'],
    images: 2
  },
  {
    slug: 'hp-elitedesk-800-g9', name: 'HP EliteDesk 800 G9', brand: 'hp', category: 'pc-de-bureau',
    sku: 'HP-ED800-G9-I7', price: 99900, stock: 13, rating: 4.5, reviews: 26,
    short: 'Mini-tour professionnelle vPro, i7 et SSD sécurisé.',
    description: 'Conçue pour les entreprises, l’EliteDesk 800 G9 embarque un Core i7 vPro, un TPM 2.0 et un châssis mini-tour évolutif. Idéale pour les parcs informatiques exigeants.',
    specs: { 'Processeur': 'Intel Core i7-12700 vPro', 'Carte graphique': 'Intel UHD 770', 'Mémoire': '16 Go DDR4', 'Stockage': 'SSD 512 Go', 'Sécurité': 'TPM 2.0, HP Sure Start, verrouillage châssis', 'Système': 'Windows 11 Pro' },
    highlights: ['Windows 11 Pro et vPro', 'Sécurité matérielle HP Wolf', 'Format mini-tour évolutif', 'Garantie 3 ans'],
    images: 2
  },
  {
    slug: 'thinkcentre-m70q', name: 'ThinkCentre M70q Gen 4', brand: 'lenovo', category: 'pc-de-bureau',
    sku: 'LEN-M70Q-I5', price: 74900, old_price: 82900, stock: 20, rating: 4.4, reviews: 33,
    short: 'Mini PC 1 L, i5-13400T, idéal bureautique et affichage.',
    description: 'Un mini PC de 1 litre à fixer derrière un écran. Le ThinkCentre M70q reste silencieux et consomme peu, tout en offrant un Core i5 et deux sorties vidéo 4K.',
    specs: { 'Processeur': 'Intel Core i5-13400T', 'Carte graphique': 'Intel UHD 730', 'Mémoire': '16 Go DDR4', 'Stockage': 'SSD 512 Go', 'Format': 'Mini PC 1 L (VESA)', 'Système': 'Windows 11 Pro' },
    highlights: ['Format 1 litre, fixation VESA', 'Double affichage 4K', 'Très faible consommation', 'Garantie 3 ans'],
    images: 2
  },
  {
    slug: 'corsair-vengeance-i7400', name: 'Corsair Vengeance i7400', brand: 'corsair', category: 'pc-gaming',
    sku: 'COR-VEN-I7400', price: 249900, stock: 7, rating: 4.6, reviews: 24,
    short: 'Tour premium i9-13900K et RTX 4080, watercooling 360 mm.',
    description: 'Le Vengeance i7400 est un PC gaming haut de gamme assemblé par Corsair : Core i9-13900K, RTX 4080, 32 Go DDR5 et watercooling 360 mm, dans un boîtier 5000D Airflow.',
    specs: { 'Processeur': 'Intel Core i9-13900K', 'Carte graphique': 'NVIDIA GeForce RTX 4080 16 Go', 'Mémoire': '32 Go DDR5 6000', 'Stockage': 'SSD 2 To Gen4', 'Alimentation': '1000 W 80+ Gold', 'Refroidissement': 'AIO 360 mm', 'Système': 'Windows 11 Home' },
    highlights: ['4K ultra avec DLSS 3', 'Câblage tressé premium', 'Boîtier Corsair 5000D Airflow', 'Garantie 3 ans'],
    images: 2
  },

  /* -------------------------------- Écrans --------------------------------- */
  {
    slug: 'samsung-odyssey-g7-27', name: 'Odyssey G7 27" QHD 240 Hz', brand: 'samsung', category: 'ecrans',
    sku: 'SAM-LS27BG400', price: 49900, old_price: 59900, stock: 19, rating: 4.7, reviews: 142, featured: 1,
    short: 'Dalle QHD 240 Hz incurvée, temps de réponse 1 ms.',
    description: 'L’Odyssey G7 est taillé pour l’e-sport : 240 Hz, 1 ms GtG, QHD et courbure 1000R pour l’immersion. Compatible FreeSync Premium Pro et G-SYNC.',
    specs: { 'Diagonale': '27 pouces', 'Résolution': 'QHD 2560 × 1440', 'Fréquence': '240 Hz', 'Temps de réponse': '1 ms GtG', 'Dalle': 'VA incurvée 1000R', 'HDR': 'HDR600', 'Connectique': '2 × HDMI 2.1, DisplayPort 1.4, USB 3.0' },
    highlights: ['240 Hz et 1 ms GtG', 'FreeSync Premium Pro / G-SYNC', 'Pied ergonomique réglable', 'HDR600'],
    images: 2
  },
  {
    slug: 'lg-ultragear-27gr93u', name: 'UltraGear 27GR93U 4K 144 Hz', brand: 'lg', category: 'ecrans',
    sku: 'LG-27GR93U', price: 64900, stock: 10, rating: 4.6, reviews: 58, is_new: 1,
    short: '4K Nano IPS 144 Hz, HDMI 2.1 pour PS5 et Xbox Series X.',
    description: 'Un moniteur 4K 144 Hz polyvalent : Nano IPS, HDR400, 1 ms GtG et deux ports HDMI 2.1 pour profiter de la 4K 120 Hz sur console. Parfait pour le jeu et la création.',
    specs: { 'Diagonale': '27 pouces', 'Résolution': '4K UHD 3840 × 2160', 'Fréquence': '144 Hz', 'Temps de réponse': '1 ms GtG', 'Dalle': 'Nano IPS', 'HDR': 'HDR400', 'Connectique': '2 × HDMI 2.1, DisplayPort 1.4, USB-C 90 W' },
    highlights: ['4K 144 Hz HDMI 2.1', 'USB-C 90 W pour portable', 'Nano IPS 98 % DCI-P3', 'G-SYNC Compatible'],
    images: 2
  },
  {
    slug: 'dell-ultrasharp-u2723qe', name: 'UltraSharp U2723QE 4K USB-C', brand: 'dell', category: 'ecrans',
    sku: 'DEL-U2723QE', price: 55900, stock: 14, rating: 4.8, reviews: 91,
    short: 'Écran 4K professionnel avec hub USB-C et Ethernet.',
    description: 'Référence des bureaux professionnels, l’UltraSharp U2723QE offre une 4K IPS Black, un hub USB-C 90 W, un RJ45 et un KVM intégré. Couleurs calibrées en usine.',
    specs: { 'Diagonale': '27 pouces', 'Résolution': '4K UHD 3840 × 2160', 'Dalle': 'IPS Black', 'HDR': 'HDR400', 'Connectique': 'USB-C 90 W, HDMI, DisplayPort, RJ45, 4 × USB', 'Ergonomie': 'Hauteur, pivot, rotation, inclinaison', 'Garantie': '3 ans' },
    highlights: ['IPS Black : contraste 2000:1', 'Hub USB-C 90 W et RJ45', 'KVM intégré', 'Calibration usine Delta E < 2'],
    images: 2
  },
  {
    slug: 'asus-proart-pa279cv', name: 'ProArt PA279CV 4K', brand: 'asus', category: 'ecrans',
    sku: 'ASU-PA279CV', price: 49900, stock: 8, rating: 4.5, reviews: 37,
    short: '4K calibré 100 % sRGB / Rec.709 pour créateurs.',
    description: 'Le ProArt PA279CV est calibré en usine (Delta E < 2) et couvre 100 % sRGB et Rec.709. USB-C 65 W, pied ergonomique et mode ProArt pour la photo et la vidéo.',
    specs: { 'Diagonale': '27 pouces', 'Résolution': '4K UHD 3840 × 2160', 'Dalle': 'IPS', 'Colorimétrie': '100 % sRGB, 100 % Rec.709, Delta E < 2', 'Connectique': 'USB-C 65 W, HDMI 2.0, DisplayPort 1.2', 'Ergonomie': 'Hauteur, pivot, rotation' },
    highlights: ['Calibré usine Delta E < 2', 'USB-C 65 W', 'Mode ProArt préréglé', 'Garantie 3 ans'],
    images: 2
  },
  {
    slug: 'samsung-viewfinity-s9', name: 'ViewFinity S9 5K 27"', brand: 'samsung', category: 'ecrans',
    sku: 'SAM-LS27C900', price: 129900, old_price: 139900, stock: 4, rating: 4.5, reviews: 12,
    short: '5K 5120 × 2880, webcam 4K détachable, Thunderbolt 4.',
    description: 'Le ViewFinity S9 rivalise avec l’Apple Studio Display : dalle 5K mate, webcam 4K magnétique, haut-parleurs intégrés et Thunderbolt 4 90 W. Compatible macOS et Windows.',
    specs: { 'Diagonale': '27 pouces', 'Résolution': '5K 5120 × 2880', 'Dalle': 'IPS mate', 'Colorimétrie': '99 % DCI-P3', 'Connectique': 'Thunderbolt 4 90 W, 3 × USB-C, mini-DisplayPort', 'Webcam': '4K détachable', 'Garantie': '2 ans' },
    highlights: ['5K 218 ppi', 'Webcam 4K magnétique', 'Thunderbolt 4 90 W', 'Finition mate antireflet'],
    images: 2
  },
  {
    slug: 'lg-ultrawide-34wq75c', name: 'UltraWide 34WQ75C QHD', brand: 'lg', category: 'ecrans',
    sku: 'LG-34WQ75C', price: 54900, stock: 9, rating: 4.4, reviews: 46,
    short: '34" incurvé 21:9, USB-C 90 W, idéal multitâche.',
    description: 'Un 34 pouces incurvé QHD 21:9 qui remplace deux écrans. USB-C 90 W pour un portable, hub USB 3.0, HDR10 et mode Picture-by-Picture.',
    specs: { 'Diagonale': '34 pouces', 'Résolution': 'QHD 3440 × 1440 (21:9)', 'Dalle': 'IPS incurvée 3800R', 'Fréquence': '60 Hz', 'HDR': 'HDR10', 'Connectique': 'USB-C 90 W, 2 × HDMI, DisplayPort, RJ45, USB 3.0' },
    highlights: ['Format 21:9 immersif', 'USB-C 90 W et RJ45', 'Picture-by-Picture', 'Pied réglable en hauteur'],
    images: 2
  },

  /* ------------------------------ Composants ------------------------------- */
  {
    slug: 'asus-tuf-rtx-4070-super', name: 'TUF Gaming RTX 4070 Super OC', brand: 'nvidia', category: 'composants',
    sku: 'NVD-TUF-4070S', price: 74900, old_price: 79900, stock: 12, rating: 4.8, reviews: 76, featured: 1,
    short: '12 Go GDDR6X, DLSS 3.5, triple ventilateur Axial-tech.',
    description: 'La TUF Gaming RTX 4070 Super OC offre un excellent équilibre entre performance 1440p et consommation contenue. Refroidissement triple ventilateur, châssis métallique et mode silencieux via BIOS dual.',
    specs: { 'GPU': 'NVIDIA GeForce RTX 4070 Super', 'Mémoire': '12 Go GDDR6X 192-bit', 'Cœurs CUDA': '7168', 'Fréquence boost': '2565 MHz (OC)', 'Alimentation recommandée': '750 W', 'Connectique': '3 × DisplayPort 1.4a, HDMI 2.1', 'Dimensions': '301 × 139 × 63 mm' },
    highlights: ['DLSS 3.5 et Ray Tracing', 'Triple ventilateur Axial-tech', 'Backplate métallique', 'Garantie 3 ans'],
    images: 2
  },
  {
    slug: 'amd-radeon-rx-7800-xt', name: 'Radeon RX 7800 XT 16 Go', brand: 'amd', category: 'composants',
    sku: 'AMD-RX7800XT-16', price: 54900, stock: 15, rating: 4.5, reviews: 49,
    short: '16 Go GDDR6, FSR 3 et excellente tenue en 1440p.',
    description: 'La RX 7800 XT vise le 1440p avec 16 Go de mémoire, un large choix de partenaires et le support FSR 3. Un choix malin pour jouer durablement.',
    specs: { 'GPU': 'AMD Radeon RX 7800 XT', 'Mémoire': '16 Go GDDR6 256-bit', 'Compute Units': '60', 'Fréquence boost': '2430 MHz', 'Alimentation recommandée': '700 W', 'Connectique': '2 × DisplayPort 2.1, HDMI 2.1', 'Dimensions': '267 × 123 × 50 mm' },
    highlights: ['16 Go de VRAM évolutive', 'FSR 3 et Fluid Motion', 'DisplayPort 2.1', 'Idéal 1440p'],
    images: 2
  },
  {
    slug: 'intel-core-i7-14700k', name: 'Core i7-14700K', brand: 'intel', category: 'composants',
    sku: 'INT-I7-14700K', price: 42900, stock: 16, rating: 4.7, reviews: 88,
    short: '20 cœurs, 28 threads, jusqu’à 5,6 GHz.',
    description: 'Le Core i7-14700K offre 20 cœurs (8 P + 12 E) et 28 threads pour le jeu et la création. Débloqué pour l’overclocking, compatible LGA1700 et mémoire DDR5.',
    specs: { 'Cœurs / Threads': '20 (8 P + 12 E) / 28', 'Fréquence': '3,4 GHz base / 5,6 GHz boost', 'Cache': '33 Mo Intel Smart Cache', 'Socket': 'LGA1700', 'TDP': '125 W (253 W max)', 'Mémoire': 'DDR5-5600 / DDR4-3200', 'Garantie': '3 ans' },
    highlights: ['20 cœurs pour le multitâche', 'Débloqué pour l’OC', 'PCIe 5.0 et DDR5', 'Ventirad non inclus'],
    images: 2
  },
  {
    slug: 'amd-ryzen-7-7800x3d', name: 'Ryzen 7 7800X3D', brand: 'amd', category: 'composants',
    sku: 'AMD-R7-7800X3D', price: 38900, old_price: 42900, stock: 18, rating: 4.9, reviews: 156, featured: 0, is_new: 1,
    short: 'Le roi du jeu grâce au 3D V-Cache, socket AM5.',
    description: 'Avec ses 96 Mo de 3D V-Cache, le Ryzen 7 7800X3D domine les benchmarks gaming tout en restant économe en énergie. Le choix évident pour une machine dédiée au jeu.',
    specs: { 'Cœurs / Threads': '8 / 16', 'Fréquence': '4,2 GHz base / 5,0 GHz boost', 'Cache': '96 Mo 3D V-Cache', 'Socket': 'AM5', 'TDP': '120 W', 'Mémoire': 'DDR5-5200', 'Garantie': '3 ans' },
    highlights: ['3D V-Cache 96 Mo', 'Excellent en jeu et économe', 'Plateforme AM5 durable', 'Ventirad non inclus'],
    images: 2
  },
  {
    slug: 'corsair-vengeance-ddr5-32go', name: 'Vengeance DDR5 32 Go 6000', brand: 'corsair', category: 'composants',
    sku: 'COR-CMK32GX5M2-6000', price: 12900, stock: 40, rating: 4.6, reviews: 112,
    short: 'Kit 2 × 16 Go DDR5-6000 CL30, profil EXPO/XMP.',
    description: 'Un kit DDR5-6000 CL30 optimisé pour les plateformes AM5 et Intel. Dissipateurs aluminium bas profil, compatible XMP 3.0 et EXPO.',
    specs: { 'Capacité': '32 Go (2 × 16 Go)', 'Fréquence': '6000 MHz', 'Latence': 'CL30-36-36-76', 'Tension': '1,35 V', 'Profil': 'AMD EXPO + Intel XMP 3.0', 'Garantie': 'Limitée à vie' },
    highlights: ['CL30 optimisé Ryzen', 'Dissipateur bas profil', 'EXPO et XMP 3.0', 'Garantie à vie'],
    images: 2
  },
  {
    slug: 'samsung-990-pro-2to', name: 'SSD 990 Pro 2 To', brand: 'samsung', category: 'composants',
    sku: 'SAM-MZ-V9P2T0', price: 17900, old_price: 20900, stock: 31, rating: 4.8, reviews: 204,
    short: 'NVMe PCIe 4.0 jusqu’à 7450 Mo/s, parfait PS5.',
    description: 'Le 990 Pro exploite le PCIe 4.0 pour des débits jusqu’à 7450 Mo/s en lecture. Idéal pour les jeux, la vidéo 4K et la PS5 (dissipateur recommandé).',
    specs: { 'Capacité': '2 To', 'Interface': 'PCIe 4.0 NVMe M.2', 'Lecture séquentielle': 'Jusqu’à 7450 Mo/s', 'Écriture séquentielle': 'Jusqu’à 6900 Mo/s', 'TBW': '1200 To', 'Format': 'M.2 2280', 'Garantie': '5 ans' },
    highlights: ['7450 Mo/s en lecture', 'Compatible PS5', 'Contrôleur Samsung Pascal', 'Garantie 5 ans'],
    images: 2
  },
  {
    slug: 'corsair-rm850e', name: 'Alimentation RM850e 850 W', brand: 'corsair', category: 'composants',
    sku: 'COR-CP-9020263', price: 12900, stock: 24, rating: 4.7, reviews: 67,
    short: '850 W 80+ Gold, entièrement modulaire, ATX 3.0.',
    description: 'La RM850e est certifiée 80+ Gold, compatible ATX 3.0 et PCIe 5.0 (connecteur 12VHPWR). Mode zéro ventilateur sous faible charge et condensateurs japonais.',
    specs: { 'Puissance': '850 W', 'Certification': '80+ Gold', 'Modularité': 'Entièrement modulaire', 'Norme': 'ATX 3.0, PCIe 5.0', 'Ventilateur': '120 mm mode zéro', 'Garantie': '10 ans' },
    highlights: ['ATX 3.0 et 12VHPWR', 'Mode zéro ventilateur', 'Condensateurs 105 °C', 'Garantie 10 ans'],
    images: 2
  },

  /* ------------------------------ Accessoires ------------------------------ */
  {
    slug: 'logitech-mx-master-3s', name: 'MX Master 3S', brand: 'logitech', category: 'accessoires',
    sku: 'LOG-MX-MASTER-3S', price: 10900, old_price: 11900, stock: 35, rating: 4.8, reviews: 231, featured: 1,
    short: 'La souris productivité de référence : 8K DPI, silencieuse.',
    description: 'Clics 90 % plus silencieux, capteur 8000 DPI utilisable sur verre, molette MagSpeed et connexion multi-appareils. La MX Master 3S est l’outil ultime des créatifs et développeurs.',
    specs: { 'Capteur': 'Darkfield 8000 DPI', 'Boutons': '7 programmables', 'Connexion': 'Bluetooth / Bolt USB', 'Autonomie': 'Jusqu’à 70 jours', 'Compatible': 'Windows, macOS, Linux, iPadOS', 'Poids': '141 g' },
    highlights: ['Silencieuse à 90 %', 'Molette MagSpeed 1000 lignes/s', 'Multi-appareils (3)', 'USB-C charge rapide'],
    images: 2
  },
  {
    slug: 'logitech-g-pro-x-superlight-2', name: 'G Pro X Superlight 2', brand: 'logitech', category: 'accessoires',
    sku: 'LOG-GPXSL2', price: 15900, stock: 21, rating: 4.8, reviews: 119,
    short: 'Souris e-sport 60 g, 32 000 DPI, 95 h d’autonomie.',
    description: 'La souris des champions : 60 g, capteur HERO 2 32 000 DPI, switches hybrides LIGHTFORCE et 95 heures d’autonomie. Sans fil Lightspeed 2 kHz.',
    specs: { 'Capteur': 'HERO 2 32000 DPI', 'Poids': '60 g', 'Connexion': 'Lightspeed 2,4 GHz', 'Autonomie': '95 h', 'Switches': 'Hybrides LIGHTFORCE', 'Compatible': 'PC / Mac' },
    highlights: ['Seulement 60 g', 'Lightspeed 2 kHz', 'Patins PTFE', 'Câble USB-C inclus'],
    images: 2
  },
  {
    slug: 'corsair-k70-rgb-pro', name: 'K70 RGB Pro', brand: 'corsair', category: 'accessoires',
    sku: 'COR-K70RGBPRO', price: 16900, stock: 17, rating: 4.6, reviews: 73,
    short: 'Clavier mécanique Cherry MX, châssis aluminium.',
    description: 'Le K70 RGB PRO associe un châssis aluminium brossé, des switches Cherry MX et un taux d’interrogation de 8000 Hz. Repose-poignet magnétique et molettes multimédia.',
    specs: { 'Type': 'Mécanique filaire', 'Switches': 'Cherry MX Red', 'Format': 'TKL complet (AZERTY FR)', 'Éclairage': 'RGB par touche', 'Polling': '8000 Hz', 'Matériau': 'Aluminium brossé' },
    highlights: ['Switches Cherry MX', 'Polling 8000 Hz', 'Repose-poignet magnétique', 'Mémoire embarquée 8 profils'],
    images: 2
  },
  {
    slug: 'logitech-mx-keys-s', name: 'MX Keys S', brand: 'logitech', category: 'accessoires',
    sku: 'LOG-MX-KEYS-S', price: 10900, old_price: 11900, stock: 28, rating: 4.7, reviews: 84,
    short: 'Clavier productivité rétroéclairé, multi-appareils.',
    description: 'Touches sculptées pour un frappe précise et silencieuse, rétroéclairage intelligent, connexion jusqu’à 3 appareils et raccourcis Logi Options+. Le compagnon idéal du bureau.',
    specs: { 'Type': 'Membrane silencieuse', 'Connexion': 'Bluetooth / Bolt USB', 'Autonomie': 'Jusqu’à 10 jours (rétroéclairage)', 'Compatibilité': 'Windows, macOS, Linux', 'Format': 'AZERTY FR', 'Poids': '810 g' },
    highlights: ['Frappe silencieuse', 'Rétroéclairage intelligent', '3 appareils en mémoire', 'Châssis aluminium'],
    images: 2
  },
  {
    slug: 'corsair-virtuoso-xt', name: 'Virtuoso RGB Wireless XT', brand: 'corsair', category: 'accessoires',
    sku: 'COR-VIRTUOSO-XT', price: 22900, stock: 13, rating: 4.5, reviews: 51,
    short: 'Casque sans fil 7.1, Bluetooth et 60 mm.',
    description: 'Un casque premium en aluminium avec transducteurs 50 mm, audio spatial Dolby Atmos, Bluetooth simultané et micro omnidirectionnel détachable.',
    specs: { 'Transducteurs': '50 mm néodyme', 'Audio': '7.1 Dolby Atmos', 'Connexion': '2,4 GHz / Bluetooth / USB-C', 'Autonomie': 'Jusqu’à 60 h', 'Micro': 'Omnidirectionnel détachable', 'Poids': '382 g' },
    highlights: ['Audio spatial Dolby Atmos', 'Double connexion simultanée', 'Autonomie 60 h', 'Mémoire interne 3 profils'],
    images: 2
  },
  {
    slug: 'samsung-t7-shield-2to', name: 'SSD portable T7 Shield 2 To', brand: 'samsung', category: 'accessoires',
    sku: 'SAM-MU-PE2T0', price: 17900, old_price: 19900, stock: 26, rating: 4.8, reviews: 137,
    short: 'SSD externe USB-C 3.2, 1050 Mo/s, IP65.',
    description: 'Emportez vos projets partout : le T7 Shield résiste aux chutes de 3 m et à la poussière (IP65), avec des débits jusqu’à 1050 Mo/s. Compatible PC, Mac, Android et consoles.',
    specs: { 'Capacité': '2 To', 'Interface': 'USB 3.2 Gen 2 (10 Gb/s)', 'Lecture': 'Jusqu’à 1050 Mo/s', 'Résistance': 'IP65, chutes 3 m', 'Compatibilité': 'Windows, macOS, Android, PS5, Xbox', 'Garantie': '3 ans' },
    highlights: ['1050 Mo/s en USB-C', 'Certifié IP65', 'Chiffrement AES 256 bits', 'Câbles USB-C et USB-A inclus'],
    images: 2
  }
];

const reviewsSeed = {
  'macbook-air-13-m3': [
    { author: 'Camille R.', rating: 5, title: 'Parfait pour mes études', body: 'Autonomie impressionnante, je tiens deux jours sans chargeur. L’écran est magnifique.', verified: 1 },
    { author: 'Yanis B.', rating: 5, title: 'Silencieux et rapide', body: 'Je fais du montage léger et du code, aucun ralentissement. Le clavier est un régal.', verified: 1 },
    { author: 'Sophie M.', rating: 4, title: 'Excellent, un peu cher', body: 'Rien à redire sur la qualité, mais prévoyez un hub USB-C.', verified: 0 }
  ],
  'novatech-titan-4070-super': [
    { author: 'Alexandre D.', rating: 5, title: 'Machine impeccable', body: 'Montage très propre, aucun bruit au repos. Je joue en 1440p ultra à plus de 120 fps.', verified: 1 },
    { author: 'Nadia K.', rating: 5, title: 'Service au top', body: 'Livré en 48 h, câblage soigné et Windows déjà configuré. Rien à faire.', verified: 1 },
    { author: 'Thomas L.', rating: 4, title: 'Très bon mais imposant', body: 'Performance au rendez-vous, prévoyez de la place sous le bureau.', verified: 1 }
  ],
  'samsung-odyssey-g7-27': [
    { author: 'Lucas P.', rating: 5, title: 'Le 240 Hz change tout', body: 'En FPS compétitif, la différence est immédiate. Les couleurs sont superbes.', verified: 1 },
    { author: 'Inès F.', rating: 4, title: 'Très bon écran', body: 'Le pied est un peu large, mais l’image est excellente.', verified: 0 }
  ],
  'rog-zephyrus-g14': [
    { author: 'Maxime T.', rating: 5, title: 'Puissant et portable', body: 'Je l’emporte partout, il fait tourner tous mes jeux en 1440p. L’OLED est sublime.', verified: 1 },
    { author: 'Chloé V.', rating: 5, title: 'Parfait pour créer', body: 'Montage 4K sans ralentissement, écran calibré. Un vrai plaisir.', verified: 1 }
  ],
  'amd-ryzen-7-7800x3d': [
    { author: 'Hugo N.', rating: 5, title: 'Le meilleur CPU gaming', body: 'Des gains énormes en simulation et MMO, et il chauffe peu.', verified: 1 },
    { author: 'Sarah G.', rating: 5, title: 'Rapport qualité-prix', body: 'Associé à une B650, c’est la config gaming idéale en 2025.', verified: 1 }
  ],
  'logitech-mx-master-3s': [
    { author: 'Julien A.', rating: 5, title: 'Indispensable', body: 'Mes poignets me remercient. Les clics silencieux sont parfaits au bureau.', verified: 1 },
    { author: 'Emma C.', rating: 5, title: 'Polyvalente', body: 'Je bascule entre mon PC fixe et mon Mac d’un bouton. Génial.', verified: 0 }
  ]
};

const parts = [
  // CPU
  { role: 'cpu', slug: 'intel-i5-14400f', name: 'Intel Core i5-14400F', brand: 'Intel', price: 18900, sort: 1, specs: { 'Cœurs / Threads': '10 / 16', 'Fréquence': '2,5 → 4,7 GHz', 'Socket': 'LGA1700', 'TDP': '65 W' }, meta: { socket: 'LGA1700', tdp: 65, score: 68, igpu: false, ram: 'DDR5' } },
  { role: 'cpu', slug: 'intel-i7-14700k', name: 'Intel Core i7-14700K', brand: 'Intel', price: 42900, sort: 2, specs: { 'Cœurs / Threads': '20 / 28', 'Fréquence': '3,4 → 5,6 GHz', 'Socket': 'LGA1700', 'TDP': '125 W' }, meta: { socket: 'LGA1700', tdp: 125, score: 88, igpu: true, ram: 'DDR5' } },
  { role: 'cpu', slug: 'amd-ryzen-5-7600x', name: 'AMD Ryzen 5 7600X', brand: 'AMD', price: 22900, sort: 3, specs: { 'Cœurs / Threads': '6 / 12', 'Fréquence': '4,7 → 5,3 GHz', 'Socket': 'AM5', 'TDP': '105 W' }, meta: { socket: 'AM5', tdp: 105, score: 76, igpu: true, ram: 'DDR5' } },
  { role: 'cpu', slug: 'amd-ryzen-7-7800x3d', name: 'AMD Ryzen 7 7800X3D', brand: 'AMD', price: 38900, sort: 4, specs: { 'Cœurs / Threads': '8 / 16', 'Fréquence': '4,2 → 5,0 GHz', 'Socket': 'AM5', 'TDP': '120 W' }, meta: { socket: 'AM5', tdp: 120, score: 92, igpu: true, ram: 'DDR5' } },
  { role: 'cpu', slug: 'intel-i9-14900k', name: 'Intel Core i9-14900K', brand: 'Intel', price: 58900, sort: 5, specs: { 'Cœurs / Threads': '24 / 32', 'Fréquence': '3,2 → 6,0 GHz', 'Socket': 'LGA1700', 'TDP': '125 W' }, meta: { socket: 'LGA1700', tdp: 125, score: 96, igpu: true, ram: 'DDR5' } },
  // Carte mère
  { role: 'motherboard', slug: 'asus-prime-b760m-a', name: 'ASUS Prime B760M-A', brand: 'ASUS', price: 12900, sort: 1, specs: { 'Format': 'Micro-ATX', 'Socket': 'LGA1700', 'Mémoire': 'DDR5', 'Wi-Fi': 'Non' }, meta: { socket: 'LGA1700', ddr: 'DDR5', atx: false, wifi: false, maxRam: 128 } },
  { role: 'motherboard', slug: 'msi-mag-b650-tomahawk', name: 'MSI MAG B650 Tomahawk WiFi', brand: 'MSI', price: 21900, sort: 2, specs: { 'Format': 'ATX', 'Socket': 'AM5', 'Mémoire': 'DDR5', 'Wi-Fi': 'Wi-Fi 6E' }, meta: { socket: 'AM5', ddr: 'DDR5', atx: true, wifi: true, maxRam: 128 } },
  { role: 'motherboard', slug: 'gigabyte-b650m-ds3h', name: 'Gigabyte B650M DS3H', brand: 'Gigabyte', price: 13900, sort: 3, specs: { 'Format': 'Micro-ATX', 'Socket': 'AM5', 'Mémoire': 'DDR5', 'Wi-Fi': 'Non' }, meta: { socket: 'AM5', ddr: 'DDR5', atx: false, wifi: false, maxRam: 128 } },
  { role: 'motherboard', slug: 'asus-rog-strix-z790-a', name: 'ASUS ROG Strix Z790-A WiFi', brand: 'ASUS', price: 32900, sort: 4, specs: { 'Format': 'ATX', 'Socket': 'LGA1700', 'Mémoire': 'DDR5', 'Wi-Fi': 'Wi-Fi 6E' }, meta: { socket: 'LGA1700', ddr: 'DDR5', atx: true, wifi: true, maxRam: 192 } },
  // GPU
  { role: 'gpu', slug: 'igpu', name: 'Graphique intégré (aucune carte)', brand: '—', price: 0, sort: 0, specs: { 'Type': 'GPU intégré au processeur', 'Usage': 'Bureautique, streaming, jeux légers' }, meta: { tdp: 0, score: 8, length: 0, requiresIgpu: true } },
  { role: 'gpu', slug: 'nvidia-rtx-4060', name: 'NVIDIA GeForce RTX 4060 8 Go', brand: 'NVIDIA', price: 32900, sort: 1, specs: { 'Mémoire': '8 Go GDDR6', 'Boost': '2,46 GHz', 'TDP': '115 W', 'Longueur': '245 mm' }, meta: { tdp: 115, score: 58, length: 245, requiresIgpu: false } },
  { role: 'gpu', slug: 'amd-rx-7800-xt', name: 'AMD Radeon RX 7800 XT 16 Go', brand: 'AMD', price: 54900, sort: 2, specs: { 'Mémoire': '16 Go GDDR6', 'Boost': '2,43 GHz', 'TDP': '263 W', 'Longueur': '280 mm' }, meta: { tdp: 263, score: 74, length: 280, requiresIgpu: false } },
  { role: 'gpu', slug: 'nvidia-rtx-4070-super', name: 'NVIDIA GeForce RTX 4070 Super 12 Go', brand: 'NVIDIA', price: 69900, sort: 3, specs: { 'Mémoire': '12 Go GDDR6X', 'Boost': '2,56 GHz', 'TDP': '220 W', 'Longueur': '305 mm' }, meta: { tdp: 220, score: 82, length: 305, requiresIgpu: false } },
  { role: 'gpu', slug: 'nvidia-rtx-4080-super', name: 'NVIDIA GeForce RTX 4080 Super 16 Go', brand: 'NVIDIA', price: 109900, sort: 4, specs: { 'Mémoire': '16 Go GDDR6X', 'Boost': '2,55 GHz', 'TDP': '320 W', 'Longueur': '336 mm' }, meta: { tdp: 320, score: 94, length: 336, requiresIgpu: false } },
  // RAM
  { role: 'ram', slug: 'ram-16-ddr5', name: '16 Go DDR5-5600', brand: 'Corsair', price: 6900, sort: 1, specs: { 'Capacité': '2 × 8 Go', 'Fréquence': '5600 MHz', 'Type': 'DDR5' }, meta: { ddr: 'DDR5', gb: 16 } },
  { role: 'ram', slug: 'ram-32-ddr5', name: '32 Go DDR5-6000', brand: 'Corsair', price: 11900, sort: 2, specs: { 'Capacité': '2 × 16 Go', 'Fréquence': '6000 MHz', 'Type': 'DDR5' }, meta: { ddr: 'DDR5', gb: 32 } },
  { role: 'ram', slug: 'ram-64-ddr5', name: '64 Go DDR5-6000', brand: 'Corsair', price: 22900, sort: 3, specs: { 'Capacité': '2 × 32 Go', 'Fréquence': '6000 MHz', 'Type': 'DDR5' }, meta: { ddr: 'DDR5', gb: 64 } },
  // Stockage
  { role: 'storage', slug: 'ssd-500', name: 'SSD NVMe 500 Go Gen4', brand: 'Samsung', price: 4900, sort: 1, specs: { 'Capacité': '500 Go', 'Lecture': '3500 Mo/s' }, meta: { gb: 500 } },
  { role: 'storage', slug: 'ssd-1to', name: 'SSD NVMe 1 To Gen4', brand: 'Samsung', price: 7900, sort: 2, specs: { 'Capacité': '1 To', 'Lecture': '5000 Mo/s' }, meta: { gb: 1000 } },
  { role: 'storage', slug: 'ssd-2to', name: 'SSD NVMe 2 To Gen4', brand: 'Samsung', price: 13900, sort: 3, specs: { 'Capacité': '2 To', 'Lecture': '7000 Mo/s' }, meta: { gb: 2000 } },
  { role: 'storage', slug: 'ssd-2to-gen5', name: 'SSD NVMe 2 To Gen5', brand: 'Crucial', price: 18900, sort: 4, specs: { 'Capacité': '2 To', 'Lecture': '12400 Mo/s' }, meta: { gb: 2000 } },
  // Boîtier
  { role: 'case', slug: 'novatech-mesh-air', name: 'NovaTech Mesh Air', brand: 'NovaTech', price: 7900, sort: 1, specs: { 'Format': 'ATX', 'Ventilateurs': '3 × 120 mm ARGB' }, meta: { atx: true, maxGpu: 360 } },
  { role: 'case', slug: 'corsair-4000d', name: 'Corsair 4000D Airflow', brand: 'Corsair', price: 9900, sort: 2, specs: { 'Format': 'ATX', 'Ventilateurs': '2 × 120 mm' }, meta: { atx: true, maxGpu: 360 } },
  { role: 'case', slug: 'fractal-pop-mini', name: 'Fractal Pop Mini', brand: 'Fractal', price: 8900, sort: 3, specs: { 'Format': 'Micro-ATX', 'Ventilateurs': '2 × 120 mm' }, meta: { atx: false, maxGpu: 330 } },
  { role: 'case', slug: 'lian-li-o11d', name: 'Lian Li O11 Dynamic', brand: 'Lian Li', price: 14900, sort: 4, specs: { 'Format': 'ATX', 'Ventilateurs': '3 × 120 mm' }, meta: { atx: true, maxGpu: 420 } },
  // Alimentation
  { role: 'psu', slug: 'psu-550-bronze', name: 'Alimentation 550 W Bronze', brand: 'Corsair', price: 5900, sort: 1, specs: { 'Puissance': '550 W', 'Certification': '80+ Bronze' }, meta: { watts: 550 } },
  { role: 'psu', slug: 'psu-750-gold', name: 'Alimentation 750 W Gold', brand: 'Corsair', price: 9900, sort: 2, specs: { 'Puissance': '750 W', 'Certification': '80+ Gold' }, meta: { watts: 750 } },
  { role: 'psu', slug: 'psu-850-gold', name: 'Alimentation 850 W Gold', brand: 'Corsair', price: 12900, sort: 3, specs: { 'Puissance': '850 W', 'Certification': '80+ Gold' }, meta: { watts: 850 } },
  { role: 'psu', slug: 'psu-1000-platinum', name: 'Alimentation 1000 W Platinum', brand: 'Corsair', price: 17900, sort: 4, specs: { 'Puissance': '1000 W', 'Certification': '80+ Platinum' }, meta: { watts: 1000 } },
  // Refroidissement
  { role: 'cooling', slug: 'air-stock', name: 'Ventirad tour 120 mm', brand: 'NovaTech', price: 2900, sort: 1, specs: { 'Type': 'Air', 'TDP max': '95 W' }, meta: { tdp: 95 } },
  { role: 'cooling', slug: 'bequiet-pure-rock-2', name: 'Be Quiet! Pure Rock 2', brand: 'Be Quiet!', price: 4900, sort: 2, specs: { 'Type': 'Air', 'TDP max': '150 W' }, meta: { tdp: 150 } },
  { role: 'cooling', slug: 'aio-240', name: 'Watercooling AIO 240 mm', brand: 'Corsair', price: 11900, sort: 3, specs: { 'Type': 'AIO', 'TDP max': '250 W' }, meta: { tdp: 250 } },
  { role: 'cooling', slug: 'aio-360', name: 'Watercooling AIO 360 mm', brand: 'Corsair', price: 17900, sort: 4, specs: { 'Type': 'AIO', 'TDP max': '300 W' }, meta: { tdp: 300 } },
  // OS
  { role: 'os', slug: 'os-none', name: 'Sans système d’exploitation', brand: '—', price: 0, sort: 0, specs: { 'Installation': 'Aucune', 'Support': '—' }, meta: {} },
  { role: 'os', slug: 'os-win11-home', name: 'Windows 11 Home', brand: 'Microsoft', price: 11900, sort: 1, specs: { 'Édition': 'Famille', 'Licence': 'OEM liée à la machine' }, meta: {} },
  { role: 'os', slug: 'os-win11-pro', name: 'Windows 11 Pro', brand: 'Microsoft', price: 17900, sort: 2, specs: { 'Édition': 'Professionnelle', 'Licence': 'OEM liée à la machine' }, meta: {} },
  { role: 'os', slug: 'os-ubuntu', name: 'Ubuntu 24.04 LTS', brand: 'Canonical', price: 0, sort: 3, specs: { 'Édition': 'LTS', 'Licence': 'Libre' }, meta: {} }
];

const coupons = [
  { code: 'BIENVENUE10', type: 'percent', value: 10, min: 0, description: '-10 % sur votre première commande' },
  { code: 'TECH50', type: 'fixed', value: 5000, min: 100000, description: '-50 € dès 1 000 € d’achat' },
  { code: 'NOVA15', type: 'percent', value: 15, min: 200000, description: '-15 % dès 2 000 € d’achat' }
];

export function initDatabase(db) {
  db.exec(SCHEMA);
  const count = db.prepare('SELECT COUNT(*) AS n FROM products').get().n;
  if (count > 0) return false;

  const insertCategory = db.prepare('INSERT INTO categories (slug, name, description, image, sort_order) VALUES (?, ?, ?, ?, ?)');
  const categoryIds = {};
  for (const c of categories) {
    const res = insertCategory.run(c.slug, c.name, c.description, `/media/categories/${c.slug}.svg`, c.sort_order);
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
      p.featured ? 1 : 0, p.is_new ? 1 : 0, p.category === 'composants' ? 36 : 24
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
    insertPart.run(part.role, part.slug, part.name, part.brand, part.price, JSON.stringify(part.specs), JSON.stringify(part.meta), part.sort);
  }

  const insertCoupon = db.prepare('INSERT INTO coupons (code, type, value, min_subtotal_cents, description) VALUES (?, ?, ?, ?, ?)');
  for (const c of coupons) insertCoupon.run(c.code, c.type, c.value, c.min, c.description);

  const insertUser = db.prepare('INSERT INTO users (email, password_hash, first_name, last_name, phone, role) VALUES (?, ?, ?, ?, ?, ?)');
  insertUser.run('admin@novatech.fr', hashPassword('Admin1234!'), 'Admin', 'NovaTech', '01 84 80 12 00', 'admin');
  const demoId = Number(insertUser.run('demo@novatech.fr', hashPassword('Demo1234!'), 'Camille', 'Martin', '06 12 34 56 78', 'customer').lastInsertRowid);

  const order1 = Number(db.prepare(`
    INSERT INTO orders (number, user_id, email, first_name, last_name, phone, address, postal_code, city,
      shipping_method, shipping_cents, subtotal_cents, discount_cents, total_cents, coupon_code, payment_method,
      status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run('NVT-2025-1042', demoId, 'demo@novatech.fr', 'Camille', 'Martin', '06 12 34 56 78',
    '12 rue des Lilas', '75011', 'Paris', 'standard', 0, 179900, 0, 179900, null, 'card', 'delivered',
    new Date(now - 86400000 * 21).toISOString().replace('T', ' ').slice(0, 19),
    new Date(now - 86400000 * 16).toISOString().replace('T', ' ').slice(0, 19)).lastInsertRowid);

  const getOrderItem = db.prepare('SELECT id, name, sku, image, price_cents FROM products WHERE slug = ?');
  for (const slug of ['rog-zephyrus-g14']) {
    const prod = getOrderItem.get(slug);
    db.prepare('INSERT INTO order_items (order_id, product_id, name, sku, image, unit_price_cents, quantity) VALUES (?, ?, ?, ?, ?, ?, 1)')
      .run(order1, prod.id, prod.name, prod.sku, prod.image, prod.price_cents);
  }
  const insertEvent = db.prepare('INSERT INTO order_events (order_id, status, message, created_at) VALUES (?, ?, ?, ?)');
  insertEvent.run(order1, 'pending', 'Commande enregistrée', new Date(now - 86400000 * 21).toISOString().replace('T', ' ').slice(0, 19));
  insertEvent.run(order1, 'paid', 'Paiement confirmé', new Date(now - 86400000 * 21).toISOString().replace('T', ' ').slice(0, 19));
  insertEvent.run(order1, 'shipped', 'Colis expédié — suivi 6A12NVT4589', new Date(now - 86400000 * 18).toISOString().replace('T', ' ').slice(0, 19));
  insertEvent.run(order1, 'delivered', 'Colis livré', new Date(now - 86400000 * 16).toISOString().replace('T', ' ').slice(0, 19));

  const order2 = Number(db.prepare(`
    INSERT INTO orders (number, user_id, email, first_name, last_name, phone, address, postal_code, city,
      shipping_method, shipping_cents, subtotal_cents, discount_cents, total_cents, coupon_code, payment_method,
      status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run('NVT-2025-1178', demoId, 'demo@novatech.fr', 'Camille', 'Martin', '06 12 34 56 78',
    '12 rue des Lilas', '75011', 'Paris', 'express', 990, 36900, 3690, 34200, 'BIENVENUE10', 'card', 'shipped',
    new Date(now - 86400000 * 3).toISOString().replace('T', ' ').slice(0, 19),
    new Date(now - 86400000 * 2).toISOString().replace('T', ' ').slice(0, 19)).lastInsertRowid);

  for (const [slug, qty] of [['samsung-odyssey-g7-27', 1], ['logitech-mx-master-3s', 1]]) {
    const prod = getOrderItem.get(slug);
    db.prepare('INSERT INTO order_items (order_id, product_id, name, sku, image, unit_price_cents, quantity) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(order2, prod.id, prod.name, prod.sku, prod.image, prod.price_cents, qty);
  }
  insertEvent.run(order2, 'pending', 'Commande enregistrée', new Date(now - 86400000 * 3).toISOString().replace('T', ' ').slice(0, 19));
  insertEvent.run(order2, 'paid', 'Paiement confirmé', new Date(now - 86400000 * 3).toISOString().replace('T', ' ').slice(0, 19));
  insertEvent.run(order2, 'shipped', 'Colis expédié — suivi 6A12NVT7821', new Date(now - 86400000 * 2).toISOString().replace('T', ' ').slice(0, 19));

  db.prepare("UPDATE orders SET tracking_number = '6A12NVT7821' WHERE id = ?").run(order2);
  db.prepare("UPDATE orders SET tracking_number = '6A12NVT4589' WHERE id = ?").run(order1);

  db.prepare('INSERT INTO newsletter (email) VALUES (?)').run('camille@example.com');

  return true;
}
