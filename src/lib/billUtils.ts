import { RecurringBill } from '@/types';

/**
 * Mengembalikan kunci periode bulan berjalan dalam format YYYY-MM (waktu lokal).
 */
export function getCurrentBillingPeriod(refDate: Date = new Date()): string {
  const year = refDate.getFullYear();
  const month = String(refDate.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Memeriksa apakah tanggal pembayaran terakhir berada di bulan dan tahun kalender berjalan.
 * Reset terjadi otomatis setiap tanggal 1 pukul 00:00 waktu lokal.
 */
export function isBillPaidForCurrentMonth(
  bill: Pick<RecurringBill, 'is_paid' | 'last_paid_at'>,
  refDate: Date = new Date()
): boolean {
  if (!bill.is_paid) return false;
  if (!bill.last_paid_at) return false;

  const paidDate = new Date(bill.last_paid_at);
  if (Number.isNaN(paidDate.getTime())) return false;

  return (
    paidDate.getFullYear() === refDate.getFullYear() &&
    paidDate.getMonth() === refDate.getMonth()
  );
}

/**
 * Mereset status `is_paid` menjadi `false` untuk tagihan rutin yang dibayar pada bulan sebelumnya
 * (otomatis mulai tanggal 1 setiap bulan), sambil mempertahankan `last_paid_at` sebagai riwayat.
 */
export function normalizeRecurringBillsForMonth(
  bills: RecurringBill[],
  refDate: Date = new Date()
): { bills: RecurringBill[]; resetIds: string[] } {
  const resetIds: string[] = [];

  const normalized = bills.map((bill) => {
    if (bill.is_paid && !isBillPaidForCurrentMonth(bill, refDate)) {
      resetIds.push(bill.id);
      return {
        ...bill,
        is_paid: false,
      };
    }
    return bill;
  });

  return { bills: normalized, resetIds };
}
