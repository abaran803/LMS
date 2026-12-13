import { BOOK_GENRES, BOOK_LIMITS, BOOK_SORT_FIELDS } from '@constants/book.js';
import { SORT_ORDER } from '@constants/pagination.js';
import SearchInput from '@core/SearchInput.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@core/ui/select.jsx';
import { ToggleGroup, ToggleGroupItem } from '@core/ui/toggle-group.jsx';

// Radix Select and ToggleGroup items can't have an empty value, so "no filter" is `all`.
const ALL = 'all';
const AVAILABILITY = Object.freeze({ AVAILABLE: 'available', UNAVAILABLE: 'unavailable' });

const TOGGLE_ITEM_CLASS = 'px-3.5 data-[state=on]:bg-primary-soft data-[state=on]:text-primary';

const toAvailability = (isAvailable) =>
  isAvailable === undefined ? ALL : isAvailable ? AVAILABILITY.AVAILABLE : AVAILABILITY.UNAVAILABLE;
const fromAvailability = (value) => (value === ALL ? undefined : value === AVAILABILITY.AVAILABLE);

/** One sort choice: a `sortBy` + `sortOrder` pair, as the Select's value `sortBy:sortOrder`. */
const sortOption = (sortBy, sortOrder, label) => ({ value: `${sortBy}:${sortOrder}`, label });

const CATALOGUE_SORT_OPTIONS = Object.freeze([
  sortOption(BOOK_SORT_FIELDS.CREATED_AT, SORT_ORDER.DESC, 'Newest first'),
  sortOption(BOOK_SORT_FIELDS.TITLE, SORT_ORDER.ASC, 'Title A–Z'),
  sortOption(BOOK_SORT_FIELDS.AUTHOR, SORT_ORDER.ASC, 'Author A–Z'),
  sortOption(BOOK_SORT_FIELDS.PUBLISHED_YEAR, SORT_ORDER.DESC, 'Published year'),
]);

const ADMIN_SORT_OPTIONS = Object.freeze([
  sortOption(BOOK_SORT_FIELDS.CREATED_AT, SORT_ORDER.DESC, 'Recently added'),
  sortOption(BOOK_SORT_FIELDS.UPDATED_AT, SORT_ORDER.DESC, 'Recently updated'),
  sortOption(BOOK_SORT_FIELDS.TITLE, SORT_ORDER.ASC, 'Title A–Z'),
  sortOption(BOOK_SORT_FIELDS.AUTHOR, SORT_ORDER.ASC, 'Author A–Z'),
  sortOption(BOOK_SORT_FIELDS.PUBLISHED_YEAR, SORT_ORDER.DESC, 'Published year'),
]);

/**
 * Search box, filters and sort of a book list. The search (title, author or ISBN) runs 300 ms
 * after typing stops; the rest apply at once. `withFilters` adds the Genre select and the
 * All / Available / Unavailable toggle (the catalogue); without it the sort choices are the
 * admin page's, which add "Recently updated". `params` and `setParams` come from
 * `useBookListParams`.
 */
const BookListToolbar = ({ params, setParams, withFilters = false }) => {
  const { search, genre, isAvailable, sortBy, sortOrder } = params;
  const sortOptions = withFilters ? CATALOGUE_SORT_OPTIONS : ADMIN_SORT_OPTIONS;

  const onSortChange = (value) => {
    const [nextSortBy, nextSortOrder] = value.split(':');
    setParams({ sortBy: nextSortBy, sortOrder: nextSortOrder });
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <SearchInput
        aria-label="Search books"
        placeholder="Search by title, author or ISBN"
        maxLength={BOOK_LIMITS.SEARCH_MAX}
        value={search}
        onSearch={(text) => setParams({ search: text }, { replace: true })}
        className="flex-1 basis-72"
      />

      {withFilters && (
        <>
          <Select
            value={genre ?? ALL}
            onValueChange={(value) => setParams({ genre: value === ALL ? undefined : value })}
          >
            <SelectTrigger aria-label="Genre" className="min-w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All genres</SelectItem>
              {BOOK_GENRES.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            aria-label="Availability"
            value={toAvailability(isAvailable)}
            // Clicking the pressed item sends '': keep the current choice.
            onValueChange={(value) => value && setParams({ isAvailable: fromAvailability(value) })}
          >
            <ToggleGroupItem value={ALL} className={TOGGLE_ITEM_CLASS}>
              All
            </ToggleGroupItem>
            <ToggleGroupItem value={AVAILABILITY.AVAILABLE} className={TOGGLE_ITEM_CLASS}>
              Available
            </ToggleGroupItem>
            <ToggleGroupItem value={AVAILABILITY.UNAVAILABLE} className={TOGGLE_ITEM_CLASS}>
              Unavailable
            </ToggleGroupItem>
          </ToggleGroup>
        </>
      )}

      <Select value={`${sortBy}:${sortOrder}`} onValueChange={onSortChange}>
        <SelectTrigger aria-label="Sort by" className="min-w-40">
          <SelectValue placeholder="Sort by" />
        </SelectTrigger>
        <SelectContent>
          {sortOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default BookListToolbar;
