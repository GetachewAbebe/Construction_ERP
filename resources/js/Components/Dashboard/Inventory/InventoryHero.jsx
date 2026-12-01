import { Plus, Repeat } from 'lucide-react';
import Button from '@/Components/ui/Button';
import PageHeader from '@/Components/ui/PageHeader';

export default function InventoryHero() {
    return (
        <PageHeader
            title="Inventory"
            description="Stock levels, loans and the equipment fleet."
            actions={(
                <>
                    <Button href="/inventory/loans/create" variant="secondary" icon={Repeat}>Equipment loan</Button>
                    <Button href="/inventory/items/create" icon={Plus}>Stock item</Button>
                </>
            )}
        />
    );
}
