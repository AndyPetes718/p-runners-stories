// UDSEENDE på figurerne i selve banen: ret hår, hud og tøj her.
//
// hair:   crew (kort i siderne, længere på toppen) | spiky | neat | dark | long | brown | cap | beanie | hood | balaclava
// outfit: jacket (åben jakke) | suit | hoodie | tee | dress
// scale:  højde i forhold til de andre, slim: hvor bred kroppen er (1 = normal), round: hvor bredt hovedet er
// extra:  shades | glasses | earpiece | headset | cargo (lommer) | rolled (opsmøgede ærmer) | wristband (kun på den ene arm) | long (lang frakke)
// weapon: pistol | smg | shotgun | rifle
// Hver tøjdel har [farve, lys kant, skygge]
const fair = ['#f2c7a0', '#ffe0c0', '#c78f6d'], olive = ['#cf9a70', '#e8bb90', '#9c6a48'];
const blond = ['#d9b566', '#f6dd94', '#a07f3c'], black = ['#23252f', '#4a5064', '#14151c'];

const LOOKS = {
  anders: {
    name: 'Anders', color: '#ffd36b', hair: 'crew', hairCol: blond, skin: fair, outfit: 'jacket', extra: 'shades', weapon: 'pistol',
    top: ['#2a2d39', '#5a6178', '#171922'], shirt: '#101118', leg: ['#1f212a', '#40465a', '#13141a'], shoe: '#15161c', sole: '#d8dbe2',
  },
  pablo: {
    name: 'Pablo', color: '#ff5a5a', round: 1.13, hair: 'dark', hairCol: ['#1d1a20', '#454050', '#0e0c10'], skin: olive, outfit: 'jacket', extra: 'cargo rolled wristband', weapon: 'smg',
    top: ['#1d1e26', '#727a90', '#0f1015'], shirt: '#7d8088', leg: ['#6d6f77', '#94979f', '#4a4c54'], shoe: '#17171c', sole: '#2b2b33',
  },
  direktor: {
    name: 'Direktøren', color: '#c9d0e4', hair: 'neat', hairCol: blond, skin: fair, outfit: 'suit', extra: '', weapon: 'pistol',
    top: ['#6b6e78', '#989ca8', '#484b55'], shirt: '#121319', leg: black, shoe: '#0e0f14', sole: '#0e0f14',
  },
  bob: {
    name: 'Bob', color: '#7fd07a', hair: 'hood', hairCol: ['#2c3350', '#4d5780', '#1b2036'], skin: fair, outfit: 'hoodie', extra: '', weapon: 'pistol',
    top: ['#2c3350', '#4d5780', '#1b2036'], shirt: '#c9cedd', leg: ['#4f7a45', '#75a765', '#34532d'], shoe: '#1b1c24', sole: '#c9cedd',
  },
  martin: {
    name: 'Martin', color: '#6fe08a', hair: 'brown', hairCol: ['#6b4229', '#966443', '#442817'], skin: fair, outfit: 'tee', extra: 'glasses headset', weapon: 'pistol',
    top: black, shirt: '#14151c', leg: ['#343c52', '#525d7a', '#222838'], shoe: '#1b1c24', sole: '#d8dbe2',
  },
  esmeralda: {
    name: 'Esmeralda', color: '#ff9cc2', hair: 'long', hairCol: ['#3b231b', '#66402f', '#24140f'], skin: fair, outfit: 'dress', extra: '', weapon: 'pistol',
    top: ['#1b1c25', '#474c5f', '#101117'], shirt: '#1b1c25', leg: fair, shoe: '#14151c', sole: '#14151c',
  },
  hoej: {
    name: 'Håndlanger', color: '#d9b48a', slim: 0.8, hair: 'neat', hairCol: ['#6e4a30', '#94694a', '#47301f'], skin: fair, outfit: 'jacket', extra: 'long', weapon: 'pistol', scale: 1.26,
    top: ['#20222b', '#5a6178', '#101117'], shirt: '#14151c', leg: black, shoe: '#0e0f14', sole: '#2b2b33',
  },
  tjener: { name: 'Tjeneren', color: '#e8dcc4', hair: 'neat', hairCol: ['#c9551f', '#ef8644', '#8a3712'], skin: fair, outfit: 'tee', extra: '', weapon: 'pistol', top: black, shirt: '#fff', leg: black, shoe: '#0e0f14', sole: '#0e0f14' },
};
// Lejemorderne skifter mellem disse udseender
const HENCH = [
  { name: 'Lejemorder', color: '#c5cce0', hair: 'neat', hairCol: ['#2a211d', '#4d3d35', '#17110f'], skin: fair, outfit: 'suit', extra: 'shades', weapon: 'pistol',
    top: ['#2b2f3d', '#535a70', '#191c26'], shirt: '#e4e6ec', leg: ['#2b2f3d', '#474e62', '#191c26'], shoe: '#0f1015', sole: '#0f1015' },
  { name: 'Lejemorder', color: '#c5cce0', hair: 'hood', hairCol: ['#4a4d58', '#717686', '#2f313a'], skin: olive, outfit: 'hoodie', extra: '', weapon: 'pistol',
    top: ['#4a4d58', '#717686', '#2f313a'], shirt: '#b04a42', leg: ['#23252f', '#434859', '#14151c'], shoe: '#8c2f35', sole: '#e4e6ec' },
  { name: 'Lejemorder', color: '#c5cce0', hair: 'beanie', hairCol: ['#7a2f33', '#a84a4c', '#521d21'], skin: fair, outfit: 'jacket', extra: '', weapon: 'pistol',
    top: ['#4b5236', '#6f7850', '#313622'], shirt: '#22242c', leg: ['#3a3f55', '#59607c', '#262a3a'], shoe: '#1c1713', sole: '#6b5a48' },
  { name: 'Lejemorder', color: '#c5cce0', hair: 'balaclava', hairCol: ['#1a1b22', '#3b3e4b', '#0e0f13'], skin: fair, outfit: 'jacket', extra: 'cargo', weapon: 'pistol',
    top: ['#2f3a47', '#526274', '#1d242d'], shirt: '#1a1b22', leg: ['#4a4a45', '#6b6b64', '#30302c'], shoe: '#15161b', sole: '#15161b' },
  { name: 'Lejemorder', color: '#c5cce0', hair: 'cap', hairCol: ['#23314f', '#40557f', '#151e32'], skin: olive, outfit: 'tee', extra: 'cargo', weapon: 'pistol',
    top: ['#5c5f6b', '#858997', '#3c3e47'], shirt: '#5c5f6b', leg: ['#2f3a2c', '#4e5f49', '#1e261c'], shoe: '#15161b', sole: '#15161b' },
];
