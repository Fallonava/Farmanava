<?php

namespace App\Http\Controllers;

use App\Models\Payroll;
use App\Models\User;
use App\Models\Attendance;
use Illuminate\Http\Request;

class PayrollController extends Controller
{
    public function index(Request $request)
    {
        $month = $request->query('month', date('m'));
        $year = $request->query('year', date('Y'));
        
        $payrolls = Payroll::with('user:id,name,role')
            ->where('month', $month)
            ->where('year', $year)
            ->get();

        return response()->json($payrolls);
    }

    public function generate(Request $request)
    {
        $month = $request->input('month', date('m'));
        $year = $request->input('year', date('Y'));
        $branchId = $request->user()->branch_id;

        // Get all users in this branch
        $users = User::where('branch_id', $branchId)->get();

        $generated = [];

        foreach ($users as $user) {
            // Count valid attendances for the month
            $attendanceCount = Attendance::where('user_id', $user->id)
                ->whereMonth('clock_in', $month)
                ->whereYear('clock_in', $year)
                ->whereNotNull('clock_out')
                ->count();

            // Example basic logic:
            // Apoteker: 4,000,000, Asisten: 3,000,000, Kasir: 2,500,000
            $basicSalary = 2500000;
            if ($user->role === 'pj_apoteker' || $user->role === 'apoteker_pendamping') {
                $basicSalary = 4000000;
            } elseif ($user->role === 'asisten_apoteker') {
                $basicSalary = 3000000;
            } elseif ($user->role === 'owner') {
                continue; // Skip owner
            }

            // Meal/Transport allowance per attendance day
            $attendanceAllowance = $attendanceCount * 50000;

            // Deductions (if any, e.g. BPJS)
            $deductions = 100000; 

            $netSalary = $basicSalary + $attendanceAllowance - $deductions;

            $payroll = Payroll::updateOrCreate(
                ['user_id' => $user->id, 'month' => $month, 'year' => $year],
                [
                    'basic_salary' => $basicSalary,
                    'attendance_allowance' => $attendanceAllowance,
                    'deductions' => $deductions,
                    'net_salary' => $netSalary,
                    'status' => 'draft'
                ]
            );

            $generated[] = $payroll->load('user:id,name,role');
        }

        return response()->json([
            'message' => 'Payroll generated successfully',
            'data' => $generated
        ]);
    }
}
