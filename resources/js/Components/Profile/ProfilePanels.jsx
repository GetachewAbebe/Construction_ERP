import EditPanel from '@/Components/Profile/EditPanel';
import OverviewPanel from '@/Components/Profile/OverviewPanel';
import SecurityPanel from '@/Components/Profile/SecurityPanel';

export default function ProfilePanels({
    activeTab,
    avatarPreview,
    avatarUrl,
    copied,
    editData,
    errors,
    handleCopyEmail,
    handleFileChange,
    handleSaveProfile,
    initials,
    processing,
    responsibilities,
    setActiveTab,
    setEditData,
    user,
}) {
    return (
        <div className="lg:col-span-8">
            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
                <OverviewPanel copied={copied} handleCopyEmail={handleCopyEmail} setActiveTab={setActiveTab} user={user} />
            )}

            {/* TAB 2: IN-PLACE EDIT PROFILE FORM */}
            {activeTab === 'edit' && (
                <EditPanel
                    avatarPreview={avatarPreview}
                    avatarUrl={avatarUrl}
                    editData={editData}
                    errors={errors}
                    handleFileChange={handleFileChange}
                    handleSaveProfile={handleSaveProfile}
                    initials={initials}
                    processing={processing}
                    setActiveTab={setActiveTab}
                    setEditData={setEditData}
                />
            )}

            {/* TAB 3: SECURITY & PERMISSIONS */}
            {activeTab === 'security' && (
                <SecurityPanel
                    editData={editData}
                    handleSaveProfile={handleSaveProfile}
                    processing={processing}
                    responsibilities={responsibilities}
                    setEditData={setEditData}
                    user={user}
                />
            )}
        </div>
    );
}
