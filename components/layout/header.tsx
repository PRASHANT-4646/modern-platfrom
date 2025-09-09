'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Menu, Search } from 'lucide-react';
import { SearchBar } from '@/components/shared/search-bar';
import { NotificationBell } from '@/components/notifications/notification-bell';
import { UserNav } from '@/components/layout/user-nav';
import { RoleBadge } from '@/components/shared/role-badge';

interface HeaderProps {
  onSearch?: (query: string) => void;
  searchPlaceholder?: string;
  showSearch?: boolean;
}

export function Header({ 
  onSearch, 
  searchPlaceholder = "Search...", 
  showSearch = true 
}: HeaderProps) {
  const { data: session } = useSession();
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const handleSearch = (query: string) => {
    onSearch?.(query);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        {/* Mobile menu */}
        <div className="md:hidden mr-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64">
              <nav className="flex flex-col gap-4 mt-6">
                <Link href="/dashboard" className="font-medium">
                  Dashboard
                </Link>
                <Link href="/queue" className="font-medium">
                  Moderation Queue
                </Link>
                <Link href="/submit" className="font-medium">
                  Submit Content
                </Link>
                {session?.user.role === 'admin' && (
                  <Link href="/admin" className="font-medium">
                    Admin
                  </Link>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>

        {/* Logo */}
        <div className="mr-4 hidden md:flex">
          <Link href="/dashboard" className="flex items-center space-x-2">
            <div className="h-6 w-6 bg-primary rounded-md" />
            <span className="hidden font-bold sm:inline-block">
              Moderation Platform
            </span>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-6 text-sm font-medium">
          <Link href="/dashboard" className="transition-colors hover:text-foreground/80">
            Dashboard
          </Link>
          <Link href="/queue" className="transition-colors hover:text-foreground/80">
            Moderation Queue
          </Link>
          <Link href="/submit" className="transition-colors hover:text-foreground/80">
            Submit Content
          </Link>
          {session?.user.role === 'admin' && (
            <Link href="/admin" className="transition-colors hover:text-foreground/80">
              Admin
            </Link>
          )}
        </nav>

        <div className="flex flex-1 items-center justify-end space-x-2">
          {/* Search - Desktop */}
          {showSearch && onSearch && (
            <div className="hidden md:flex w-full max-w-sm">
              <SearchBar 
                placeholder={searchPlaceholder}
                onSearch={handleSearch}
                className="w-full"
              />
            </div>
          )}

          {/* Search - Mobile */}
          {showSearch && onSearch && (
            <div className="md:hidden">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsSearchOpen(!isSearchOpen)}
              >
                <Search className="h-5 w-5" />
                <span className="sr-only">Search</span>
              </Button>
            </div>
          )}

          {/* Notifications */}
          <NotificationBell />

          {/* User navigation */}
          <UserNav />
        </div>
      </div>

      {/* Mobile search overlay */}
      {isSearchOpen && showSearch && onSearch && (
        <div className="md:hidden p-4 border-t">
          <SearchBar 
            placeholder={searchPlaceholder}
            onSearch={handleSearch}
            className="w-full"
          />
        </div>
      )}
    </header>
  );
}