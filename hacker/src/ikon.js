// Oyunun çizim stilinde ikonlar (emoji yok)
const s=(h)=>`<svg class="ik" viewBox="0 0 48 48" fill="none" stroke="#241a35" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${h}</svg>`;
export const IK={
 kayit:s('<path fill="#5b9fd0" d="M7 8 35 6 42 13 41 41 8 42Z"/><path fill="#fff6e0" d="M15 7 31 6 32 18 16 19ZM13 27 35 26 35 41 14 42Z"/><path d="M27 10v4M19 33h10"/>'),
 islemci:s('<path fill="#5b3f78" d="M5 9 43 7 42 33 6 34Z"/><path fill="#8fd0b5" d="M10 13 38 12 37 28 11 29Z"/><path d="M15 18h11M15 23h7M24 34v6M14 41l20-1"/>'),
 modem:s('<path fill="#f2a7a0" d="M6 28 42 27 41 40 7 41Z"/><path d="M14 28 11 10M34 27 37 9"/><circle fill="#e8604c" cx="11" cy="9" r="3.4"/><circle fill="#e8604c" cx="37" cy="8" r="3.4"/><path d="M14 35h6M27 34h.5M33 34h.5"/>'),
 sozluk:s('<path fill="#f2b544" d="M9 7 37 5 39 40 11 43Z"/><path fill="#fff6e0" d="M17 14 32 13 33 22 18 23Z"/><path d="M14 7 16 42M21 18l8-1"/>'),
 kahve:s('<path fill="#e8604c" d="M8 19 34 18 32 37Q21 43 11 38Z"/><path d="M34 22q9-1 7 6t-9 5M16 13q-3-4 0-8M25 12q-3-4 0-8"/>'),
 perde:s('<path fill="#5b9fd0" d="M10 9H38V38H10Z"/><path fill="#e8604c" d="M8 9 22 9Q21 26 9 41ZM40 9 27 9Q27 26 39 41Z"/><path d="M4 8 44 7"/>'),
 kedi:s('<path fill="#f3a35c" d="M9 7 18 14 30 14 39 6 41 27Q38 41 24 41 9 41 7 27Z"/><path fill="#241a35" d="M17 24v3M31 24v3"/><path fill="#e8604c" d="M22 30h4l-2 3Z"/><path d="M3 30l8 1M45 29l-8 2"/>'),
 golge:s('<path fill="#2f6f78" d="M24 5Q37 9 36 25L42 42 6 43 12 25Q11 9 24 5Z"/><path fill="#241a35" d="M24 13q8 2 7 11-7 5-14 0-1-9 7-11Z"/><path stroke="#f2b544" stroke-width="4" d="M21 21h.1M28 21h.1"/>'),
 yem:s('<path fill="#f2a7a0" d="M5 18 43 17 42 40 6 41Z"/><circle fill="#fff6e0" cx="16" cy="29" r="7"/><path d="M29 24h8M29 30h8M33 17 39 5"/>'),
 buz:s('<path fill="#a9d8ea" d="M7 16 24 7 41 15 40 34 24 43 8 35Z"/><path d="M7 16 24 24 41 15M24 24v19"/><path stroke="#fff" d="M13 24v6"/>'),
};
