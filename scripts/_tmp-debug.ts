const hay = 'مالیات تکلیفی (موضوع ۱۰۴)؛ قراردادها، نرخ‌ها و مسئولیت پرداخت مالیات تکلیفی ["مالیات تکلیفی","cluster:tax","hand-written"] TAX withholding-tax-contracts';
const re = /گوگل|google|سئو|seo|تبلیغات کلیکی|پرداخت به ازای کلیک|داده[\u200c ]های ساختاریافته|structured data|اسکیما|schema|rich result|search console|business profile/i;
const m = hay.match(re);
console.log("match:", m);
