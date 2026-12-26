export default function PageBanner({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="bg-[linear-gradient(105deg,#fffdf7_0%,#f7faf4_48%,#e7f0e3_100%)]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="font-display text-4xl font-bold text-[#073c2c]">{title}</h1>
        <p className="mt-2 max-w-xl text-sm text-slate-600">{subtitle}</p>
      </div>
    </div>
  );
}
