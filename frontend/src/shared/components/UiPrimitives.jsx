import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './Icon.jsx';

export function Card({ as: Element = 'section', className = '', children, ...props }) {
  return (
    <Element className={`ui-card ${className}`.trim()} {...props}>
      {children}
    </Element>
  );
}

const badgeIcons = {
  success: 'check',
  warning: 'clock',
  danger: 'close',
  neutral: 'bolt',
};

export function StatusBadge({ children, tone = 'success', icon, className = '' }) {
  return (
    <span className={`ui-status-badge ui-status-badge--${tone} ${className}`.trim()}>
      <Icon name={icon ?? badgeIcons[tone] ?? badgeIcons.neutral} size={15} />
      <span>{children}</span>
    </span>
  );
}

export function Skeleton({ className = '', lines = 1 }) {
  return (
    <span aria-hidden="true" className={`ui-skeleton ${className}`.trim()}>
      {Array.from({ length: Math.max(1, lines) }, (_, index) => (
        <span className="ui-skeleton__line" key={index} />
      ))}
    </span>
  );
}

export function Toast({ children, tone = 'success', duration = 4200, onDismiss, className = '' }) {
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (closing) {
      const timer = window.setTimeout(() => {
        setVisible(false);
        onDismiss?.();
      }, 180);
      return () => window.clearTimeout(timer);
    }
    if (duration <= 0) return undefined;
    const timer = window.setTimeout(() => setClosing(true), duration);
    return () => window.clearTimeout(timer);
  }, [closing, duration, onDismiss]);

  if (!visible) return null;
  const isError = tone === 'danger';
  return (
    <div
      aria-live={isError ? 'assertive' : 'polite'}
      className={`ui-toast ui-toast--${tone}${closing ? ' ui-toast--leaving' : ''} ${className}`.trim()}
      role={isError ? 'alert' : 'status'}
    >
      <span className="ui-toast__message">{children}</span>
      <button aria-label="Fermer la notification" onClick={() => setClosing(true)} type="button">
        <Icon name="close" size={17} />
      </button>
    </div>
  );
}

const emptyIllustrations = {
  cart: (
    <>
      <path d="M17 18H8.2a2 2 0 0 1-2-1.6L4.5 8H3" />
      <path d="M7 10h13l-1.4 6H8.2" />
      <circle cx="9" cy="21" r="1" />
      <circle cx="17" cy="21" r="1" />
      <path d="M12 3v4m-2-2h4" />
    </>
  ),
  orders: (
    <>
      <path d="M7 4h10l2 3v14H5V7l2-3Z" />
      <path d="M8 10h8m-8 4h8m-8 4h5" />
      <path d="m8 4 1 3m7-3-1 3" />
    </>
  ),
  delivery: (
    <>
      <path d="M3 7h11v11H3z" />
      <path d="M14 11h4l3 3v4h-7" />
      <circle cx="7" cy="19" r="2" />
      <circle cx="17" cy="19" r="2" />
      <path d="M8 4h6" />
    </>
  ),
};

export function EmptyState({
  title,
  description,
  action,
  illustration = 'orders',
  className = '',
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={`ui-empty-state ${className}`.trim()}>
      <svg aria-hidden="true" className="ui-empty-state__illustration" viewBox="0 0 24 24">
        {emptyIllustrations[illustration] ?? emptyIllustrations.orders}
      </svg>
      <h2 id={titleId}>{title}</h2>
      {description && <p>{description}</p>}
      {action && <div className="ui-empty-state__action">{action}</div>}
    </section>
  );
}

export function PageTransition({ as: Element = 'div', className = '', children, ...props }) {
  return (
    <Element className={`ui-page-transition ${className}`.trim()} {...props}>
      {children}
    </Element>
  );
}

export function AnimatedNumber({ value, format, duration = 240, className = '' }) {
  const target = Number(value) || 0;
  const [displayed, setDisplayed] = useState(0);
  const displayedRef = useRef(0);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches || duration <= 0) {
      displayedRef.current = target;
      setDisplayed(target);
      return undefined;
    }

    const start = displayedRef.current;
    const startedAt = performance.now();
    let frame = 0;
    const tick = (now) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - (1 - progress) ** 3;
      const next = start + (target - start) * eased;
      displayedRef.current = next;
      setDisplayed(next);
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [duration, target]);

  const output = format
    ? format(displayed)
    : new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.round(displayed));
  return <span className={className}>{output}</span>;
}

export function ProgressSteps({ steps, activeIndex, label = 'Étapes' }) {
  return (
    <ol aria-label={label} className="ui-progress-steps">
      {steps.map((step, index) => {
        const complete = index < activeIndex;
        const current = index === activeIndex;
        return (
          <li
            aria-current={current ? 'step' : undefined}
            className={`${complete ? 'is-complete' : ''} ${current ? 'is-current' : ''}`.trim()}
            key={typeof step === 'string' ? step : step.id ?? step.label}
          >
            <span aria-hidden="true" className="ui-progress-steps__marker">
              {complete ? <Icon name="check" size={14} /> : index + 1}
            </span>
            <span className="ui-progress-steps__label">
              {typeof step === 'string' ? step : step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}