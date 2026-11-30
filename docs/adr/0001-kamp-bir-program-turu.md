# Kamp ayrı bir yapı değil, Program'ın bir türü

Kamplar için ayrı bir içerik türü ve ayrı bir "Kamplar" bölümü kurmak yerine, kampı **Program** içerik türünün üçüncü türü (tek ders, paket, kamp) olarak tuttuk. Kampı diğerlerinden ayıran her şey (süre, başlangıç tarihi, son kayıt tarihi, tek seferlik ücret) Program üzerindeki isteğe bağlı alanlardır; ön kayıt, canlı ders ve veli takibi bütün program türleri için tek bir altyapı olarak kurulur.

## Considered Options

- **Ayrı bir Kamp içerik türü ve `/kamplar` bölümü.** Kampa özgü alanlar zorunlu yapılabilirdi; ama fiyat, ders planı, grup büyüklüğü ve ön kayıt akışı iki yerde yinelenecek, aynı öğrencinin paket ve kamp ön kayıtları ayrı listelere düşecekti.

## Consequences

- Tek ders ve paketlerde tarih alanları boş kalır; "kayıt açık mı" kuralı yalnızca türü kamp olan programlara uygulanır.
- Kampları öne çıkarmak bir sunum işidir: `/programlar` sayfasındaki tür filtresi ve ana sayfadaki kamp bölümü aynı veriyi kullanır.
