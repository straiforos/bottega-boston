/** Token-sized busy ring for staff waits. Decorative when nearby copy already names the wait. */
export function BusyMark({
  label,
  size = 'md',
  decorative = false,
}: {
  label: string;
  size?: 'sm' | 'md';
  decorative?: boolean;
}) {
  return (
    <span
      className={`busy-mark busy-mark--${size}`}
      role={decorative ? undefined : 'status'}
      aria-hidden={decorative || undefined}
    >
      <span className="busy-mark__ring" aria-hidden="true" />
      {!decorative && <span className="busy-mark__label">{label}</span>}
    </span>
  );
}
