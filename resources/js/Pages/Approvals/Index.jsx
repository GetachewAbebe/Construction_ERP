import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ApprovalList from '@/Components/Dashboard/Admin/ApprovalList';
import Card from '@/Components/ui/Card';
import PageHeader from '@/Components/ui/PageHeader';

export default function Index({ approvals }) {
    return (
        <AuthenticatedLayout title="Approvals">
            <div className="space-y-6 max-w-3xl">
                <PageHeader title="Approvals" description="Documents you may decide on. Requests you raised yourself go to someone else." />
                <Card flush><ApprovalList approvals={approvals} /></Card>
            </div>
        </AuthenticatedLayout>
    );
}
