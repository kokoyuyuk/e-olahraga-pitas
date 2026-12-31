export function dapatkanTarikhMalaysia(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function janaPinHarian(
  kejohananId: string,
  pinAsas: string,
  tarikhIso?: string
): string {
  const tarikh = tarikhIso || dapatkanTarikhMalaysia();
  const sumber = `${kejohananId}|${pinAsas}|${tarikh}|EOLAHRAGA-PRO-HARIAN`;

  // Hash FNV-1a 32-bit yang stabil dan unik bagi setiap kejohanan & tarikh
  let hash = 2166136261;
  for (let i = 0; i < sumber.length; i++) {
    hash ^= sumber.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  // Sentiasa menghasilkan 4 digit (1000 hingga 9999)
  const nombor = ((hash >>> 0) % 9000) + 1000;
  return String(nombor);
}