<?php

namespace App\Http\Controllers\Web\Admin;

use App\Enums\ActivityAction;
use App\Enums\UserRole;
use App\Exports\AssignmentsTemplate;
use App\Exports\OfficesTemplate;
use App\Exports\StudentsTemplate;
use App\Exports\SupervisorsTemplate;
use App\Http\Controllers\Controller;
use App\Imports\AssignmentsImport;
use App\Imports\OfficesImport;
use App\Imports\StudentsImport;
use App\Imports\SupervisorsImport;
use App\Models\StudentOjt;
use App\Models\User;
use App\View\Components\Fields\Office;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Maatwebsite\Excel\Facades\Excel;

class ImportController extends Controller {
  public function show(string $type) {
    return view('admin.import', [
      'type' => $type,
      'config' => $this->config($type),
    ]);
  }

  public function template(string $type) {
    $config = $this->config($type);

    return Excel::download(new $config['template'](), $config['filename']);
  }

  public function import(Request $request, string $type) {
    $config = $this->config($type);

    Gate::authorize(...$config['ability']);

    $validated = $request->validate([
      'file' => ['required', 'file', 'mimes:xlsx', 'max:10240'],
      'mode' => ['required', 'string', 'in:create,update,upsert'],
    ]);

    $importer = new $config['importer'](mode: $validated['mode']);

    Excel::import($importer, $request->file('file'));

    $this->logActivity($config['action'], properties: [
      'mode' => $validated['mode'],
      'created' => $importer->createdCount(),
      'updated' => $importer->updatedCount(),
    ]);

    return redirect()
      ->route($config['redirect']($this->actor()))
      ->with('success', "Successfully processed {$importer->importedCount} {$type}.");
  }

  private function config(string $type): array {
    $types = [
      'offices' => [
        'title' => 'Import Offices',
        'description' => 'Create or update partner offices from an Excel template',

        'instructions' => [
          'Each row represents one partner office.',
          'Required columns are listed in the template.',
        ],

        'template' => OfficesTemplate::class,
        'filename' => 'offices-template.xlsx',
        'importer' => OfficesImport::class,
        'ability' => ['create', Office::class],
        'action' => ActivityAction::OFFICES_IMPORTED,
        'redirect' => fn($actor) => "{$actor->role->value}.offices.index",
      ],

      'students' => [
        'title' => 'Import Students',
        'description' => 'Create or update student accounts from an Excel template',

        'instructions' => [
          'Each row creates one student account.',
          'Required columns are listed in the template.',
        ],

        'template' => StudentsTemplate::class,
        'filename' => 'students-template.xlsx',
        'importer' => StudentsImport::class,
        'ability' => ['create', [User::class, UserRole::STUDENT]],
        'action' => ActivityAction::STUDENTS_IMPORTED,
        'redirect' => fn($actor) => "{$actor->role->value}.users.index",
      ],

      'supervisors' => [
        'title' => 'Import Supervisors',
        'description' => 'Create or update partner office supervisors from an Excel template',

        'instructions' => [
          'Each row represents one supervisor account.',
          'Select an existing office from the dropdown in the template.',
        ],

        'template' => SupervisorsTemplate::class,
        'filename' => 'supervisors-template.xlsx',
        'importer' => SupervisorsImport::class,
        'ability' => ['create', [User::class, UserRole::SUPERVISOR]],
        'action' => ActivityAction::SUPERVISORS_IMPORTED,
        'redirect' => fn($actor) => "{$actor->role->value}.users.index",
      ],

      'assignments' => [
        'title' => 'Import Assignments',
        'description' => 'Create or update student OJT assignments from an Excel template',

        'instructions' => [
          'Use the student and instructor user ID or full name, and the existing office name.',
          'Blank OJT period, required hours, and status use the latest OJT, system setting, and Ongoing respectively.',
        ],

        'template' => AssignmentsTemplate::class,
        'filename' => 'assignments-template.xlsx',
        'importer' => AssignmentsImport::class,
        'ability' => ['create', StudentOjt::class],
        'action' => ActivityAction::ASSIGNMENTS_IMPORTED,
        'redirect' => fn($actor) => "{$actor->role->value}.assignments.index",
      ],
    ];

    return $types[$type] ?? abort(404);
  }
}
