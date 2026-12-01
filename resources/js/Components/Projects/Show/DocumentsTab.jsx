import { Archive, CheckCircle2, Compass, Download, FolderKanban, Trash2, UploadCloud } from 'lucide-react';
import CalendarDate from '@/Components/CalendarDate';
import { handleDeleteDoc, handleUpdateDocStatus } from '@/Components/Projects/Show/helpers';

export default function DocumentsTab({ documents, setIsDocModalOpen }) {
    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Project Blueprints & Technical Drawings
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Approved engineering schematics, CAD revisions, and consultant submittals with Dual-Calendar tracking.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setIsDocModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer shrink-0"
                >
                    <UploadCloud className="w-4 h-4" />
                    <span>Upload Blueprint</span>
                </button>
            </div>

            {documents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center bg-white/50 dark:bg-slate-900/50">
                    <Compass className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                        No Blueprints Registered for this Site
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                        Upload architectural layouts, structural reinforcement plans, MEP drawings, or site submittals.
                    </p>
                    <button
                        type="button"
                        onClick={() => setIsDocModalOpen(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-sm cursor-pointer"
                    >
                        <UploadCloud className="w-4 h-4" />
                        <span>Upload First Blueprint</span>
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {documents.map((doc) => (
                        <div
                            key={doc.id}
                            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-blue-500/40 transition-all"
                        >
                            <div className="space-y-3">
                                {/* Badges */}
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5">
                                        <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                                            {doc.document_type.replace('_', ' ')}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                            {doc.revision_number}
                                        </span>
                                    </div>

                                    <span
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold capitalize ${
                                            doc.status === 'approved'
                                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900'
                                                : doc.status === 'under_review'
                                                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                        }`}
                                    >
                                        {doc.status.replace('_', ' ')}
                                    </span>
                                </div>

                                {/* Code & Title */}
                                <div>
                                    <div className="text-[11px] font-mono font-bold text-blue-600 dark:text-blue-400">
                                        {doc.document_code}
                                    </div>
                                    <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 mt-0.5">
                                        {doc.title}
                                    </h4>
                                </div>

                                {/* Milestone Link if any */}
                                {doc.milestone && (
                                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 truncate">
                                        <FolderKanban className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                        <span className="truncate">WBS: {doc.milestone.title}</span>
                                    </div>
                                )}

                                {/* Metadata */}
                                <div className="bg-slate-50 dark:bg-slate-800/40 rounded-xl p-2.5 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
                                    <div className="flex items-center justify-between">
                                        <span>File:</span>
                                        <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[150px]" title={doc.file_name}>
                                            {doc.file_name}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span>Size / By:</span>
                                        <span>{doc.formatted_file_size} • {doc.uploader?.name || 'User'}</span>
                                    </div>
                                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/50 dark:border-slate-700/50">
                                        <span>Registered:</span>
                                        <CalendarDate date={doc.created_at} className="font-semibold text-slate-700 dark:text-slate-300" />
                                    </div>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
                                <a
                                    href={`/documents/${doc.id}/download`}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs transition-colors shadow-xs"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Download</span>
                                </a>

                                <div className="flex items-center gap-1">
                                    {doc.status !== 'approved' && (
                                        <button
                                            type="button"
                                            onClick={() => handleUpdateDocStatus(doc.id, 'approved')}
                                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors"
                                            title="Approve Blueprint"
                                        >
                                            <CheckCircle2 className="w-4 h-4" />
                                        </button>
                                    )}

                                    {doc.status !== 'superseded' && (
                                        <button
                                            type="button"
                                            onClick={() => handleUpdateDocStatus(doc.id, 'superseded')}
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                            title="Mark Superseded"
                                        >
                                            <Archive className="w-4 h-4" />
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => handleDeleteDoc(doc.id, doc.title)}
                                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                                        title="Delete Blueprint"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
