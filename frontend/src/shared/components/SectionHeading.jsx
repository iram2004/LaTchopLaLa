export function SectionHeading({
  eyebrow,
  title,
  id,
  description,
  action,
  align = 'left',
}) {
  return (
    <div className={`section-heading section-heading--${align}`}>
      <div className="section-heading__copy">
        {eyebrow && <p className="section-heading__eyebrow">{eyebrow}</p>}
        <h2 id={id}>{title}</h2>
        {description && <p className="section-heading__description">{description}</p>}
      </div>
      {action && <div className="section-heading__action">{action}</div>}
    </div>
  );
}
