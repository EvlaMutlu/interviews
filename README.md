# İşveren Görüşme Günleri

Öğrencilerin işveren görüşmelerine sıra numarası aldığı web uygulaması. Site GitHub Pages'te, veriler Firebase'de (Firestore) tutulur; ekranlar anlık güncellenir.

Adresler:
- Herkese açık sayfa (Program · Öğrenci · İşveren): **https://evlamutlu.github.io/interviews/**
- Yönetim sayfası: **https://evlamutlu.github.io/interviews/admin/**

Diller: TR / EN / RU

## Roller

| Bölüm | Ne yapar | Giriş |
|---|---|---|
| **Program** | Görüşme programını gün gün gösterir; boş odalar "Müsait" yazar. | Giriş yok |
| **Yönetici** | Odaları ve işverenleri ekler; işvereni gün, oda ve saat aralığına atar (isteğe bağlı kontenjan); tüm kayıtları görür, iptal eder, Excel'e (CSV) indirir. | Firebase'de açılan yönetici e-postası ve şifresi |
| **Öğrenci** | Bir kez kayıt olur (Ad Soyad, bölüm, 4 karakterlik şifre); işveren seçip sıra numarası alır; randevusunu değiştirir veya iptal eder. | Kullanıcı adı (Ad Soyad) ve 4 karakterlik şifre |
| **İşveren** | Kendi görüşme listesini sıra numarasına göre canlı görür, yazdırır. | Yöneticinin verdiği giriş kodu (e-posta gerekmez) |

## Dosyalar

- `index.html` — herkese açık sayfa
- `admin/index.html` — yönetim sayfası (aynı kod, yalnızca yönetim ekranını gösterir)
- `firestore.rules` — veritabanı güvenlik kuralları

## Firebase kurulumu (bir kez)

1. **Firestore Database** → Create database → production mode.
2. **Firestore Database → Rules** → `firestore.rules` dosyasının tamamını yapıştır → **Publish**.
3. **Authentication → Sign-in method** → Email/Password → Enable.
4. **Authentication → Users → Add user** → yönetici hesapları:
   - `eevlamutlu@gmail.com`
   - ortak hesap `yonetici@interviews.local` (sitede kullanıcı adı olarak sadece `yonetici` yazılır)

Yönetici e-postasını değiştirmek için hem `firestore.rules` içindeki `isAdmin()` listesini hem `index.html` içindeki `ADMIN_EMAILS` listesini güncelleyin.

## Notlar

- İşveren eklenirken onun için otomatik bir giriş hesabı açılır; işveren yalnızca giriş koduyla girer. Kod yönetici ekranında görünür; değiştirmek için "Yeni giriş kodu oluştur" kullanılır (eski kod çalışmaz hale gelir).
- Öğrenci kayıtlarını (ad soyad, bölüm) yalnızca yönetici, ilgili işveren ve öğrencinin kendisi görebilir.
- Her ad soyadla tek hesap açılabilir (büyük/küçük harf ve Türkçe karakter farkı gözetilmez). Şifresini unutan öğrencinin hesabını silmek için: Authentication → Users'tan hesabı (`adsoyad@ogrenci.interviews.local`), Firestore'da `students` ve `studentNos` içindeki kaydı silin; öğrenci yeniden kayıt olur.
- Ücretsiz Firebase planı (Spark) bu kullanım için yeterlidir.
