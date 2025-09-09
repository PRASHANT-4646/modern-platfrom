import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface RoleBadgeProps {
  role: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function RoleBadge({ role, className = '', size = 'md' }: RoleBadgeProps) {
  const getRoleConfig = (role: string) => {
    switch (role.toLowerCase()) {
      case 'admin':
        return {
          label: 'Admin',
          variant: 'destructive' as const,
          className: 'bg-red-100 text-red-800 border-red-200 hover:bg-red-100',
        };
      case 'moderator':
        return {
          label: 'Moderator',
          variant: 'default' as const,
          className: 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100',
        };
      case 'reviewer':
        return {
          label: 'Reviewer',
          variant: 'secondary' as const,
          className: 'bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-100',
        };
      case 'submitter':
        return {
          label: 'Submitter',
          variant: 'outline' as const,
          className: 'bg-green-100 text-green-800 border-green-200 hover:bg-green-100',
        };
      default:
        return {
          label: role,
          variant: 'outline' as const,
          className: 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-100',
        };
    }
  };

  const getSizeClass = (size: string) => {
    switch (size) {
      case 'sm':
        return 'text-xs px-2 py-0.5';
      case 'lg':
        return 'text-base px-3 py-1';
      default:
        return 'text-sm px-2.5 py-0.5';
    }
  };

  const config = getRoleConfig(role);
  const sizeClass = getSizeClass(size);

  return (
    <Badge
      variant={config.variant}
      className={cn(
        'font-medium capitalize border',
        sizeClass,
        config.className,
        className
      )}
    >
      {config.label}
    </Badge>
  );
}

interface RoleBadgesListProps {
  roles: string[];
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  maxDisplay?: number;
}

export function RoleBadgesList({ 
  roles, 
  className = '', 
  size = 'md', 
  maxDisplay = 3 
}: RoleBadgesListProps) {
  if (!roles || roles.length === 0) {
    return null;
  }

  const displayedRoles = roles.slice(0, maxDisplay);
  const hiddenRolesCount = roles.length - maxDisplay;

  return (
    <div className={cn('flex flex-wrap gap-1', className)}>
      {displayedRoles.map((role, index) => (
        <RoleBadge key={index} role={role} size={size} />
      ))}
      {hiddenRolesCount > 0 && (
        <Badge
          variant="outline"
          className={cn(
            'bg-muted text-muted-foreground border-muted-foreground/20',
            size === 'sm' ? 'text-xs px-2 py-0.5' : 
            size === 'lg' ? 'text-base px-2 py-1' : 'text-sm px-2 py-0.5'
          )}
        >
          +{hiddenRolesCount}
        </Badge>
      )}
    </div>
  );
}