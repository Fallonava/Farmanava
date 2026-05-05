<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\Schedule;
use Illuminate\Http\Request;
use Carbon\Carbon;

class AttendanceController extends Controller
{
    public function getToday(Request $request)
    {
        $userId = $request->user()->id;
        $today = Carbon::today()->toDateString();

        $schedule = Schedule::with('shift')
            ->where('user_id', $userId)
            ->where('date', $today)
            ->first();

        if (!$schedule) {
            return response()->json(['message' => 'Tidak ada jadwal shift untuk hari ini.'], 404);
        }

        $attendance = Attendance::where('schedule_id', $schedule->id)
            ->where('user_id', $userId)
            ->first();

        return response()->json([
            'schedule' => $schedule,
            'attendance' => $attendance
        ]);
    }

    public function clockIn(Request $request)
    {
        $userId = $request->user()->id;
        $today = Carbon::today()->toDateString();

        $schedule = Schedule::with('shift')
            ->where('user_id', $userId)
            ->where('date', $today)
            ->firstOrFail();

        $exists = Attendance::where('schedule_id', $schedule->id)->first();
        if ($exists && $exists->clock_in) {
            return response()->json(['message' => 'Sudah Clock-In'], 400);
        }

        $now = Carbon::now();
        $shiftStart = Carbon::parse($schedule->shift->start_time);
        
        // Mark as late if clock in is > 15 mins after shift starts
        $status = 'present';
        if ($now->diffInMinutes($shiftStart, false) < -15) {
            $status = 'late';
        }

        $attendance = Attendance::create([
            'schedule_id' => $schedule->id,
            'user_id' => $userId,
            'clock_in' => $now,
            'clock_in_ip' => $request->ip(),
            'status' => $status,
        ]);

        return response()->json($attendance, 201);
    }

    public function clockOut(Request $request)
    {
        $userId = $request->user()->id;
        $today = Carbon::today()->toDateString();

        $schedule = Schedule::where('user_id', $userId)
            ->where('date', $today)
            ->firstOrFail();

        $attendance = Attendance::where('schedule_id', $schedule->id)->firstOrFail();

        if ($attendance->clock_out) {
            return response()->json(['message' => 'Sudah Clock-Out'], 400);
        }

        $attendance->update([
            'clock_out' => Carbon::now(),
            'clock_out_ip' => $request->ip(),
        ]);

        return response()->json($attendance);
    }

    // For managers: get all attendances
    public function index(Request $request)
    {
        $branchId = $request->user()->branch_id;
        $date = $request->query('date', Carbon::today()->toDateString());

        // Get all schedules for the branch on the given date, and load their attendance
        $schedules = Schedule::with(['user:id,name', 'shift', 'attendance'])
            ->where('branch_id', $branchId)
            ->where('date', $date)
            ->get();

        return response()->json($schedules);
    }
}
