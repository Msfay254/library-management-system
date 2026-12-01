// A grey placeholder shaped like a BookCard, shown while books are loading
export default function BookCardSkeleton() {
  return (
    <article className="card" aria-hidden="true">
      <div className="cover skeleton" />
      <div className="card-body">
        <div className="line skeleton" style={{ width: '80%' }} />
        <div className="line skeleton" style={{ width: '55%' }} />
        <div className="line skeleton" style={{ width: '35%' }} />
      </div>
    </article>
  );
}
