<?php

namespace App\Http\Controllers;

use App\Models\Shift;
use App\Models\Schedule;
use App\Models\User;
use Illuminate\Http\Request;
use Carbon\Carbon;

class ScheduleController extends Controller
{
    // === SHIFT MANAGEMENT ===
    public function getShifts(Request $request)
    {
        $shifts = Shift::where('branch_id', $request->user()->branch_id)->get();
        return response()->json($shifts);
    }

    public function storeShift(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string',
            'start_time' => 'required|date_format:H:i',
            'end_time' => 'required|date_format:H:i',
        ]);

        $validated['branch_id'] = $request->user()->branch_id;
        $shift = Shift::create($validated);
        return response()->json($shift, 201);
    }

    // === SCHEDULE MANAGEMENT ===
    public function index(Request $request)
    {
        $branchId = $request->user()->branch_id;
        $month = $request->query('month', date('m'));
        $year = $request->query('year', date('Y'));

        $schedules = Schedule::with(['user:id,name', 'shift'])
            ->where('branch_id', $branchId)
            ->whereMonth('date', $month)
            ->whereYear('date', $year)
            ->get();

        return response()->json($schedules);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'shift_id' => 'required|exists:shifts,id',
            'date' => 'required|date',
        ]);

        $validated['branch_id'] = $request->user()->branch_id;

        // Prevent double booking for the same user on the same date
        $exists = Schedule::where('user_id', $validated['user_id'])
            ->where('date', $validated['date'])
            ->first();

        if ($exists) {
            $exists->update(['shift_id' => $validated['shift_id']]);
            return response()->json($exists->load(['user:id,name', 'shift']));
        }

        $schedule = Schedule::create($validated);
        return response()->json($schedule->load(['user:id,name', 'shift']), 201);
    }

    public function destroy(Schedule $schedule)
    {
        $schedule->delete();
        return response()->json(['message' => 'Schedule deleted']);
    }
}
