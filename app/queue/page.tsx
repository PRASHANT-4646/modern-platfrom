'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { QueueTable } from '@/components/moderation/queue-table';
import { FilterSidebar } from '@/components/moderation/filter-sidebar';
import { Pagination } from '@/components/shared/pagination';
import { SearchBar } from '@/components/shared/search-bar';
import { useModeration } from '@/hooks/use-moderation';
import { FilterOptions } from '@/types';
import { Plus, Filter, Download } from 'lucide-react';
import Link from 'next/link';

export default function QueuePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<FilterOptions>({});
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const { items, total, page: currentPage, totalPages, isLoading, error, approve, reject, escalate } = useModeration({
    page,
    limit,
    filters: { ...filters, search: searchQuery },
    sortBy: 'submittedAt',
    sortOrder: 'desc',
  });

  // Redirect if not authenticated or not a moderator/reviewer/admin
  useEffect(() => {
    if (status === 'loading') return;
    
    if (!session) {
      router.push('/auth/login');
      return;
    }

    if (!['reviewer', 'moderator', 'admin'].includes(session.user.role)) {
      router.push('/dashboard');
    }
  }, [session, status, router]);

  if (status === 'loading') {
    return <div>Loading...</div>;
  }

  if (!session || !['reviewer', 'moderator', 'admin'].includes(session.user.role)) {
    return null;
  }

  const handleStatusChange = async (id: string, status: string) => {
    try {
      if (status === 'approved') {
        await approve(id);
      } else if (status === 'rejected') {
        await reject(id);
      } else if (status === 'escalated') {
        await escalate(id);
      }
    } catch (error) {
      console.error('Error changing status:', error);
    }
  };

  const handleFiltersChange = (newFilters: FilterOptions) => {
    setFilters(newFilters);
    setPage(1); // Reset to first page when filters change
  };

  const handleResetFilters = () => {
    setFilters({});
    setSearchQuery('');
    setPage(1);
  };

  const handleExport = () => {
    // Implement export functionality
    console.log('Exporting data with filters:', filters);
  };

  return (
    <div className="flex-1 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Moderation Queue</h1>
          <p className="text-muted-foreground">
            Review and moderate submitted content
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex-1">
              <SearchBar
                placeholder="Search content..."
                onSearch={setSearchQuery}
                defaultValue={searchQuery}
                className="max-w-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className="md:hidden"
              >
                <Filter className="h-4 w-4 mr-2" />
                Filters
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="flex gap-6">
        {/* Filter Sidebar */}
        <div className="hidden md:block">
          <FilterSidebar
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onReset={handleResetFilters}
            className="w-64"
          />
        </div>

        {/* Mobile Filter */}
        {isFilterOpen && (
          <div className="md:hidden fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
            <div className="fixed right-0 top-0 h-full w-80 bg-background border-l">
              <FilterSidebar
                filters={filters}
                onFiltersChange={handleFiltersChange}
                onReset={handleResetFilters}
                isMobile={true}
              />
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1">
          <Card>
            <CardContent className="p-6">
              <QueueTable
                items={items}
                isLoading={isLoading}
                onStatusChange={handleStatusChange}
              />
              
              {items.length > 0 && (
                <div className="mt-6">
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={total}
                    itemsPerPage={limit}
                    onPageChange={setPage}
                    onItemsPerPageChange={setLimit}
                    itemsPerPageOptions={[10, 20, 50, 100]}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}