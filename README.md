# Taito

Çalışan bir televizyonun içinde yaşayan portfolyo sitesi. Kanallar arasında gezilir, projeler kaset olarak takılır, anten ayarlanır, kaset sarılır, görüntü bozulunca kasaya vurulur. Son kaset bir oyun. Kumanda masada duruyor, istersen telefonun da kumanda oluyor.

[![Tanıtım videosundan sahneler: anten, kaset takma, oyun ve masadaki kumanda](docs/media/tanitim.webp)](docs/media/tanitim.mp4)

**[▶ Videonun tamamını izle](docs/media/tanitim.mp4)** (MP4, 40 saniye, sessiz)

## Ekranlar

| Giriş | İşler |
|---|---|
| ![Giriş kanalı: turuncu ekranda ekranı dolduran Taito logosu](docs/media/giris.webp) | ![İşler kanalı: projelerin listelendiği kaset rafı](docs/media/isler.webp) |
| **Kaset takma sahnesi** | **Proje** |
| ![Monolith kaseti televizyonun önünde dönerken](docs/media/kaset.webp) | ![Monolith projesi ekranda oynarken](docs/media/proje.webp) |
| **Hakkında** | **Lab** |
| ![Hakkında kanalı: kemik rengi ekran](docs/media/hakkinda.webp) | ![Lab kanalı: osiloskop ve sekiz tuşlu klavye](docs/media/lab.webp) |
| **İletişim** | **Kanal 88** |
| ![İletişim kanalı: proje formu](docs/media/iletisim.webp) | ![Kanal 88: çizgilerden bir denizin üstünde batan turuncu nokta](docs/media/kanal-88.webp) |
| **404** | |
| ![Bulunamayan sayfa: bu frekansta yayın yok](docs/media/404.webp) | |

## Televizyonla oyna

Aşağıdaki sahneler tanıtım videosundan. Birine tıklayınca videonun tamamı açılır.

| Anten ve gizli kanal | Kaset takma |
|---|---|
| [![Anten çevrilince görüntü karlanıyor, kanal 88 açılıyor](docs/media/klip-anten.webp)](docs/media/tanitim.mp4) | [![Monolith kaseti aşağıdan gelip televizyonun önünde cihaza giriyor](docs/media/klip-kaset.webp)](docs/media/tanitim.mp4) |
| **Sarma** | **Oyun kaseti** |
| [![Kaset ileri ve geri sarılırken VHS çizgileri](docs/media/klip-sarma.webp)](docs/media/tanitim.mp4) | [![Dot oyunu: iki raket ve turuncu top](docs/media/klip-oyun.webp)](docs/media/tanitim.mp4) |
| **Vurma** | **Kumanda** |
| [![Görüntü kayıyor, kasaya vurunca düzeliyor](docs/media/klip-vurma.webp)](docs/media/tanitim.mp4) | [![Kumanda ele alınıyor, taşınıyor ve kanal değiştiriyor](docs/media/klip-kumanda.webp)](docs/media/tanitim.mp4) |

- **Anten:** Sürükle, görüntü karlanır ya da netleşir. Sağa doğru bir açıda, hiçbir listede olmayan kanal 88 açılır.
- **Sarma:** Kaset takılıyken sarma tuşlarını basılı tut. Telefonda önceki ve sonraki tuşları basılı tutunca aynı işi yapar.
- **Vurma:** Görüntü arada kayar, kasaya vurunca düzelir. Kimse uğraşmazsa kendi düzelir. Sağlam televizyona arka arkaya üç kez vurmak da görüntüyü kaydırır.
- **Oyun kaseti:** Raftaki son kaset Dot, televizyona karşı bir raket oyunu. Beşe ilk ulaşan kazanır.
- **Kumanda:** Masanın köşesinde durur. Tıklayınca eline gelir, gövdesinden tutup taşırsın, taşırken sallanır. Aşağı bırakınca yerine döner. Her basışta televizyonun lambası yanıp söner.
- **Telefondan kumanda:** Kumandanın üstündeki telefon tuşu ekranda bir QR kod açar. Kodu okutan telefon kanalları, kasetleri, sesi ve ışığı yönetir.
- **Ses:** Açıkken televizyon hafifçe uğuldar ve cızırdar. Kapatınca ya da başka sekmeye geçince susar.

## Telefonda

| Giriş | İşler | Proje | Oyun | Kumanda |
|---|---|---|---|---|
| ![Telefonda giriş kanalı](docs/media/mobil-giris.webp) | ![Telefonda kaset rafı](docs/media/mobil-isler.webp) | ![Telefonda açık proje](docs/media/mobil-proje.webp) | ![Telefonda Dot oyunu](docs/media/mobil-oyun.webp) | ![Telefonda kumanda](docs/media/mobil-kumanda.webp) |

## Öne çıkanlar

- **Tek fikir:** Tüplü televizyon kapanınca ekranda kalan nokta. Logo, kanal göstergesi, açılış ve 404 sayfası bu noktadan doğuyor.
- **Kasetler:** Proje açılınca kaset aşağıdan, odanın içinden gelir, etiketini gösterir ve cihaza girer. Çıkarınca yine aşağıdan ayrılır. Herhangi bir basış sahneyi atlar.
- **Oda ışığı:** Ekrandaki görüntü odanın ışık kaynağıdır. Duvar, sehpa ve kasa onun rengini ve parlaklığını alır, televizyon kapanınca kararır.
- **Gerçekçi televizyon:** Kasa, düğmeler ve oda Three.js ile fiziksel malzemelerle çizilir. Sayfa canlı kalır, ekrandaki yazılar ve bütün düğmeler normal HTML'dir.
- **Gerçek adresler:** Her kanalın ve projenin kendi linki var. Geri tuşu ve paylaşılan linkler çalışır.
- **Erişilebilirlik:** Klavyeyle gezilebilir. Hareketi azaltmayı seçen ziyaretçilerde sahneler oynamaz.

## Televizyon nasıl çiziliyor

| Parça | Nasıl |
|---|---|
| Kasa | Hafif pürüzlü mat plastik, kenarlarda ışığı tutan pahlar, `metalness 0.8` fırçalı alüminyum çerçeve ve panel |
| Detaylar | Tornalanmış düğmeler, yaylı tuşlar, havalandırma ızgarası, vidalar, metal logo |
| Cam | GLSL. İki yüzeyli yansıma, Fresnel, `0.08` pürüzlülük, kapalıyken füme derinlik |
| Tüp | Bombeli kenar, tarama çizgileri, fosfor şeritleri, köşe kararması, hafif RGB kayması |
| Işık | Ekranın küçük bir kopyası ışık haritası olur, `RectAreaLight` ile duvara ve sehpaya düşer, parlak sahneler hafif bloom ile taşar |

3B sahne yalnızca bir şey değişince çizilir. WebGL'i kapalı, ekran kartı olmayan ya da yavaş kalan bilgisayarda aynı televizyonun katman katman çekilmiş fotoğrafları kullanılır: karanlıkta, ekranın ışığında ve lambayla. Site bunları pencereye göre yerleştirir ve ekrandaki görüntünün rengiyle aydınlatır. Telefonda kasa sade çizilir.

Fotoğraflar `node tools/print-set.mjs` ile yeniden çekilir. 3B modeli değiştirirsen bunu da çalıştır.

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
| `C` | Kumandayı eline alır, yerine bırakır |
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

Bilgisayarda `http://localhost:4000` adresini aç, kumandayı eline al, üstündeki telefon tuşuna bas ve kodu telefonunla okut. QR kod bilgisayarının ağ adresini kendisi bulur, telefonun aynı ağda olması yeterli. Telefon açamazsa güvenlik duvarının Node.js'e özel ağlarda izin verdiğine bak.

Sunucu yoksa (örneğin sadece statik dosyalar yayınlandıysa) telefon bağlanamaz, ekrandaki kumanda yine çalışır. Bağlantılar sunucunun belleğinde tutulduğu için yayında site **tek sunucu süreci** olarak çalışmalı. Birden fazla kopyada ya da sunucusuz barındırmada telefon televizyonu bulamayabilir.

## Nerede ne var

- `src/app/data/projects.ts`: projeler. Yeni proje eklemek adresini, kasetini ve site haritasını da oluşturur.
- `src/app/data/copy.ts`: sitedeki metinler (İngilizce).
- `src/app/data/contact.ts`: iletişim adresi ve form kuralları.
- `src/styles/tokens.css`: renkler, yazı tipleri, ekran zeminleri.
- `src/app/components/channel-*`: her kanal kendi klasöründe.
- `src/app/components/tape-scene`: kasetin televizyonun önünden cihaza girdiği ve çıktığı sahne.
- `src/app/components/set-stage`: 3B televizyon ve oda. Malzemeler `materials.ts`, ışıklar `room-model.ts` ve `world.ts` içinde.
- `src/app/components/crt-glass`: camın GLSL kodu.
- `src/app/components/antenna`, `dot-game`, `hand-remote`, `crt-remote`, `remote-pad`: anten, oyun, masadaki kumanda, QR kod ekranı ve telefondaki kumanda.
- `src/app/services`: `reception` (anten), `tape-wind` (sarma), `set-fault` (vurma), `remote-link` (kumanda), `picture-light` (ekranın ışığı), `stage` (3B çizime uygunluk).
- `src/remote-relay.ts`: telefonla televizyon arasındaki bağlantı.
- `docs/media`: bu sayfadaki görseller ve video.

## Kullanılanlar

Angular 21, sunucu tarafı render, Express, Tailwind CSS 4, Three.js, GLSL, Web Audio, Web Animations ve CSS 3D.
