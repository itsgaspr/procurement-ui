export default function DataTable({ columns, children, emptyMessage }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              {columns.map((col) => (
                <th key={col} className="px-4 py-3 font-semibold text-slate-600">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">{children}</tbody>
        </table>
      </div>
      {emptyMessage && (
        <p className="px-4 py-8 text-center text-sm text-slate-500 italic">{emptyMessage}</p>
      )}
    </div>
  );
}
