# İşveren Görüşme Günleri

Öğrencilerin işveren görüşmelerine randevu aldığı, tek sayfalık bir web uygulaması (GitHub Pages).

## Roller

| Rol | Ne yapar | Giriş |
|---|---|---|
| **Yönetici** | Odaları ve işverenleri ekler; hangi işverenin hangi gün, hangi odada, hangi saatler arasında görüşme yapacağını ve isterse kontenjanını girer; tüm randevuları görür, iptal eder, Excel'e (CSV) indirir. | Yönetici şifresi (ilk şifre: `admin123`, **Ayarlar** sekmesinden değiştirin) |
| **Öğrenci** | Ad, numara, bölüm girer; bir işveren seçip **sıra numarası** alır; kendi randevularını görür ve iptal edebilir. | Giriş yok |
| **İşveren** | Firmasını seçip kendisine verilen kodla girer; gün gün, sıra numarasına göre görüşmeye gelecek öğrencilerin listesini görür ve yazdırır. | Yöneticinin verdiği 6 haneli kod |

- Bir odaya aynı gün birden fazla işveren atanabilir.
- Öğrenciler kayıt sırasına göre sıra numarası alır (1, 2, 3…). İptal edilen numara boş kalır, diğerlerinin numarası değişmez.
- Kontenjan boş bırakılırsa sınırsız kayıt alınır.
- Bir öğrenci aynı işverenden ikinci sıra numarası alamaz.

- Site Türkçe, İngilizce ve Rusça kullanılabilir (sağ üstteki **TR / EN / RU**). Seçilen dil tarayıcıda hatırlanır; ilk açılışta tarayıcının dili esas alınır.

Doğrudan bağlantılar: `.../#student`, `.../#employer`, `.../#admin`

## Dosyalar

- `index.html` — sitenin kendisi
- `apps-script/Code.gs` — Google Sheets arka ucu (Apps Script'e yapıştırılacak)

## 1. GitHub Pages'i açma

1. Repo sayfasında **Settings → Pages**
2. **Source:** *Deploy from a branch* → Branch: **main**, klasör: **/ (root)** → **Save**
3. 2–5 dakika sonra site açılır: `https://evlamutlu.github.io/ISGJI/`

Bu aşamada site **demo modunda** çalışır: veriler yalnızca açılan tarayıcıda tutulur. Herkesin ortak kullanması için 2. adımı yapın.

## 2. Google Sheets bağlantısı (ortak veri)

1. [sheets.new](https://sheets.new) ile yeni bir Google tablosu açın (ör. adı: *Görüşme Günleri*).
2. Menüden **Uzantılar → Apps Script**.
3. Açılan `Code.gs` içindekileri silin, bu repodaki `apps-script/Code.gs` dosyasının **tamamını** yapıştırın, kaydedin (💾).
4. Üstteki fonksiyon listesinden **kurulum**'u seçip **Çalıştır**'a basın. Google izin isteyecek: hesabınızı seçin → *Gelişmiş* → *... sitesine git (güvenli değil)* → *İzin ver*. (Kendi yazdığınız betik olduğu için bu uyarı normaldir.) Tabloda Odalar, Isverenler, Program, Randevular, Ayarlar sayfaları oluşur.
5. Sağ üstte **Dağıt → Yeni dağıtım** → tür olarak **Web uygulaması**:
   - *Şu kullanıcı olarak çalıştır:* **Ben**
   - *Erişimi olanlar:* **Herkes**
   - **Dağıt** → çıkan **Web uygulaması URL'sini** kopyalayın (`https://script.google.com/macros/s/.../exec`).
6. GitHub'da `index.html` dosyasını açın → kalem ikonu (Edit) → şu satırı bulun:
   ```js
   const API_URL = '';
   ```
   tırnakların arasına kopyaladığınız adresi yapıştırın → **Commit changes**.
7. Birkaç dakika sonra siteyi yenileyin; sarı "Demo modu" uyarısı kaybolduysa bağlantı tamamdır.

> `Code.gs` dosyası GitHub'da güncellendiğinde Apps Script'teki kodu yenisiyle değiştirip kaydedin, sonra: **Dağıt → Dağıtımları yönet → (kalem) → Sürüm: Yeni sürüm → Dağıt**. Adres değişmez.

## Notlar

- Yönetici şifresi ve işveren kodları Google tablosundaki **Ayarlar** ve **Isverenler** sayfalarında durur; tabloyu kimseyle paylaşmayın.
- Bu basit bir etkinlik aracıdır; şifreler kurumsal bir giriş sistemi kadar güçlü değildir.
- Tablodaki verileri elle düzenleyebilirsiniz ama sütun başlıklarını (ilk satır) değiştirmeyin.
