export function PageHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <header className="flex items-center justify-between px-5 pb-2 pt-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-accent">
          Duit Cash Book
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
      </div>
      {right}
    </header>
  )
}
