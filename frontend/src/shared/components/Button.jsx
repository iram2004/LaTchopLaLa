export function Button({
  children,
  href,
  variant = 'primary',
  className = '',
  loading = false,
  loadingLabel,
  disabled = false,
  ...props
}) {
  const classes = `button button--${variant}${loading ? ' button--loading' : ''} ${className}`.trim();
  const contents = loading ? (
    <>
      <span aria-hidden="true" className="button__spinner" />
      {loadingLabel ?? children}
    </>
  ) : (
    children
  );

  if (href) {
    return <a aria-busy={loading || undefined} className={classes} href={href} {...props}>{contents}</a>;
  }

  return (
    <button
      aria-busy={loading || undefined}
      className={classes}
      disabled={loading || disabled}
      type="button"
      {...props}
    >
      {contents}
    </button>
  );
}
