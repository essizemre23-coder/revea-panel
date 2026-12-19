// Supabase proje bilgileri (bu ikisi gizli değildir; erişimi veritabanı kuralları korur)
window.REVEA_CONFIG = {
  supabaseUrl: 'https://vffyyagufrgewruoxnwl.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZmZnl5YWd1ZnJnZXdydW94bndsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0Mjc4NzgsImV4cCI6MjExMzAwMzg3OH0.I7oog6WIp0oY1jefS3PIZHNuN18n-M1kkOVoYxXzO0w',
};

// Amazon kesintisi: Amazon'un bildirdiği gerçek tutar varsa o, yoksa tahmini komisyon
// (cüzdan %15, kemer/çakmaklı kemer %17; ürün + kargo ücreti üzerinden, ürün başı en az 0,30$).
window.amzFee = function (o, f, net) {
  if (o && o.channel === 'shopify') return o.shp_fees != null ? +o.shp_fees || 0 : (/cancel/i.test(o.status || '') ? 0 : 0.029 * (+net || 0) + 0.30);
  if (o && o.amz_fees != null && o.amz_fees !== '') return +o.amz_fees || 0;
  if (/cancel/i.test((o && o.status) || '')) return 0;
  const its = (o && o.items) || [];
  const q = its.reduce((a, i) => a + (+i.qty || 0), 0) || 1;
  const wq = its.filter((i) => /^RV-CZD/.test(i.sku || '')).reduce((a, i) => a + (+i.qty || 0), 0);
  const rw = f && f.amz_wallet != null ? +f.amz_wallet : 0.15, rb = f && f.amz_belt != null ? +f.amz_belt : 0.17;
  const rate = (wq * rw + (q - wq) * rb) / q;
  return Math.max(0.30 * q, rate * (+net || 0));
};
window.isAmz = (o) => !!o && (o.channel === 'amazon' || /^\d{3}-\d{7}-\d{7}$/.test(String(o.receipt_id || '')));
window.isShp = (o) => !!o && o.channel === 'shopify';
window.isMkt = (o) => window.isAmz(o) || window.isShp(o);
window.chOf = (o) => (window.isAmz(o) ? 'amazon' : window.isShp(o) ? 'craksi' : 'etsy');
