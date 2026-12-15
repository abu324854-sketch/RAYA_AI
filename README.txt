# RAYA AI Pro

## Talablar
- Node.js 18 yoki undan yangi
- Google AI Studio Gemini API kaliti

## Ishga tushirish (Windows)
1. ZIP arxivni oching.
2. Papkada terminal/CMD oching.
3. `npm install` buyrug‘ini bajaring.
4. `.env.example` faylidan nusxa olib, nomini `.env` qiling.
5. `.env` ichidagi `GEMINI_API_KEY` qiymatiga YANGI API kalitingizni kiriting.
6. `npm start` buyrug‘ini bajaring.
7. Brauzerda http://localhost:3000 manzilini oching.

## Xavfsizlik
- API kalit `public/index.html` ichida emas, serverdagi `.env` faylida saqlanadi.
- `.env` faylini hech kimga yubormang va GitHub'ga yuklamang.
- Oldin chatga yoki HTML kodga joylangan kalitlarni Google AI Studio'da bekor qiling.
- Bu loyiha bitta server jarayoni uchun mo‘ljallangan; ommaviy internetga joylashdan oldin autentifikatsiya, HTTPS, so‘rov cheklovi va foydalanuvchi hisoblarini qo‘shing.

## Funksiyalar
- Gemini AI chat va persona rejimlari
- Suhbatlar tarixi (brauzer xotirasida)
- Matn va rasm fayllarini tahlil qilish
- RAYA Studio orqali rasm yaratish (Gemini image model mavjud bo‘lsa)
- Xotira, chat eksporti, ovozli kiritish
- Qora-oltin RAYA AI interfeysi
