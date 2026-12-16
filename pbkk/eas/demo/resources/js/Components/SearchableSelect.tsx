import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface SearchableOption {
    value: string | number;
    label: string;
    sublabel?: string;
    keywords?: string;
    badge?: string;
    badgeTone?: 'accent' | 'success' | 'warning' | 'danger' | 'neutral';
    disabled?: boolean;
}

/**
 * Helper global untuk memfilter opsi dropdown berdasarkan kata kunci multi-kolom
 * (label, sublabel, keywords, dan badge). Dapat dipakai ulang di komponen lain.
 */
export function filterSelectOptions(options: SearchableOption[], query: string): SearchableOption[] {
    const q = query.trim().toLowerCase();
    if (!q) return options;

    return options.filter((opt) => {
        const haystack = `${opt.label} ${opt.sublabel || ''} ${opt.keywords || ''} ${opt.badge || ''}`.toLowerCase();
        return haystack.includes(q);
    });
}

interface Props {
    options: SearchableOption[];
    value: string | number | null | undefined;
    onChange: (value: string | number) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    size?: 'sm' | 'md';
    disabled?: boolean;
    className?: string;
    style?: React.CSSProperties;
    ariaLabel?: string;
}

/**
 * Komponen Dropdown Pencarian Global dengan dukungan penuh keyboard
 * (ArrowUp / ArrowDown / Home / End / Enter / Escape) + portal-free fixed positioning
 * agar tidak pernah terpotong oleh overflow tabel maupun modal.
 */
export default function SearchableSelect({
    options,
    value,
    onChange,
    placeholder = 'Pilih salah satu...',
    searchPlaceholder = 'Cari nama, NIP, role...',
    emptyText = 'Tidak ada pilihan yang cocok.',
    size = 'md',
    disabled = false,
    className = '',
    style,
    ariaLabel,
}: Props) {
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const menuRef = useRef<HTMLDivElement | null>(null);
    const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const [coords, setCoords] = useState<{ top: number; left: number; width: number; openUp: boolean }>({
        top: 0,
        left: 0,
        width: 260,
        openUp: false,
    });

    const selectedOption = useMemo(
        () => options.find((o) => String(o.value) === String(value ?? '')) || null,
        [options, value]
    );

    const filteredOptions = useMemo(() => filterSelectOptions(options, query), [options, query]);

    const updatePosition = useCallback(() => {
        if (!triggerRef.current) return;
        const rect = triggerRef.current.getBoundingClientRect();
        const estimatedHeight = 270;
        const spaceBelow = window.innerHeight - rect.bottom;
        const openUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
        const width = Math.max(rect.width, 220);
        const left = Math.min(rect.left, Math.max(8, window.innerWidth - width - 8));

        setCoords({
            top: openUp ? rect.top - 6 : rect.bottom + 6,
            left,
            width,
            openUp,
        });
    }, []);

    const closeMenu = useCallback((returnFocus = false) => {
        setOpen(false);
        setQuery('');
        if (returnFocus) {
            triggerRef.current?.focus();
        }
    }, []);

    const openMenu = useCallback(() => {
        if (disabled) return;
        updatePosition();
        const selectedIdx = options.findIndex((o) => String(o.value) === String(value ?? '') && !o.disabled);
        setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
        setOpen(true);
    }, [disabled, options, updatePosition, value]);

    useEffect(() => {
        if (!open) return;
        const focusTimer = setTimeout(() => {
            searchInputRef.current?.focus();
        }, 15);

        const handleReposition = () => updatePosition();
        const handleOutsideClick = (e: MouseEvent) => {
            const target = e.target as Node;
            if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
                return;
            }
            closeMenu(false);
        };

        window.addEventListener('resize', handleReposition);
        window.addEventListener('scroll', handleReposition, true);
        document.addEventListener('mousedown', handleOutsideClick);

        return () => {
            clearTimeout(focusTimer);
            window.removeEventListener('resize', handleReposition);
            window.removeEventListener('scroll', handleReposition, true);
            document.removeEventListener('mousedown', handleOutsideClick);
        };
    }, [open, updatePosition, closeMenu]);

    useEffect(() => {
        if (!open || filteredOptions.length === 0) return;
        if (activeIndex >= filteredOptions.length) {
            setActiveIndex(0);
            return;
        }
        const el = optionRefs.current[activeIndex];
        el?.scrollIntoView({ block: 'nearest' });
    }, [open, activeIndex, filteredOptions.length]);

    const moveHighlight = (delta: number) => {
        if (filteredOptions.length === 0) return;
        let idx = activeIndex;
        for (let step = 0; step < filteredOptions.length; step++) {
            idx = (idx + delta + filteredOptions.length) % filteredOptions.length;
            if (!filteredOptions[idx].disabled) {
                setActiveIndex(idx);
                return;
            }
        }
    };

    const pickOption = (opt: SearchableOption) => {
        if (opt.disabled) return;
        onChange(opt.value);
        closeMenu(true);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (!open) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openMenu();
            }
            return;
        }

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            moveHighlight(1);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            moveHighlight(-1);
        } else if (e.key === 'Home') {
            e.preventDefault();
            setActiveIndex(0);
        } else if (e.key === 'End') {
            e.preventDefault();
            setActiveIndex(Math.max(0, filteredOptions.length - 1));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const picked = filteredOptions[activeIndex];
            if (picked) pickOption(picked);
        } else if (e.key === 'Escape') {
            e.preventDefault();
            closeMenu(true);
        } else if (e.key === 'Tab') {
            closeMenu(false);
        }
    };

    const triggerSizeClass = size === 'sm' ? 'form-control-sm pk-select-trigger-sm' : '';

    return (
        <div className={`pk-select-root ${className}`} style={style} onKeyDown={handleKeyDown}>
            <button
                ref={triggerRef}
                type="button"
                className={`form-control pk-select-trigger ${triggerSizeClass} ${open ? 'is-open' : ''}`}
                disabled={disabled}
                onClick={() => (open ? closeMenu(false) : openMenu())}
                aria-expanded={open}
                aria-haspopup="listbox"
                aria-label={ariaLabel}
            >
                <span className="text-truncate flex-grow-1 text-start">
                    {selectedOption ? (
                        <span className="d-inline-flex align-items-center gap-2 text-truncate w-100">
                            <span className="text-truncate">{selectedOption.label}</span>
                            {selectedOption.sublabel && size === 'md' && (
                                <span style={{ fontSize: '0.76rem', color: 'var(--pk-muted)' }} className="text-truncate">
                                    · {selectedOption.sublabel}
                                </span>
                            )}
                        </span>
                    ) : (
                        <span style={{ color: 'var(--pk-muted)' }}>{placeholder}</span>
                    )}
                </span>
                <ChevronDown size={size === 'sm' ? 14 : 16} className={`pk-select-chevron ${open ? 'rotated' : ''}`} />
            </button>

            {open && typeof document !== 'undefined' && createPortal(
                <div
                    ref={menuRef}
                    role="listbox"
                    className="pk-select-popover"
                    style={{
                        position: 'fixed',
                        left: coords.left,
                        width: coords.width,
                        top: coords.top,
                        transform: coords.openUp ? 'translateY(-100%)' : 'none',
                        zIndex: 1090,
                    }}
                >
                    <div className="pk-select-search-wrap">
                        <Search size={14} style={{ color: 'var(--pk-muted)', flexShrink: 0 }} />
                        <input
                            ref={searchInputRef}
                            type="text"
                            className="pk-select-search-input"
                            placeholder={searchPlaceholder}
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setActiveIndex(0);
                            }}
                        />
                        {query && (
                            <button
                                type="button"
                                className="btn btn-sm p-0 border-0 text-muted"
                                onClick={() => {
                                    setQuery('');
                                    setActiveIndex(0);
                                    searchInputRef.current?.focus();
                                }}
                                aria-label="Hapus pencarian"
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>

                    <div className="pk-select-list">
                        {filteredOptions.length === 0 ? (
                            <div className="p-3 text-center" style={{ fontSize: '0.8rem', color: 'var(--pk-muted)' }}>
                                {emptyText}
                            </div>
                        ) : (
                            filteredOptions.map((opt, idx) => {
                                const isSelected = String(opt.value) === String(value ?? '');
                                const isHighlighted = idx === activeIndex;
                                return (
                                    <button
                                        key={`${opt.value}-${idx}`}
                                        ref={(el) => {
                                            optionRefs.current[idx] = el;
                                        }}
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        disabled={opt.disabled}
                                        className={`pk-select-option ${isHighlighted ? 'is-highlighted' : ''} ${isSelected ? 'is-selected' : ''}`}
                                        onMouseEnter={() => setActiveIndex(idx)}
                                        onClick={() => pickOption(opt)}
                                    >
                                        <div className="min-w-0 flex-grow-1 text-start">
                                            <div className="d-flex align-items-center gap-2">
                                                <span className="fw-medium text-truncate">{opt.label}</span>
                                                {opt.badge && (
                                                    <span className={`pk-badge-soft pk-badge-${opt.badgeTone || 'neutral'}`} style={{ fontSize: '0.68rem', padding: '1px 7px' }}>
                                                        {opt.badge}
                                                    </span>
                                                )}
                                            </div>
                                            {opt.sublabel && (
                                                <div className="text-truncate" style={{ fontSize: '0.73rem', color: 'var(--pk-muted)' }}>
                                                    {opt.sublabel}
                                                </div>
                                            )}
                                        </div>
                                        {isSelected && <Check size={15} style={{ color: 'var(--pk-accent)', flexShrink: 0 }} />}
                                    </button>
                                );
                            })
                        )}
                    </div>

                    <div className="pk-select-hint">
                        Gunakan tombol panah ↑ ↓ untuk memilih, Enter untuk konfirmasi
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
