<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Contact;
use App\Models\Customer;
use App\Models\User;
use Illuminate\Validation\Rule;

class ContactController extends Controller
{
      // Get all contacts
    public function index(Request $request)
    {
        $user = $request->user();

        $contacts = Contact::where('organization_id', $user->organization_id)
            ->with([
                'customer:id,first_name,last_name,company',
                'assignedUser:id,name,email',
            ])
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('first_name', 'like', "%{$search}%")
                        ->orWhere('last_name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('job_title', 'like', "%{$search}%")
                        ->orWhereHas('customer', function ($customerQuery) use ($search) {
                            $customerQuery->where('company', 'like', "%{$search}%");
                        });
                });
            })
            ->when($request->customer_id, fn ($q, $id) =>
                $q->where('customer_id', $id)
            )
            ->when($request->assigned_to, fn ($q, $id) =>
                $q->where('assigned_to', $id)
            )
            ->when($request->is_primary !== null, fn ($q) =>
                $q->where('is_primary', $request->boolean('is_primary'))
            )
            ->latest()
            ->paginate(10);

        return response()->json([
            'status' => true,
            'message' => 'Contacts retrieved successfully.',
            'data' => $contacts,
        ]);
    }

    // Create contact
    public function store(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'customer_id' => [
                'required',
                Rule::exists('customers', 'id')
                    ->where('organization_id', $user->organization_id),
            ],
            'assigned_to' => [
                'nullable',
                Rule::exists('users', 'id')
                    ->where('organization_id', $user->organization_id),
            ],
            'first_name' => 'required|string|max:255',
            'last_name' => 'nullable|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:30',
            'job_title' => 'nullable|string|max:255',
            'department' => 'nullable|string|max:255',
            'is_primary' => 'sometimes|boolean',
            'notes' => 'nullable|string',
        ]);

        if (!empty($validated['is_primary'])) {
            Contact::where('organization_id', $user->organization_id)
                ->where('customer_id', $validated['customer_id'])
                ->update(['is_primary' => false]);
        }

        $contact = Contact::create([
            ...$validated,
            'organization_id' => $user->organization_id,
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Contact created successfully.',
            'data' => $contact->load([
                'customer:id,first_name,last_name,company',
                'assignedUser:id,name,email',
            ]),
        ], 201);
    }

    // Get single contact
    public function show(Request $request, $id)
    {
        $contact = Contact::where(
            'organization_id',
            $request->user()->organization_id
        )
            ->with(['customer', 'assignedUser'])
            ->findOrFail($id);

        return response()->json([
            'status' => true,
            'data' => $contact,
        ]);
    }

    // Update contact
    public function update(Request $request, $id)
    {
        $user = $request->user();

        $contact = Contact::where('organization_id', $user->organization_id)
            ->findOrFail($id);

        $validated = $request->validate([
            'customer_id' => [
                'sometimes',
                'required',
                Rule::exists('customers', 'id')
                    ->where('organization_id', $user->organization_id),
            ],
            'assigned_to' => [
                'nullable',
                Rule::exists('users', 'id')
                    ->where('organization_id', $user->organization_id),
            ],
            'first_name' => 'sometimes|required|string|max:255',
            'last_name' => 'nullable|string|max:255',
            'email' => 'nullable|email|max:255',
            'phone' => 'nullable|string|max:30',
            'job_title' => 'nullable|string|max:255',
            'department' => 'nullable|string|max:255',
            'is_primary' => 'sometimes|boolean',
            'notes' => 'nullable|string',
        ]);

        $newCustomerId = $validated['customer_id'] ?? $contact->customer_id;

        if (!empty($validated['is_primary'])) {
            Contact::where('organization_id', $user->organization_id)
                ->where('customer_id', $newCustomerId)
                ->where('id', '!=', $contact->id)
                ->update(['is_primary' => false]);
        }

        $contact->update($validated);

        return response()->json([
            'status' => true,
            'message' => 'Contact updated successfully.',
            'data' => $contact->fresh()->load([
                'customer:id,first_name,last_name,company',
                'assignedUser:id,name,email',
            ]),
        ]);
    }

    // Delete contact
    public function destroy(Request $request, $id)
    {
        $contact = Contact::where(
            'organization_id',
            $request->user()->organization_id
        )->findOrFail($id);

        $contact->delete();

        return response()->json([
            'status' => true,
            'message' => 'Contact deleted successfully.',
        ]);
    }
}
