# Taito

Çalışan bir televizyonun içinde yaşayan portfolyo sitesi. Angular 21, sunucu tarafı render, Express.

## Çalıştırma

```bash
npm install
npm start            # geliştirme, http://localhost:4200
npm run build && npm run serve:ssr:app   # üretim, http://localhost:4000
npm test -- --watch=false
npm run lint
```

Hiçbir anahtar veya hesap gerekmez. Yayına alırken ayarlanacaklar `.env.example` içinde anlatılıyor:

| Değişken | Ne işe yarar |
|---|---|
| `APP_URL` | Sitenin adresi. Doğru değilse sayfalar sunucuda render edilmez. |
| `NG_ALLOWED_HOSTS` | Ek alan adları, virgülle ayrılmış. |
| `CONTACT_WEBHOOK_URL` | İletişim formunun mesajları ilettiği adres. Boşsa form e-posta önerir. |

## Nerede ne var

- `src/app/data/projects.ts`: projeler. Yeni proje eklemek adresini, kasetini ve site haritasını da oluşturur.
- `src/app/data/copy.ts`: Türkçe ve İngilizce metinler.
- `src/app/data/contact.ts`: iletişim adresi ve form kuralları.
- `src/styles/tokens.css`: renkler, yazı tipleri, ekran zeminleri.
- `src/app/components/channel-*`: her kanal kendi klasöründe.
- `src/app/components/tape-scene`: kasetin ekrandan çıkıp cihaza girdiği ve geri döndüğü sahne.
