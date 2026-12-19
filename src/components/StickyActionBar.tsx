import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BusyMark } from '@/components/BusyMark';

const HEIGHT_VAR = '--sticky-action-bar-height';

/** Viewport-pinned action bar. Publishes its height so page content and toasts can clear it. */
export function StickyActionBar({
  label,
  status,
  busy = false,
  children,
}: {
  label: string;
  status?: string | null;
  busy?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    setHost(document.body);
  }, []);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const sync = () => {
      document.documentElement.style.setProperty(HEIGHT_VAR, `${node.offsetHeight}px`);
    };
    sync();
    if (typeof ResizeObserver === 'undefined') {
      return () => document.documentElement.style.removeProperty(HEIGHT_VAR);
    }
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty(HEIGHT_VAR);
    };
  }, [host, status, busy]);

  const bar = (
    <div ref={ref} className="sticky-action-bar" role="region" aria-label={label}>
      <div className="sticky-action-bar__inner">
        {(busy || status) && (
          <p className="sticky-action-bar__status" aria-hidden="true">
            {busy && status ? <BusyMark label={status} size="sm" decorative /> : null}
            {status}
          </p>
        )}
        <div className="sticky-action-bar__actions">{children}</div>
      </div>
    </div>
  );

  return host ? createPortal(bar, host) : bar;
}
