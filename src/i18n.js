// Revea panel — çeviri motoru (EN / 中文). Ekrana Türkçe yazılan her metin burada çevrilir; yeni Türkçe metin eklerken buraya da ekle.
// Sıra: birebir sözlük → kalıplar → " · " ile bölünen parçalar → ürün adları. Sonuçlar bellekte tutulur, aynı metin ikinci kez aranmaz.
(function () {
  let lang = 'tr'; try { lang = localStorage.getItem('stokLang') || 'tr'; } catch (_) {}
  const ZH_NAMES = { 'RV-CZD-01': 'Revea 超薄钱包（14卡位）', 'RV-CZD-02': 'Revea 极简金属超薄钱包', 'RV-CZD-03': 'Revea 智能钱包 13卡位+追踪器', 'RV-CZD-04': 'Revea 智能钱包 14卡位+追踪器（A）', 'RV-CZD-05': 'Revea 智能钱包 14卡位+追踪器（B）', 'RV-CZD-06': 'Revea 高级钱包（带零钱袋）', 'RV-KMR-01': '透明尺子腰带', 'RV-KMR-02': '蝙蝠侠扣黑色腰带', 'RV-KMR-03': '英国国旗扣压纹腰带', 'RV-KMR-04': '白色抽象印花腰带（A）', 'RV-KMR-05': '白色抽象印花腰带（B）', 'RV-KMR-06': '黑色哥特链条腰带', 'RV-KMR-07': '白色哥特链条腰带', 'RV-CKM-01': '扑克牌打火机', 'RV-CKM-02': '骷髅打火机', 'RV-CKM-03': '十字架打火机', 'RV-CKM-04': '老虎打火机–银色', 'RV-CKM-05': '老虎打火机–金色', 'RV-CKM-06': '龙纹打火机（哥特）', 'RV-CKM-07': '龙打火机', 'RV-CKM-08': '蝎子打火机', 'RV-CKM-09': '绯红游戏打火机', 'RV-CKM-10': '幸运游戏打火机', 'RV-CKM-11': '手枪打火机', 'RV-CKM-12': '双枪打火机' };
  const ZH = {
    'Çıkış': '退出', 'Stok paneli': '库存面板', 'Stok': '库存', 'Siparişler': '订单', 'Ciro & Kâr': '营收与利润', 'Ana sayfa': '首页',
    'ürün': '产品', 'toplam adet': '总件数', 'toplam satış': '总销量', 'kritik stok (≤2)': '低库存 (≤2)',
    'Tümü': '全部', 'Cüzdan': '钱包', 'Kemer': '腰带', 'Çakmak': '打火机', 'En çok satanlar': '畅销品', 'Kritik stok': '低库存', 'Liste': '列表', 'Kart': '卡片',
    'Bu filtrede ürün yok.': '此筛选下没有产品。', "Etsy'deki tüm satışlara göre sıralı. Yeni siparişler her saat eklenir.": '按 Etsy 全部销量排序。新订单每小时更新。',
    'Stok güncelle': '更新库存', 'Sayımı gir': '输入盘点数', 'Stok ekle': '增加库存', 'Stok düş': '减少库存', 'Adet': '数量', 'Not': '备注',
    'Sayım düzeltmesi': '盘点修正', 'Stok yenileme': '补货', 'Hasarlı / iade': '损坏 / 退货', 'Diğer satış kanalı': '其他销售渠道', 'Diğer': '其他', 'Vazgeç': '取消', 'Kaydet': '保存',
    'Son stok hareketleri': '最近库存变动', 'Zaman': '时间', 'SKU': 'SKU', 'Ürün': '产品', 'Değişim': '变动', 'Kaynak': '来源', 'Henüz hareket yok.': '暂无变动。',
    'Elle': '手动', 'Kritik': '低', 'adet': '件', 'Değişiklik yok': '没有变化', 'Hızlı +1': '快速 +1', 'Eksik': '缺货', 'Hızlı −1': '快速 −1',
    'REVEACO · Veriler yükleniyor…': 'REVEACO · 加载中…', 'REVEACO · Veriler yüklenemedi, sayfayı yenileyin.': 'REVEACO · 无法加载数据，请刷新。',
    'Gönderilecek': '待发货', 'ödenmemiş toplam': '未付款总额', 'Sipariş tutarı toplamı': '订单金额合计', 'Güncel no': '最新单号', 'ilk no': '原单号', 'Ödendi': '已付款', 'Ödenmedi': '未付款', 'Fiyat': '价格', 'Fiyat (dolar)': '价格（美元）', 'Ödeme durumu': '付款状态', 'Fiyat kaydedildi': '价格已保存', 'Gönderim günü geçti': '已过发货日', 'Kargoya verildi': '已发货', 'Teslim edildi': '已送达', 'İade / iptal': '退款 / 取消', 'Tüm siparişler': '全部订单',
    'Bugün gönderilmeli': '今天必须发货', 'Gönderildi': '已发货', 'Takip et': '追踪', 'Kopyala': '复制', 'Takip no kopyalandı': '已复制追踪号', 'Henüz takip no yok': '暂无追踪号', 'Takip no girilmemiş': '未填写追踪号', 'Kargo': '快递', 'Bu filtrede sipariş yok.': '此筛选下没有订单。',
    'Kargo durumları 17track\'ten her saat güncellenir (gümrükte, yolda, dağıtımda, teslim edildi). Ayrıntılı geçmiş için "Takip et". En yeni sipariş en üstte. Siparişler Etsy, Amazon ve Craksi’den birkaç dakikada bir otomatik gelir.': '物流状态每小时从 17track 更新（清关、运输中、派送中、已送达）。点击“追踪”查看详情。最新订单在最上方。Etsy、Amazon 和 Craksi 的订单每几分钟自动更新。',
    'Kargo bilgisi alındı': '已收到物流信息', 'Kargoya teslim edildi': '已揽收', 'Yola çıktı': '已出发', 'Varış ülkesine ulaştı': '已到达目的国', 'Gümrükte': '清关中', 'Gümrükten çıktı': '已清关', 'Gümrük bilgi istiyor': '海关需要信息', 'Yolda': '运输中', 'Bilgi bekleniyor': '等待信息', 'Teslim noktasında bekliyor': '待取件', 'Dağıtımda': '派送中', 'Teslim edilemedi': '投递失败', 'Sorun var': '异常', 'Takip süresi doldu': '追踪已过期', 'Takip edilemiyor': '无法追踪',
    'Bugün': '今天', 'Dün': '昨天', 'Son 7 gün': '最近7天', 'Son 30 gün': '最近30天', 'Bu ay': '本月', 'Net kâr': '净利润', 'Ciro': '营收', 'Ürün maliyeti': '产品成本', 'Kargo maliyeti': '运费成本', 'Etsy kesintileri': 'Etsy 费用', 'tahmini': '估算', 'Reklam harcaması': '广告支出', 'Ortalama sipariş': '平均订单', 'ciroya katılmadı': '未计入营收',
    'Günlük ciro ve kâr': '每日营收和利润', 'Net kâr (reklam dahil)': '净利润（含广告）', 'Bu dönemde sipariş yok.': '此期间没有订单。', 'Ürün bazında kâr ve reklam': '按产品的利润和广告', 'Maliyet + kargo + kesinti': '成本 + 运费 + 费用', 'Reklam': '广告', 'Reklam satışı': '广告销售', 'ROAS': 'ROAS', 'Toplam': '合计', 'GENEL': '通用', 'Ürüne bağlanmamış reklam': '未关联产品的广告',
    'Reklam harcaması gir': '添加广告支出', 'Tarih': '日期', 'Harcama': '支出', 'Para birimi': '货币', 'Reklamdan gelen satış ($, isteğe bağlı)': '广告带来的销售（$，可选）', 'Ekle': '添加', 'Genel (tüm ürünler)': '通用（全部产品）', 'Tüm ürünler': '全部产品', 'Girilen': '录入', 'Sil': '删除', 'Silindi': '已删除', 'Silinemedi': '无法删除', 'Kaydedilemedi': '无法保存',
    'Maliyet, kargo, kur ve Etsy kesinti ayarları': '成本、运费、汇率和 Etsy 费用设置', 'Ayarları kaydet': '保存设置', 'Ayarlar kaydedildi': '设置已保存',
    'Kemer (çakmaksız)': '腰带（无打火机）', 'Çakmaklı kemer': '打火机腰带', 'Cüzdan (takip cihazsız)': '钱包（无追踪器）', 'Cüzdan (takip cihazlı)': '钱包（带追踪器）', 'Kargo, 1 ürünlü sipariş ($)': '运费，1件订单（$）', 'Kargo, 2 ürünlü sipariş ($)': '运费，2件订单（$）', '1 $ kaç yuan': '1$ 兑人民币', '1 $ kaç TL': '1$ 兑土耳其里拉', '1 $ kaç euro': '1$ 兑欧元', 'Etsy işlem ücreti oranı': 'Etsy 交易费率', 'Ödeme işleme oranı': '支付处理费率', 'Ödeme işleme sabit ($)': '支付处理固定费（$）', 'İlan yenileme, ürün başı ($)': '每件商品上架续期费（$）', "Takip cihazlı cüzdan SKU'ları": '带追踪器钱包的 SKU',
    'Ürün adı veya SKU ara': '搜索产品名或 SKU', 'Sipariş no, müşteri, takip no veya ürün ara': '搜索订单号、客户、追踪号或产品', 'Ara': '搜索', 'Görünüm': '视图', 'Sipariş ara': '搜索订单', '1 azalt': '减 1', '1 artır': '加 1', 'Stok gir': '输入库存',
  };
  // tr: [en, zh]
  const X = {
    'Tümünü kopyala': ['Copy all', '全部复制'], 'Adres ve iletişim bilgisi kopyalandı': ['Address and contact details copied', '地址和联系方式已复制'], 'Telefon eklenmedi': ['No phone yet', '暂无电话'], 'E-posta eklenmedi': ['No email yet', '暂无邮箱'], 'Telefon ekle': ['Add phone', '添加电话'], "Etsy'de aç": ['Open in Etsy', '在 Etsy 打开'], 'Telefon ve e-posta': ['Phone and email', '电话和邮箱'], 'Telefonu ve e-postayı buraya yapıştır': ['Paste the phone and email here', '请在此粘贴电话和邮箱'], 'İletişim bilgisi kaydedildi': ['Contact details saved', '联系方式已保存'], 'Geçerli bir telefon ya da e-posta yaz': ['Enter a valid phone or email', '请输入有效的电话或邮箱'], '🏠 Adresi göster': ['🏠 Show address', '🏠 显示地址'], 'Gizle': ['Hide', '隐藏'], 'Düzelt': ['Edit', '修改'], 'Teslimat adresi': ['Delivery address', '收货地址'],
    'Amazon raporu yükle': ['Upload Amazon report', '上传亚马逊报告'],
    'Adresi yapıştır': ['Paste address', '粘贴地址'], 'Adresi buraya yapıştır': ['Paste the address here', '请在此粘贴地址'], 'Adres kaydedildi': ['Address saved', '地址已保存'], 'Adres silindi': ['Address deleted', '地址已删除'], 'Kopyalanamadı, adresi seçip kopyala': ['Could not copy, select the address and copy it', '复制失败，请选中地址后复制'],
    'Adres birkaç dakika içinde gelir': ['The address arrives within a few minutes', '地址将在几分钟内显示'], 'Açık adres henüz gelmedi': ['Full address not available yet', '完整地址暂未获取'], "Amazon'da aç": ['Open in Amazon', '在 Amazon 打开'], "Shopify'da aç": ['Open in Shopify', '在 Shopify 打开'],
    'Teslimatta sorun': ['Delivery issues', '配送异常'], 'Kod var, kargoya verilmedi': ['Label created, not handed over', '已有单号，未交运'],
    'Not ekle': ['Add note', '添加备注'], 'Notu düzenle': ['Edit note', '编辑备注'], 'Notu sil': ['Delete note', '删除备注'], 'Not silindi': ['Note deleted', '备注已删除'], 'Not kaydedildi': ['Note saved', '备注已保存'],
    '📝 Not ekle': ['📝 Add note', '📝 添加备注'], '📝 Notu düzenle': ['📝 Edit note', '📝 编辑备注'], '📍 Son durum': ['📍 Latest status', '📍 最新状态'],
    'Bu siparişle ilgili notun (alıcıyla konuşma, kargo firmasına başvuru, yeniden gönderim vb.)': ['Your note about this order (buyer chat, carrier claim, reshipment…)', '此订单的备注（与买家沟通、联系物流商、重新发货等）'],
    'Satış yok': ['No sales', '暂无销售'], 'Henüz satış yok': ['No sales yet', '暂无销售'], 'stokta': ['in stock', '库存'], 'satıldı': ['sold', '已售'],
    "Etsy, Amazon ve Craksi'deki tüm satışlara göre sıralı. Yeni siparişler otomatik eklenir.": ['Ranked by all sales on Etsy, Amazon and Craksi. New orders are added automatically.', '按 Etsy、Amazon 和 Craksi 的全部销量排序。新订单自动更新。'],
    'Bilgisayara uygulama olarak kur': ['Install as desktop app', '安装为电脑应用'], 'Masaüstü uygulamasında aç': ['Open in desktop app', '在桌面应用中打开'],
    'Veritabanına bağlanılamadı': ['Could not reach the database', '无法连接数据库'], 'Fiyatı sayı olarak yaz, örneğin 12,50': ['Enter the price as a number, e.g. 12.50', '请输入数字价格，例如 12.50'],
    'Dil / Language': ['Language', '语言'], 'Tüm kanallarda toplam satılan': ['Total sold on all channels', '所有渠道总销量'],
    'Fiyatı yazılmış ama Ödendi düğmesi açılmamış siparişlerin toplamı': ['Total of orders with a price that are not marked Paid', '已填写价格但未标记“已付款”的订单总额'],
    'Teslimatında gariplik olan siparişler: takılmış, geri dönen, teslim noktasında bekleyen, takip edilemeyen ya da vaat edilen süreyi aşanlar': ['Orders with delivery problems: stuck, returning, waiting for pickup, not trackable or overdue', '配送异常的订单：停滞、退回、待取件、无法追踪或已超时'],
    'Takip kodu oluşturulmuş ama paket henüz kargo firmasına teslim edilmemiş (takipte ilk kabul taraması yok)': ['Label created but the parcel has not been handed to the carrier (no acceptance scan)', '已生成单号，但包裹尚未交给物流商（没有揽收记录）'],
    'Kargo firması tanınmadı': ['Carrier not recognised', '无法识别物流商'], '17track bu numarayı kabul etmiyor': ['17track does not accept this number', '17track 不支持此单号'],
    'Geçici takip numarası, 17track tanımıyor': ['Temporary tracking number, not recognised by 17track', '临时单号，17track 无法识别'], 'Royal Mail numarası 17track kaydını kabul etmiyor': ['17track does not accept this Royal Mail number', '17track 不支持此 Royal Mail 单号'],
    "Takip no Amazon'da": ['Tracking number is on Amazon', '追踪号在 Amazon 中'], 'Kargo': ['Carrier', '物流商'],
    "17track'ten sorgulanıyor…": ['Checking 17track…', '正在查询 17track…'], 'Sorgulanamadı': ['Could not check', '查询失败'], 'bağlantı hatası': ['connection error', '连接错误'], 'Takip numarası yok': ['No tracking number', '没有追踪号'], 'Bu siparişte takip numarası yok': ['This order has no tracking number', '此订单没有追踪号'], 'Sipariş bulunamadı': ['Order not found', '未找到订单'],
    '📦 Kargo kodu oluşturuldu, kargoya henüz verilmedi': ['📦 Label created, not handed to the carrier yet', '📦 已生成单号，尚未交给物流商'],
    'Kargo firmasının kabul taramasını bekle': ["Wait for the carrier's acceptance scan", '等待物流商揽收扫描'], 'Paketin kargo firmasına teslim edilip edilmediğini depodan teyit et': ['Confirm with the warehouse that the parcel was handed over', '请仓库确认包裹是否已交给物流商'],
    '⚠ KRİTİK': ['⚠ CRITICAL', '⚠ 紧急'], '⚠ Teslimat riski': ['⚠ Delivery risk', '⚠ 配送风险'], 'Öneri:': ['Suggestion:', '建议：'],
    'Hemen kargola ve alıcıya gecikme için kısa bir mesaj at': ['Ship now and send the buyer a short message about the delay', '请立即发货，并向买家简短说明延迟原因'],
    'Kargo firmasından gümrük durumunu sorgula; alıcıya gümrükte beklediğini ve gerekirse belge/vergi için iletişime geçebileceğini anlatan mesaj at': ['Ask the carrier about customs; tell the buyer it is held at customs and they may be contacted for documents/tax', '向物流商查询清关情况；告知买家包裹正在清关，可能需要提供资料或缴税'],
    'Yerel kargo firmasından teslimatın neden tamamlanmadığını sorgula; alıcıdan adres ve iletişim bilgisini teyit et': ['Ask the local carrier why delivery was not completed; confirm address and contact details with the buyer', '向当地物流商查询未能送达的原因；与买家确认地址和联系方式'],
    'Alıcıdan adres teyidi iste ve kargo firmasına başvur; paket geri dönüyorsa yeniden gönderim ya da iade kararını şimdi ver': ['Confirm the address with the buyer and contact the carrier; if it is returning, decide now on reshipment or refund', '请买家确认地址并联系物流商；如包裹退回，请立即决定重新发货或退款'],
    'Gümrük alıcıdan bilgi istiyor': ['Customs needs information from the buyer', '海关需要买家提供信息'], 'Alıcıya gümrüğün istediği bilgiyi (kimlik/vergi no vb.) tamamlamasını söyleyen mesaj at': ['Ask the buyer to provide what customs needs (ID/tax no. etc.)', '请通知买家补充海关要求的信息（证件号/税号等）'],
    'Takip süresi doldu, paket teslim edilmedi görünüyor': ['Tracking expired, parcel appears undelivered', '追踪已过期，包裹似乎未送达'], 'Alıcıya paketin ulaşıp ulaşmadığını sor; ulaşmadıysa yeniden gönderim teklif et': ['Ask the buyer if it arrived; if not, offer a reshipment', '询问买家是否收到；如未收到，建议重新发货'],
    'Alıcıya paketin hazır olduğunu ve son alma tarihini hatırlatan mesaj at': ['Remind the buyer the parcel is ready and the last pickup date', '提醒买家包裹可取及最后取件日期'], 'Paket teslim noktasına ulaştı': ['Parcel reached the pickup point', '包裹已到达取件点'],
    'İade talebi gelmeden alıcıya kargonun durumunu ve tahmini süreyi anlatan mesaj at; kargo firmasından durum sorgula': ['Before a refund request comes, tell the buyer the status and estimated time; ask the carrier for an update', '在买家申请退款前，告知包裹状态和预计时间；并向物流商查询'],
    'Alıcıya kargonun yolda olduğunu ve tahmini süreyi anlatan proaktif mesaj at': ['Message the buyer that the parcel is on its way with an estimated time', '主动告知买家包裹在途及预计时间'],
    'Takip numarasını ve kargo firmasını kontrol et; yanlışsa doğrusunu gir. Doğruysa paketin kargoya gerçekten verildiğini teyit et': ['Check the tracking number and carrier; correct them if wrong. If right, confirm the parcel was really handed over', '检查追踪号和物流商，如有误请更正；如无误，请确认包裹是否确实已交运'],
    'Kargo firmasından durum sorgula': ['Ask the carrier for an update', '向物流商查询状态'], 'Siparişte kargo firmasını doğru firmayla güncelle ki alıcı paketini takip edebilsin': ['Set the correct carrier on the order so the buyer can track it', '请将订单的物流商更正，以便买家追踪包裹'],
    'Pazaryeri kesintileri': ['Marketplace fees', '平台费用'], 'Etsy tahmini': ['Etsy estimated', 'Etsy 为估算'], 'Amazon/Craksi gerçek': ['Amazon/Craksi actual', 'Amazon/Craksi 为实际'],
    'Maliyet, kargo, kur ve Etsy/Amazon kesinti ayarları': ['Cost, shipping, exchange rate and Etsy/Amazon fee settings', '成本、运费、汇率和 Etsy/Amazon 费用设置'], 'Amazon komisyonu, cüzdan': ['Amazon commission, wallets', 'Amazon 佣金，钱包'], 'Amazon komisyonu, kemer': ['Amazon commission, belts', 'Amazon 佣金，腰带'],
    'Kargo takip ayarları (17track)': ['Tracking settings (17track)', '物流追踪设置（17track）'], '17track API anahtarı (Access Key)': ['17track API key (Access Key)', '17track API 密钥（Access Key）'], 'Anahtar kayıtlı değil.': ['No key saved.', '未保存密钥。'], 'Anahtarı kaydet': ['Save key', '保存密钥'], 'Anahtarı sil': ['Delete key', '删除密钥'], '17track panelinden kopyalayıp yapıştır': ['Copy from the 17track dashboard and paste', '从 17track 后台复制并粘贴'], 'Önce anahtarı yapıştır': ['Paste the key first', '请先粘贴密钥'], '17track anahtarı kaydedildi': ['17track key saved', '17track 密钥已保存'], 'Anahtar silindi': ['Key deleted', '密钥已删除'],
    'Anahtarı 17track panelinde: sol üstteki menü simgesi → Ayarlar → Güvenlik → Erişim Anahtarı (Access Key) bölümünde bulursun. Anahtar yalnızca bu panelin kayıtlarında durur ve saatlik görev kargo durumlarını çekmek için kullanır.': ['', '在 17track 后台：左上角菜单 → 设置 → 安全 → 访问密钥（Access Key）中获取。密钥仅保存在本面板中，用于每小时更新物流状态。'],
    'Etsy Ads harcamaları her sabah Etsy Ads ekranından otomatik çekilir (kaynak: "Etsy Ads"). Günlük tutar tüm reklamlar içindir; ürün tablosunda Etsy Ads\'teki ürün payına göre dağıtılır. Instagram, Google gibi başka reklamlarını buradan elle ekleyebilirsin; TL, yuan ve euro tutarlar dolara çevrilir.': ['', 'Etsy Ads 支出每天早上自动获取（来源：“Etsy Ads”）。每日金额为全部广告合计，产品表中按各产品占比分摊。Instagram、Google 等其他广告可在此手动添加；里拉、人民币和欧元会换算为美元。'],
    "Etsy kesintileri tahminidir: işlem ücreti (ürün + kargo ücretinin %6,5'i), ödeme işleme ücreti (%3 + 0,25$) ve ilan yenileme (ürün başı 0,20$). Vergiler Etsy tarafından devlete ödendiği için ciroya katılmaz. Amazon kesintisi, Amazon gerçek tutarı bildirdiğinde o tutardır; bildirmeden önce tahminidir: ürün + kargo ücretinin cüzdanlarda %15'i, kemerlerde %17'si.": ['Etsy fees are estimated: transaction fee (6.5% of item + shipping), payment processing (3% + $0.25) and listing renewal ($0.20 per item). Taxes are remitted by Etsy and not counted as revenue. Amazon fees use the actual amount once Amazon reports it; before that they are estimated: 15% of item + shipping for wallets, 17% for belts.', 'Etsy 费用为估算：交易费（商品+运费的 6.5%）、支付处理费（3% + 0.25$）和上架续期费（每件 0.20$）。税款由 Etsy 代缴，不计入营收。Amazon 费用在 Amazon 公布实际金额后按实际计算；之前为估算：商品+运费的 15%（钱包）或 17%（腰带）。'],
    'İlk durum kontrolü bir sonraki saatlik çalışmada.': ['First status check on the next hourly run.', '下一次每小时更新时将首次检查状态。'],
    'Etsy tahmini · Amazon/Craksi gerçek': ['Etsy estimated · Amazon/Craksi actual', 'Etsy 为估算 · Amazon/Craksi 为实际'],
  };
  // [kalıp, en, zh] — {1}: yakalanan parça da çevrilir
  const RX = [
    [/^(\d+) satış( · Amazon)?$/, '$1 sales$2', '已售 $1$2'], [/^(\d+) sipariş · (\d+) adet$/, '$1 orders · $2 units', '$1 个订单 · $2 件'],
    [/^Şu an (-?\d+) adet$/, 'Currently $1 units', '当前 $1 件'], [/^(-?\d+) → (-?\d+) adet$/, '$1 → $2 units', '$1 → $2 件'], [/^([A-Z0-9-]+): (-?\d+) adet$/, '$1: $2 units', '$1：$2 件'],
    [/^Marj %(.+)$/, 'Margin $1%', '利润率 $1%'], [/^Reklam satışı (.+) · ROAS (.+)$/, 'Ad sales $1 · ROAS $2', '广告销售 $1 · ROAS $2'], [/^Reklam harcaması eklendi: (.+)$/, 'Ad spend added: $1', '已添加广告支出：$1'],
    [/^Kaydedilemedi: (.+)$/, 'Could not save: $1', '无法保存：$1'], [/^Sorgulanamadı: (.+)$/, 'Could not check: {1}', '查询失败：{1}'], [/^Hata: (.+)$/, 'Error: $1', '错误：$1'],
    [/^(.+) gönderildi · (\d+) gündür yolda$/, 'Shipped $1 · in transit for $2 days', '$1 已发货 · 运输 $2 天'], [/^(.+) gönderildi$/, 'Shipped $1', '$1 已发货'],
    [/^(\d+) gün gecikti \(son gün (.+)\)$/, '$1 days late (ship-by $2)', '已延迟 $1 天（截止 $2）'], [/^Son gönderim (.+) · (\d+) gün kaldı$/, 'Ship by $1 · $2 days left', '最晚发货 $1 · 剩 $2 天'],
    [/^Etsy \+ Amazon \+ Craksi · Son sipariş kontrolü: (.+)$/, 'Etsy + Amazon + Craksi · Last order check: $1', 'Etsy + Amazon + Craksi · 最近订单检查：$1'],
    [/^Anahtar kayıtlı \(…(.{4})\)\. Son durum kontrolü: (.+)$/, 'Key saved (…$1). Last status check: $2', '密钥已保存（…$1）。最近检查：$2'], [/^Anahtar kayıtlı \(…(.{4})\)\. İlk durum kontrolü bir sonraki saatlik çalışmada\.$/, 'Key saved (…$1). First status check on the next hourly run.', '密钥已保存（…$1）。将在下一次每小时更新时首次检查。'],
    [/^(Etsy|Amazon|Craksi) sipariş #(\S+)$/, '$1 order #$2', '$1 订单 #$2'], [/^#(\S+) güncel takip no gönderildi: (.+)$/, '#$1 current tracking no. sent: $2', '#$1 已提交最新单号：$2'],
    [/^(Etsy|Amazon|Craksi) #?(\S+) kargo bildirildi: (.+)$/, '$1 $2 marked as shipped: $3', '$1 $2 已提交发货：$3'], [/^Hızlı ([+−-]\d+)$/, 'Quick $1', '快速 $1'],
    [/^· (-?\d+) gün önce kod girildi\. Öneri: (.+)$/, '· label created $1 days ago. Suggestion: {2}', '· $1 天前录入单号。建议：{2}'],
    [/^Gönderim günü (\d+) gün önce geçti, hâlâ kargoya verilmedi$/, 'Ship-by date passed $1 days ago, still not shipped', '发货截止日已过 $1 天，仍未发货'], [/^(\d+) gündür kargoya verilmedi$/, 'Not shipped for $1 days', '已 $1 天未发货'],
    [/^(\d+) iş günüdür gümrükte bekliyor \(hafta sonu hariç\)$/, 'Held at customs for $1 business days', '清关已等待 $1 个工作日（不含周末）'], [/^Son teslimat aşamasında (\d+) gündür teslim tamamlanmadı$/, 'In final delivery for $1 days without completion', '末端派送已 $1 天仍未送达'],
    [/^Kargo durumu: ([^(]+?)( \(.*\))?$/, 'Shipment status: {1}$2', '物流状态：{1}$2'], [/^Paket (\d+) gündür teslim noktasında bekliyor; alınmazsa geri döner$/, 'Waiting at the pickup point for $1 days; it returns if not collected', '包裹在取件点已等待 $1 天，逾期将退回'],
    [/^(\d+) gün önce kargolandı, hâlâ teslim edilmedi$/, 'Shipped $1 days ago, still not delivered', '$1 天前已发货，仍未送达'], [/^(\d+) gündür yolda \((\d+) günlük süre doldu\)$/, 'In transit for $1 days (over the $2-day limit)', '已运输 $1 天（超过 $2 天期限）'],
    [/^(\d+) gündür takipte hareket yok: "(.+)"$/, 'No tracking movement for $1 days: "{2}"', '$1 天无物流更新：“{2}”'], [/^Son (\d+) gündür takipte yeni hareket yok$/, 'No new tracking event for $1 days', '最近 $1 天没有新的物流更新'],
    [/^Kargo firması "(.+)" tanınmıyor; alıcının takip bağlantısı çalışmayabilir$/, 'Carrier "$1" is not recognised; the buyer\'s tracking link may not work', '无法识别物流商“$1”，买家的追踪链接可能无法使用'],
    [/^Ciro = ürün \+ alıcıdan alınan kargo ücreti, indirim düşülmüş, vergiler hariç\. Alıcıların ödediği toplam \(vergi dahil\): (.+)\. Kur: 1\$ = (.+) ¥ = (.+) ₺ \((.*)\)\.$/, 'Revenue = items + shipping charged to buyers, after discounts, excluding taxes. Total paid by buyers (incl. tax): $1. Rate: 1$ = $2 ¥ = $3 ₺ ($4).', '营收 = 商品 + 向买家收取的运费，已扣除折扣，不含税。买家实付总额（含税）：$1。汇率：1$ = $2 ¥ = $3 ₺（$4）。'],
  ];
  // Çince arayüzle kaydedilmiş hareket notları Türkçe/İngilizcede de okunur
  const BACK = { '盘点修正': ['Sayım düzeltmesi', 'Count correction'], '补货': ['Stok yenileme', 'Restock'], '损坏 / 退货': ['Hasarlı / iade', 'Damaged / returned'], '其他销售渠道': ['Diğer satış kanalı', 'Other sales channel'], '其他': ['Diğer', 'Other'] };
  const ix = lang === 'zh' ? 1 : 0, dict = new Map(), memo = new Map();
  let names = [];
  const add = (o) => { for (const k in o) if (o[k]) dict.set(k, o[k]); };
  if (lang === 'zh') add(ZH);
  if (lang !== 'tr') for (const k in X) if (X[k][ix]) dict.set(k, X[k][ix]);
  for (const k in BACK) if (lang !== 'zh') dict.set(k, BACK[k][lang === 'en' ? 1 : 0]);
  function look(t, deep) {
    let r = dict.get(t); if (r != null) return r;
    if (lang === 'tr') return null;
    for (const [re, en, zh] of RX) { const m = re.exec(t); if (m) return (ix ? zh : en).replace(/\$(\d)|\{(\d)\}/g, (a, p, q) => (p ? (m[p] ?? '') : (look(m[q] || '', true) ?? m[q]))).replace(/\b1 (day|sale|order|unit)s\b/g, '1 $1'); }
    if (!deep && t.includes(' · ')) { let hit = false; const p = t.split(' · ').map((x) => { const v = look(x, true); if (v != null) hit = true; return v ?? x; }); if (hit) return p.join(' · '); }
    let x = t; for (const [a, b] of names) if (x.includes(a)) x = x.split(a).join(b);
    return x === t ? null : x;
  }
  window.REVEA_ZH_NAMES = ZH_NAMES;
  window.i18n = {
    lang, add: (o) => { for (const k in o) if (!dict.has(k)) dict.set(k, o[k]); memo.clear(); },
    names: (items, en) => { const M = lang === 'zh' ? ZH_NAMES : lang === 'en' ? en : {}; names = items.filter((p) => M[p.sku] && p.name).map((p) => [p.name, M[p.sku]]).sort((a, b) => b[0].length - a[0].length); memo.clear(); },
    tr: (s) => { if (!s) return s; let v = memo.get(s); if (v !== undefined) return v; const t = s.trim(), r = t ? look(t) : null; v = r == null ? s : s.replace(t, () => r); if (memo.size > 6000) memo.clear(); memo.set(s, v); return v; },
  };
})();
