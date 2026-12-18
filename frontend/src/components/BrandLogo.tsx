export function BrandLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-amber-400 font-bold text-sm tracking-tight">
        E
      </div>
      <div className="flex flex-col leading-none">
        <span className="text-base font-bold tracking-tight text-slate-900">EVENTORA</span>
        <span className="text-[10px] font-medium tracking-wider text-slate-500 uppercase">
          Discover. Experience. Celebrate.
        </span>
      </div>
    </div>
  );
}
