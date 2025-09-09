import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  BarChart3, 
  FileText, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Plus,
  Clock,
  User
} from 'lucide-react';
import Link from 'next/link';
import { RoleBadge } from '@/components/shared/role-badge';

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }

  // Fetch stats based on user role
  let stats;
  let recentContent;
  let userStats;

  if (['reviewer', 'moderator', 'admin'].includes(session.user.role)) {
    // Moderator/Admin dashboard
    [stats, recentContent] = await Promise.all([
      // Global stats
      db.$transaction([
        db.content.count(),
        db.content.count({ where: { status: 'pending' } }),
        db.content.count({ where: { status: 'approved' } }),
        db.content.count({ where: { status: 'rejected' } }),
        db.content.count({ where: { status: 'escalated' } }),
        db.user.count({ where: { role: { in: ['moderator', 'admin'] } } }),
      ]),
      // Recent content
      db.content.findMany({
        where: {
          OR: [
            { status: 'pending' },
            { status: 'escalated' }
          ]
        },
        include: {
          submittedByUser: {
            select: {
              name: true,
              image: true,
            },
          },
        },
        orderBy: { submittedAt: 'desc' },
        take: 5,
      }),
    ]);
  } else {
    // Submitter dashboard
    [stats, recentContent, userStats] = await Promise.all([
      // User-specific stats
      db.$transaction([
        db.content.count({ where: { submittedBy: session.user.id } }),
        db.content.count({ where: { submittedBy: session.user.id, status: 'pending' } }),
        db.content.count({ where: { submittedBy: session.user.id, status: 'approved' } }),
        db.content.count({ where: { submittedBy: session.user.id, status: 'rejected' } }),
        db.content.count({ where: { submittedBy: session.user.id, status: 'escalated' } }),
      ]),
      // User's recent content
      db.content.findMany({
        where: { submittedBy: session.user.id },
        orderBy: { submittedAt: 'desc' },
        take: 5,
      }),
      // User performance stats
      db.content.aggregate({
        where: { submittedBy: session.user.id },
        _count: { id: true },
        _avg: {
          submittedAt: true,
        },
      }),
    ]);
  }

  const [total, pending, approved, rejected, escalated, moderators = 0] = stats;

  const StatCard = ({ 
    title, 
    value, 
    icon: Icon, 
    trend, 
    description 
  }: { 
    title: string;
    value: number;
    icon: any;
    trend?: 'up' | 'down';
    description?: string;
  }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="flex-1 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {session.user.name}! Here's what's happening.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <RoleBadge role={session.user.role} />
          <Button asChild>
            <Link href="/submit">
              <Plus className="h-4 w-4 mr-2" />
              Submit Content
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Content"
          value={total}
          icon={FileText}
          description="All submissions"
        />
        <StatCard
          title="Pending Review"
          value={pending}
          icon={Clock}
          description="Awaiting moderation"
        />
        <StatCard
          title="Approved"
          value={approved}
          icon={CheckCircle}
          description="Accepted content"
        />
        <StatCard
          title="Rejected"
          value={rejected}
          icon={XCircle}
          description="Declined content"
        />
        {['reviewer', 'moderator', 'admin'].includes(session.user.role) && (
          <>
            <StatCard
              title="Escalated"
              value={escalated}
              icon={AlertCircle}
              description="Needs attention"
            />
            <StatCard
              title="Moderators"
              value={moderators}
              icon={User}
              description="Active team members"
            />
          </>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        {/* Recent Activity */}
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              {['reviewer', 'moderator', 'admin'].includes(session.user.role)
                ? 'Latest submissions requiring attention'
                : 'Your recent submissions'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentContent.map((content) => (
                <div key={content.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className={`p-2 rounded-lg ${
                      content.status === 'pending' ? 'bg-blue-100 text-blue-800' :
                      content.status === 'approved' ? 'bg-green-100 text-green-800' :
                      content.status === 'rejected' ? 'bg-red-100 text-red-800' :
                      'bg-orange-100 text-orange-800'
                    }`}>
                      {content.status === 'pending' && <Clock className="h-4 w-4" />}
                      {content.status === 'approved' && <CheckCircle className="h-4 w-4" />}
                      {content.status === 'rejected' && <XCircle className="h-4 w-4" />}
                      {content.status === 'escalated' && <AlertCircle className="h-4 w-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{content.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(content.submittedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="capitalize">
                    {content.status}
                  </Badge>
                </div>
              ))}
              {recentContent.length === 0 && (
                <p className="text-center text-muted-foreground py-8">
                  No recent activity
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* User Stats / Quick Actions */}
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>
              {['reviewer', 'moderator', 'admin'].includes(session.user.role)
                ? 'Quick Actions'
                : 'Your Performance'
              }
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {['reviewer', 'moderator', 'admin'].includes(session.user.role) ? (
              <div className="space-y-4">
                <Button asChild className="w-full">
                  <Link href="/queue">
                    <FileText className="h-4 w-4 mr-2" />
                    View Moderation Queue
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link href="/analytics">
                    <BarChart3 className="h-4 w-4 mr-2" />
                    View Analytics
                  </Link>
                </Button>
                {session.user.role === 'admin' && (
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/admin">
                      <User className="h-4 w-4 mr-2" />
                      Admin Panel
                    </Link>
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Approval Rate</span>
                    <span>{total > 0 ? Math.round((approved / total) * 100) : 0}%</span>
                  </div>
                  <Progress value={total > 0 ? (approved / total) * 100 : 0} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-700">{approved}</div>
                    <div className="text-sm text-green-600">Approved</div>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <div className="text-2xl font-bold text-red-700">{rejected}</div>
                    <div className="text-sm text-red-600">Rejected</div>
                  </div>
                </div>
                <Button asChild className="w-full">
                  <Link href="/submit">
                    <Plus className="h-4 w-4 mr-2" />
                    Submit New Content
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}