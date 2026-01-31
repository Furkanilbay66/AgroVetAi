# AgroVet AI - Hızlı Başlangıç Kılavuzu

## 🎯 3 Adımda Uygulamayı Telefonda Çalıştırın

### 1️⃣ Hazırlık (Bir kerelik)

**A. Node.js Kurulumu (Yoksa)**

- [Node.js İndir](https://nodejs.org/) (v18+)
- Kurulum sonrası terminal'de kontrol: `node --version`

**B. Expo Go İndir**

- iOS: [App Store'dan Expo Go](https://apps.apple.com/app/expo-go/id982107779)
- Android: [Play Store'dan Expo Go](https://play.google.com/store/apps/details?id=host.exp.exponent)

### 2️⃣ Projeyi Hazırlayın

Terminal açın ve şu komutları çalıştırın:

```bash
# 1. Mobile klasörüne gidin
cd c:\Users\Furkan\Desktop\AgroVet-Analiz-main\AgroVet-Analiz-main\mobile

# 2. Paketleri yükleyin (ilk kez, 2-3 dakika sürer)
npm install

# 3. API anahtarı dosyası oluşturun
copy .env.example .env
```

**ÖNEMLİ:** `.env` dosyasını bir metin editörü ile açın ve `your_gemini_api_key_here` yerine gerçek API anahtarınızı yazın:

```
API_KEY=AIzaSyDxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

### 3️⃣ Uygulamayı Başlatın

```bash
npm start
```

- Terminal'de bir QR kod çıkacak
- **iOS:** Kamera ile QR'ı tarayın
- **Android:** Expo Go'da "Scan QR Code" ile tarayın
- Uygulama telefonunuzda açılacak! 🎉

---

## 🔑 API Anahtarı Alma (Google Gemini)

1. [Google AI Studio](https://makersuite.google.com/app/apikey) adresine gidin
2. Google hesabınızla giriş yapın
3. **"Get API Key"** butonuna tıklayın
4. **"Create API key"** seçin
5. Anahtarı kopyalayın ve `.env` dosyasına yapıştırın

---

## 📱 Kullanım

1. Uygulamayı açın
2. **"Sistemi Çalıştır"** butonuna tıklayın
3. **Kamera** veya **Galeri** seçin
4. Bitki/hayvan fotoğrafı çekin veya seçin
5. **"Analizi Başlat"** ile sonuçları görün

---

## 🚨 Sık Karşılaşılan Sorunlar

### "API anahtarı bulunamadı" hatası

```bash
# Terminal'de Expo'yu durdurun (Ctrl+C)
# .env dosyasını kontrol edin
# Tekrar başlatın
npm start
```

### "Unable to resolve module" hatası

```bash
# Cache'i temizle ve yeniden başlat
npm start --clear
```

### QR kod taramıyor

- Aynı WiFi ağında olduğunuzdan emin olun
- Firewall ayarlarını kontrol edin
- Tunnel modu deneyin: Terminal'de `a` tuşuna basın, sonra QR'ı tekrar tarayın

### Kamera çalışmıyor

- Expo Go'ya kamera izni verdiğinizden emin olun
- Telefon ayarlarından izinleri kontrol edin

---

## 🏪 Mağazada Yayınlama

### Ön Hazırlık

1. **Apple Developer Program** ($99/yıl) - iOS için
2. **Google Play Console** ($25 tek seferlik) - Android için

### Build Oluşturma

```bash
# EAS CLI yükleyin (bir kerelik)
npm install -g eas-cli

# Expo'ya giriş yapın
eas login

# Yapılandırma (ilk kez)
eas build:configure

# Android APK oluştur (test için)
eas build --platform android --profile preview

# Android için production build (Google Play)
eas build --platform android --profile production

# iOS için production build (App Store)
eas build --platform ios --profile production
```

### Mağazaya Gönderme

```bash
# Android
eas submit --platform android

# iOS
eas submit --platform ios
```

---

## 💡 Faydalı Komutlar

```bash
# Geliştirme sunucusu
npm start

# Android emülatörde aç
npm run android

# iOS simülatörde aç (sadece macOS)
npm run ios

# Web'de aç
npm run web

# Cache temizle
npm start --clear

# Bağımlılıkları güncelle
npm update
```

---

## 📞 Yardım

Sorun yaşarsanız:

1. Terminal'deki hata mesajını okuyun
2. Google'da hatayı aratın: "expo [hata mesajı]"
3. [Expo Docs](https://docs.expo.dev/) incelenebilir
4. GitHub'da issue açın

---

## ✅ Kontrol Listesi

Uygulamayı yayınlamadan önce:

- [ ] `.env` dosyasında production API anahtarı var
- [ ] `app.json`'da bundle ID ve package name benzersiz
- [ ] `assets/` klasöründe tüm görseller var (icon, splash, vb.)
- [ ] iOS ve Android'de test edildi
- [ ] API limitleri kontrol edildi
- [ ] Gizlilik politikası ve kullanım şartları hazır
- [ ] App Store / Play Store ekran görüntüleri hazır

---

🎉 **Başarılar!** Uygulamanız artık mobil platformlarda çalışıyor.
