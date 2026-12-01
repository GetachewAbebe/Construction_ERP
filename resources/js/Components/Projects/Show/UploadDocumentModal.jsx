import { UploadCloud, XCircle } from 'lucide-react';

export default function UploadDocumentModal({
    docData,
    docErrors,
    docProcessing,
    handleUploadDocument,
    milestones,
    project,
    setDocData,
    setIsDocModalOpen,
}) {
    return (
        <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-blue-900/10 text-blue-900 dark:text-blue-400">
                        <UploadCloud className="w-5 h-5" />
                    </span>
                    <div>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                            Upload Site Blueprint / Drawing
                        </h3>
                        <p className="text-[11px] text-slate-400">
                            Attach engineering drawings for {project.name}
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setIsDocModalOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                    <XCircle className="w-5 h-5" />
                </button>
            </div>

            <form onSubmit={handleUploadDocument} className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Document Title <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. Ground Floor Column Schedule"
                            value={docData.title}
                            onChange={(e) => setDocData('title', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                            required
                        />
                        {docErrors.title && <p className="text-[10px] text-rose-500 mt-1">{docErrors.title}</p>}
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Drawing Code (Optional)
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. DWG-STR-GF-01"
                            value={docData.document_code}
                            onChange={(e) => setDocData('document_code', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Discipline Type <span className="text-rose-500">*</span>
                        </label>
                        <select
                            value={docData.document_type}
                            onChange={(e) => setDocData('document_type', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                            required
                        >
                            <option value="architectural">Architectural Drawings</option>
                            <option value="structural">Structural Blueprints</option>
                            <option value="mep">MEP Drawings</option>
                            <option value="soil_geotechnical">Soil & Geotechnical</option>
                            <option value="boq_spec">BOQ & Tech Specs</option>
                            <option value="contract_agreement">Contract Agreements</option>
                            <option value="as_built">As-Built Drawings</option>
                            <option value="shop_drawing">Shop Drawings</option>
                            <option value="site_submittal">Material Submittals</option>
                            <option value="other">General Documents</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Revision Number
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. Rev 0, Rev 1.1"
                            value={docData.revision_number}
                            onChange={(e) => setDocData('revision_number', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>

                {/* WBS Milestone Link */}
                {milestones.length > 0 && (
                    <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                            Linked WBS Milestone (Optional)
                        </label>
                        <select
                            value={docData.milestone_id}
                            onChange={(e) => setDocData('milestone_id', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="">No Milestone / General Site</option>
                            {milestones.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.wbs_code ? `[${m.wbs_code}] ` : ''}{m.title}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                {/* File Upload Input */}
                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Drawing File (PDF, CAD/DWG, DXF, Images, Docs) <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="file"
                        onChange={(e) => setDocData('file', e.target.files[0])}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-900 file:text-white hover:file:bg-blue-950"
                        required
                    />
                    {docErrors.file && <p className="text-[10px] text-rose-500 mt-1">{docErrors.file}</p>}
                </div>

                {/* Description */}
                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Notes & Revision Details
                    </label>
                    <textarea
                        rows="2"
                        placeholder="Scope changes, consultant remarks, or structural specifications..."
                        value={docData.description}
                        onChange={(e) => setDocData('description', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={() => setIsDocModalOpen(false)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={docProcessing}
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
                    >
                        <UploadCloud className="w-4 h-4" />
                        <span>{docProcessing ? 'Uploading...' : 'Save Blueprint'}</span>
                    </button>
                </div>
            </form>
        </div>
    );
}
