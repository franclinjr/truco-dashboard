/** Esqueleto enquanto os dados chegam (Suspense das rotas dinâmicas). */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Carregando" className="mx-auto flex max-w-5xl animate-pulse flex-col gap-4 px-4 pt-6 md:px-8">
      <div className="h-6 w-40 rounded bg-line" />
      <div className="h-40 rounded-3xl bg-line" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 rounded-2xl bg-line" />
        <div className="h-24 rounded-2xl bg-line" />
      </div>
      <div className="h-64 rounded-2xl bg-line" />
    </div>
  );
}
