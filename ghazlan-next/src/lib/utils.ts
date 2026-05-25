export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-SA').format(amount) + ' ل.س';
}

export function formatNumber(amount: number): string {
  return new Intl.NumberFormat('ar-SA').format(amount);
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(date: string | Date): string {
  const now = new Date();
  const past = new Date(date);
  const diffMs = now.getTime() - past.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'الآن';
  if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  if (diffDays < 7) return `منذ ${diffDays} يوم`;
  return formatDate(date);
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    active: '#22c55e',
    expired: '#ef4444',
    pending: '#f59e0b',
    paid: '#22c55e',
    cancelled: '#6b7280',
    credit: '#22c55e',
    debit: '#ef4444',
  };
  return colors[status] || '#6b7280';
}

export function getStatusText(status: string): string {
  const texts: Record<string, string> = {
    active: 'نشط',
    expired: 'منتهي',
    pending: 'قيد الانتظار',
    paid: 'مدفوع',
    cancelled: 'ملغي',
    credit: 'إيداع',
    debit: 'سحب',
  };
  return texts[status] || status;
}

export function truncate(str: string, length: number): string {
  return str.length > length ? str.substring(0, length) + '...' : str;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(1) + ' ' + units[i];
}
