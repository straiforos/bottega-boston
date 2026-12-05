import { createLink } from '@tanstack/react-router';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { Button, Card, PillLabel, Stamp } from '@/design-system/bottega-f5161c';
import { GalleryVideo } from '@/components/media/GalleryVideo';
import { cardInk, type OfferingCard } from '@/lib/home/home-content';
import { CardEditor } from '../admin/HomeContentEditors';
import { Broken } from './HeroSection';

const OfferingButton = createLink(Button);
const OfferingAnchor = createLink('a');
const slotClass = ['offering-coffee', 'offering-food', 'offering-market'];

/** Parse a staff-authored in-site href into router `to` / `search` / `hash`. */
function parseInSiteHref(href: string): {
  to: string;
  search?: Record<string, string>;
  hash?: string;
} {
  const url = new URL(href, 'http://bottega.local');
  const search = Object.fromEntries(url.searchParams.entries());
  // Legacy `/menu#pasta` → `?section=pasta` so the menu route resolver owns the filter.
  if (url.pathname === '/menu' && url.hash && !search.section) {
    search.section = url.hash.replace(/^#/, '');
  }
  const isMenu = url.pathname === '/menu';
  return {
    to: url.pathname || '/',
    search: Object.keys(search).length ? search : undefined,
    hash: isMenu ? undefined : url.hash ? url.hash.slice(1) : undefined,
  };
}

/** Wrap badge/stamp content in an in-site or absolute link when staff set an href. */
function OfferingHref({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const value = href.trim();
  if (value.startsWith('/') && !value.startsWith('//')) {
    const { to, search, hash } = parseInSiteHref(value);
    return (
      <OfferingAnchor
        className={className}
        to={to}
        search={search}
        hash={hash}
        resetScroll={to === '/menu' && Boolean(search?.section) ? false : undefined}
      >
        {children}
      </OfferingAnchor>
    );
  }
  if (value.startsWith('#')) {
    return (
      <OfferingAnchor className={className} to="/" hash={value.slice(1)}>
        {children}
      </OfferingAnchor>
    );
  }
  const external = value.startsWith('https://');
  const props: AnchorHTMLAttributes<HTMLAnchorElement> = {
    className,
    href: value,
    target: external ? '_blank' : undefined,
    rel: external ? 'noopener noreferrer' : undefined,
  };
  return <a {...props}>{children}</a>;
}

function OfferingLink({ card }: { card: OfferingCard }) {
  const variant = cardInk(card.variant).text === 'cream' ? 'cream' : 'primary';
  const href = card.linkHref.trim();

  if (href.startsWith('/') && !href.startsWith('//')) {
    const { to, search, hash } = parseInSiteHref(href);
    return (
      <OfferingButton
        className="offering-cta"
        // Dynamic staff-authored in-site paths (e.g. /menu?section=pasta, /events).
        to={to}
        search={search}
        hash={hash}
        // MenuPage positions ?section= in useLayoutEffect; router skip + this avoid top flash.
        resetScroll={to === '/menu' && Boolean(search?.section) ? false : undefined}
        variant={variant}
        size="lg"
        width="full"
      >
        {card.linkLabel}
      </OfferingButton>
    );
  }

  if (href.startsWith('#')) {
    return (
      <OfferingButton className="offering-cta" to="/" hash={href.slice(1)} variant={variant} size="lg" width="full">
        {card.linkLabel}
      </OfferingButton>
    );
  }

  const external = href.startsWith('https://');
  return (
    <Button
      className="offering-cta"
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      variant={variant}
      size="lg"
      width="full"
    >
      {card.linkLabel}
    </Button>
  );
}

/** Caption pill: staff label when set, otherwise the card title. */
function OfferingCaption({ card }: { card: OfferingCard }) {
  const ink = cardInk(card.variant).text;
  const label = card.badge.trim() || card.title.trim();
  if (!label) return null;
  const pill = <PillLabel variant={ink === 'cream' ? 'mustard' : 'forest'}>{label}</PillLabel>;
  const href = (card.badgeHref ?? '').trim();
  const position = card.captionPosition ?? 'bottom-left';
  return (
    <div className="offering-caption" data-position={position}>
      {href ? (
        <OfferingHref href={href} className="offering-badge-link">
          {pill}
        </OfferingHref>
      ) : (
        pill
      )}
    </div>
  );
}

function OfferingStamp({ card }: { card: OfferingCard }) {
  const text = card.stamp.trim();
  if (!text) return null;
  const stamp = (
    <Stamp size="sm">
      <Broken text={card.stamp} />
    </Stamp>
  );
  const href = (card.stampHref ?? '').trim();
  return (
    <div className="catering-stamp">
      {href ? (
        <OfferingHref href={href} className="offering-stamp-link">
          {stamp}
        </OfferingHref>
      ) : (
        stamp
      )}
    </div>
  );
}

function OfferingMedia({ card }: { card: OfferingCard }) {
  if (card.mediaKind === 'video' && card.videoUrl.trim()) {
    return (
      <div className="offering-media">
        <GalleryVideo
          src={card.videoUrl}
          poster={card.posterUrl || null}
          label={card.imageAlt}
          autoPlay
        />
      </div>
    );
  }
  return (
    <div className="offering-media">
      <img className="offering-image" src={card.imageUrl} alt={card.imageAlt} loading="lazy" />
    </div>
  );
}

function Offering({ card, index, isAdmin }: { card: OfferingCard; index: number; isAdmin: boolean }) {
  return (
    <article id={index === 2 ? 'market' : undefined} className={`offering ${slotClass[index]} home-editable`}>
      <Card variant={card.variant} shape={card.shape} className="offering-face">
        <OfferingMedia card={card} />
        <OfferingCaption card={card} />
        <OfferingLink card={card} />
      </Card>
      <OfferingStamp card={card} />
      {isAdmin && <CardEditor index={index} card={card} />}
    </article>
  );
}

/** Pinned/home offering cards; scroll motion lives in offerings-cards.css. */
export function OfferingsCards({ cards, isAdmin }: { cards: readonly OfferingCard[]; isAdmin: boolean }) {
  return (
    <div className="offerings">
      {cards.map((card, i) => (
        <Offering key={i} card={card} index={i} isAdmin={isAdmin} />
      ))}
    </div>
  );
}
