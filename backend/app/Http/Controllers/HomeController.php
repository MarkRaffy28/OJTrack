<?php

namespace App\Http\Controllers;

use App\Enums\AccountStatus;
use App\Enums\OjtStatus;
use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Models\AppVersion;
use App\Models\Attendance;
use App\Models\Office;
use App\Models\Report;
use App\Models\StudentOjt;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class HomeController extends Controller {
  public function index(Request $request) {
    if (Auth::check()) {
      $user = Auth::user();

      if (
        $user->role === UserRole::INSTRUCTOR &&
        $user->status === AccountStatus::PRE_ACTIVATED
      ) {
        return redirect()->route('register');
      }

      return redirect()->route("{$user->role->value}.dashboard");
    }

    $authSource = $request->query('auth_source', 'web');

    $userCount = User::count();
    $studentOjts = StudentOjt::with('attendances')->get();
    $reportCount = Report::count();
    $approvedReportsCount = Report::where('status', ReportStatus::APPROVED)->count();

    $totalHoursRendered = $studentOjts->sum(
      fn($ojt) => $ojt->rendered_hours
    );

    $verifiedAttendanceCount = Attendance::query()
      ->where(function ($query) {
        $query->where('morning_in_verified', true)
          ->orWhere('morning_out_verified', true)
          ->orWhere('afternoon_in_verified', true)
          ->orWhere('afternoon_out_verified', true);
      })
      ->count();


    $averageProgressPercent = $studentOjts->isNotEmpty()
      ? round($studentOjts->avg('progress_percent'), 1)
      : 0;

    $officeCount = Office::count();
    $completedStudentOjtsCount = StudentOjt::where('status', OjtStatus::COMPLETED)->count();

    $apkUrl = AppVersion::current()?->download_url ?: AppVersion::availableDownloadUrl();

    return view('index', [
      'authSource' => $authSource,
      'apkUrl' => $apkUrl,
      'userCount' => number_format($userCount),
      'reportCount' => number_format($reportCount),
      'approvedReportsCount' => number_format($approvedReportsCount),
      'totalHoursRendered' => number_format((float) $totalHoursRendered),
      'verifiedAttendanceCount' => number_format($verifiedAttendanceCount),
      'averageProgressPercent' => "{$averageProgressPercent}%",
      'officeCount' => number_format($officeCount),
      'completedStudentOjtsCount' => number_format($completedStudentOjtsCount),
    ]);
  }
}