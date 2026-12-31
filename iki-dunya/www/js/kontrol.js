// Dokunmatik kontrol. Sol yarı: joystick. Sağ yarı: kamera. Düğmeler kendi parmağını tutar;
// VUR düğmesine basılıyken parmak kaydırılırsa kamera da döner. Bilgisayarda klavye ve fare çalışır.
const $ = i => document.getElementById(i);
export const giris = { x: 0, y: 0, donX: 0, donY: 0, vur: false, vurBas: false, zipla: false, ziplaBas: 0, bomba: false, bombaBas: false, fuzeBas: false, taklaBas: false, alcal: false, dokunus: null, kilit: true };
const tus = new Set(); let jid = null, kid = null, jx = 0, jy = 0, kx = 0, ky = 0, vid = null, vx = 0, vy = 0, k0 = null;
export function sifirla() { jid = kid = vid = null; tus.clear(); Object.assign(giris, { x: 0, y: 0, donX: 0, donY: 0, vur: false, vurBas: false, zipla: false, ziplaBas: 0, bomba: false, bombaBas: false, fuzeBas: false, taklaBas: false, alcal: false, dokunus: null }); const t = $('topuz'); if (t) t.style.transform = ''; $('joy').classList.remove('acik'); $('joy').style.cssText = ''; for (const b of document.querySelectorAll('.dug')) b.classList.remove('bas'); }
const JR = 52;
export function kontrolKur() {
  const alan = $('dokun'), joy = $('joy'), top = $('topuz');
  alan.addEventListener('pointerdown', e => {
    if (giris.kilit) return; e.preventDefault(); try { alan.setPointerCapture(e.pointerId); } catch {}
    if (e.clientX < innerWidth * .45 && e.pointerType !== 'mouse') { if (jid !== null) return; jid = e.pointerId; jx = e.clientX; jy = e.clientY; const r = joy.offsetWidth / 2; joy.style.cssText = `left:${jx - r}px;top:${jy - r}px;bottom:auto`; joy.classList.add('acik'); }
    else if (kid === null) { kid = e.pointerId; kx = e.clientX; ky = e.clientY; k0 = [kx, ky, e.timeStamp]; }
  });
  alan.addEventListener('pointermove', e => {
    if (e.pointerId === jid) { let dx = e.clientX - jx, dy = e.clientY - jy; const L = Math.hypot(dx, dy); if (L > JR) { dx *= JR / L; dy *= JR / L; } top.style.transform = `translate(${dx}px,${dy}px)`; const q = Math.min(1, L / JR); if (q < .16) giris.x = giris.y = 0; else { giris.x = dx / JR; giris.y = -dy / JR; } }
    else if (e.pointerId === kid) { giris.donX += e.clientX - kx; giris.donY += e.clientY - ky; kx = e.clientX; ky = e.clientY; }
  });
  const birak = e => { if (e.pointerId === jid) { jid = null; giris.x = giris.y = 0; top.style.transform = ''; joy.classList.remove('acik'); joy.style.cssText = ''; } if (e.pointerId === kid) { kid = null; if (e.type === 'pointerup' && e.timeStamp - k0[2] < 260 && Math.hypot(e.clientX - k0[0], e.clientY - k0[1]) < 12) giris.dokunus = { x: e.clientX, y: e.clientY }; } }; // kısa dokunuş: bölüm düzenleyicide blok koyar
  alan.addEventListener('pointerup', birak); alan.addEventListener('pointercancel', birak);
  const dug = (id, bas, birak2) => { const b = $(id);
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (giris.kilit) return; try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('bas'); bas(e); });
    const k = e => { b.classList.remove('bas'); birak2?.(e); }; b.addEventListener('pointerup', k); b.addEventListener('pointercancel', k); };
  dug('bVur', e => { giris.vur = giris.vurBas = true; vid = e.pointerId; vx = e.clientX; vy = e.clientY; }, () => { giris.vur = false; vid = null; });
  $('bVur').addEventListener('pointermove', e => { if (e.pointerId === vid) { giris.donX += e.clientX - vx; giris.donY += e.clientY - vy; vx = e.clientX; vy = e.clientY; } });
  dug('bZipla', () => { giris.zipla = true; giris.ziplaBas++; }, () => { giris.zipla = false; });
  dug('bBomba', () => { giris.bomba = giris.bombaBas = true; }, () => { giris.bomba = false; });
  dug('bFuze', () => { giris.fuzeBas = true; }); dug('bTakla', () => { giris.taklaBas = true; });
  const yon = () => { giris.x = (tus.has('KeyD') || tus.has('ArrowRight') ? 1 : 0) - (tus.has('KeyA') || tus.has('ArrowLeft') ? 1 : 0); giris.y = (tus.has('KeyW') || tus.has('ArrowUp') ? 1 : 0) - (tus.has('KeyS') || tus.has('ArrowDown') ? 1 : 0); };
  addEventListener('keydown', e => { if (giris.kilit) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return; tus.add(e.code); yon(); if (e.code === 'Space') { giris.zipla = true; giris.ziplaBas++; } if (e.code === 'KeyF') giris.vur = true; if (e.code === 'KeyQ') giris.fuzeBas = true; if (e.code === 'KeyR') giris.taklaBas = true; if (e.code === 'KeyE') giris.bomba = giris.bombaBas = true; });
  addEventListener('keyup', e => { if (!tus.delete(e.code)) return; yon(); if (e.code === 'Space') giris.zipla = false; if (e.code === 'KeyF') giris.vur = false; if (e.code === 'KeyE') giris.bomba = false; });
  addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', sifirla);
}
