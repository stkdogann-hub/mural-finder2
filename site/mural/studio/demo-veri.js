/* LIVING STUDIO — DEMO VERİLERİ
   Buradaki her şey ÖRNEKTİR. Gerçek proje/müşteri/ödeme kayıtları henüz uygulamada yok.
   Tarihler "bugünden kaç gün sonra" olarak yazılır (gun), böylece demo hep güncel görünür.
   durum: aktif | acil | tamam | tasarim | bekliyor | askida
*/
window.STUDIO_DEMO = {
  projeler: [
    {id:"d-hoerbiger", ad:"HOERBIGER Fabrika Duvarı", yer:"Deltona, FL", durum:"acil", ilerleme:35,
     tarih:{ad:"Saha hazırlığı", gun:2}, acil:"İskele kiralaması onaylanmadı", musteri:"HOERBIGER (DEMO)", butce:48000, odenen:14400,
     gorevler:["Duvar ölçülerini doğrula","Astar boyasını sipariş et","İskele firmasını ara"], not:"Giriş cephesi, 22 × 6 m."},
    {id:"d-palmcoast", ad:"Palm Coast Kütüphane Muralı", yer:"Palm Coast, FL", durum:"tasarim", ilerleme:60,
     tarih:{ad:"Revize sunumu", gun:5}, musteri:"Flagler County (DEMO)", butce:22000, odenen:5500,
     gorevler:["Renk paletini sadeleştir","Çocuk köşesi eskizini ekle"], not:"İç mekân, okuma salonu."},
    {id:"d-flagler", ad:"Flagler Beach İskele Girişi", yer:"Flagler Beach, FL", durum:"bekliyor", ilerleme:80,
     tarih:{ad:"Müşteri onayı", gun:3}, musteri:"Şehir Sanat Komitesi (DEMO)", butce:15000, odenen:7500,
     gorevler:["Onay e-postasını takip et"], not:"Son ödeme onaydan sonra."},
    {id:"d-ormond", ad:"Ormond Beach Su Kulesi", yer:"Ormond Beach, FL", durum:"aktif", ilerleme:45,
     tarih:{ad:"2. kat boya", gun:9}, musteri:"Ormond Beach Utilities (DEMO)", butce:61000, odenen:30500,
     gorevler:["Vinç saatlerini planla","Hava durumunu kontrol et"], not:"Yükseklik çalışması."},
    {id:"d-daytona", ad:"Daytona Kafe İç Mekân", yer:"Daytona Beach, FL", durum:"tamam", ilerleme:100,
     tarih:{ad:"Teslim edildi", gun:-2}, musteri:"Kafe sahibi (DEMO)", butce:6500, odenen:6500,
     gorevler:[], not:"Fotoğraf çekimi yapıldı."},
    {id:"d-staug", ad:"St. Augustine Okul Koridoru", yer:"St. Augustine, FL", durum:"aktif", ilerleme:20,
     tarih:{ad:"Başlangıç", gun:12}, musteri:"Okul aile birliği (DEMO)", butce:9000, odenen:2700,
     gorevler:["Öğrenci atölyesi tarihini belirle"], not:"Öğrencilerle birlikte boyanacak."},
    {id:"d-sanford", ad:"Sanford Marina Duvarı", yer:"Sanford, FL", durum:"bekliyor", ilerleme:90,
     tarih:{ad:"Fatura vadesi", gun:4}, musteri:"Marina yönetimi (DEMO)", butce:12000, odenen:6000,
     gorevler:["Kalan ödeme hatırlatması"], not:"İş bitti, son ödeme bekleniyor."},
    {id:"d-deland", ad:"DeLand Tren İstasyonu", yer:"DeLand, FL", durum:"tasarim", ilerleme:15,
     tarih:{ad:"İlk eskiz", gun:8}, musteri:"Tarihi dernek (DEMO)", butce:18000, odenen:0,
     gorevler:["Arşiv fotoğraflarını incele","3 eskiz seçeneği hazırla"], not:"Tarih temalı."},
    {id:"d-jax", ad:"Jacksonville Otopark Rampası", yer:"Jacksonville, FL", durum:"askida", ilerleme:10,
     tarih:{ad:"Bütçe kararı", gun:30}, musteri:"Downtown Vision (DEMO)", butce:40000, odenen:0,
     gorevler:[], not:"Belediye bütçesi bekleniyor, proje durduruldu."},
    {id:"d-bunnell", ad:"Bunnell Belediye Binası", yer:"Bunnell, FL", durum:"aktif", ilerleme:55,
     tarih:{ad:"Ara kontrol", gun:6}, musteri:"Bunnell Belediyesi (DEMO)", butce:14000, odenen:7000,
     gorevler:["Kontrol için fotoğraf hazırla"], not:"Dış cephe, güney yüzü."}
  ],
  gorevler: [
    {ad:"HOERBIGER iskele firmasını ara", bitti:false, acil:true},
    {ad:"Palm Coast revize renklerini dene", bitti:true},
    {ad:"Müşteri e-postalarını kontrol et", bitti:true},
    {ad:"Sanford fatura hatırlatması", bitti:false},
    {ad:"DeLand arşiv fotoğrafları", bitti:false},
    {ad:"Ormond vinç saatleri", bitti:true}
  ],
  toplantilar: [
    {saat:"10:30", ad:"Palm Coast revize görüşmesi", gun:0},
    {saat:"15:00", ad:"HOERBIGER saha yürüyüşü", gun:1},
    {saat:"11:00", ad:"Flagler komite sunumu", gun:3}
  ],
  odemeler: [
    {ad:"Sanford Marina — kalan ödeme", tutar:6000, gun:4, durum:"bekliyor"},
    {ad:"Flagler Beach — 2. taksit", tutar:7500, gun:7, durum:"bekliyor"},
    {ad:"Daytona Kafe — son ödeme", tutar:3250, gun:-1, durum:"geldi"}
  ],
  ai: [
    {ne:"Haftalık fırsat taraması tamamlandı", sonuc:"ok", dk:42},
    {ne:"Palm Coast için renk paleti önerisi hazırlandı", sonuc:"ok", dk:95},
    {ne:"Gmail bağlantısı denendi (henüz kurulmadı)", sonuc:"hata", dk:180}
  ],
  hava: {derece:24, durum:"Parçalı bulutlu", ikon:"⛅", yer:"Florida"}
};
