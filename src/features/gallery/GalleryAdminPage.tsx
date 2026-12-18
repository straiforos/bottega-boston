import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Button, Card, Display, Serif } from '@/design-system/bottega-f5161c';
import { BottegaHeader } from '@/components/BottegaHeader';
import { clubContent } from '@/content/en/club';
import { galleryContent } from '@/content/en/gallery';
import { useStaffSession } from '@/hooks/useStaffSession';
import {
  galleryAdminQueryOptions,
  galleryQueryOptions,
  saveGallerySettings,
  setGalleryItemAlt,
  setGalleryItemHidden,
  syncGalleryFeed,
} from '@/lib/gallery/gallery-api';

const t = galleryContent.staff;

function formatWhen(iso: string | null | undefined) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString();
}

/** Staff Feedframer gallery status and which posts appear on the home strip. */
export function GalleryAdminPage() {
  const { isAdmin, ready } = useStaffSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ ...galleryAdminQueryOptions, enabled: isAdmin });
  const [limit, setLimit] = useState(10);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [altDrafts, setAltDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (ready && !isAdmin) void navigate({ to: '/' });
  }, [ready, isAdmin, navigate]);

  useEffect(() => {
    if (!data) return;
    setLimit(data.settings.limit);
    setPinnedIds([...data.settings.pinnedIds]);
    setAltDrafts(Object.fromEntries(data.items.map((item) => [item.id, item.alt])));
  }, [data]);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: galleryAdminQueryOptions.queryKey });
    await queryClient.invalidateQueries({ queryKey: galleryQueryOptions.queryKey });
  };

  const saveSettings = async () => {
    setBusy(true);
    setError(null);
    try {
      await saveGallerySettings(limit, pinnedIds);
      await refresh();
      setNotice('Settings saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const togglePin = async (id: string) => {
    const next = pinnedIds.includes(id) ? pinnedIds.filter((x) => x !== id) : [...pinnedIds, id];
    setPinnedIds(next);
    setBusy(true);
    setError(null);
    try {
      await saveGallerySettings(limit, next);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const toggleHidden = async (id: string, hidden: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await setGalleryItemHidden(id, hidden);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const saveAlt = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      await setGalleryItemAlt(id, altDrafts[id] ?? '');
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const syncNow = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await syncGalleryFeed();
      await refresh();
      setNotice('Gallery synced.');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <BottegaHeader />
      <main className="email-page">
        <div className="email-page-inner">
          <Display as="h1" size="lg" tone="forest">
            {t.title}
          </Display>
          {!isAdmin ? (
            <p>{ready ? clubContent.editor.staffOnly : '…'}</p>
          ) : isLoading || !data ? (
            <p>…</p>
          ) : (
            <>
              {notice && <p role="status">{notice}</p>}
              {error && (
                <p className="request-error" role="alert">
                  {error}
                </p>
              )}

              <Card variant="white" className="admin-row bt-surface-light">
                <div>
                  {data.feed.configured ? (
                    <>
                      <Serif as="h2" size="sm" tone="forest">
                        {data.feed.username ? t.configuredAs(data.feed.username) : t.configured}
                      </Serif>
                      <p className="request-muted">{t.setupHint}</p>
                      <p className="request-muted">
                        {data.feed.lastSyncedAt
                          ? t.lastSync(formatWhen(data.feed.lastSyncedAt) ?? data.feed.lastSyncedAt)
                          : t.neverSynced}
                      </p>
                      {data.feed.lastSyncError && (
                        <p className="request-error" role="alert">
                          {t.syncError(data.feed.lastSyncError)}
                        </p>
                      )}
                      <div className="admin-row-actions">
                        <Button size="sm" disabled={busy} onClick={() => void syncNow()}>
                          {busy ? t.syncing : t.syncNow}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <Serif as="h2" size="sm" tone="forest">
                        {t.title}
                      </Serif>
                      <p>{t.missingKey}</p>
                      <p className="request-muted">{t.setupHint}</p>
                    </>
                  )}
                </div>
              </Card>

              {data.feed.configured && (
                <>
                  <Card variant="white" className="admin-row bt-surface-light">
                    <label>
                      <Serif as="span" size="sm" tone="forest">
                        {t.postsOnHome}
                      </Serif>
                      <p className="request-muted">{t.postsHint}</p>
                      <input
                        type="number"
                        min={1}
                        max={24}
                        value={limit}
                        onChange={(e) => setLimit(Number(e.target.value) || 10)}
                      />
                    </label>
                    <div className="admin-row-actions">
                      <Button size="sm" disabled={busy} onClick={() => void saveSettings()}>
                        {t.saveSettings}
                      </Button>
                    </div>
                  </Card>

                  <div className="admin-list">
                    {data.items.length === 0 && <p>{t.noPosts}</p>}
                    {data.items.map((item) => (
                      <Card key={item.id} variant="white" className="admin-row bt-surface-light">
                        <div className="gallery-admin-thumb">
                          {item.url ? <img src={item.url} alt={item.alt || item.caption || ''} /> : null}
                          <div>
                            <p className="request-muted">{formatWhen(item.postedAt) ?? ''}</p>
                            <p>{item.caption || '—'}</p>
                            {item.permalink && (
                              <a href={item.permalink} target="_blank" rel="noopener noreferrer">
                                {t.openPost}
                              </a>
                            )}
                            <label>
                              {t.alt}
                              <input
                                value={altDrafts[item.id] ?? ''}
                                onChange={(e) => setAltDrafts((d) => ({ ...d, [item.id]: e.target.value }))}
                                maxLength={200}
                                aria-describedby={`alt-hint-${item.id}`}
                              />
                            </label>
                            <p id={`alt-hint-${item.id}`} className="request-muted">
                              {t.altHint}
                            </p>
                          </div>
                        </div>
                        <div className="admin-row-actions">
                          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void togglePin(item.id)}>
                            {pinnedIds.includes(item.id) ? t.unpin : t.pin}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => void toggleHidden(item.id, !item.hidden)}
                          >
                            {item.hidden ? t.show : t.hide}
                          </Button>
                          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void saveAlt(item.id)}>
                            {t.saveAlt}
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}
