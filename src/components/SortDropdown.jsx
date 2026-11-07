import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function SortDropdown({ options, value, onChange }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
    }, []);

    const current = options.find((o) => o.value === value);

    return (
        <div ref={ref} className="relative">
            <button
                onClick={() => setOpen((o) => !o)}
                className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-[15px] hover:bg-slate-50"
            >
                <span className="text-slate-500">Sắp xếp:</span>
                <span className="font-medium text-slate-900">{current?.label}</span>
                <ChevronDown size={16} className="text-slate-500" />
            </button>

            {open && (
                <ul className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                    {options.map((o) => (
                        <li key={o.value}>
                            <button
                                onClick={() => {
                                    onChange(o.value);
                                    setOpen(false);
                                }}
                                className={`w-full px-4 py-2.5 text-left text-[15px] hover:bg-slate-50 ${
                                    o.value === value ? 'font-medium text-green-700' : 'text-slate-700'
                                }`}
                            >
                                {o.label}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}