# Taito

Çalışan bir televizyonun içinde yaşayan portfolyo sitesi. Kanallar arasında gezilir, projeler kaset olarak takılır, anten ayarlanır, kaset sarılır, görüntü bozulunca kasaya vurulur. Son kaset bir oyun, kumanda da telefonun.

[![Antenle gizli kanalın bulunması ve bir projenin kaset olarak takılması](docs/media/tanitim.webp)](docs/media/tanitim.mp4)

**[Tanıtım videosunu izle (MP4, 32 saniye, sessiz)](docs/media/tanitim.mp4)**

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

## Televizyonla oyna

| Anten | Gizli kanal |
|---|---|
| ![Anten yana yatınca karlanan görüntü](docs/media/karli.webp) | ![Kanal 88: çizgilerden bir denizin üstünde batan turuncu nokta](docs/media/kanal-88.webp) |
| **Sarma** | **Oyun kaseti** |
| ![İleri sarılırken VHS çizgileri](docs/media/sarma.webp) | ![Nokta oyunu: iki raket ve turuncu top](docs/media/oyun.webp) |

- **Anten:** Sürükle, görüntü karlanır ya da netleşir. Sağa doğru bir açıda, hiçbir listede olmayan kanal 88 açılır.
- **Sarma:** Kaset takılıyken sarma tuşlarını basılı tut. Telefonda önceki ve sonraki tuşları basılı tutunca aynı işi yapar.
- **Vurma:** Görüntü arada kayar, kasaya vurunca düzelir. Kimse uğraşmazsa kendi düzelir. Sağlam televizyona arka arkaya üç kez vurmak da görüntüyü kaydırır.
- **Oyun kaseti:** Raftaki son kaset Nokta, televizyona karşı bir raket oyunu. Beşe ilk ulaşan kazanır.
- **Telefondan kumanda:** Kaset çalardaki kumanda düğmesi ekranda bir QR kod açar. Kodu okutan telefon kanalları, kasetleri, sesi ve ışığı yönetir.

## Telefonda

| Giriş | İşler | Proje | Oyun | Kumanda |
|---|---|---|---|---|
| ![Telefonda giriş kanalı](docs/media/mobil-giris.webp) | ![Telefonda kaset rafı](docs/media/mobil-isler.webp) | ![Telefonda açık proje](docs/media/mobil-proje.webp) | ![Telefonda Nokta oyunu](docs/media/mobil-oyun.webp) | ![Telefonda kumanda](docs/media/mobil-kumanda.webp) |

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
| `R` `F` | Basılı tut: geri ve ileri sarar |
| `T` | Televizyona vurur |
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

### Telefondan kumandayı denemek

Kumanda sitenin kendi Express sunucusuyla çalışır, ayrı bir hesap ya da servis istemez:

```bash
npm run build
npm run serve:ssr:app
```

Bilgisayarda `http://localhost:4000` adresini aç, kumanda tuşuna bas ve kodu telefonunla okut. QR kod bilgisayarının ağ adresini kendisi bulur, telefonun aynı ağda olması yeterli. Telefon açamazsa güvenlik duvarının Node.js'e özel ağlarda izin verdiğine bak.

Sunucu yoksa (örneğin sadece statik dosyalar yayınlandıysa) aynı kumanda ekranın köşesinde açılır. Bağlantılar sunucunun belleğinde tutulduğu için yayında site **tek sunucu süreci** olarak çalışmalı. Birden fazla kopyada ya da sunucusuz barındırmada telefon televizyonu bulamayabilir.

## Nerede ne var

- `src/app/data/projects.ts`: projeler. Yeni proje eklemek adresini, kasetini ve site haritasını da oluşturur.
- `src/app/data/copy.ts`: Türkçe ve İngilizce metinler.
- `src/app/data/contact.ts`: iletişim adresi ve form kuralları.
- `src/styles/tokens.css`: renkler, yazı tipleri, ekran zeminleri.
- `src/app/components/channel-*`: her kanal kendi klasöründe.
- `src/app/components/tape-scene`: kasetin ekrandan çıkıp cihaza girdiği ve geri döndüğü sahne.
- `src/app/components/antenna`, `dot-game`, `crt-remote`, `remote-pad`: anten, oyun, QR kod ekranı ve telefondaki kumanda.
- `src/app/services`: `reception` (anten), `tape-wind` (sarma), `set-fault` (vurma), `remote-link` (kumanda).
- `src/remote-relay.ts`: telefonla televizyon arasındaki bağlantı.
- `docs/media`: bu sayfadaki görseller ve video.

## Kullanılanlar

Angular 21, sunucu tarafı render, Express, Tailwind CSS 4, Web Audio, Web Animations ve CSS 3D.
