// Oyunun bütün ayarları burada. Dengeyi değiştirmek için yalnızca bu dosya yeter.
export const SURE = {
  // saniye: toplam süre, "yaklaşma" ve "bomba" evrelerinin başladığı kalan süre
  normal: { toplam: 600, yaklasma: 300, bomba: 180, akin: [555, 495, 435, 375, 320, 255], onarim: 20 },
  test:   { toplam: 60,  yaklasma: 50,  bomba: 42,  akin: [57], onarim: 5 },
};
export const ZORLUK = {
  // hiz: yürüme, isabet: 0-1, hasar, gecikme: bombayı almadan önce bekleme (sn),
  // eskort: taşıyıcının yanındaki köylü, cozucu: bombaya koşan bot, takim: birlikte hareket
  kolay:  { ad: 'Kolay',  hiz: 3.5, isabet: .35, hasar: 5,  bekleme: 1.5,  gecikme: 45, eskort: 0, cozucu: 1, cozme: 6,   akin: 2, tepki: .7,  takim: false },
  normal: { ad: 'Normal', hiz: 4.4, isabet: .6,  hasar: 8,  bekleme: 1.05, gecikme: 15, eskort: 2, cozucu: 2, cozme: 4,   akin: 3, tepki: .4,  takim: false },
  zor:    { ad: 'Zor',    hiz: 5.2, isabet: .85, hasar: 10, bekleme: .75,  gecikme: 0,  eskort: 3, cozucu: 4, cozme: 3.2, akin: 4, tepki: .2,  takim: true },
};
export const DOST = { hiz: 4.4, isabet: .6, hasar: 8, bekleme: 1.05, cozucu: 2, cozme: 4.5, tepki: .35 };
export const OYUNCU = { can: 100, hiz: 5.6, dogus: 4, cozme: 2.2 };
export const UCUS = { temel: 16, enAz: 7, enCok: 30, itis: 13, kalkis: 9, bot: 3.1, halka: 12 }; // kanat: hızlar blok/sn
export const BOMBA = { fitil: 10, tutus: 3, tasimaHizi: .86, yerdeKalma: 30, uzaydaKalma: 20, menzil: 2.9, kurmaAlani: 4.5 };
export const KOYLU_CAN = 60, LIDER_CAN = 120, KOYLU_DOGUS = 10;
export const KAYNAK_SEVIYE = 8, EN_COK_SEVIYE = 5;
export const SILAH = {
  kilic:  { ad: 'Tahta Kılıç',   hasar: 16, bekleme: .42, menzil: 2.7 },
  balta:  { ad: 'Taş Balta',     hasar: 30, bekleme: .62, menzil: 2.9 },
  arbalet:{ ad: 'Arbalet',       hasar: 26, bekleme: .7,  mermi: 36, renk: 0xffe2a0 },
  kristal:{ ad: 'Kristal Tüfek', hasar: 13, bekleme: .2,  mermi: 46, renk: 0x7ff5ff },
};
