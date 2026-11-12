import { useMemo } from 'react';
import { buildDiffRows, toPrettyLines } from '../../utils/diff';

const CELL = {
  eq: 'text-gray-700',
  del: 'bg-red-50 text-red-700',
  add: 'bg-green-50 text-green-800',
};
const MARK = { del: '−', add: '+', eq: ' ' };

function Cell({ cell }) {
  if (!cell) return <div className="px-3" />;
  return (
    <div className={`flex gap-2 px-3 ${CELL[cell.type]}`}>
      <span className="w-3 shrink-0 select-none text-center">{MARK[cell.type]}</span>
      <span className="whitespace-pre">{cell.text}</span>
    </div>
  );
}

// Bảng so sánh Trước | Sau. Chỉ có một phía (tạo mới / xóa) thì phía kia để trống.
export default function JsonDiff({ before, after }) {
  const rows = useMemo(
    () => buildDiffRows(toPrettyLines(before), toPrettyLines(after)),
    [before, after]
  );
  if (rows.length === 0) return null;

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <div className="grid min-w-[480px] grid-cols-2 text-xs">
        <div className="border-b border-r border-gray-200 bg-gray-50 px-3 py-2 font-medium uppercase tracking-wide text-gray-500">Trước</div>
        <div className="border-b border-gray-200 bg-gray-50 px-3 py-2 font-medium uppercase tracking-wide text-gray-500">Sau</div>
        {rows.map((r, i) => (
          <div key={i} className="contents font-mono leading-6">
            <div className="border-r border-gray-200"><Cell cell={r.left} /></div>
            <div><Cell cell={r.right} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
