import { router } from '@inertiajs/react';

export const handleDelete = (worker) => {
    if (confirm(`Are you sure you want to remove worker ${worker.full_name} (${worker.worker_code})?`)) {
        router.delete(`/labor/workers/${worker.id}`);
    }
};
