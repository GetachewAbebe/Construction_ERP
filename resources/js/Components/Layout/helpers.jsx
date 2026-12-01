import { router } from '@inertiajs/react';

export const handleLogout = (e) => {
    e.preventDefault();
    router.post('/logout');
};
