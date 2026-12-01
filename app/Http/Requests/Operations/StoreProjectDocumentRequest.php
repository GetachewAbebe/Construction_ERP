<?php

declare(strict_types=1);

namespace App\Http\Requests\Operations;

use App\Models\Project;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreProjectDocumentRequest extends FormRequest
{
    /** Engineering file types. Nothing a browser or the web server could execute. */
    public const EXTENSIONS = [
        'pdf', 'dwg', 'dxf', 'dwf', 'dgn', 'rvt', 'ifc', 'skp', 'pln',
        'doc', 'docx', 'xls', 'xlsx', 'csv', 'txt', 'ppt', 'pptx', 'mpp',
        'jpg', 'jpeg', 'png', 'webp', 'tif', 'tiff', 'zip',
    ];

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Project $project */
        $project = $this->route('project');

        return [
            'title' => 'required|string|max:255',
            'document_code' => 'nullable|string|max:100',
            'document_type' => 'required|string|in:architectural,structural,mep,soil_geotechnical,boq_spec,contract_agreement,as_built,shop_drawing,site_submittal,other',
            'revision_number' => 'nullable|string|max:50',
            'milestone_id' => ['nullable', Rule::exists('project_milestones', 'id')->where('project_id', $project->id)],
            'file' => ['required', 'file', 'max:51200', 'extensions:'.implode(',', self::EXTENSIONS)], // max 50MB
            'description' => 'nullable|string|max:1000',
        ];
    }
}
