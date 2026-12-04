<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Activity;
use App\Models\Lead;
use Illuminate\Validation\Rule;
use App\Models\Customer;

class ActivityController extends Controller
{
    public function index(Request $request, $leadId)
    {
        $user = $request->user();

        $lead = Lead::where('organization_id', $user->organization_id)
            ->findOrFail($leadId);

        $activities = Activity::where('organization_id', $user->organization_id)
            ->where('lead_id', $lead->id)
            ->with('creator:id,name')
            ->latest('activity_at')
            ->paginate(15);

        return response()->json([
            'status' => true,
            'message' => 'Activity history retrieved successfully.',
            'data' => $activities,
        ]);
    }

    // Add activity to lead
    public function store(Request $request, $leadId)
    {
        $user = $request->user();

        $lead = Lead::where('organization_id', $user->organization_id)
            ->findOrFail($leadId);

        $validated = $request->validate([
            'type' => [
                'required',
                Rule::in(['note', 'call', 'meeting', 'follow_up', 'email']),
            ],
            'subject' => 'required|string|max:255',
            'description' => 'nullable|string',
            'activity_at' => 'nullable|date',
        ]);

        $activity = Activity::create([
            ...$validated,
            'organization_id' => $user->organization_id,
            'created_by' => $user->id,
            'lead_id' => $lead->id,
            'activity_at' => $validated['activity_at'] ?? now(),
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Activity added successfully.',
            'data' => $activity->load('creator:id,name'),
        ], 201);
    }

    // Get customer activity history
    public function customerIndex(Request $request, $customerId)
    {
        $user = $request->user();

        $customer = Customer::where('organization_id', $user->organization_id)
            ->findOrFail($customerId);

        $activities = Activity::where('organization_id', $user->organization_id)
            ->where('customer_id', $customer->id)
            ->with('creator:id,name')
            ->latest('activity_at')
            ->paginate(15);

        return response()->json([
            'status' => true,
            'message' => 'Customer activity history retrieved successfully.',
            'data' => $activities,
        ]);
    }

    // Add activity to customer
    public function customerStore(Request $request, $customerId)
    {
        $user = $request->user();

        $customer = Customer::where('organization_id', $user->organization_id)
            ->findOrFail($customerId);

        $validated = $request->validate([
            'type' => [
                'required',
                Rule::in(['note', 'call', 'meeting', 'follow_up', 'email']),
            ],
            'subject' => 'required|string|max:255',
            'description' => 'nullable|string',
            'activity_at' => 'nullable|date',
        ]);

        $activity = Activity::create([
            ...$validated,
            'organization_id' => $user->organization_id,
            'created_by' => $user->id,
            'customer_id' => $customer->id,
            'activity_at' => $validated['activity_at'] ?? now(),
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Customer activity added successfully.',
            'data' => $activity->load('creator:id,name'),
        ], 201);
    }
}
