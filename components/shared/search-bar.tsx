'use client';

import { useState, useEffect } from 'react';
import { useDebounce } from '@/hooks/use-debounce';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  placeholder?: string;
  onSearch: (query: string) => void;
  debounceTime?: number;
  className?: string;
  defaultValue?: string;
}

export function SearchBar({
  placeholder = 'Search...',
  onSearch,
  debounceTime = 300,
  className = '',
  defaultValue = '',
}: SearchBarProps) {
  const [query, setQuery] = useState(defaultValue);
  const debouncedQuery = useDebounce(query, debounceTime);

  useEffect(() => {
    onSearch(debouncedQuery);
  }, [debouncedQuery, onSearch]);

  const handleClear = () => {
    setQuery('');
    onSearch('');
  };

  return (
    <div className={`relative flex items-center ${className}`}>
      <Search className="absolute left-3 h-4 w-4 text-muted-foreground" />
      <Input
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="pl-10 pr-10"
      />
      {query && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-1 h-7 w-7"
          onClick={handleClear}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

interface AdvancedSearchBarProps extends SearchBarProps {
  filters?: Record<string, any>;
  onFiltersChange?: (filters: Record<string, any>) => void;
  filterOptions?: {
    key: string;
    label: string;
    type: 'select' | 'checkbox' | 'date';
    options?: { value: string; label: string }[];
  }[];
}

export function AdvancedSearchBar({
  placeholder = 'Search...',
  onSearch,
  onFiltersChange,
  filters = {},
  filterOptions = [],
  debounceTime = 300,
  className = '',
  defaultValue = '',
}: AdvancedSearchBarProps) {
  const [query, setQuery] = useState(defaultValue);
  const [localFilters, setLocalFilters] = useState(filters);
  const [isExpanded, setIsExpanded] = useState(false);
  const debouncedQuery = useDebounce(query, debounceTime);

  useEffect(() => {
    onSearch(debouncedQuery);
  }, [debouncedQuery, onSearch]);

  useEffect(() => {
    onFiltersChange?.(localFilters);
  }, [localFilters, onFiltersChange]);

  const handleFilterChange = (key: string, value: any) => {
    setLocalFilters(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleClear = () => {
    setQuery('');
    setLocalFilters({});
    onSearch('');
    onFiltersChange?.({});
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="relative flex items-center">
        <Search className="absolute left-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-10 pr-20"
        />
        {query && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-11 h-7 w-7"
            onClick={handleClear}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          className="absolute right-1 h-7"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          Filters
        </Button>
      </div>

      {isExpanded && filterOptions.length > 0 && (
        <div className="p-4 border rounded-md bg-muted/50 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filterOptions.map((filter) => (
              <div key={filter.key} className="space-y-2">
                <label className="text-sm font-medium">{filter.label}</label>
                {filter.type === 'select' && filter.options && (
                  <select
                    className="w-full p-2 border rounded-md"
                    value={localFilters[filter.key] || ''}
                    onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                  >
                    <option value="">All</option>
                    {filter.options.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                )}
                {filter.type === 'checkbox' && filter.options && (
                  <div className="space-y-1">
                    {filter.options.map(option => (
                      <label key={option.value} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={Array.isArray(localFilters[filter.key]) 
                            ? localFilters[filter.key].includes(option.value)
                            : false
                          }
                          onChange={(e) => {
                            const currentValues = Array.isArray(localFilters[filter.key]) 
                              ? localFilters[filter.key] 
                              : [];
                            if (e.target.checked) {
                              handleFilterChange(filter.key, [...currentValues, option.value]);
                            } else {
                              handleFilterChange(
                                filter.key, 
                                currentValues.filter(v => v !== option.value)
                              );
                            }
                          }}
                          className="rounded"
                        />
                        <span className="text-sm">{option.label}</span>
                      </label>
                    ))}
                  </div>
                )}
                {filter.type === 'date' && (
                  <Input
                    type="date"
                    value={localFilters[filter.key] || ''}
                    onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                  />
                )}
              </div>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={handleClear}>
            Clear All Filters
          </Button>
        </div>
      )}
    </div>
  );
}