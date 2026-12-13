OMR OPTİK FORM OKUYUCU - 254442023

DOSYALAR
- index.html: PWA ana ekranı
- form.html: Hocanın gönderdiği standart optik form (değiştirilmeden entegre edildi)
- test-forms.html: Öğretmenin standart form yapısı ve koordinatlarıyla hazırlanmış 4 test çıktısı
- manifest.json / service-worker.js: PWA kurulumu ve çevrimdışı önbellek
- js/: kamera, görüntü işleme, form koordinatları, kayıt ve sonuç kodları
- css/style.css: arayüz

ÇALIŞTIRMA
1. Projeyi GitHub deposunun kök dizinine yükleyin.
2. GitHub Settings > Pages > Deploy from a branch > main > /(root) seçin.
3. Telefonunuzda HTTPS GitHub Pages adresini Chrome ile açın.
4. Kamera izni verin.
5. Test için test-forms.html dosyasını A4 / Dikey / %100 ölçekte yazdırın. Resmî boş şablon form.html dosyasıdır; koordinatları değiştirilmemiştir.
6. Anahtar sekmesinde 000000000 numaralı cevap anahtarını kameraya gösterin.
7. Anahtar kaydolduktan sonra Öğrenci Tarama sekmesinde test formlarını sırayla okutun.

ÖĞRENCİLER
234442001 Halil Arslan
234442003 Elif Karaca
234442006 Mert Yıldırım
234442007 Zeynep Aydın
234442011 Kerem Demir
254442023 Aydanur Öksüz
000000001 Kader Gevşek (test kaydı)
000000002 Asya Şevval Kaynar (test kaydı)

TEST FORM DAĞILIMI
Aydanur: 25 doğru.
Kader: 20 doğru, 2 yanlış, 3 boş.
Asya: 22 doğru, 3 mükerrer.

ÖNEMLİ TEST NOTU
Kamera okuma kodu gerçek görüntüden dört köşe işaretini bulur, daire işaretiyle yönü belirler, homografiyle perspektifi düzeltir ve baloncukların iç halka doluluk oranlarını piksel analiziyle ölçer. Telefon kamerası, ışık, odak, baskı ölçeği ve formun kadrajdaki konumu sonucu etkileyebilir. Bu nedenle gerçek baskı ve telefonla test edilmeden yüzde yüz doğruluk garantisi verilemez. Okuma başarısızsa formun dört işaretini kadraja alın, sayfayı düz tutun, A4 %100 basın ve iyi ışık kullanın.

NOT: Tarayıcı kamera erişimi için HTTPS gerekir. GitHub Pages üzerinde yayınlayın; file:// veya düz HTTP bağlantısında kamera açılamaz.

GÜNCELLEME v6
- Kare/daire yön tespiti, karelerin köşe bölgelerini örnekleyecek şekilde düzeltildi.
- Perspektif yönü belirsizse hatalı öğrenci kaydetmek yerine kullanıcıdan form işaretlerini kadraja alması istenir.
- Service Worker önbellek sürümü yükseltildi; yeni GitHub Pages sürümü eski JS dosyalarını önbellekten kullanmamalıdır.
