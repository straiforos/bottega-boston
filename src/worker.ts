import server from '@tanstack/react-start/server-entry';
import { apexRedirectLocation } from './lib/canonical-host';

const EMAIL_CRON = '*/5 * * * *';
const GALLERY_FEED_CRON = '0 */6 * * *';

/** Cloudflare Worker entry: TanStack Start fetch handler plus scheduled jobs. */
export default {
  async fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
    const location = apexRedirectLocation(new URL(request.url), env.SITE_ORIGIN);
    if (location) return Response.redirect(location, 301);
    return server.fetch(request, env, ctx);
  },
  async scheduled(controller: ScheduledController, _env: CloudflareEnv, ctx: ExecutionContext) {
    if (controller.cron === GALLERY_FEED_CRON) {
      ctx.waitUntil(
        (async () => {
          const { runGalleryFeedSync } = await import('./lib/gallery/feed/sync.server');
          await runGalleryFeedSync();
        })(),
      );
      return;
    }
    if (controller.cron === EMAIL_CRON || !controller.cron) {
      ctx.waitUntil(
        (async () => {
          const { runScheduledSends } = await import('./lib/email/send-scheduled.server');
          await runScheduledSends();
        })(),
      );
    }
  },
};
