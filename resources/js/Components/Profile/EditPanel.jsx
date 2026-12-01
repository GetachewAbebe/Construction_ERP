import { AlertCircle, Edit3, Save } from 'lucide-react';

export default function EditPanel({
    avatarPreview,
    avatarUrl,
    editData,
    errors,
    handleFileChange,
    handleSaveProfile,
    initials,
    processing,
    setActiveTab,
    setEditData,
}) {
    return (
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-6">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                        <Edit3 className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="font-bold text-base text-slate-900 dark:text-white">
                            Edit Identity &amp; Profile Details
                        </h3>
                        <p className="text-[11px] text-slate-400">Update your official contact credentials and upload avatar picture</p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setActiveTab('overview')}
                    className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                    Cancel
                </button>
            </div>

            {Object.keys(errors).length > 0 && (
                <div className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 text-xs font-semibold border border-rose-200 dark:border-rose-800/60 flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                        <span className="font-bold block">Validation Error:</span>
                        <span className="text-[11px] block mt-0.5">{Object.values(errors)[0]}</span>
                    </div>
                </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-6">
                {/* Avatar Upload with Live Preview */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 flex items-center gap-5">
                    {avatarPreview || avatarUrl ? (
                        <img
                            src={avatarPreview || avatarUrl}
                            alt="Preview"
                            className="w-16 h-16 rounded-2xl object-cover ring-2 ring-blue-500 shadow-md shrink-0"
                        />
                    ) : (
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-slate-950 font-black text-xl flex items-center justify-center shrink-0">
                            {initials}
                        </div>
                    )}

                    <div className="flex-1 min-w-0">
                        <label className="block text-xs font-bold text-slate-900 dark:text-white mb-1">
                            Profile Picture
                        </label>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                            Upload JPG, PNG or WebP image up to 2MB.
                        </p>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {/* Name */}
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                            Full Name
                        </label>
                        <input
                            type="text"
                            value={editData.name}
                            onChange={(e) => setEditData('name', e.target.value)}
                            required
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-600 outline-none"
                        />
                    </div>

                    {/* Email */}
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                            Corporate Email
                        </label>
                        <input
                            type="email"
                            value={editData.email}
                            onChange={(e) => setEditData('email', e.target.value)}
                            required
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-600 outline-none"
                        />
                    </div>

                    {/* Phone */}
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                            Phone Number
                        </label>
                        <input
                            type="text"
                            value={editData.phone_number}
                            onChange={(e) => setEditData('phone_number', e.target.value)}
                            placeholder="+251 9XX XXX XXX"
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-600 outline-none"
                        />
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-3 pt-5 border-t border-slate-100 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={() => setActiveTab('overview')}
                        className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all disabled:opacity-50 cursor-pointer"
                    >
                        <Save className="w-4 h-4" />
                        <span>{processing ? 'Saving...' : 'Save Profile Changes'}</span>
                    </button>
                </div>
            </form>
        </div>
    );
}
