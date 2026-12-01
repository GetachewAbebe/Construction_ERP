import { Archive, Building2, CheckCircle2, Download, FolderKanban, Trash2 } from 'lucide-react';
import CalendarDate from '@/Components/CalendarDate';
import { handleDelete, handleUpdateStatus } from '@/Components/Operations/Documents/helpers';

export default function DocumentGrid({ documents, getTypeMeta }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.data.map((doc) => {
                const meta = getTypeMeta(doc.document_type);
                const MetaIcon = meta.icon;

                return (
                    <div
                        key={doc.id}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:border-blue-500/40 dark:hover:border-blue-500/40 transition-all flex flex-col justify-between"
                    >
                        <div className="space-y-3">
                            {/* Top Badge Row */}
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold border ${meta.color}`}>
                                        <MetaIcon className="w-3 h-3" />
                                        <span>{meta.label}</span>
                                    </span>
                                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                        {doc.revision_number}
                                    </span>
                                </div>

                                <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold capitalize ${
                                        doc.status === 'approved'
                                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900'
                                            : doc.status === 'under_review'
                                            ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900'
                                            : doc.status === 'superseded'
                                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'
                                            : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900'
                                    }`}
                                >
                                    {doc.status.replace('_', ' ')}
                                </span>
                            </div>

                            {/* Drawing Code & Title */}
                            <div>
                                <div className="text-[11px] font-mono font-bold text-blue-600 dark:text-blue-400">
                                    {doc.document_code}
                                </div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 mt-0.5" title={doc.title}>
                                    {doc.title}
                                </h3>
                            </div>

                            {/* Project and Milestone */}
                            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                                <div className="flex items-center gap-1.5 truncate">
                                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">
                                        {doc.project?.name || 'Project'}
                                    </span>
                                </div>
                                {doc.milestone && (
                                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                                        <FolderKanban className="w-3 h-3 text-slate-400 shrink-0" />
                                        <span className="truncate">WBS: {doc.milestone.title}</span>
                                    </div>
                                )}
                            </div>

                            {/* File Metadata & Dual Calendar Display */}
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

                        {/* Action Bar */}
                        <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
                            <a
                                href={`/documents/${doc.id}/download`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors shadow-xs"
                            >
                                <Download className="w-3.5 h-3.5" />
                                <span>Download</span>
                            </a>

                            <div className="flex items-center gap-1">
                                {doc.status !== 'approved' && (
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateStatus(doc.id, 'approved')}
                                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors"
                                        title="Approve for Construction"
                                    >
                                        <CheckCircle2 className="w-4 h-4" />
                                    </button>
                                )}

                                {doc.status !== 'superseded' && (
                                    <button
                                        type="button"
                                        onClick={() => handleUpdateStatus(doc.id, 'superseded')}
                                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                        title="Mark as Superseded"
                                    >
                                        <Archive className="w-4 h-4" />
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => handleDelete(doc.id, doc.title)}
                                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                                    title="Delete Document"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
