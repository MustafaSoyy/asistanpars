# AsistanPars

AsistanPars, Pardus 25 için hazırlanan kişisel yaşam ve yapay zekâ merkezidir.
Günlük araçları modern bir masaüstü uygulamasında birleştirir.

## Özellikler

- Uygulama içinde kalıcı oturumlu Gemini paneli
- Üst ve yan uygulama panelleri olmadan tam alan Google Maps canlı trafik haritası
- Türkiye gündeminden kategori bazlı haberler
- Otomatik kaydedilen, renkli ve sabitlenebilir notlar
- Haritadan bağımsız seçilebilen hava durumu konumu
- Uygulama içinde tam ekran açılan Google Finans piyasa sayfası; döviz,
  kripto varlıklar, endeksler ve hisse senetleri
- Pardus bildirimleriyle anımsatıcılar
- Türkiye resmî tatillerini gösteren takvim
- Hava durumu ve haritadan bağımsız il/ilçe seçimi; namaz vakitleri doğrudan Diyanet’in resmi sitesinden alınır
- 45 şehir seçenekli dünya saati
- Arka planda çalışan alarm
- Kronometre ve geri sayım
- Koyu ve açık tema
- İsteğe bağlı daraltılabilen ve her zaman yeniden açılabilen sol menü

Notlar, alarmlar, anımsatıcılar, konum ve tercihler cihazda saklanır. Uygulama
kapatıldığında sistem tepsisinde çalışmayı sürdürür.

## Geliştirici bilgisayarında çalıştırma

Node.js 18 veya üzeri gerekir.

```bash
npm install
npm run dev
```

Derlenmiş uygulamayı çalıştırmak için:

```bash
npm run build
npm start
```

## Pardus 25 temiz kurulum

Son kullanıcı için önerilen kurulum, hazır `.deb` paketidir. Node.js, npm veya
başka bir geliştirme aracı gerekmez. Pardus gerekli sistem bileşenlerini paket
yöneticisiyle otomatik kurar:

```bash
sudo apt install ./AsistanPars-1.0.0-amd64.deb
```

Kurulumdan sonra AsistanPars uygulamalar menüsünde görünür. İlk çalıştırmada
alarm ve anımsatıcılar için otomatik başlatma girdisi hazırlanır.

### Kaynak arşivinden kurulum

Kurucu gerekli sistem paketlerini yükler, uygulamayı derler ve `/opt/asistanpars`
dizinine kurar. Uygulamalar menüsü, masaüstü kısayolu ve alarm/anımsatıcılar için
otomatik başlatma girdisi oluşturur.

```bash
chmod +x scripts/*.sh
./scripts/install-pardus.sh
```

Kurulumdan sonra uygulama menüden veya aşağıdaki komutla başlatılabilir:

```bash
asistanpars
```

Kaldırmak için:

```bash
./scripts/uninstall-pardus.sh
```

## Çevrimiçi hizmetler

AsistanPars; Open-Meteo, Nominatim, Google Maps, Google Haberler RSS,
Google Finans, Diyanet ve Nager.Date hizmetlerinden herkese açık
veriler alır. Bu bölümlerin çalışması için internet bağlantısı gerekir.

Gemini, `gemini.google.com` web sayfasını uygulama içinde açar ve oturumu
`persist:gemini` profilinde saklar. Google gömülü oturum açmayı engellerse
araç çubuğundaki **Tarayıcıda Aç** düğmesi kullanılabilir.
