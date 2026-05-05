<?php

namespace App\Http\Controllers;

use App\Models\PettyCash;
use Illuminate\Http\Request;
use Carbon\Carbon;

class PettyCashController extends Controller
{
    public function index(Request $request)
    {
        $branchId = $request->user()->branch_id;
        $month = $request->query('month', date('m'));
        $year = $request->query('year', date('Y'));

        $cashes = PettyCash::with('user:id,name')
            ->where('branch_id', $branchId)
            ->whereMonth('date', $month)
            ->whereYear('date', $year)
            ->orderBy('date', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json($cashes);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'type' => 'required|in:in,out',
            'amount' => 'required|numeric|min:0',
            'description' => 'required|string',
            'date' => 'required|date',
        ]);

        $validated['branch_id'] = $request->user()->branch_id;
        $validated['user_id'] = $request->user()->id;

        $pettyCash = PettyCash::create($validated);

        return response()->json($pettyCash->load('user:id,name'), 201);
    }
}
