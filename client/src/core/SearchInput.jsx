import { useEffect, useRef, useState } from 'react';
import { SearchIcon } from 'lucide-react';

import { Input } from '@core/ui/input.jsx';
import { useDebouncedValue } from '@hooks/useDebouncedValue.js';
import { cn } from '@utils/cn.js';

/**
 * A list's search box with a search icon. It searches as you type: `onSearch(text)` runs with
 * the trimmed text 300 ms after typing stops, and only when it differs from `value`, the search
 * the list currently shows (e.g. from the URL). When `value` changes from outside the box (the
 * back button, "Clear filters"), the box follows it. Other props go to the `Input`.
 */
const SearchInput = ({ value, onSearch, className, ...props }) => {
  const [input, setInput] = useState(value);

  // Follow `value` when it changes from outside the box. When it only echoes what was typed
  // (`onSearch` sends trimmed text), keep the input as typed, so a space just typed stays.
  const [syncedValue, setSyncedValue] = useState(value);
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (value !== input.trim()) setInput(value);
  }

  // Report the debounced text only when it changes, so a change from outside isn't overwritten
  // by the stale debounced value.
  const debounced = useDebouncedValue(input.trim());
  const lastDebounced = useRef(debounced);
  useEffect(() => {
    if (debounced === lastDebounced.current) return;
    lastDebounced.current = debounced;
    if (debounced !== value) onSearch(debounced);
  }, [debounced, value, onSearch]);

  return (
    <div className={cn('relative min-w-0', className)}>
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        className="pl-8"
        {...props}
      />
    </div>
  );
};

export default SearchInput;
