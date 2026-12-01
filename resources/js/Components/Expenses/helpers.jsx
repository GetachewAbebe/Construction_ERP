import { router } from '@inertiajs/react';

export const handleDelete = (id) => {
    if (confirm('Delete this expenditure entry? Budget funds will be recovered.')) {
        router.delete(`/finance/expenses/${id}`);
    }
};

export const formatCurrency = (val) => {
    return Number(val || 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
};

export const formatShortCurrency = (val) => {
    const num = Number(val || 0);
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M ETB`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k ETB`;
    return `${num.toLocaleString()} ETB`;
};
