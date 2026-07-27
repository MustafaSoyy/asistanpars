# VS Code ile GitHub’a gönderme

## 1. Projeyi aç

VS Code’da **Dosya > Klasör Aç** yoluyla `AsistanPars` klasörünü aç.

## 2. GitHub’da oturum aç

Sol alttaki hesap simgesine basıp **Sign in with GitHub** seçeneğini kullan.
Tarayıcıda açılan yetkilendirmeyi onayla.

## 3. Depoyu yayımla

1. Sol kenardaki **Source Control / Kaynak Denetimi** simgesine bas.
2. **Initialize Repository** düğmesine bas.
3. Değişikliklerin yanındaki `+` ile dosyaları ekle.
4. Mesaj alanına `AsistanPars 1.0.0 ilk sürüm` yazıp **Commit** seç.
5. **Publish Branch** veya **Publish to GitHub** düğmesine bas.
6. Depo adını `AsistanPars` yap ve herkese açık ya da özel olmasını seç.

VS Code bu işlem sırasında GitHub deposunu oluşturur ve kodu gönderir.

Depo oluştuktan sonra `package.json` içindeki `homepage` değerini kendi depo
adresinle değiştir:

```json
"homepage": "https://github.com/KULLANICI_ADIN/AsistanPars"
```

Ardından `.deb` paketini son kez `npm run package:deb` komutuyla oluştur. Bu
komut önce hazır uygulamayı üretir, gereksiz dosyaları temizler ve Pardus
paketini `release/AsistanPars-1.0.0-amd64.deb` olarak hazırlar.

## 4. Son kullanıcı paketini Release olarak ekle

GitHub’daki depo sayfasında:

1. Sağ taraftan **Releases > Create a new release** seç.
2. Etiket olarak `v1.0.0`, başlık olarak `AsistanPars 1.0.0` yaz.
3. `AsistanPars-1.0.0-amd64.deb` dosyasını ekle.
4. İstersen kaynak arşivi `AsistanPars-Pardus-v1.0.0.tar.gz` dosyasını da ekle.
5. **Publish release** düğmesine bas.

## Sol menü düzeltmesi

Sorun `src/styles.css` dosyasında küçültme düğmesinin de gizlenmesiydi:

```css
.sidebar-collapsed .sidebar-collapse
```

Bu seçici gizlenenler listesinden çıkarıldı. Dar durumda logo gizlenip
`PanelLeftOpen` düğmesi görünür bırakıldı. Küçük pencere boyutlarında Google
Finans, Harita ve Gemini sayfalarında da sol üstte yüzen bir menü düğmesi
gösteriliyor.

İlgili dosyalar:

- `src/styles.css`
- `src/App.jsx`

## Geliştirici komutları

```bash
npm install
npm run dev
npm run build
npm run package:deb
```

Son kullanıcıya `node_modules` veya kaynak kod kurdurma. GitHub Release
bölümünde doğrudan `.deb` paketini sun.
