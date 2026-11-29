# Veri Türleri Labirent Macerası (9. Sınıf Bilişim)

9. Sınıf **Bilişim Teknolojileri ve Yazılım** dersi müfredatına uygun, Wordwall "Labirent Kovalamaca" (Pac-Man) mekaniğine sahip, Siber-Neon temalı, 60 FPS HTML5 Canvas tabanlı ve canlı çok oyunculu liderlik tablolu interaktif web uygulaması.

## Özellikler

- **60 FPS Özel 2D Canvas Labirent Motoru:** Pac-Man tarzı akıcı köşe dönüşü (input buffering), yöne göre gözleri dönen ve neon iz bırakan veri gezgini robot karakter, animasyonlu Hata Virüsü (Bug) düşmanları.
- **5 Dinamik Veri Türü Portalı:** `Sayısal Veri (Tam Sayı)`, `Sayısal Veri (Reel/Ondalıklı)`, `Karakter (Tek Karakter)`, `Karakter Dizisi (Metin)` ve `Kullanıcı-Tanımlı (Özel) Veri Tipi` portalları her soruda yer değiştirir.
- **30 Soruluk Müfredat Havuzu:** Her oyunda 5 veri türünün tamamını dengeli kapsayan 12 soru seçilir. Yanlış portalda anlık öğretici açıklama ve oyun sonunda hata inceleme özeti sunulur.
- **Web Audio API Sentezli Sesler:** Harici ses dosyası gerektirmeyen hareket, doğru portal, hata/çarpışma, seviye atlama ve zafer fanfarı sesleri + sağ üstte ses açma/kapatma butonu.
- **Firebase Realtime Database + Otomatik Yerel Mod:** Farklı bilgisayar/ağlardaki öğrencilerin skorlarını anlık eşitler. Firebase henüz girilmediyse otomatik olarak `localStorage` yedek modunda çalışır.
- **Öğretmen Kontrol Paneli (Gizli PIN):** Sağ alt köşedeki kilit ikonuna tıklayıp `gg1234` girerek şube bazlı veya tüm liderlik tablosunu sıfırlayabilir, tek tıkla Excel uyumlu CSV indirebilirsiniz.
- **Tam Uyumluluk:** Klavye (`Yön Tuşları` / `W-A-S-D`), akıllı tahta/dokunmatik ekranlar için opsiyonel **Sanal D-Pad** ve ekranda kaydırma (Swipe) desteği.

## Hızlı Çalıştırma

Herhangi bir kurulum (`npm install` vb.) gerektirmez:

1. `index.html` dosyasına çift tıklayarak tarayıcıda doğrudan açabilirsiniz, **veya**
2. Yerel sunucu ile çalıştırabilirsiniz:
   ```bash
   python3 -m http.server 8080
   ```
   Ardından tarayıcıda `http://localhost:8080` adresini açın.

## Firebase Realtime Database Bağlama (Çoklu Bilgisayar İçin)

1. [Firebase Console](https://console.firebase.google.com) adresinde yeni bir proje oluşturun.
2. **Build → Realtime Database** bölümünden veritabanı oluşturun (test/sınıf içi kullanım için okuma/yazma kurallarını etkinleştirin).
3. **Project Settings → Web App** bölümünden aldığınız yapılandırma bilgilerini `js/firebase-config.js` dosyasındaki `window.FIREBASE_CONFIG` alanına yapıştırın.
4. Dosyayı kaydedip sayfayı yenilediğinizde üst çubukta **"Canlı Bulut"** rozeti otomatik olarak aktif olacaktır.
