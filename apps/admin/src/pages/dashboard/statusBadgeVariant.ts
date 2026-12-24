export function statusBadgeVariant(status: string) {
  if (status === 'success') return 'success';
  if (status === 'failed') return 'destructive';
  return 'warning';
}
