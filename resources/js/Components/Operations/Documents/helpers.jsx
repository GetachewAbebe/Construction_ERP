import { router } from '@inertiajs/react';

export const handleUpdateStatus = (docId, newStatus) => {
    router.patch(
        `/documents/${docId}/status`,
        { status: newStatus },
        { preserveScroll: true }
    );
};

export const handleDelete = (docId, title) => {
    if (confirm(`Are you sure you want to permanently remove "${title}"?`)) {
        router.delete(`/documents/${docId}`, { preserveScroll: true });
    }
};
