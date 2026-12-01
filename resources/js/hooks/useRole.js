import { usePage } from '@inertiajs/react';

/**
 * The signed-in user's role area, as decided by the server from Spatie roles.
 * Use this instead of inspecting role names in components.
 */
export default function useRole() {
    const user = usePage().props.auth?.user ?? null;
    const area = user?.area ?? null;

    return {
        user,
        area,
        label: user?.roleLabel || 'Authorized User',
        isAdmin: area === 'admin',
        isHr: area === 'hr',
        isInventory: area === 'inventory',
        isFinance: area === 'finance',
    };
}
