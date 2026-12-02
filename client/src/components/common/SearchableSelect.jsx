import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, Edit3 } from 'lucide-react';

/**
 * Reusable searchable dropdown supporting partial query matching plus an optional
 * "Other (Enter manually)" custom text mode.
 */
export default function SearchableSelect({
  options = [],
  value = '',
  onChange,
  placeholder = 'Search or select...',
  customPlaceholder = 'Enter name manually...',
  otherLabel = 'Other (Not listed — enter manually)',
  allowOther = true,
  icon: Icon,
  required = false,
}) {
  const isCustomModeInitial =
    value && value !== '__other__' && options.length > 0 && !options.includes(value);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isCustom, setIsCustom] = useState(Boolean(isCustomModeInitial));
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Keep custom indicator in sync if external reset happens
  useEffect(() => {
    if (!value) {
      setIsCustom(false);
    } else if (options.includes(value)) {
      setIsCustom(false);
    }
  }, [value, options]);

  const trimmedQuery = query.trim().toLowerCase();
  const filtered = trimmedQuery
    ? options.filter((opt) => String(opt).toLowerCase().includes(trimmedQuery))
    : options;

  const handleSelectOption = (opt) => {
    setIsCustom(false);
    setQuery('');
    onChange(opt);
    setOpen(false);
  };

  const handleSelectOther = () => {
    setIsCustom(true);
    setOpen(false);
    setQuery('');
    if (options.includes(value)) {
      onChange('');
    }
  };

  return (
    <div ref={containerRef} className="relative space-y-2">
      {/* Main trigger / search button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[44px] px-3.5 py-2 bg-white border rounded-xl text-left flex items-center justify-between gap-2 transition-all text-sm ${
          open
            ? 'border-[#9F8566] ring-4 ring-[#9F8566]/15'
            : 'border-[#E2DBD0] hover:border-[#C8BEB0]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {Icon && <Icon className="w-4 h-4 text-[#8B8175] shrink-0" />}
          <span
            className={`truncate ${
              value || isCustom ? 'text-[#1C1814] font-medium' : 'text-[#9B9388]'
            }`}
          >
            {isCustom ? 'Other (Enter manually below)' : value || placeholder}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-[#8B8175] shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown popover */}
      {open && (
        <div className="absolute left-0 right-0 top-[48px] z-50 bg-[#FFFEFC] border border-[#DFD6C7] rounded-2xl shadow-2xl overflow-hidden">
          <div className="p-2.5 border-b border-[#EFEAE2] bg-[#FAF7F2] flex items-center gap-2">
            <Search className="w-4 h-4 text-[#9F8566] shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type half or full name to filter..."
              className="w-full bg-transparent text-xs sm:text-sm text-[#1C1814] placeholder-[#9B9388] focus:outline-none"
            />
          </div>

          <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[#645D54]">
                No matches for &ldquo;{query}&rdquo;.
              </div>
            ) : (
              filtered.map((opt) => {
                const selected = value === opt && !isCustom;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelectOption(opt)}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs sm:text-[13px] flex items-center justify-between gap-2 transition-colors ${
                      selected
                        ? 'bg-[#FAF3E8] text-[#785F42] font-bold'
                        : 'text-[#1C1814] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-[#9F8566] shrink-0" />}
                  </button>
                );
              })
            )}

            {allowOther && (
              <button
                type="button"
                onClick={handleSelectOther}
                className="w-full mt-1 px-3 py-2.5 rounded-xl text-left text-xs font-bold text-[#9F8566] bg-[#FAF3E8]/70 hover:bg-[#FAF3E8] border border-dashed border-[#D8B692] flex items-center gap-2 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5 shrink-0" />
                <span>{otherLabel}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Custom manual entry input when "Other" selected */}
      {isCustom && (
        <div className="relative">
          <Edit3 className="w-4 h-4 text-[#9F8566] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            required={required}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={customPlaceholder}
            className="input-field pl-10 border-[#D8B692] bg-[#FFFEFC]"
          />
        </div>
      )}
    </div>
  );
}
