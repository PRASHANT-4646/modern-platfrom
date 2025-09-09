import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { SubmissionForm } from '@/components/moderation/submission-form';

export default async function SubmitPage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect('/auth/login');
  }

  return (
    <div className="flex-1 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Submit Content</h1>
          <p className="text-muted-foreground">
            Submit new content for moderation and review
          </p>
        </div>
      </div>

      <SubmissionForm />
    </div>
  );
}