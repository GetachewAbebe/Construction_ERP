import { UploadCloud, X } from 'lucide-react';

export default function UploadDocumentModal({
    documentTypes,
    handleUploadSubmit,
    projects,
    setIsUploadOpen,
    setTargetUploadProject,
    setUploadData,
    uploadData,
    uploadErrors,
    uploadProcessing,
}) {
    return (
        <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-blue-600/10 text-blue-500">
                        <UploadCloud className="w-5 h-5" />
                    </span>
                    <div>
                        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                            Upload Engineering Blueprint
                        </h2>
                        <p className="text-xs text-slate-400">
                            Attach drawings with version control & Ethiopian calendar stamps
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setIsUploadOpen(false)}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 pt-4">
                {/* Project Picker */}
                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Project Site <span className="text-rose-500">*</span>
                    </label>
                    <select
                        value={uploadData.project_id}
                        onChange={(e) => {
                            setUploadData('project_id', e.target.value);
                            setTargetUploadProject(e.target.value);
                        }}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                        required
                    >
                        {projects.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Title & Document Code */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Document Title <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. Foundation Footing Reinforcement"
                            value={uploadData.title}
                            onChange={(e) => setUploadData('title', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                            required
                        />
                        {uploadErrors.title && (
                            <p className="text-[10px] text-rose-500 mt-1">{uploadErrors.title}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Drawing Code (Optional)
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. DWG-STR-F1-002"
                            value={uploadData.document_code}
                            onChange={(e) => setUploadData('document_code', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>

                {/* Discipline Type & Revision */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Discipline Type <span className="text-rose-500">*</span>
                        </label>
                        <select
                            value={uploadData.document_type}
                            onChange={(e) => setUploadData('document_type', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                            required
                        >
                            {documentTypes.map((t) => (
                                <option key={t.id} value={t.id}>
                                    {t.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Revision Number
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. Rev 0, Rev A, Rev 1.2"
                            value={uploadData.revision_number}
                            onChange={(e) => setUploadData('revision_number', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>

                {/* File Upload Input */}
                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        File Attachment (PDF, CAD/DWG, DXF, ZIP, Images, Docs) <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="file"
                        onChange={(e) => setUploadData('file', e.target.files[0])}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                        required
                    />
                    {uploadErrors.file && (
                        <p className="text-[10px] text-rose-500 mt-1">{uploadErrors.file}</p>
                    )}
                </div>

                {/* Description */}
                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Engineering Notes / Revision Remarks
                    </label>
                    <textarea
                        rows="2"
                        placeholder="Enter revision scope, consultant approval notes, or site instructions..."
                        value={uploadData.description}
                        onChange={(e) => setUploadData('description', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                {/* Submit & Cancel */}
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={() => setIsUploadOpen(false)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={uploadProcessing}
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
                    >
                        <UploadCloud className="w-4 h-4" />
                        <span>{uploadProcessing ? 'Uploading...' : 'Save & Register Document'}</span>
                    </button>
                </div>
            </form>
        </div>
    );
}
