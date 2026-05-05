<?php

namespace App\Http\Controllers;

use App\Models\Prescription;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PrescriptionController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $query = Prescription::with(['creator:id,name', 'transaction:id,invoice_number'])->latest();

        if ($user->role !== 'owner') {
            $query->where('branch_id', $user->branch_id);
        }

        if ($request->status) {
            $query->where('status', $request->status);
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $request->validate([
            'patient_name' => 'required|string|max:255',
            'doctor_name'  => 'required|string|max:255',
            'patient_phone'=> 'nullable|string|max:20',
            'notes'        => 'nullable|string|max:1000',
            'image'        => 'nullable|image|max:5120', // Max 5MB
        ]);

        $user = $request->user();
        $branchId = $user->role === 'owner' ? $request->input('branch_id', $user->branch_id) : $user->branch_id;

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('prescriptions', 'public');
        }

        $prescription = Prescription::create([
            'branch_id'           => $branchId,
            'prescription_number' => 'RSP-' . strtoupper(uniqid()),
            'patient_name'        => $request->patient_name,
            'patient_phone'       => $request->patient_phone,
            'doctor_name'         => $request->doctor_name,
            'image_path'          => $imagePath,
            'status'              => 'pending',
            'notes'               => $request->notes,
            'created_by'          => $user->id,
        ]);

        return response()->json($prescription->load('creator'), 201);
    }

    public function updateStatus(Request $request, Prescription $prescription)
    {
        $request->validate([
            'status' => 'required|in:pending,processing,ready,completed',
        ]);

        // Access control
        $user = $request->user();
        if ($user->role !== 'owner' && $prescription->branch_id !== $user->branch_id) {
            abort(403, 'Unauthorized');
        }

        $prescription->update(['status' => $request->status]);

        return response()->json($prescription);
    }
}
