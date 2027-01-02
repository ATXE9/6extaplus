// Oyunun bütün ayarları burada. Dengeyi değiştirmek için yalnızca bu dosya yeter.
// Menüde seçilebilen maç süreleri (dakika). 1 dakika hızlı deneme içindir.
export const DAKIKALAR = [1, 2, 3, 5, 10, 15, 20];
// Seçilen süreye göre evrelerin başladığı KALAN saniyeler. 10 dakikada: 5:00 yaklaşma, 3:00 bomba.
export function sureKur(dk) {
  if (dk <= 1) return { toplam: 60, yaklasma: 50, bomba: 42, akin: [57], onarim: 5, oran: .15 };
  const t = dk * 60, bomba = Math.max(60, t * .3), yaklasma = Math.max(bomba + 20, t * .5), n = Math.max(2, Math.round(dk * .6)), akin = [];
  for (let i = 0; i < n; i++) akin.push(t * .925 - (t * .925 - bomba * 1.35) * i / (n - 1)); // akınlar bomba evresinden önce biter
  return { toplam: t, yaklasma, bomba, akin, onarim: Math.max(8, Math.min(20, t / 30)), oran: Math.min(1, t / 600) };
}
export const ZORLUK = {
  // hiz: yürüme, isabet: 0-1, hasar, gecikme: bombayı almadan önce bekleme (sn),
  // eskort: taşıyıcının yanındaki köylü, cozucu: bombaya koşan bot, takim: birlikte hareket
  kolay:  { ad: 'Kolay',  hiz: 3.5, isabet: .35, hasar: 5,  bekleme: 1.5,  gecikme: 45, eskort: 0, cozucu: 1, cozme: 6,   akin: 2, pilot: 1, fuze: 16, kacis: .1, kule: 0, tepki: .7,  takim: false },
  normal: { ad: 'Normal', hiz: 4.4, isabet: .55, hasar: 7,  bekleme: 1.1,  gecikme: 15, eskort: 2, cozucu: 2, cozme: 5.5, akin: 3, pilot: 1, fuze: 13, kacis: .3, kule: 1, tepki: .4,  takim: false },
  zor:    { ad: 'Zor',    hiz: 5.2, isabet: .85, hasar: 10, bekleme: .75,  gecikme: 0,  eskort: 4, cozucu: 4, cozme: 3.2, akin: 4, pilot: 2, fuze: 6.5, kacis: .5, kule: 2, tepki: .2,  takim: true },
};
export const DOST = { hiz: 4.4, isabet: .6, hasar: 8, bekleme: 1.05, cozucu: 2, cozme: 4.5, fuze: 18, kacis: .3, tepki: .35 };
export const OYUNCU = { can: 100, hiz: 5.6, dogus: 4, cozme: 2.2 };
export const UCUS = { temel: 16, enAz: 7, enCok: 30, itis: 13, kalkis: 9, bot: 3.1, halka: 12 }; // kanat: hızlar blok/sn
export const BOMBA = { fitil: 10, tutus: 3, tasimaHizi: .86, yerdeKalma: 30, uzaydaKalma: 20, menzil: 2.9, kurmaAlani: 4.5 };
export const KOYLU_CAN = 60, LIDER_CAN = 120, KOYLU_DOGUS = 10;
export const FUZE = { hasar: 38, botHasar: 26, hiz: 27, donus: 3.4, omur: 4.2, menzil: 46, kilit: .7, sarjor: 3, dolum: 5 };
export const TAKLA = { sure: .6, bekleme: 2.5 };
// Köy inşası: bedel kaynak olarak ödenir
export const INSA = {
  kule:   { ad: 'Ok kulesi', bedel: 8, enCok: 3, yazi: 'Yaklaşan ve uçan rakiplere kendiliğinden ateş eder.' },
  duvar:  { ad: 'Duvar', bedel: 6, enCok: 3, yazi: 'Rakibi tek kapıya toplar. 3. seviyede kapı dikenli olur.' },
  kalkan: { ad: 'Bomba kalkanı', bedel: 10, enCok: 2, yazi: 'Rakip bomba 6 saniye daha geç patlar.' },
  guc:    { ad: 'Takım gücü', bedel: 6, enCok: 5, yazi: 'Sen ve köylüler daha sert vurur, köylülerin canı artar.' },
};
export const KULE = { can: 130, menzil: 23, bekleme: 1.15, hasar: 11 }, KALKAN_EK = 6;
export const SILAH = {
  kilic:  { ad: 'Tahta Kılıç',   hasar: 16, bekleme: .42, menzil: 2.7 },
  balta:  { ad: 'Taş Balta',     hasar: 30, bekleme: .62, menzil: 2.9 },
  pala:   { ad: 'Pala',          hasar: 16, bekleme: .5,  menzil: 2.6 },
  parca:  { ad: 'Evren Parçası', hasar: 32, bekleme: .36, mermi: 30, renk: 0xcdb8ff, b: .42 },
  golge:  { ad: 'Gölge Topu',    hasar: 24, bekleme: .4,  mermi: 28, renk: 0xc77bff, b: .4 },
  arbalet:{ ad: 'Arbalet',       hasar: 26, bekleme: .7,  mermi: 36, renk: 0xffe2a0 },
  kristal:{ ad: 'Kristal Tüfek', hasar: 13, bekleme: .2,  mermi: 46, renk: 0x7ff5ff },
};
