import { centrePillStyle, initialOf } from '@/lib/centres'

export function CentrePill({ name, color }: { name: string; color: string }) {
  return (
    <span
      style={centrePillStyle(color)}
      className="inline-flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-xs font-semibold"
    >
      <span
        style={{ backgroundColor: color }}
        className="flex h-[18px] w-[18px] items-center justify-center rounded-full text-[10px] text-white"
      >
        {initialOf(name)}
      </span>
      {name}
    </span>
  )
}

export function NoCentrePill() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8E8E8] py-1 pl-1 pr-2.5 text-xs font-semibold text-[#4A4A4A]">
      <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-muted text-[10px] text-white">
        ?
      </span>
      Needs a centre
    </span>
  )
}
