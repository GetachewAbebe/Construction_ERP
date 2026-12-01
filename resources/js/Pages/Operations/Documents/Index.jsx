import { useState } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    FileText,
    UploadCloud,
    Building2,
    FileCode,
    FileSpreadsheet,
    FileCheck,
    Compass,
    HardHat,
    Layers,
} from 'lucide-react';
import DocumentFilters from '@/Components/Operations/Documents/DocumentFilters';
import DocumentGrid from '@/Components/Operations/Documents/DocumentGrid';
import DocumentMetrics from '@/Components/Operations/Documents/DocumentMetrics';
import UploadDocumentModal from '@/Components/Operations/Documents/UploadDocumentModal';

export default function Index({ documents, projects = [], filters = {}, stats = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedProject, setSelectedProject] = useState(filters.project_id || '');
    const [selectedType, setSelectedType] = useState(filters.document_type || '');
    const [selectedStatus, setSelectedStatus] = useState(filters.status || '');
    const [isUploadOpen, setIsUploadOpen] = useState(false);
    const [targetUploadProject, setTargetUploadProject] = useState(projects[0]?.id || '');

    const documentTypes = [
        { id: 'architectural', label: 'Architectural Drawings', icon: Compass, color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
        { id: 'structural', label: 'Structural Blueprints', icon: Layers, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
        { id: 'mep', label: 'MEP (Mechanical, Electrical, Plumbing)', icon: FileCode, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
        { id: 'soil_geotechnical', label: 'Soil & Geotechnical Reports', icon: HardHat, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
        { id: 'boq_spec', label: 'BOQ & Technical Specs', icon: FileSpreadsheet, color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20' },
        { id: 'contract_agreement', label: 'Contracts & Agreements', icon: FileCheck, color: 'text-rose-400 bg-rose-500/10 border-rose-500/20' },
        { id: 'as_built', label: 'As-Built Drawings', icon: Building2, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' },
        { id: 'shop_drawing', label: 'Fabrication & Shop Drawings', icon: Layers, color: 'text-orange-400 bg-orange-500/10 border-orange-500/20' },
        { id: 'site_submittal', label: 'Site Material Submittals', icon: FileText, color: 'text-teal-400 bg-teal-500/10 border-teal-500/20' },
        { id: 'other', label: 'General Project Documents', icon: FileText, color: 'text-slate-400 bg-slate-500/10 border-slate-500/20' },
    ];

    const {
        data: uploadData,
        setData: setUploadData,
        post: postUpload,
        processing: uploadProcessing,
        errors: uploadErrors,
        reset: resetUpload,
    } = useForm({
        project_id: projects[0]?.id || '',
        title: '',
        document_code: '',
        document_type: 'architectural',
        revision_number: 'Rev 0',
        file: null,
        description: '',
    });

    const handleFilterChange = (e) => {
        e.preventDefault();
        router.get(
            '/operations/documents',
            {
                search,
                project_id: selectedProject,
                document_type: selectedType,
                status: selectedStatus,
            },
            { preserveState: true }
        );
    };

    const handleResetFilters = () => {
        setSearch('');
        setSelectedProject('');
        setSelectedType('');
        setSelectedStatus('');
        router.get('/operations/documents');
    };

    const handleUploadSubmit = (e) => {
        e.preventDefault();
        const pId = uploadData.project_id || targetUploadProject;
        if (!pId) return;

        postUpload(`/projects/${pId}/documents`, {
            preserveScroll: true,
            onSuccess: () => {
                setIsUploadOpen(false);
                resetUpload();
            },
        });
    };

    const getTypeMeta = (typeId) => {
        return (
            documentTypes.find((t) => t.id === typeId) || {
                label: typeId || 'Document',
                icon: FileText,
                color: 'text-slate-400 bg-slate-500/10 border-slate-500/20',
            }
        );
    };

    return (
        <AuthenticatedLayout title="Engineering Blueprints & Documents (EDMS)" header="Operations">
            <Head title="Engineering Blueprints & Documents (EDMS) - Natanem ERP" />

            <div className="space-y-6">
                {/* Header & Upload Action */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="p-2 rounded-xl bg-blue-600/10 text-blue-500 border border-blue-500/20">
                                <Compass className="w-5 h-5" />
                            </span>
                            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                                Engineering Blueprints & Documents (EDMS)
                            </h1>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
                                Version Controlled
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            Central repository for CAD drawings, architectural models, structural blueprints, and site submittals with Dual-Calendar tracking.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsUploadOpen(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all cursor-pointer shrink-0"
                    >
                        <UploadCloud className="w-4 h-4" />
                        <span>Upload Blueprint / Drawing</span>
                    </button>
                </div>

                {/* KPI Metrics */}
                <DocumentMetrics stats={stats} />

                {/* Filter and Search Bar */}
                <DocumentFilters
                    documentTypes={documentTypes}
                    handleFilterChange={handleFilterChange}
                    handleResetFilters={handleResetFilters}
                    projects={projects}
                    search={search}
                    selectedProject={selectedProject}
                    selectedStatus={selectedStatus}
                    selectedType={selectedType}
                    setSearch={setSearch}
                    setSelectedProject={setSelectedProject}
                    setSelectedStatus={setSelectedStatus}
                    setSelectedType={setSelectedType}
                />

                {/* Documents Grid / Table */}
                {documents.data.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center bg-white/50 dark:bg-slate-900/50">
                        <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                            No engineering documents found
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                            Upload your project blueprints, architectural schematics, structural designs, or site submittals to track revisions.
                        </p>
                        <button
                            type="button"
                            onClick={() => setIsUploadOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                        >
                            <UploadCloud className="w-4 h-4" />
                            <span>Upload First Document</span>
                        </button>
                    </div>
                ) : (
                    <DocumentGrid documents={documents} getTypeMeta={getTypeMeta} />
                )}

                {/* Pagination */}
                {documents.links && documents.links.length > 3 && (
                    <div className="flex items-center justify-center gap-1 pt-4">
                        {documents.links.map((link, idx) => (
                            <Link
                                key={idx}
                                href={link.url || '#'}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                                    link.active
                                        ? 'bg-blue-600 text-white font-bold'
                                        : link.url
                                        ? 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        : 'text-slate-400 cursor-not-allowed'
                                }`}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* UPLOAD BLUEPRINT MODAL */}
            {isUploadOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
                    <UploadDocumentModal
                        documentTypes={documentTypes}
                        handleUploadSubmit={handleUploadSubmit}
                        projects={projects}
                        setIsUploadOpen={setIsUploadOpen}
                        setTargetUploadProject={setTargetUploadProject}
                        setUploadData={setUploadData}
                        uploadData={uploadData}
                        uploadErrors={uploadErrors}
                        uploadProcessing={uploadProcessing}
                    />
                </div>
            )}
        </AuthenticatedLayout>
    );
}
