# Taito

Çalışan bir televizyonun içinde yaşayan portfolyo sitesi. Kanallar arasında gezilir, projeler kaset olarak takılır, Lab kanalında klavyeyle nota çalınır.

[![Bir projenin kaset olarak televizyona takılması](docs/media/tanitim.webp)](docs/media/tanitim.mp4)

**[Tanıtım videosunu izle (MP4, 25 saniye, sessiz)](docs/media/tanitim.mp4)**

## Ekranlar

| Giriş | İşler |
|---|---|
| ![Giriş kanalı: turuncu ekranda ekranı dolduran Taito logosu](docs/media/giris.webp) | ![İşler kanalı: projelerin listelendiği kaset rafı](docs/media/isler.webp) |
| **Kaset takma sahnesi** | **Proje** |
| ![Monolith kaseti televizyonun önünde dönerken](docs/media/kaset.webp) | ![Monolith projesi ekranda oynarken](docs/media/proje.webp) |
| **Hakkında** | **Lab** |
| ![Hakkında kanalı: kemik rengi ekran](docs/media/hakkinda.webp) | ![Lab kanalı: osiloskop ve sekiz tuşlu klavye](docs/media/lab.webp) |
| **İletişim** | **404** |
| ![İletişim kanalı: proje formu](docs/media/iletisim.webp) | ![Bulunamayan sayfa: bu frekansta yayın yok](docs/media/404.webp) |

### Telefonda

| Giriş | İşler | Proje |
|---|---|---|
| ![Telefonda giriş kanalı](docs/media/mobil-giris.webp) | ![Telefonda kaset rafı](docs/media/mobil-isler.webp) | ![Telefonda açık proje](docs/media/mobil-proje.webp) |

## Öne çıkanlar

- **Tek fikir:** Tüplü televizyon kapanınca ekranda kalan nokta. Logo, kanal göstergesi, açılış ve 404 sayfası bu noktadan doğuyor.
- **Kasetler:** Proje açılınca kaset raftan çıkar, döner ve cihaza girer. Çıkarınca raftaki yerine döner. Herhangi bir basış sahneyi atlar.
- **Oda ışığı:** Oda rengini ekrandan alır, televizyon kapanınca kararır.
- **Gerçek adresler:** Her kanalın ve projenin kendi linki var. Geri tuşu ve paylaşılan linkler çalışır.
- **İki dil:** Türkçe ve İngilizce. Dil tarayıcıdan belirlenir, seçim hatırlanır.
- **Erişilebilirlik:** Klavyeyle gezilebilir. Hareketi azaltmayı seçen ziyaretçilerde sahneler oynamaz.

## Klavye

| Tuş | Ne yapar |
|---|---|
| `1` - `5` | Kanala geçer |
| `←` `→` | Önceki ve sonraki kanal |
| `P` | Televizyonu açar, kapatır |
| `M` | Sesi açar, kapatır |
| `L` | Oda lambasını açar, kapatır |
| `0` | Test kartı |
| `Esc` | Kaseti çıkarır, pencereyi kapatır |
| `?` | Yardım |

Lab kanalında `A S D F G H J K` nota çalar.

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
- `docs/media`: bu sayfadaki görseller ve video.

## Kullanılanlar

Angular 21, sunucu tarafı render, Express, Tailwind CSS 4, Web Audio, Web Animations ve CSS 3D.
