# Ders değerlendirmeleri

Her dersin tek Google Formu var. Yıldız seçimi formu önceden doldurur. Öğrenci isteğe bağlı yorumunu formda yazar ve gönderir. Google, her form için hesap başına tek yanıtı denetler. Bu işlem öğrencinin derse kayıtlı olduğunu doğrulamaz.

## Onay

Özel **Ders değerlendirmeleri · Özel** tablosundaki **Durum** sütununu kullanın.

- **Bekliyor** ve **Reddedildi** durumlarında puan ve yorum gizli kalır.
- **Onaylandı** durumunda puan ortalamaya katılır. Yorum varsa isimsiz yayımlanır.
- Onayı geri almak için durumu değiştirin. Ders sayfası yenilendiğinde değişiklik görünür.
- Öğrenci metne adını veya başka özel bilgileri yazdıysa yayımlamadan önce kontrol edin.

Tabloyu veya form düzenleme bağlantılarını herkese açmayın. Yanıt özetlerini ve e-posta toplamayı kapalı tutun. Tüm satırlar birlikte kalmalı. Tek bir sütunu bağımsız sıralamayın.

## Teknik notlar

1. Google Apps Script projesinde `Code.gs` içeriğini kaydedin ve `setup` çalıştırın. Yürütme günlüğünde özel tablo ve dört formun düzenleyici bağlantıları görünür. Aynı projede tekrar çalıştırmak mevcut kimlikleri kullanır. Yeni projede çalıştırmak ayrı bir form seti oluşturur.
2. Formların yanıtlayıcı erişimini kontrol edin. Bir yanıt sınırı etkin, e-posta toplama, yanıt özeti ve yanıt düzenleme kapalı olmalı. İstenirse formun Yanıtlar menüsünden yeni yanıtlar için e-posta bildirimlerini açın.
3. Web uygulamasını sahibi olarak çalışacak ve herkesin okuyabileceği şekilde dağıtın. Siteye sadece `/exec` bağlantısını `js/reviews.js` içindeki `endpoint` değerine yazın. Boş kaldığında öğrenciler bölümü görmez.
4. `?course=business-english` ile oturum açmadan yalnızca form yanıt bağlantılarının ve onaylanan kayıtların geldiğini kontrol edin. Kod değişikliğinde mevcut dağıtımı yeni sürüme güncelleyin.
5. Yerel denetim için `node --test scripts/course_reviews/test.cjs` çalıştırın.

Ders sayfaları yeniden üretilirken şablon yalnızca ders ana sayfalarına değerlendirme bölümü ekler. Haftaların açılışı bağımsızdır.
