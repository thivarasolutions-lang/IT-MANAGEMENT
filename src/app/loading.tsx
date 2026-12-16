export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-8 md:px-8" aria-busy="true">
      <div className="skeleton h-4 w-32 rounded-full" />
      <div className="skeleton mt-4 h-9 w-72 rounded-xl" />
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-24 rounded-2xl" />
        ))}
      </div>
      <div className="skeleton mt-6 h-72 rounded-2xl" />
    </div>
  );
}
