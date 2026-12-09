interface Props {
  title: string
  hint?: string
}

export function EmptyState({ title, hint }: Props) {
  return (
    <div className="empty-state" role="status">
      <div className="empty-state__mark" aria-hidden />
      <p className="empty-state__title">{title}</p>
      {hint ? <p className="empty-state__hint">{hint}</p> : null}
      <style>{`
        .empty-state {
          text-align: center;
          padding: 2.75rem 1.25rem;
          border: 1px dashed var(--color-border-strong);
          border-radius: var(--radius-md);
          background: var(--color-surface);
        }
        .empty-state__mark {
          width: 44px;
          height: 44px;
          margin: 0 auto 0.9rem;
          border-radius: 50%;
          background: linear-gradient(145deg, var(--color-primary-soft), var(--color-surface));
          border: 1px solid var(--color-border);
        }
        .empty-state__title {
          font-weight: 700;
          color: var(--color-text);
          margin-bottom: 0.35rem;
        }
        .empty-state__hint {
          color: var(--color-text-muted);
          font-size: 0.9rem;
        }
      `}</style>
    </div>
  )
}
