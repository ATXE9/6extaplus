// Ek oyun modları: Kuşatma, Hiçhan Sensin ve Öbür Taraf (karşı evrenin başkanının hikâyesi).
import * as THREE from '../lib/three.module.min.js';
import { BLOK, blok, TAHTYERI, KAPSUL, MERKEZ, ATOLYE, HALKA, ADA0, ADA1, GY, durakY, carpar, gorur, bosYer, sarayMod, ozelAyar, gecirAyar } from './dunya.js';
import { ZORLUK, OYUNCU, SILAH, KOYLU_DOGUS, FUZE, sureKur } from './ayarlar.js';
import { Model, kutular } from './karakter.js';
import { BOLUM, EK } from './hikaye.js';
import { farkCoz } from './ozel.js';
import { cal, evreAyar } from './ses.js';
import { giris } from './kontrol.js';
import { YENI } from './hayat.js';

export const MODLAR = {
  klasik: { ad: 'Bomba Savaşı', yazi: 'Bombayı öbür evrene uçur, kendi köyünü koru. Hikâye buradan başlar.' },
  kusatma: { ad: 'Kuşatma', yazi: 'Dalga dalga gelen düşmandan kristali koru, köyü güçlendir. Son dalgada Hiçhan gelir.' },
  hichan: { ad: 'Hiçhan Sensin', yazi: 'Hiçhan ol. Süre bitmeden iki dünyanın kristalini de kır.' },
  meydan: { ad: 'Meydan Savaşı', yazi: '30\'a 30 iki ordu, komutan sensin. Saldır, savun ya da peşine tak. Üç bayrağı tutan kazanır.' },
  karanlik: { ad: 'Gece Kralı Sensin', yazi: 'Gece Kralı ol. Fenerleri söndürdükçe güçlen, gölge asker çağır. Şafaktan önce köyü karart.' },
  hayat: { ad: 'Hayatta Kalma', yazi: 'Issız adada odun ve taş topla, evini kur. Gece gelen gölgelere dayan.' },
  bkule: { ad: 'Boss Kulesi', yazi: 'Her katta daha güçlü bir boss. Her kattan sonra bir güç seç, tepeye çık.' },
  zemin: { ad: 'Zemin Çöküyor', yazi: 'Bastığın blok düşer. Durma, rakipleri it, son kalan sen ol.' },
  sakla: { ad: 'Saklambaç', yazi: 'Fıçı, çalı ya da sandık ol, arayıcılardan saklan. İstersen sen ara.' },
  turnuva: { ad: 'Büyük Turnuva', yazi: '30\'a 30 iki takım, her raunt başka bir oyun. 2 ya da 15 raunt. Elenme, hayatta kalan son kişi ol.' },
  lider: { ad: 'Öbür Taraf', yazi: 'Karşı evrenin başkanı hafızasını yitirmiş. Kararları sen ver. Yıllar sonrasına uzanan üç son var.' },
  halka: { ad: 'Halka Yarışı', yazi: 'Mini oyun: kanatlarla halkalardan geç, seri yap, üç rakibi geride bırak.' },
  // tek: turnuvadaki oyun, 60 kişiyle tek başına oynanır (OYUN listesindeki anahtar)
  itis: { tek: 1, ad: 'İtiş Kakış', yazi: '60 kişi küçülen arenada. Rakipleri kenardan aşağı it, son kalan sen ol.' },
  bomba: { tek: 1, ad: 'Sıcak Bomba', yazi: '60 kişi, elden ele bomba. Sendeyse birine değ, patlarken sende kalmasın.' },
  kristal: { tek: 1, ad: 'Kristal Kapma', yazi: '30\'a 30 takım oyunu. Kristal topla, Vur\'la rakibinkini kap, elenme.' },
  boss: { tek: 1, ad: 'Boss Dalgası', yazi: 'Kule Efendisi yere vurur, dalga gelir. Zıpla, 60 kişiden son kalan ol.' },
  gece: { tek: 1, ad: 'Gölge Gecesi', yazi: 'Gölgeler 60 kişiyi kovalıyor, dokundukları elenir. Kaç, son kalan sen ol.' },
};
export const SONLAR = { demirci2: 'Kralın Demircisi', hesap: 'Hesaplaşma', birlik2: 'Kralın Muhafızı' };
const PARCA = { x0: 12, x1: 54, z0: 13, z1: 52 };
const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rast = (a, b) => a + Math.random() * (b - a), sik = (v, a, b) => Math.max(a, Math.min(b, v)), sec = l => l[Math.random() * l.length | 0];
const olcek = (dk, l) => l[dk <= 1 ? 0 : dk <= 2 ? 1 : dk <= 3 ? 2 : dk <= 5 ? 3 : dk <= 10 ? 4 : dk <= 15 ? 5 : 6];
const MOR = 0xe4dcff, YARALI = { x: 31.5, z: 28.5 }, KORAD = { kral: 'Kral', usta: 'Usta', kapsul: 'Kapsül', yarali: 'Yaralı' };

// ---- Öbür Taraf: üç yol, her yolda sırayla açılan altı görev ----
const YOL = {
  demir: [
    { ad: 'Cevher topla', sec: ['Ustaya yardım et', 'Ocak için cevher topla'], tip: 'topla', tur: 'cevher', n: n => n, don: true, bitti: 'Örs Usta cevheri tarttı, gülümsedi. "Elin yatkın. Kim olduğunu bilmesen de elin biliyor." Ateşin sıcağı içini ısıttı.' },
    { ad: 'Örste demir döv', sec: ['Ocağın başına geç', 'Örste demir döv'], tip: 'vur', n: n => n + 5, bitti: 'Her vuruşta bir şey aklına geldi: çayırda koşan çocuklar, senin adını seslenen köylüler. Orada savaş yoktu.' },
    { ad: 'Aletleri dağıt', sec: ['Köylülere alet götür', 'Yeni evler için aletleri dağıt'], tip: 'dagit', n: () => 4, bitti: 'Köylüler aletleri alınca hemen işe koyuldu. Kimse sana başkan demedi. Kimse senden korkmadı da.' },
    { ad: 'Ocağa odun taşı', sec: ['Gece ocağı sönmesin', 'Ocak için odun topla'], tip: 'topla', tur: 'odun', n: n => n + 2, don: true, bitti: 'Ateş sabaha kadar yandı. Usta anlattı: "Buraya düştüğünde avucunda bir bomba fitili vardı. Attım gitti. Sana lazım değil."' },
    { ad: 'Örs Usta\'yı koru', sec: ['Ocağı savun', 'Muhafızlar ustaya saldırıyor'], tip: 'koru', kor: 'usta', liste: n => 'kkokskoksk'.slice(0, n + 1), bitti: 'Muhafızlar kaçtı. Usta üstünü silkeledi: "Kılıçla da iyisin. Ama çekiçle daha mutlusun, görüyorum."' },
    { ad: 'Kızgın demiri döv', sec: ['Ustalık sınavına gir', 'Yalnızca demir kızgınken vur'], tip: 'vur', sicak: true, n: n => n + 5, bitti: 'Usta çekicini sana uzattı. "Bu babamındı. Artık senin." Hatırlamadığın bir hayat için ilk kez üzülmedin.' }],
  savas: [
    { ad: 'Taç parçalarını bul', sec: ['Kırık tacın peşine düş', 'Muhafızların koruduğu parçaları bul'], tip: 'topla', tur: 'tac', n: n => Math.max(3, n >> 1), koru: 'kko', bitti: 'Parçalar birleşti. Bir anı: turuncu paltolu biri, elinde bombayla senin çayırına uçuyor. İçini öfke kapladı.' },
    { ad: 'Kara muhafızı yen', sec: ['İntikam için güçlen', 'Hiçhan\'ın en iri muhafızını yen'], tip: 'oldur', liste: () => 'dk', bitti: 'Dev muhafız devrildi. Baltası artık senin. Anı büyüdü: çayırın alev alev, turuncu paltolu uzaklaşıyor.', odul: 'balta' },
    { ad: 'Gök nöbetçilerini düşür', sec: ['Göğe meydan oku', 'Uçan nöbetçileri düşür'], tip: 'oldur', liste: n => 'uuuuuuuuu'.slice(0, Math.max(3, n - 1)), bitti: 'Son nöbetçi de düştü. Yukarıdan çayırın eski hâlini gördün. Burada bir taht vardı. Senin tahtın.' },
    { ad: 'İzleri takip et', sec: ['Bombanın izini sür', 'Işık izlerini uçarak takip et'], tip: 'halka', yerler: 1, n: () => 5, bitti: 'İz seni yanık bir taşa götürdü. Bir anı daha: aynı gece sen de bir bomba hazırlatmıştın. Bunu düşünmek istemedin.' },
    { ad: 'Muhafız kampını bas', sec: ['Hiçhan\'ın kampını bas', 'Kamptaki herkesi yen'], tip: 'oldur', liste: n => 'skoskokskoksko'.slice(0, n + 3), bitti: 'Kampta bir harita buldun. Turuncu paltolunun saklandığı yer işaretliydi. Yanında tek bir not: "İzin ver, birbirlerini bitirsinler."' },
    { ad: 'Hiçhan\'ın sınavını geç', sec: ['Hiçhan\'ın sınavına gir', 'Gelen bütün muhafızları yen'], tip: 'oldur', liste: n => 'kkokdskokuskokudk'.slice(0, n + 4), bitti: 'Gökten bir ses geldi: "Güçlüsün. Turuncu paltoluyu yen, sana hafızanı vereyim." Bu, Hiçhan\'ın sesiydi.' }],
  dost: [
    { ad: 'Köylüleri kurtar', sec: ['Yardım çığlığına koş', 'Köylülere saldıran muhafızları yen'], tip: 'oldur', liste: n => 'kokkoskokk'.slice(0, n), bitti: 'Köylü anlattı: "Evrenleri bu hâle getiren Hiçhan. Turuncu paltolu biri de ona karşı savaşıyormuş."' },
    { ad: 'Kayıpları eve getir', sec: ['Kayıp köylüleri ara', 'Bul ve meydana getir'], tip: 'bul', n: n => Math.min(5, Math.max(3, n - 2)), bitti: 'Meydanda herkes birbirine sarıldı. Bir çocuk elini tuttu: "Sen bizim başkanımızdın." Bu söz içine işledi.' },
    { ad: 'Turuncu paltoluyu bul', sec: ['Turuncu paltoluyu ara', 'Işık halkalarını izleyerek uç'], tip: 'halka', n: () => 5, bitti: 'Onu buldun. Önce kılıcını çekti, sonra indirdi. "Ben de her şeyimi kaybettim" dedi. "Senin bombanla. Sen de benimkiyle."' },
    { ad: 'Kapsüle güç topla', sec: ['Kapsülü onar', 'Kristal topla, ocağa getir'], tip: 'topla', tur: 'cevher', n: n => n + 1, don: true, dost: true, bitti: 'Çayırda eski bir iyileşme kapsülü buldunuz. "Savaşta biri yaralanırsa işe yarar" dedi. Kapsülün ışığı yandı.' },
    { ad: 'Birlikte köyü savun', sec: ['Omuz omuza savaş', 'Köyü turuncu paltoluyla savun'], tip: 'oldur', liste: n => 'kkokskoskkokskk'.slice(0, n + 3), dost: true, bitti: 'Sırt sırta savaştınız. Eskiden düşmandınız, artık hanginizin hangi evrenden geldiği önemli değil.' },
    { ad: 'Saray anahtarını al', sec: ['Sarayın anahtarını kap', 'Anahtarı taşıyan devi ve ekibini yen'], tip: 'oldur', liste: n => 'dkokuskokuskdk'.slice(0, n + 3), dost: true, bitti: 'Devin boynundan altın bir anahtar düştü. Hiçhan\'ın sarayının kapısı artık açılabilir.' }],
};
for (const k in EK) YOL[k].splice(-1, 0, ...EK[k]);
const HALKALAR = [[[52, 28, 40], [34, 30, 54], [10, 31, 40], [16, 30, 14], [46, 28, 12]], [[50, 29, 22], [32, 33, 10], [9, 32, 24], [22, 29, 54], [48, 31, 48]], [[54, 30, 32], [44, 34, 52], [24, 32, 56], [8, 34, 32], [30, 31, 9]]];
const FINAL = {
  demir: ['Tacı erit', 'Savaşı bırak, demirci ol'], savas: ['Turuncu paltoluyla hesaplaş', 'Onu bul ve yen'], dost: ['Hiçhan\'a karşı birleşin', 'Turuncu paltoluyla saraya gir'],
};

export const modEkle = {
  bolumAd() { return BOLUM[this.bolum2]?.ad; },
  alan() { return this.taht ? null : this.mod === 'lider' ? PARCA : null; },
  modBasla(mod, zorluk, dk, bolum) {
    this.temizle(); this.mod = mod; this.zorAd = zorluk; this.zor = ZORLUK[zorluk]; this.dk = dk; this.S = sureKur(dk); this.toplam = this.kalan = dk * 60; this.test = dk <= 1;
    if (mod === 'ozel') { this.oz = bolum; ozelAyar({ ...bolum, liste: farkCoz(bolum.fark) }); } const yeni = YENI.includes(mod); if (yeni) ozelAyar(this.oz = this[mod + 'Oz']()); sarayMod(mod === 'ozel' || yeni ? 7 : mod === 'lider' ? 2 : 0); this.sarayda = mod === 'lider' || mod === 'ozel' || yeni; this.dunya.kur(); this.bombalariSifirla();
    Object.assign(this, { taht: false, patron: null, pAlan: null, kahraman: null, gorev: null, olaylar: [], evre: 0, kay: mod === 'kusatma' ? 340 : 0, sars: 0, seviye: 0, kaynak: 0, kilit: null, kilitT: 0, sarjor: FUZE.sarjor, dolum: 0, taklaT: 0, alT: 0, tehdit: 99, kamUz: 5.4, ilkInsa: true, akinSay: 0, sonTur: null, yenilen: 0, istat: { indirilen: 0, dusus: 0 }, yaw: Math.PI / 2, pitch: .16, zamanBitti: false, bitis: 0 });
    this.bolum2 = null; this.dustu = 0; this.dikilecek = []; this.durum = 'mac'; this[mod + 'Basla'](dk, bolum);
  },
  konus(ad, yazi, secenek, sonra) { this.durum = 'konusma'; this.ui.konus(ad, yazi, secenek, i => { this.durum = 'mac'; sonra?.(i); }); },
  modBitir(kazandi, tur) { if (this.durum === 'son') return; this.durum = 'son'; this.sonTur = tur; cal(kazandi ? 'seviye' : 'patla'); evreAyar(0); this.ui.modSon({ mod: this.mod, kazandi, tur }); },
  kristalEkle(t, takim, can) { const m = MERKEZ[t]; this.kristal[t] = { kristal: true, t, takim, x: m.x, y: GY + 2.6, z: m.z, vx: 0, vz: 0, can, canMax: can, muhur: false }; },
  kristalHasar(k, h) {
    if (k.can <= 0 || this.durum !== 'mac') return; const o = this.oyuncu;
    if (k.muhur) { this.parla(k.x, GY + 4, k.z, 0x7fe9ff, 3, 3); if (!(this.zaman - k.uT < 4)) { k.uT = this.zaman; this.ui.duyuru('Kristal mühürlü! Önce savunanları yen', 'uyari', 2.5); } return; }
    if (!k.takim) h *= 1 - this.yapi.kalkan * .2; k.can -= h; this.parla(k.x + rast(-1, 1), GY + rast(3, 6), k.z + rast(-1, 1), k.takim ? 0xffe2c0 : 0xffa63d, 3, 4); cal('kristal', uz(k, o));
    if (!k.takim && !(this.zaman - k.uT < 7)) { k.uT = this.zaman; this.ui.duyuru('Kristale saldırıyorlar!', 'uyari', 2); cal('ikaz'); }
    if (k.can > 0) return; k.can = 0; this.sars = 1.4; cal('patla'); this.parla(k.x, GY + 5, k.z, k.t ? 0xff6fce : 0xffa63d, 60, 10, .35);
    if (this.mod === 'kusatma') return this.kusatmaSon(false);
    for (const v of this.v) if (v.ev === k.t) { v.sil = true; if (v.can > 0) this.parla(v.x, v.y + 1, v.z, MOR, 10, 5); } this.kule = this.kule.filter(q => q.ev !== k.t);
    if (this.kristal.every(q => q.can <= 0)) return this.modBitir(true, 'hichan'); this.ui.duyuru(k.t ? 'Gece çayırı senin! Şimdi köye uç' : 'Köy senin! Şimdi öbür dünyaya uç', 'bomba', 4);
  },

  // ---------- ortak adım ----------
  modAdim(dt) {
    const o = this.oyuncu; if (this.mod === 'hichan') this.hichanGuc(dt); if (this.mod === 'meydan') this.meydanGiris(); if (this.mod === 'karanlik') this.karanlikGiris(dt); if (this.mod === 'hayat') this.hayatGiris(dt); if (this.alt() === 'sakla') this.saklaGiris(dt); else if (this.mod === 'turnuva') giris.bombaBas = giris.fuzeBas = giris.taklaBas = false; if (!this.patron) this.dusenAdim(dt);
    this.oyuncuAdim(dt); const vurdu = o.salla === .28; this.fuzeAdim(dt); this.kuleAdim(dt); this.yolHak = 3;
    let n = 0; for (const v of this.v.filter(v => v.muhafiz && v.can > 0).sort((a, b) => uz(a, o) - uz(b, o))) v.sira = v.silah === 'pala' ? n++ : 0;
    for (const v of this.v) {
      v.bekle -= dt; v.salla -= dt; v.isabet -= dt; v.koruma -= dt; v.takla -= dt; v.fuzeT -= dt;
      if (v.yarisci) continue; if (v.can <= 0) { if (!v.sil && !v.patron) this.modOlu(v, dt); continue; } if (v.patron) continue;
      if (v.don > 0) { v.don -= dt; v.vx = v.vz = 0; v.isabet = .1; if (v.ucus) v.vy = 0; } else if (!v.oyuncu) v.kal ? this.turBot(v, dt) : v.avT ? this.turAvci(v, dt) : v.zem ? this.zeminBot(v, dt) : v.ara ? this.aramaBot(v, dt) : v.sabitD ? this.surt(v, 0, 0, dt) : v.boss ? this.bossAdim(v, dt) : v.ozel && v.havaci ? this.ozelUc(v, dt) : v.usta ? this.usta(v, dt) : v.havaci && !v.muhafiz ? this.havaUc(v, dt) : v.muhafiz ? this.muhafizAdim(v, dt) : v.er && this.mod === 'meydan' ? this.erAdim(v, dt) : this.bot(v, dt); if (v.oyuncu && this.mod === 'hayat') { gecirAyar(BLOK.KAPI); this.fizik(v, dt); gecirAyar(-1); } else this.fizik(v, dt);
    }
    this.v = this.v.filter(v => { if (v.sil) v.model.sil(); return !v.sil; }); this.mermiAdim(dt); this.alinanAdim(dt); if (this.patron) this.patronIsleyis(dt); if (this.durum === 'mac') this[this.mod + 'Isle'](dt, vurdu);
  },
  modOlu(v, dt) {
    if (v.yarisci) return; if (v.oyuncu && this.taht) { if ((v.dogus -= dt) <= 0) this.tahtDon(); return; }
    if (v.er && this.mod === 'karanlik') return this.koyluDon(v, dt); const m = v.canMax; if (this.ozMu() && v.oyuncu) v.dogus = Math.min(v.dogus, 1.5); this.oluAdim(v, dt); if (v.can <= 0) return; v.can = v.canMax = m; if (this.ozMu() && v.oyuncu) this.ozelDogur();
    if (v.ev) { v.x += MERKEZ[1].x - MERKEZ[0].x; if (durakY(v.x, v.z) < 0) { v.x = MERKEZ[1].x + 4; v.z = MERKEZ[1].z; } v.y = durakY(v.x, v.z) + .1; }
    if (v.oyuncu && this.kahraman?.can > 0 && !this.kahraman.boss) { const k = this.kahraman; k.can = Math.min(k.canMax, k.can + k.canMax * .2); this.ui.duyuru('Kalk! O da biraz toparlandı', 'uyari', 2.5); }
  },
  modOldu(e, kim) {
    if (this.mod === 'meydan') return this.meydanOldu(e, kim); if (this.mod === 'karanlik') return this.karanlikOldu(e);
    if (e.ozel) return this.ozelOldu(e); if (e.sabit || e.rol === 'kral' || e === this.gorev?.kor) { e.dogus = Infinity; return; } if (e.sui) { e.sil = true; if (Math.random() < .35) { this.koyAlinan('can', e.x, e.z); this.alinan[this.alinan.length - 1].tek = true; } return; }
    if (e.muhafiz) { if (e.kahraman) e.sil = true; else this.muhafizOldu(e); if (e.sar) this.yenilen = Math.max(0, this.yenilen - 1); return; }
    if (this.mod === 'kusatma' && e.takim) { e.sil = true; this.yenilen++; this.kaynakAl(e.dev ? 5 : 1); if (Math.random() < .12) { this.koyAlinan('can', e.x, e.z); this.alinan[this.alinan.length - 1].tek = true; } return; }
    if (this.mod === 'hichan') { const k = this.kristal[e.ev]; k.olen++; if (k.muhur && k.olen >= this.gerek) { k.muhur = false; cal('seviye'); this.ui.duyuru('Mühür kırıldı! Kristali parçala', 'bomba', 3.5); } e.dogus = 6; return; }
    e.dogus = e.dost ? 7 : KOYLU_DOGUS;
  },
  patronBitti() {
    if (this.mod === 'klasik') { this.durum = 'son'; this.sonTur = 'zafer'; return this.ui.zafer(); }
    if (this.mod === 'kusatma') { this.patron.sil = true; this.patron = null; return; } this.birlikUyku();
  },
  modDusun(v) {
    if (this.mod === 'karanlik') return this.karanlikDusun(v); const o = this.oyuncu; if (v.ozel) return this.ozelDusun(v); if (v.sui || v.avci) { const k = this.gorev?.kor; let h = o.can > 0 && uz(v, o) < (v.avci ? v.oyuncuT > 0 ? 99 : 5 : 4) && Math.abs(v.y - o.y) < 4 ? o : k?.can > 0 ? k : o; if (h.can <= 0) { v.dusman = null; return ['dur']; } v.dusman = h; return ['savas', h]; }
    if (v.muhafiz) return this.muhafizDusun(v); v.dusman = null; v.vurK = false;
    if (v.takip) return uz(v, o) > 2.2 ? ['git', o.x, o.z] : ['dur']; if (v.bekler || v.sabit) return ['dur'];
    const yakin = (t, r) => { let e = null, m = r; for (const q of this.v) if (q.takim === t && q.can > 0 && !q.usta && !(t === 0 && this.mod === 'lider' && !q.oyuncu && !q.dost)) { const d = uz(q, v); if (d < m && (q.patron || Math.abs(q.y - v.y) < 9) && gorur(v.x, v.y + 1.4, v.z, q.x, q.y + 1.2, q.z)) { m = d; e = q; } } return e; };
    if (this.mod === 'kusatma') {
      const K = this.kristal[0]; if (v.takim) { const e = yakin(0, v.dev ? 3 : SILAH[v.silah].mermi ? 12 : 5); if (e) { v.dusman = e; return ['savas', e]; } if (uz(v, K) < 3) { v.vurK = true; return ['dur']; } return ['git', K.x, K.z]; }
      let e = null, m = 24; for (const q of this.v) if (q.takim && q.can > 0) { const d = uz(q, K) + uz(q, v) * .3 + (q.havaci && !SILAH[v.silah].mermi ? 40 : 0); if (d < m) { m = d; e = q; } } if (e) { v.dusman = e; return ['savas', e]; }
    } else if (this.mod === 'hichan') { const ay = v.ev ? o.x > ADA1 - 1 : o.x < ADA0 + 1; if (o.can > 0 && ay && uz(v, o) < 40 && (SILAH[v.silah].mermi || o.y < v.y + 3)) { v.dusman = o; return ['savas', o]; } }
    else if (v.rol === 'kral') { const e = yakin(1, 2.8); if (e) { v.dusman = e; return ['savas', e]; } return uz(v, TAHTYERI) > 1.2 ? ['git', TAHTYERI.x, TAHTYERI.z] : ['dur']; }
    else if (v.dost) { const e = this.patron?.can > 0 ? this.patron : yakin(1, 26); if (e) { v.dusman = e; return ['savas', e]; } if (uz(v, o) > 4) return ['git', o.x, o.z]; return ['dur']; }
    const ev = MERKEZ[v.ev || 0]; if (!v.gez || uz(v, v.gez) < 1.6 || Math.random() < .02) { const a = Math.random() * 6.28, r = rast(3, 11); v.gez = { x: ev.x + Math.cos(a) * r, z: ev.z + Math.sin(a) * r }; if (durakY(v.gez.x, v.gez.z) !== GY + 1) v.gez = { x: ev.x + rast(-4, 4), z: ev.z + rast(-4, 4) }; v.mola = rast(.5, 3); } return ['gez', v.gez.x, v.gez.z];
  },
  havaUc(v, dt) { // kuşatmada kristalin çevresinde dönüp ateş eden uçan düşman
    const K = this.kristal[0], o = this.oyuncu, h = o.can > 0 && uz(v, o) < 13 ? o : K; v.ucus = true; v.yerde = false; v.aci = (v.aci ?? Math.random() * 6.28) + dt * .4; const x = K.x + Math.cos(v.aci) * 11, z = K.z + Math.sin(v.aci) * 11, y = GY + 9 + Math.sin(v.aci * 2.3) * 1.5, a = 1 - Math.exp(-dt * 2.5), dx = x - v.x, dy = y - v.y, dz = z - v.z, D = Math.hypot(dx, dy, dz) || 1, q = Math.min(this.zor.hiz * 1.7, D * 2);
    v.vx += (dx / D * q - v.vx) * a; v.vy += (dy / D * q - v.vy) * a; v.vz += (dz / D * q - v.vz) * a; v.dusman = h; v.is = ['uc'];
    if (h === o) return this.botSaldir(v, o, this.zor, dt); v.yon = Math.atan2(h.x - v.x, h.z - v.z); if (v.bekle <= 0 && uz(v, K) < 17) { v.bekle = this.zor.bekleme * 1.8; this.ates(v, [K.x - v.x, GY + 5 - v.y - 1.35, K.z - v.z], SILAH.arbalet, this.zor.hasar); }
  },

  // ---------- Kuşatma ----------
  kusatmaBasla(dk) {
    this.kristalEkle(0, 0, dk < 3 ? 1500 : 900); this.oyuncu = this.ekle('oyuncu', 0, 36.5, 32.5); this.oyuncu.silahlar = ['kilic']; const s = ['balta', 'arbalet', 'kilic', 'arbalet'];
    for (let i = 0; i < 4; i++) this.ekle('biz', 0, 38, 27 + i * 4, { no: i, silah: s[i] }); this.ekle('biz', 0, ATOLYE[0].x + 1.6, ATOLYE[0].z, { no: 4, usta: true });
    this.koyAlinan('balta', 24.5, 19.5); this.koyAlinan('arbalet', 39.5, 43.5); this.koyAlinan('kristal', 16.5, 32.5); for (let i = 0; i < 8; i++) { const p = bosYer(0); this.koyAlinan(i % 2 ? 'odun' : 'cevher', p.x, p.z); } for (let i = 0; i < 4; i++) { const p = bosYer(0); this.koyAlinan('can', p.x, p.z); }
    this.kaynak = 8; this.dalgaTop = olcek(dk, [3, 4, 6, 8, 14, 18, 22]); this.dalgaNo = 0; this.dalT = Math.min(18, this.toplam / this.dalgaTop * .4); this.dalAra = (this.toplam - this.dalT) / this.dalgaTop; this.gelen = []; this.gelT = 0; this.temiz = true; this.pAlan = { x0: 16, x1: 44, z0: 18, z1: 47 };
    evreAyar(0); this.ui.duyuru('Düşman doğudan gelecek. Kristali koru, İnşa ile köyü güçlendir', 'iyi', 4.5);
  },
  yeniDalga() {
    const i = ++this.dalgaNo, N = this.dalgaTop, p = i / N, son = i === N, n = Math.min(14, Math.round((this.zor.akin + 1 + p * 8 + i * .25) * (N < 5 ? .7 : 1))), l = []; this.dalT = this.dalAra; this.temiz = false;
    for (let k = 0; k < (son ? n * .6 : n); k++) l.push(p > .5 && k % 5 === 4 ? 'u' : p > .35 && k % 4 === 3 ? 's' : p > .12 && k % 3 === 2 ? 'o' : 'k'); if (!son && (i % 5 === 0 || (N < 10 && i === N - 1))) l.unshift('d'); if (son) l.unshift('H');
    this.gelen.push(...l); evreAyar(son ? 3 : p > .4 ? 2 : 1); cal('alarm'); this.ui.duyuru(son ? 'Son dalga! Hiçhan geliyor' : l[0] === 'd' ? `${i}. dalga: dev muhafız geliyor!` : `${i}. dalga geliyor`, 'uyari', 3.5);
  },
  kusEkle(c) {
    if (c === 'H') return this.patronGetir(); const p = this.dalgaNo / this.dalgaTop, m = p > .45 || c === 's' || c === 'u' || c === 'd', at = c === 'o' || c === 'u';
    const v = this.ekle(m ? 'muhafiz' : 'rakip', 1, rast(57, 60.5), rast(31, 34), { no: m ? { k: 0, o: 1, s: 2, u: 3, d: 2 }[c] : Math.random() * 5 | 0, silah: at ? 'arbalet' : m ? 'pala' : sec(['kilic', 'balta']), rol: 'kus', kanatli: c === 'u', havaci: c === 'u', kalkan: c === 's' ? 50 : 0, dev: c === 'd' });
    v.can = v.canMax = c === 'd' ? 260 + p * 200 : (45 + p * 30) * { Kolay: .85, Normal: 1, Zor: 1.25 }[this.zor.ad]; if (c === 's') v.model.kalkan(true); if (c === 'u') v.y += 8; if (c === 'd') { v.gucK = 2.4; v.model.kok.scale.setScalar(1.6); }
  },
  patronGetir() { const p = this.patronKur(44.5, 32.5, this.dalgaTop < 5 ? .4 : .75); p.y += 12; this.parla(p.x, p.y, p.z, MOR, 40, 9, .3); this.sars = 1; },
  kusatmaIsle(dt) {
    const K = this.kristal[0]; this.kalan = Math.max(0, this.kalan - dt); const sag = this.v.filter(v => v.takim && v.can > 0).length;
    if (this.dalgaNo < this.dalgaTop && (this.dalT -= dt) <= 0) this.yeniDalga(); if (this.gelen.length && (this.gelT -= dt) <= 0 && sag < 14) { this.gelT = .55; this.kusEkle(this.gelen.shift()); }
    for (const v of this.v) if (v.vurK && v.can > 0 && v.bekle <= 0) { v.bekle = this.zor.bekleme * 1.3; v.salla = .28; v.yon = Math.atan2(K.x - v.x, K.z - v.z); this.kristalHasar(K, this.zor.hasar * (v.gucK || 1)); if (this.durum !== 'mac') return; }
    if (this.patron?.can > 0) this.kristalHasar(K, dt * { Kolay: 1, Normal: 2, Zor: 3.5 }[this.zor.ad]); if (this.durum !== 'mac') return;
    if (!sag && !this.gelen.length && !this.temiz && !this.patron) { this.temiz = true; if (this.dalgaNo >= this.dalgaTop) return this.kusatmaSon(true); this.kaynakAl(2); K.can = Math.min(K.canMax, K.can + 60); cal('seviye'); evreAyar(0); this.ui.duyuru(`${this.dalgaNo}. dalga püskürtüldü. Köyü güçlendir`, 'iyi', 3); this.sanT = 99; }
  },
  kusatmaSon(k) { this.gecilen = k ? this.dalgaTop : Math.max(0, this.dalgaNo - 1); this.modBitir(k, 'kusatma'); },

  // ---------- Hiçhan Sensin ----------
  hichanBasla(dk) {
    this.evre = 1; const Z = this.zor, h = { Kolay: 700, Normal: 460, Zor: 340 }[Z.ad]; this.gerek = olcek(dk, [3, 5, 8, 13, 24, 34, 44]);
    for (let t = 0; t < 2; t++) { this.kristalEkle(t, 1, 500 + dk * 110); Object.assign(this.kristal[t], { muhur: true, olen: 0 }); }
    const o = this.oyuncu = this.ekle('imparator', 0, 54.5, 32.5, { oyuncu: true, kanatli: false, can: h, canMax: h, yon: -1.57 }); o.model.kok.scale.setScalar(1.35); o.silahlar = ['parca']; o.silah = 'parca'; o.boy = 1.1; o.hizK = 1.1; this.yaw = -Math.PI / 2;
    const s = ['arbalet', 'balta', 'kilic', 'arbalet', 'balta', 'arbalet', 'kilic']; for (let t = 0; t < 2; t++) { const m = MERKEZ[t];
      for (let i = 0; i < Z.akin + 3; i++) this.ekle(t ? 'rakip' : 'biz', 1, m.x + rast(-6, 6), m.z + rast(-6, 6), { no: i % 5, silah: s[i % 7], ev: t }); const k = this.ekle(t ? 'lider' : 'oyuncu', 1, m.x, m.z + 3, { oyuncu: false, silah: 'arbalet', ev: t, gucK: 1.5 }); k.can = k.canMax = 200;
      for (let i = 0; i < Math.min(2, Z.kule + 1); i++) { this.kuleKur(t, i, 1); this.kule[this.kule.length - 1].ev = t; } }
    this.guc = { cek: 0, yag: 0, dar: 0 }; this.dalis = false; evreAyar(2); this.ui.duyuru('Sen Hiçhan\'sın. Savunanları yen, mühür kırılınca kristali parçala', 'uyari', 5);
  },
  hichanGuc(dt) {
    const o = this.oyuncu, G = this.guc, al = k => { const b = giris[k]; giris[k] = false; return b; }, bC = al('fuzeBas'), bY = al('taklaBas'), bD = al('bombaBas'); for (const k in G) G[k] -= dt; if ((o.halT = (o.halT || 0) - dt) <= 0) o.hal = giris.vur ? 'firlat' : 'dur'; if (o.can <= 0) { this.dalis = false; return; }
    const hal = (h, t) => { o.hal = h; o.halT = t; }, dus = r => this.v.filter(v => v.takim && v.can > 0 && uz(v, o) < r);
    if (bC && G.cek <= 0) { G.cek = 7; hal('cek', .9); cal('kanat'); for (const v of dus(16)) { const D = uz(v, o) || 1, k = Math.min(16, D * 1.5); v.savrul = [(o.x - v.x) / D * k, (o.z - v.z) / D * k]; v.vy = 4; v.yerde = false; v.bekle = 1.4; this.hasar(v, 12, null); } this.parla(o.x, o.y + 2, o.z, 0xcdb8ff, 24, 7); }
    if (bY && G.yag <= 0) { G.yag = 9; hal('yagmur', 1.1); cal('alarm'); const l = dus(26); for (let i = 0; i < 9; i++) { const h = l.length ? l[i % l.length] : { x: o.x + rast(-9, 9), z: o.z + rast(-9, 9) }, x = h.x + rast(-1, 1), z = h.z + rast(-1, 1), y = durakY(x, z); if (y >= 0 && this.dusen.length < 15) this.dusen.push({ x, z, y: y + 13 + i * 1.6, h: y, d: i, hasar: 48 }); } }
    if (bD && G.dar <= 0 && !this.dalis) { G.dar = 4; if (o.ucus) { this.kanatKapat(o); this.dalis = true; o.vy = -26; } else { hal('darbeHazir', .35); this.dalis = true; } cal('ikaz'); }
    if (this.dalis && (o.yerde && o.halT < .1 || o.y < GY - 1)) { this.dalis = false; if (o.yerde) { cal('patla'); this.sars = .8; this.parla(o.x, o.y + .3, o.z, MOR, 40, 9, .28); for (const v of dus(6)) if (Math.abs(v.y - o.y) < 4) { const D = uz(v, o) || 1; this.hasar(v, 55, o); v.savrul = [(v.x - o.x) / D * 8, (v.z - o.z) / D * 8]; } for (const k of [...this.kule]) if (uz(k, o) < 6.5) this.kuleHasar(k, 90); const K = this.kristal.find(k => uz(k, o) < 6.5); if (K) this.kristalHasar(K, 70); } }
  },
  hichanIsle(dt) { if ((this.kalan -= dt) <= 0) { this.kalan = 0; return this.modBitir(false, 'hichan'); } const s = Math.ceil(this.kalan); if (s === 30 && !this.az) { this.az = true; this.ui.duyuru('Son 30 saniye!', 'uyari', 2.5); } if (s > 31) this.az = false; },

  // ---------- Öbür Taraf ----------
  liderBasla(dk, bolum) {
    this.turTop = olcek(dk, [1, 2, 3, 5, 8, 11, 14]); this.nK = olcek(dk, [3, 4, 5, 6, 7, 8, 9]); this.tur = 0; this.yol = { demir: 0, savas: 0, dost: 0 }; this.sonYol = null; this.zamanBitti = false;
    const o = this.oyuncu = this.ekle('lider', 0, 44.5, 33.5, { oyuncu: true, can: OYUNCU.can, canMax: OYUNCU.can }); o.silahlar = ['kilic', 'arbalet']; this.yaw = -2; this.pitch = .1;
    this.ekle('biz', 0, ATOLYE[0].x + 1.6, ATOLYE[0].z, { no: 4, usta: true }); for (let i = 0; i < 4; i++) this.ekle(i % 2 ? 'biz' : 'rakip', 0, 30 + i * 2, 27 + i * 3, { no: i, rol: 'koylu', kanatli: false }); for (let i = 0; i < 4; i++) { const p = bosYer(0); this.koyAlinan('can', p.x, p.z); }
    if (BOLUM[bolum]) return this.bolumBasla(bolum); if (bolum === 'savas' || bolum === 'birlik') { this.zamanBitti = true; o.silahlar.push('balta'); this.silahSec('balta'); return this.finalAc(bolum === 'savas' ? 'savas' : 'dost'); }
    evreAyar(0); this.gorev = { tip: 'git', ad: 'Demirciyle konuş', x: ATOLYE[0].x, z: ATOLYE[0].z, r: 4.2, sonra: () => this.konus('Örs Usta', 'Uyandın demek. Ben Örs, bu çayırın demircisiyim. İki dünya birbirine çarptı, bizden geriye bir tek bu parça kaldı. Yanında kırık bir taç vardı. Adını hatırlıyor musun?', ['Hiçbir şey hatırlamıyorum'], () => this.liderSec()) };
    this.konus('Neredeyim?', 'Gözlerini açıyorsun. Gökyüzü parça parça. Bu çayırı tanıyor gibisin ama adın aklına gelmiyor.', ['Ayağa kalk']);
  },
  liderSec() {
    if (this.tur >= this.turTop || this.zamanBitti) return this.liderFinal(); const k = ['demir', 'savas', 'dost'], G = k.map(q => YOL[q][this.yol[q]]);
    this.konus(this.tur ? 'Şimdi ne yapacaksın?' : 'İlk karar senin', this.tur ? 'Her görev hafızandan bir parça getiriyor. Seçtiğin yol, kim olacağını belirleyecek.' : 'Örs Usta cevher bekliyor. Uzakta kırık tacın parçaları parlıyor. Köyün öbür ucundan da bir çığlık geliyor.', G.map((g, i) => g ? g.sec : ['Son: ' + FINAL[k[i]][0], FINAL[k[i]][1]]), i => { if (!G[i]) { this.zamanBitti = true; return this.finalAc(k[i]); } this.gorevAc(k[i], G[i]); });
  },
  gorevAc(yol, T) {
    const o = this.oyuncu, n = T.n?.(this.nK), g = this.gorev = { yol, T, tip: T.tip, ad: T.ad, say: 0, top: n || 0 }; this.yenilen = 0; const el = () => { this.alinan[this.alinan.length - 1].gorev = true; };
    if (T.tip === 'topla') { for (let i = 0; i < n; i++) { const p = bosYer(0, 8, 23); this.koyAlinan(T.tur, p.x, p.z); el(); } if (T.koru) { this.dalgaGetir(0, T.koru, PARCA); for (const v of this.v) if (v.muhafiz) v.sar = true; } }
    if (T.tip === 'oldur' || T.tip === 'koru') { g.liste = T.liste(this.nK); g.top = g.liste.length; g.i = 0; g.ara = 2; } if (T.dost) this.dostGetir(); if (T.yagmaci && T.tip === 'oldur') g.yag = true;
    if (T.tip === 'halka') this.halkaAc(HALKALAR[T.yerler || 0]);
    if (T.tip === 'dagit') g.kime = this.v.filter(v => v.rol === 'koylu').slice(0, n);
    if (T.tip === 'bul') { g.kime = this.v.filter(v => v.rol === 'koylu').slice(0, n); g.top = g.kime.length; for (const v of g.kime) { const p = bosYer(0, 13, 23); Object.assign(v, { x: p.x, z: p.z, y: p.y + .1, bekler: true, takip: false, yol: [] }); } }
    if (T.tip === 'vur') { g.x = ATOLYE[0].x; g.z = ATOLYE[0].z; }
    if (T.tip === 'onar') for (let i = 0; i < n; i++) { let p, k = 0; do p = bosYer(0, 7, 22); while (++k < 40 && (this.kapali(p) || this.alinan.some(a => a.onar && a.yok <= 0 && uz(a, p) < 4))); this.koyAlinan('onar', p.x, p.z); el(); Object.assign(this.alinan[this.alinan.length - 1], { onar: true, vur: 0 }); }
    if (T.tip === 'git') { const y = { usta: ATOLYE[0], yarali: YARALI }[T.yer] || TAHTYERI; g.x = y.x; g.z = y.z; g.r = 4; g.yer = { usta: 'Usta', yarali: 'Yaralı', taht: 'Taht köşkü' }[T.yer] || 'Kral'; g.sonra = () => { this.gorev = g; this.gorevBitti(); }; }
    if (T.kor) g.kor = this.korunan(T.kor); this.ui.duyuru(T.sec[1], T.kor ? 'uyari' : 'bomba', 3.5); if (T.tip === 'avci') this.avciGetir(); if (T.kor) cal('alarm');
  },
  kapali(p) { for (let y = GY + 1; y < GY + 16; y++) if (blok(p.x | 0, y, p.z | 0)) return true; return false; }, // üstünde çatı ya da ağaç var
  korunan(kim) {
    const sb = { kapsul: ['lider', KAPSUL], yarali: ['oyuncu', YARALI] }[kim]; if (sb) { for (const v of this.v) if (v.rol === kim) v.sil = true; const c = { Kolay: 420, Normal: 380, Zor: 460 }[this.zor.ad] * (1 + .2 * Math.min(5, this.dustu)); if (kim === 'kapsul') this.kapsulKur(); return this.ekle(sb[0], 0, sb[1].x, sb[1].z, { rol: kim, sabit: true, oyuncu: false, kanatli: false, can: c, canMax: c, ...(kim === 'kapsul' ? { y: GY + 1.25 } : {}) }); } // korunacak kişi: tam canla baştan kurulur
    for (const v of this.v) if (kim === 'kral' ? v.rol === 'kral' : v.usta) v.sil = true; const c = Math.round({ Kolay: 420, Normal: 380, Zor: 460 }[this.zor.ad] * (1 + .2 * Math.min(5, this.dustu || 0)));
    return kim === 'kral' ? this.ekle('kral', 0, TAHTYERI.x, TAHTYERI.z, { rol: 'kral', silah: 'balta', kanatli: false, can: c, canMax: c }) : this.ekle('biz', 0, ATOLYE[0].x + 1.6, ATOLYE[0].z, { no: 4, usta: true, can: c, canMax: c });
  },
  suikastEkle(c, yag) { // korunan kişiye yürüyen düşman
    let x, z, k = 0; do { x = rast(43, 53); z = rast(26, 39); } while (++k < 60 && (durakY(x, z) !== GY + 1 || carpar(x, GY + 1, z, .5, 1.7))); if (k >= 60) { x = 42.5; z = 32.5; }
    const at = c === 'o', d = c === 'd', v = this.ekle(yag ? 'yagmaci' : 'muhafiz', 1, x, z, { no: { k: 0, o: 1, s: 2, d: 2 }[c], silah: at ? 'arbalet' : 'pala', rol: 'sui', sui: true, kanatli: false, kalkan: c === 's' ? 50 : 0, dev: d, gucK: (d ? 1.5 : .7) * (this.zor.ad === 'Zor' ? .75 : 1) }); v.can = v.canMax = d ? 230 : at ? 45 : 55; if (c === 's') v.model.kalkan(true); if (d) v.model.kok.scale.setScalar(1.6); this.parla(x, v.y + 1, z, yag ? 0x8affa8 : MOR, 16, 4, .22);
  },
  avciGetir() {
    const c = { Kolay: 700, Normal: 1000, Zor: 1350 }[this.zor.ad], h = this.kahraman = this.ekle('avci', 1, 44.5, 32.5, { muhafiz: true, kahraman: true, avci: true, ad: 'Boşluk Avcısı', silah: 'pala', kanatli: false, gucK: { Kolay: 1, Normal: 1.3, Zor: 1.25 }[this.zor.ad], can: c, canMax: c, degis: 5, atil: 3, faz: 1, oyuncuT: 0 });
    h.model.kok.scale.setScalar(1.35); this.parla(h.x, h.y + 2, h.z, 0x8affa8, 50, 9, .3); this.sars = 1; evreAyar(3); this.ui.duyuru('Boşluk Avcısı: Her evrenin kralı düşer!', 'uyari', 3.5);
  },
  korunanDustu(g) { // korunan kişi düşerse aynı görev baştan
    this.gorev = null; this.dustu++; for (const v of this.v) if (v.sui || v.avci) v.sil = true; this.kahraman = null; this.mermi = []; const ad = { kral: 'Kral düştü', usta: 'Usta düştü', kapsul: 'Kapsül kırıldı', yarali: 'Yaralı düştü' }[g.T.kor];
    this.konus(ad, 'Hikâye böyle bitmemeli. Biraz geri dönüp yeniden dene. Düşmanları sen karşıla, yaklaştırma.', ['Yeniden dene'], () => { const o = this.oyuncu; o.can = o.canMax; this.gorevAc(g.yol, g.T); });
  },
  halkaAc(l) { this.halka.forEach((h, i) => { const p = l?.[i] || HALKA[i]; h.x = p[0]; h.y = p[1]; h.z = p[2]; h.t = 0; h.gecti = false; }); this.halkaGor = !!l; },
  dostGetir() { if (this.v.some(v => v.dost)) return; const o = this.oyuncu, d = this.ekle('oyuncu', 0, o.x + 1.5, o.z + 1.5, { oyuncu: false, dost: true, silah: 'arbalet', rol: 'dost', gucK: 1.3 }); if (durakY(d.x, d.z) < 0 || carpar(d.x, d.y, d.z, .3, 1.7)) Object.assign(d, { x: o.x, z: o.z, y: o.y }); d.can = d.canMax = 160; },
  gorevAl(a) { const g = this.gorev; a.yok = Infinity; cal('al'); if (g?.tip === 'topla') g.say++; },
  gorevBitti() {
    const g = this.gorev; this.gorev = null; for (const a of this.alinan) if (a.gorev) a.yok = Infinity; for (const v of this.v) { if (v.sar || v.sui) v.sil = true; v.takip = v.bekler = false; } if (this.halkaGor) this.halkaAc(null); cal('seviye'); this.kahraman = null; this.mermi = [];
    const o = this.oyuncu; if (o.can > 0) o.can = o.canMax; if (g.T.odul && !o.silahlar.includes(g.T.odul)) { o.silahlar.push(g.T.odul); this.silahSec(g.T.odul); }
    if (this.bolum2) { evreAyar(0); if (g.T.tacla) { o.model.sil(); o.model = new Model('kral', this.kiyafet || 0); o.model.silah(o.silah); this.sahne.add(o.model.kok); this.parla(o.x, o.y + 2, o.z, 0xffd23f, 40, 7, .25); } return this.anlat(typeof g.T.bitti === 'string' ? [[g.T.kim, g.T.bitti]] : g.T.bitti, 'Devam', () => this.barisSira()); }
    this.yol[g.yol]++; this.tur++; if (g.yol === 'dost' && this.yol.dost === 3) this.dostGetir(); this.konus('Bir şey hatırlıyorsun', g.T.bitti, ['Devam'], () => this.liderSec());
  },
  birlikUyku() { this.gorev = null; this.konus('Hiçhan yenildi', 'Turuncu paltolu kolunu havaya kaldırdı. Sen de gülümsedin ama dizlerin tutmadı. Son gördüğün şey, sana doğru koşan dostundu.', ['Gözlerin kapanıyor'], () => this.bolumBasla('dost')); },
  anlat(sayfa, dugme, sonra, i = 0) { const [ad, yazi] = sayfa[i], son = i === sayfa.length - 1; this.konus(ad, yazi, [son ? dugme : 'Devam'], () => son ? sonra() : this.anlat(sayfa, dugme, sonra, i + 1)); },
  bolumBasla(k) { // hikâye bölümü: harita, kişiler ve görev sırası hikaye.js'de
    const B = BOLUM[k], y = B.kapsul ? KAPSUL : B; if (B.ilerle) this.ui.ilerle?.(B.ilerle); this.temizle(); this.dikilecek = []; sarayMod(B.harita); this.sarayda = true; this.dunya.kur(); this.bombalariSifirla(); this.zamanBitti = true; this.kalan = this.toplam; this.gorev = null; this.sars = 0;
    const o = this.oyuncu = this.ekle(B.tur, 0, y.x, y.z, { oyuncu: true, can: OYUNCU.can, canMax: OYUNCU.can }); o.silahlar = [...B.silah]; this.silahSec(B.silah.includes('balta') ? 'balta' : 'kilic'); this.yaw = -Math.PI / 2; this.pitch = .12; o.yon = this.yaw;
    this.bolum2 = k; this.korunan('usta'); if (B.kral) this.korunan('kral'); if (B.yarali) this.korunan('yarali'); for (let i = 0; i < 5; i++) this.ekle(B.koylu[i % B.koylu.length], 0, 30 + i * 2, 27 + i * 2.5, { no: i, rol: 'koylu', kanatli: false }); for (let i = 0; i < 6; i++) { const p = bosYer(0); this.koyAlinan('can', p.x, p.z); }
    this.bSira = B.liste.filter(T => this.dk > 2 || T.oz); this.bI = 0; evreAyar(0); if (B.goz) this.ui.goz?.(); if (B.kapsul) this.kapsulKur();
    this.anlat(B.giris, B.dugme, () => { if (!B.kapsul) return this.barisSira(); this.ui.goz?.(); cal('kanat'); this.parla(o.x, o.y + 1, o.z, 0x8ff6ff, 40, 6, .22); this.ui.duyuru('Kapsül açılıyor', 'iyi', 2.5); this.gorev = { tip: 'uyan', ad: 'Uyanıyorsun', t: 2.4 }; });
  },
  kapsulKur() {
    if (!this.kapsul) { const g = this.kapsul = new THREE.Group(), cam = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 1.5), new THREE.MeshBasicMaterial({ color: 0x8ff6ff, transparent: true, opacity: .3, depthWrite: false })); cam.position.y = 1.35;
      const k = [[0, .1, 0, 2.1, .2, 2.1, 0xe0a13a], [0, .2, 0, 1.7, .08, 1.7, 0x23b8b4]]; for (const a of [-1, 1]) for (const b of [-1, 1]) k.push([a * .86, 1.35, b * .86, .16, 2.5, .16, 0xf1e4c8]); const ust = [[0, 2.62, 0, 2, .2, 2, 0xe0a13a], [0, 2.8, 0, 1, .2, 1, 0x23b8b4]];
      const mat = new THREE.MeshBasicMaterial({ vertexColors: true }); g.cam = cam; g.add(new THREE.Mesh(kutular([...k, ...ust]), mat), cam); this.sahne.add(g); }
    this.kapsul.position.set(KAPSUL.x, GY + 1, KAPSUL.z); this.kapsul.visible = true; this.kapsul.ac = false; this.kapsul.cam.visible = true; this.kapsul.cam.scale.y = 1; this.kapsul.cam.position.y = 1.35;
  },
  barisSira() { const T = this.bSira[this.bI++]; if (T) return this.gorevAc(this.bolum2, T); this.modBitir(true, BOLUM[this.bolum2].son); },
  liderFinal() {
    this.zamanBitti = true; this.gorev = null; let k = Object.keys(this.yol).filter(q => this.yol[q]); if (!k.length) k = Object.keys(this.yol); if (k.length === 1) return this.konus('Yolun belli oldu', { demir: 'Yaptıkların seni ocağın başına getirdi. Kırık tacı ateşe atma vakti.', savas: 'Öfken büyüdü. Turuncu paltolu çayırın ortasında seni bekliyor.', dost: 'Turuncu paltolu elini uzattı: "Hiçhan sarayında. Birlikte gidersek onu yeneriz."' }[k[0]], [FINAL[k[0]]], () => this.finalAc(k[0]));
    this.konus('Son karar', 'Yaptığın görevler önüne bu yolları açtı. Bundan sonra kim olacaksın?', k.map(q => FINAL[q]), i => this.finalAc(k[i]));
  },
  finalAc(k) {
    const o = this.oyuncu; this.finalYol = k; o.can = o.canMax;
    if (k === 'demir') { o.model.sil(); o.model = new Model('demirci', 0); this.sahne.add(o.model.kok); o.silahlar = ['kilic']; o.silah = 'kilic'; o.model.silah('cekic'); this.gorev = { final: true, tip: 'vur', ad: 'Kırık tacı sabana dönüştür', say: 0, top: 14, T: { sicak: true }, x: ATOLYE[0].x, z: ATOLYE[0].z }; this.ui.duyuru('Demir kızgınken örse vur', 'bomba', 4); }
    if (k === 'savas') { for (const v of this.v) if (v.dost) v.sil = true; const h = this.kahraman = this.ekle('oyuncu', 1, 24.5, 30.5, { ad: 'Turuncu Paltolu', faz: 1, oyuncu: false, muhafiz: true, kahraman: true, silah: 'balta', gucK: { Kolay: 1.2, Normal: 1.5, Zor: 1.6 }[this.zor.ad], degis: 5, atil: 3 }); h.can = h.canMax = { Kolay: 560, Normal: 820, Zor: 1100 }[this.zor.ad]; Object.assign(o, { x: 44.5, z: 33.5, y: GY + 1.1, koruma: 2, ucus: false }); this.yaw = -Math.PI / 2; this.pitch = .1; this.gorev = { tip: 'kahraman', ad: 'Turuncu paltoluyu yen' }; evreAyar(3); cal('alarm'); this.ui.duyuru('Turuncu paltolu: Demek sen de kurtuldun!', 'uyari', 3.5); }
    if (k === 'dost') { const s = o.silahlar; this.tahtBasla(s); this.dostGetir(); this.gorev = { tip: 'patron', ad: 'Hiçhan\'ı birlikte yenin' }; }
  },
  liderIsle(dt, vurdu) {
    for (const d of this.dikilecek) if (!this.v.some(v => v.can > 0 && Math.hypot(v.x - d[0], v.z - d[2]) < 1.1)) { const [x, y, z] = d.map(Math.floor); d.bitti = true; this.blokKoy([[x, y, z, BLOK.KUTUK], [x, y + 1, z, BLOK.KUTUK], [x, y + 2, z, BLOK.FENER]]); } this.dikilecek = this.dikilecek.filter(d => !d.bitti); // fener, yeri boşalınca dikilir
    const o = this.oyuncu, g = this.gorev; if (!this.taht) o.x = Math.min(o.x, 66);
    if (!this.zamanBitti && (this.kalan -= dt) <= 0) { this.kalan = 0; this.zamanBitti = true; for (const v of this.v) { if (v.muhafiz || v.sui) v.sil = true; v.takip = v.bekler = false; } for (const a of this.alinan) if (a.gorev) a.yok = Infinity; if (this.halkaGor) this.halkaAc(null); return this.konus('Vakit doldu', 'Hiçhan\'ın evreni büyüyor, görevlere zaman kalmadı. Artık son kararını vermelisin.', ['Hazırım'], () => this.liderFinal()); }
    if (!g || o.can <= 0) return; const yakin = (p, r) => uz(o, p) < r && Math.abs(o.y - (p.y ?? o.y)) < 4;
    if (g.tip === 'git') { if (yakin(g, g.r)) { this.gorev = null; g.sonra(); } }
    else if (g.tip === 'topla') { if (g.say >= g.top && (!g.T.don || yakin(ATOLYE[0], 4.4))) this.gorevBitti(); }
    else if (g.tip === 'vur') { const sicak = !g.T?.sicak || this.zaman % 2.1 < 1.25; g.kizgin = sicak; if (vurdu && yakin(g, 4.4) && !sicak) { cal('carpma'); this.parla(g.x, GY + 2, g.z, 0x8a88a4, 5, 2); } else if (vurdu && yakin(g, 4.4)) { g.say++; cal('cekic'); this.parla(g.x, GY + 2, g.z, 0xffd070, 10, 4); this.sars = Math.max(this.sars, .2); if (g.say >= g.top) g.final ? this.konus('Örs Usta', '"Taçtan güzel bir saban oldu. Hafızan dönerse ne yapacaksın?" Çekici eline alıyorsun. "Yarın yine erken gelirim usta."', ['Ocağı yak'], () => this.bolumBasla('demir')) : this.gorevBitti(); } }
    else if (g.tip === 'oldur') { let sag = this.v.filter(v => v.muhafiz && v.can > 0).length; if (g.i < g.liste.length && sag < 4) { sag++; const c = g.liste[g.i++]; this.dalgaGetir(0, c === 'd' ? 'k' : c, PARCA); if (g.yag) { const v = this.v[this.v.length - 1], e = v.model; v.model = new Model('yagmaci', { o: 1, s: 2, u: 3 }[c] || 0); v.model.silah(v.silah); v.model.kalkan(v.kalkan > 0); e.sil(); this.sahne.add(v.model.kok); } if (c === 'd') { const v = this.v[this.v.length - 1]; v.can = v.canMax = 280; v.gucK = 1.8; v.dev = true; v.model.kok.scale.setScalar(1.6); } } g.say = Math.min(g.top, this.yenilen); if (g.i >= g.liste.length && !sag) this.gorevBitti(); }
    else if (g.tip === 'halka') { for (const h of this.halka) if (h.t === 3 && !h.gecti) { h.gecti = true; g.say++; } if (g.say >= g.top) this.gorevBitti(); }
    else if (g.tip === 'onar') { const a = vurdu && this.alinan.filter(a => a.onar && a.yok <= 0 && yakin(a, 2.7)).sort((a, b) => uz(a, o) - uz(b, o))[0]; if (a) { cal('cekic'); this.parla(a.x, a.y + .8, a.z, 0xffd9a0, 6, 4); a.m.scale.setScalar(1 - a.vur * .06); if (++a.vur >= 4) { a.yok = Infinity; g.say++; cal('insa'); if (g.T.kir) this.parla(a.x, a.y + 1, a.z, 0xffc24a, 24, 7); else { if (!this.kapali(a)) this.dikilecek.push([a.x, a.y | 0, a.z]); } if (g.say >= g.top) this.gorevBitti(); } } }
    else if (g.tip === 'uyan') { const k = this.kapsul.cam; k.scale.y = Math.max(.02, k.scale.y - dt * .5); k.position.y = .2 + 1.15 * k.scale.y; if (k.scale.y <= .03) k.visible = false; if ((g.t -= dt) <= 0) { this.gorev = null; this.barisSira(); } }
    else if (g.tip === 'koru') { if (g.kor.can <= 0) return this.korunanDustu(g); const sag = this.v.filter(v => v.sui && v.can > 0).length; if (g.i < g.liste.length && sag < { Kolay: 3, Normal: 4, Zor: 5 }[this.zor.ad] && (g.ara -= dt) <= 0) { g.ara = 1.4; this.suikastEkle(g.liste[g.i++], g.T.yagmaci); return; } g.say = g.i - sag; if (g.i >= g.liste.length && !sag) this.gorevBitti(); }
    else if (g.tip === 'bul') { for (const v of g.kime) { if (v.bekler && yakin(v, 2.6)) { v.bekler = false; v.takip = true; cal('al'); this.ui.duyuru(sec(['Köylü: Seninle geliyorum!', 'Köylü: Beni bulacağını biliyordum', 'Köylü: Meydana gidelim']), 'iyi', 2); } if (v.takip && uz(v, o) > 14) { v.x = o.x; v.z = o.z; v.y = Math.max(durakY(o.x, o.z), GY + 1) + .1; } } const geldi = g.kime.filter(v => v.takip); if (geldi.length && yakin(MERKEZ[0], 4.5)) for (const v of geldi) if (uz(v, MERKEZ[0]) < 8) { v.takip = false; v.gez = null; g.kime.splice(g.kime.indexOf(v), 1); g.say++; cal('can'); } if (!g.kime.length) this.gorevBitti(); }
    else if (g.tip === 'avci') { const h = this.kahraman, k = g.kor; if (k.can <= 0) return this.korunanDustu(g); if (h.can <= 0) { this.parla(h.x, h.y + 1, h.z, 0x8affa8, 60, 10, .3); this.sars = 1.2; cal('patla'); return this.gorevBitti(); }
      h.oyuncuT -= dt; if (h.isabet > .1) h.oyuncuT = 3.5; const f = h.can > h.canMax * .66 ? 1 : h.can > h.canMax * .33 ? 2 : 3, d = h.dusman; if (f > h.faz) { h.faz = f; this.sars = .8; cal('patla'); this.parla(h.x, h.y + 1, h.z, 0x8affa8, 40, 9, .3); Object.assign(h, { x: 44.5, z: 32.5, y: GY + 1.1, koruma: 1.5, oyuncuT: 0, yol: [], savrul: null }); for (const c of f === 2 ? 'kko' : 'kskd') this.suikastEkle(c, true); this.ui.duyuru(f === 2 ? 'Avcı yarıktan yağmacı çağırdı! Kralı koru' : 'Avcı öfkelendi! Krala koşuyor', 'uyari', 3.2); }
      if (d) { const D = uz(h, d); if ((h.degis -= dt) <= 0) { h.silah = h.silah === 'pala' && f > 1 ? 'arbalet' : 'pala'; h.model.silah(h.silah); h.degis = 5; } if ((h.atil -= dt) <= 0 && D < 11 && D > 2.6 && h.silah === 'pala') { h.atil = 4.5 - f; h.savrul = [(d.x - h.x) / D * 8, (d.z - h.z) / D * 8]; cal('takla'); this.parla(h.x, h.y + 1, h.z, 0x8affa8, 12, 5); } } }
    else if (g.tip === 'dagit') { g.kime = g.kime.filter(v => { if (!yakin(v, 2.4)) return true; g.say++; cal('al'); this.ui.duyuru(sec(g.T.konu ? [g.T.konu[g.say % g.T.konu.length]] : ['Köylü: Sağ ol usta!', 'Köylü: Tam da bu lazımdı', 'Köylü: Çatıyı bugün bitiririz']), 'iyi', 2); return false; }); if (!g.kime.length) this.gorevBitti(); }
    else if (g.tip === 'kahraman') { const h = this.kahraman; if (h.can <= 0) { this.gorev = null; return this.konus('Hesaplaşma bitti', 'Turuncu paltolu dizlerinin üstüne çöktü. "Kazandın" dedi. Ona son kez vurmak için kılıcını kaldırdın. Kolun inmedi.', ['Kılıcını indir'], () => this.bolumBasla('gercek')); }
      if (h.faz === 1 && h.can < h.canMax * .5) { h.faz = 2; h.gucK *= 1.15; h.koruma = 2; h.x = 24.5; h.z = 30.5; h.y = GY + 1.1; h.yol = []; this.sars = .8; cal('alarm'); this.parla(h.x, h.y + 1, h.z, 0xffa63d, 40, 8, .3); for (let i = 0; i < 2; i++) { const b = this.ekle('biz', 1, 27.5, 30.5 + i * 3, { no: i, silah: i ? 'arbalet' : 'kilic', muhafiz: true, kanatli: false, rol: 'muhafiz' }); b.can = b.canMax = 60; } this.ui.duyuru('Turuncu paltolu: Köyüm için kalkacağım!', 'uyari', 3.5); }
      const D = uz(h, o); if ((h.degis -= dt) <= 0 || (D > 9 && h.silah === 'balta' && h.degis < 4)) { h.silah = h.silah === 'balta' ? 'arbalet' : 'balta'; h.model.silah(h.silah); h.degis = 6; } if ((h.atil -= dt) <= 0 && D < 10 && D > 2.5 && h.silah === 'balta') { h.atil = 4; h.savrul = [(o.x - h.x) / D * 7, (o.z - h.z) / D * 7]; cal('takla'); this.parla(h.x, h.y + 1, h.z, 0xffa63d, 10, 5); } }
  },

  // ---------- gösterge bilgisi ----------
  modHud() {
    const o = this.oyuncu, T = '#ffa63d', P = '#ff6fce', l = [], K = this.kristal, yuz = k => '%' + Math.max(0, Math.ceil(k.can / k.canMax * 100)), r = { evre: '', yazi: '', hedef: l, bar: null, sure: this.kalan };
    if (this.mod === 'halka') return this.yarisHud(r);
    if (this.mod === 'ozel') this.ozelHud(r); else if (this.mod === 'hayat') this.hayatHud(r); else if (YENI.includes(this.mod)) this[this.mod + 'Hud'](r); else if (this.mod === 'kusatma') { r.evre = this.dalgaNo ? `Dalga ${this.dalgaNo}/${this.dalgaTop}` : 'Hazırlık'; r.yazi = `<b>Kristal</b> ${yuz(K[0])}${this.gelen.length || !this.temiz ? '' : `<br>Sonraki dalga ${Math.ceil(this.dalT)} sn`}`; const y = this.v.filter(v => v.takim && v.can > 0 && !v.patron).sort((a, b) => uz(a, K[0]) - uz(b, K[0]))[0]; if (y) l.push({ x: y.x, y: y.y + 2.6, z: y.z, r: P, ad: 'Düşman' }); if (uz(o, K[0]) > 9) l.push({ x: K[0].x, y: GY + 6, z: K[0].z, r: T, ad: 'Kristal' }); if (this.temiz) { const s = this.alinan.filter(a => a.yok <= 0 && SILAH[a.tur]).sort((a, b) => uz(a, o) - uz(b, o))[0]; if (s) l.push({ x: s.x, y: s.y + 1.6, z: s.z, r: '#8ff0e8', ad: SILAH[s.tur].ad }); } }
    else if (this.mod === 'hichan') { r.evre = 'Kristalleri kır'; r.yazi = K.map((k, i) => `<b${i ? ' class="r"' : ''}>${i ? 'Gece çayırı' : 'Köy'}</b> ${k.can <= 0 ? 'yıkıldı' : k.muhur ? `savunan ${k.olen}/${this.gerek}` : `kristal ${yuz(k)}`}`).join('<br>'); K.forEach((k, i) => { if (k.can > 0) l.push({ x: k.x, y: GY + 6, z: k.z, r: i ? P : T, ad: k.muhur ? 'Mühürlü' : 'Kır' }); }); }
    else { const g = this.gorev; r.evre = this.bolum2 ? this.bolumAd() : this.zamanBitti ? 'Son bölüm' : `Karar ${Math.min(this.tur + 1, this.turTop)}/${this.turTop}`; if (this.zamanBitti) r.sure = null; if (g) { r.yazi = `<b>${g.ad}</b>${g.top ? `<br>${g.say}/${g.top}` : ''}${g.T?.sicak ? (g.kizgin ? '<br><b>Kızgın: VUR!</b>' : '<br>Soğudu, bekle') : ''}${g.kor ? `<br>${KORAD[g.T.kor]} %${Math.max(0, Math.ceil(g.kor.can / g.kor.canMax * 100))}` : ''}`; const it = (x, y, z, ad) => l.push({ x, y, z, r: T, ad });
      if (g.tip === 'git' || g.tip === 'vur') it(g.x, GY + 4, g.z, g.tip === 'git' ? g.yer || 'Demirci' : 'Örs'); if (g.tip === 'topla') { if (g.say >= g.top) it(ATOLYE[0].x, GY + 4, ATOLYE[0].z, 'Demirciye götür'); else { const a = this.alinan.filter(a => a.gorev && a.yok <= 0).sort((a, b) => uz(a, o) - uz(b, o))[0]; if (a) it(a.x, a.y + 1.6, a.z, { tac: 'Taç parçası', odun: 'Odun', mektup: 'Mektup' }[g.T.tur] || 'Cevher'); } }
      if (g.tip === 'onar') { const a = this.alinan.filter(a => a.onar && a.yok <= 0).sort((a, b) => uz(a, o) - uz(b, o))[0]; if (a) it(a.x, a.y + 2, a.z, g.T.kir ? 'Kır' : 'Onar'); }
      if (g.tip === 'halka') { const h = this.halka.filter(h => !h.gecti).sort((a, b) => uz(a, o) - uz(b, o))[0]; if (h) it(h.x, h.y, h.z, 'Halka'); } if (g.tip === 'bul') { const b = g.kime.filter(v => v.bekler).sort((a, b) => uz(a, o) - uz(b, o))[0]; if (b) it(b.x, b.y + 2.6, b.z, 'Kayıp köylü'); if (g.kime.some(v => v.takip)) it(MERKEZ[0].x, GY + 4, MERKEZ[0].z, 'Meydan'); } if (g.kor) { if (uz(o, g.kor) > 5) it(g.kor.x, g.kor.y + 3, g.kor.z, KORAD[g.T.kor]); const s = this.v.filter(v => v.sui && v.can > 0).sort((a, b) => uz(a, g.kor) - uz(b, g.kor))[0]; if (s) l.push({ x: s.x, y: s.y + 2.6, z: s.z, r: P, ad: 'Düşman' }); }
      if (g.tip === 'dagit') for (const v of g.kime) it(v.x, v.y + 2.6, v.z, 'Köylü'); if (g.tip === 'oldur') { const m = this.v.filter(v => v.muhafiz && v.can > 0).sort((a, b) => uz(a, o) - uz(b, o))[0]; if (m) l.push({ x: m.x, y: m.y + 2.6, z: m.z, r: P, ad: 'Muhafız' }); } } }
    const B = this.patron?.can > 0 ? ['Hiçhan', this.patron] : this.kahraman?.can > 0 ? [this.kahraman.ad, this.kahraman] : null; if (B) { r.bar = { ad: B[0], k: B[1].can / B[1].canMax }; if (uz(o, B[1]) > 14) l.unshift({ x: B[1].x, y: B[1].y + (B[1].patron ? 4.6 : 2.6 * (B[1].boyK || 1)), z: B[1].z, r: P, ad: B[0] }); } this.saranHedef(l); return r;
  },
};
