// De fire sværhedsgrader. Alle tal ganges på spillets grundtal, så 1 er det sværeste. Valget gemmes sammen med de andre indstillinger.
// skade: hvor hårdt du bliver ramt. vagtHp og bossHp: hvor meget de kan tage. tid: hvor længe vagterne løfter armen, sigter og venter.
// syn: hvor langt vagterne ser. klog: hvor ofte de parerer, rammer rigtigt og slår igen. ro: hvor længe bosserne venter mellem angreb.
// kombi: flest slag i træk fra en boss. liv: flest liv til direktøren. kasse: hvor tit en vagt taber førstehjælp
const GRADES = [
  { name: 'Nemt', text: 'Manus-forfatteren hjælper dig så godt han kan.', skade: 0.4, vagtHp: 0.6, bossHp: 0.6, tid: 1.7, syn: 0.8, klog: 0.4, ro: 2.4, kombi: 2, liv: 2, kasse: 0.55 },
  { name: 'Mellem', text: 'Perfectly balanced, as all things should be', skade: 0.7, vagtHp: 0.8, bossHp: 0.82, tid: 1.3, syn: 0.9, klog: 0.72, ro: 1.45, kombi: 3, liv: 3, kasse: 0.45 },
  { name: 'Svært', text: 'In hard mode, the writer can\'t hear you', skade: 0.88, vagtHp: 0.92, bossHp: 0.93, tid: 1.12, syn: 1, klog: 0.88, ro: 1.15, kombi: 4, liv: 3, kasse: 0.35 },
  { name: 'Legendarisk', text: 'Selv Bully Maguire synes det er synd for dig', skade: 1, vagtHp: 1, bossHp: 1, tid: 1, syn: 1, klog: 1, ro: 1, kombi: 9, liv: 3, kasse: 0.3 },
];
const grad = () => GRADES[G.settings.grad] || GRADES[1];
const gradNavn = () => 'Sværhedsgrad: ' + grad().name;
const nextGrad = () => G.audio.set('grad', (GRADES.indexOf(grad()) + 1) % GRADES.length);