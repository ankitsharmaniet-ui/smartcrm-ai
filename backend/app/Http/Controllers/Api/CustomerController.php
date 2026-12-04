<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Customer;
use Illuminate\Validation\Rule;

class CustomerController extends Controller
{
    // Get customers with search and filters
    public function index(Request $request)
    {
        $user = $request->user();

        $query = Customer::where('organization_id', $user->organization_id)
            ->with('assignedUser:id,name,email');

        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'like', "%{$search}%")
                    ->orWhere('last_name', 'like', "%{$search}%")
                    ->orWhere('company', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('assigned_to')) {
            $query->where('assigned_to', $request->assigned_to);
        }

        $customers = $query->latest()->paginate(10);

        return response()->json([
            'status' => true,
            'message' => 'Customers retrieved successfully.',
            'data' => $customers,
        ]);
    }

    // Create customer
    public function store(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name' => 'nullable|string|max:255',
            'company' => 'nullable|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:30',
            'website' => 'nullable|string|max:255',
            'address' => 'nullable|string',
            'status' => [
                'nullable',
                Rule::in(['active', 'inactive', 'prospect']),
            ],
            'notes' => 'nullable|string',
            'assigned_to' => [
                'nullable',
                'integer',
                Rule::exists('users', 'id')
                    ->where('organization_id', $user->organization_id),
            ],
        ]);

        $customer = Customer::create([
            ...$validated,
            'organization_id' => $user->organization_id,
            'status' => $validated['status'] ?? 'active',
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Customer created successfully.',
            'data' => $customer->load('assignedUser:id,name,email'),
        ], 201);
    }

    // Get single customer
    public function show(Request $request, $id)
    {
        $customer = Customer::where(
            'organization_id',
            $request->user()->organization_id
        )
            ->with('assignedUser:id,name,email')
            ->findOrFail($id);

        return response()->json([
            'status' => true,
            'message' => 'Customer retrieved successfully.',
            'data' => $customer,
        ]);
    }

    // Update customer
    public function update(Request $request, $id)
    {
        $user = $request->user();

        $customer = Customer::where('organization_id', $user->organization_id)
            ->findOrFail($id);

        $validated = $request->validate([
            'first_name' => 'sometimes|required|string|max:255',
            'last_name' => 'nullable|string|max:255',
            'company' => 'nullable|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:30',
            'website' => 'nullable|string|max:255',
            'address' => 'nullable|string',
            'status' => [
                'sometimes',
                'required',
                Rule::in(['active', 'inactive', 'prospect']),
            ],
            'notes' => 'nullable|string',
            'assigned_to' => [
                'nullable',
                'integer',
                Rule::exists('users', 'id')
                    ->where('organization_id', $user->organization_id),
            ],
        ]);

        $customer->update($validated);

        return response()->json([
            'status' => true,
            'message' => 'Customer updated successfully.',
            'data' => $customer->fresh()->load('assignedUser:id,name,email'),
        ]);
    }

    // Delete customer
    public function destroy(Request $request, $id)
    {
        $customer = Customer::where(
            'organization_id',
            $request->user()->organization_id
        )->findOrFail($id);

        $customer->delete();

        return response()->json([
            'status' => true,
            'message' => 'Customer deleted successfully.',
        ]);
    }
}
