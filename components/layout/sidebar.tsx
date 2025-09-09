'use client';

import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { 
  LayoutDashboard, 
  List, 
  Plus, 
  Settings, 
  Shield,
  User,
  BarChart3
} from 'lucide-react';
import { RoleBadge } from '@/components/shared/role-badge';

interface SidebarProps {
  className?: string;
}

const navigationItems = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    roles: ['submitter', 'reviewer', 'moderator', 'admin'],
  },
  {
    name: 'Moderation Queue',
    href: '/queue',
    icon: List,
    roles: ['reviewer', 'moderator', 'admin'],
  },
  {
    name: 'Submit Content',
    href: '/submit',
    icon: Plus,
    roles: ['submitter', 'reviewer', 'moderator', 'admin'],
  },
  {
    name: 'Analytics',
    href: '/analytics',
    icon: BarChart3,
    roles: ['moderator', 'admin'],
  },
  {
    name: 'Admin',
    href: '/admin',
    icon: Shield,
    roles: ['admin'],
  },
  {
    name: 'Profile',
    href: '/profile',
    icon: User,
    roles: ['submitter', 'reviewer', 'moderator', 'admin'],
  },
];

export function Sidebar({ className }: SidebarProps) {
  const { data: session } = useSession();
  const pathname = usePathname();

  if (!session) return null;

  const userRole = session.user.role;
  const filteredNavigation = navigationItems.filter(item => 
    item.roles.includes(userRole)
  );

  return (
    <div className={cn("pb-12", className)}>
      <div className="space-y-4 py-4">
        <div className="px-4 py-2">
          <h2 className="mb-2 px-2 text-lg font-semibold tracking-tight">
            Navigation
          </h2>
          <div className="space-y-1">
            {filteredNavigation.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              
              return (
                <Button
                  key={item.name}
                  variant={isActive ? "secondary" : "ghost"}
                  className="w-full justify-start"
                  asChild
                >
                  <Link href={item.href}>
                    <Icon className="mr-2 h-4 w-4" />
                    {item.name}
                  </Link>
                </Button>
              );
            })}
          </div>
        </div>

        <div className="px-4 py-2">
          <h2 className="mb-2 px-2 text-lg font-semibold tracking-tight">
            User Info
          </h2>
          <div className="rounded-md border p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Role</span>
              <RoleBadge role={userRole} size="sm" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Status</span>
              <span className="text-sm text-muted-foreground">
                {session.user.emailVerified ? 'Verified' : 'Pending'}
              </span>
            </div>
          </div>
        </div>

        <div className="px-4 py-2">
          <Button variant="outline" className="w-full justify-start" asChild>
            <Link href="/settings">
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

// Mobile sidebar variant
export function MobileSidebar() {
  return (
    <div className="md:hidden">
      <Sidebar className="w-full" />
    </div>
  );
}