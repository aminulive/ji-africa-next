export default function CategoryLoading() {
  return (
    <div className="space-y-4 animate-pulse pb-12">
      <div className="h-6 w-52 bg-gray-200 dark:bg-neutral-800 rounded" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-neutral-900 rounded-lg border border-gray-200 dark:border-neutral-800 overflow-hidden"
          >
            <div className="aspect-[4/3] bg-gray-200 dark:bg-neutral-800" />
            <div className="p-2.5 space-y-2">
              <div className="h-3.5 w-4/5 bg-gray-200 dark:bg-neutral-800 rounded" />
              <div className="h-4 w-1/2 bg-orange-100 dark:bg-neutral-800 rounded" />
              <div className="h-3 w-2/3 bg-gray-100 dark:bg-neutral-800 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
