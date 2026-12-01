<?php

declare(strict_types=1);

namespace App\Http\Controllers\Operations;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operations\StoreDailyReportRequest;
use App\Models\DailyProgressReport;
use App\Models\Project;
use App\Services\PrivateFiles;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DailyReportController extends Controller
{
    public function index(Request $request): Response
    {
        $query = DailyProgressReport::with(['project', 'author']);

        if ($request->filled('q')) {
            $q = $request->q;
            $query->where(function ($sub) use ($q) {
                $sub->where('work_performed', 'like', "%{$q}%")
                    ->orWhere('materials_received', 'like', "%{$q}%")
                    ->orWhere('machinery_deployed', 'like', "%{$q}%");
            });
        }

        if ($request->filled('project_id')) {
            $query->where('project_id', $request->project_id);
        }

        if ($request->filled('date')) {
            $query->whereDate('report_date', $request->date);
        }

        $reports = $query->latest('report_date')->paginate(15)->withQueryString();
        $projects = Project::orderBy('name')->get(['id', 'name']);

        return Inertia::render('Projects/DailyReports/Index', [
            'reports' => $reports,
            'projects' => $projects,
            'filters' => $request->only(['q', 'project_id', 'date']),
        ]);
    }

    public function store(StoreDailyReportRequest $request, PrivateFiles $files): RedirectResponse
    {
        $validated = $request->validated();

        $validated['user_id'] = Auth::id();

        if ($request->hasFile('photos')) {
            $photoPaths = [];
            foreach ($request->file('photos') as $file) {
                if ($file->isValid()) {
                    $photoPaths[] = $files->store($file, 'reports');
                }
            }
            $validated['photos'] = $photoPaths;
        }

        DailyProgressReport::create($validated);

        return redirect()->route('projects.daily-reports.index')
            ->with('success', 'Daily progress diary successfully logged into project historical records.');
    }

    public function show(DailyProgressReport $report): Response
    {
        $report->load(['project', 'author']);

        return Inertia::render('Projects/DailyReports/Show', compact('report'));
    }

    public function photo(DailyProgressReport $report, int $index, PrivateFiles $files): StreamedResponse
    {
        $path = $report->photoPath($index);
        $disk = $files->diskFor($path);
        abort_if($disk === null, 404);

        return $disk->response((string) $path);
    }

    /**
     * Render printable corporate Daily Project Report (DPR).
     */
    public function print(DailyProgressReport $report): View
    {
        $report->load(['project', 'author']);

        return view('prints.dpr', [
            'report' => $report,
        ]);
    }
}
