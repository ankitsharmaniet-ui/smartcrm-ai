<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Activity;
use App\Models\Lead;
use Illuminate\Validation\Rule;
use App\Models\Contact;
use App\Models\Task;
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

     // Get all organization activities with search and filters
    public function allActivities(Request $request)
    {
        $user = $request->user();

        $query = Activity::where('organization_id', $user->organization_id)
            ->with([
                'creator:id,name',
                'lead:id,first_name,last_name,company',
                'customer:id,first_name,last_name,company',
                'contact:id,first_name,last_name',
                'task:id,title',
            ]);

        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('subject', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('type', 'like', "%{$search}%");
            });
        }

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        if ($request->filled('from_date')) {
            $query->whereDate('activity_at', '>=', $request->from_date);
        }

        if ($request->filled('to_date')) {
            $query->whereDate('activity_at', '<=', $request->to_date);
        }

        if ($request->filled('created_by')) {
            $query->where('created_by', $request->created_by);
        }

        $activities = $query->latest('activity_at')
            ->paginate($request->integer('per_page', 10));

        return response()->json([
            'status' => true,
            'message' => 'Activities retrieved successfully.',
            'data' => $activities,
        ]);
    }
     // Create activity for Lead, Customer, Contact or Task
    public function createActivity(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'type' => ['required', Rule::in(['note', 'call', 'meeting', 'follow_up', 'email'])],
            'subject' => 'required|string|max:255',
            'description' => 'nullable|string',
            'activity_at' => 'nullable|date',
            'lead_id' => 'nullable|integer',
            'customer_id' => 'nullable|integer',
            'contact_id' => 'nullable|integer',
            'task_id' => 'nullable|integer',
        ]);

        $relations = [
            'lead_id' => Lead::class,
            'customer_id' => Customer::class,
            'contact_id' => Contact::class,
            'task_id' => Task::class,
        ];

        $selectedRelations = collect($relations)
            ->filter(fn ($model, $field) => !empty($validated[$field]));

        if ($selectedRelations->count() !== 1) {
            return response()->json([
                'status' => false,
                'message' => 'Select exactly one related Lead, Customer, Contact or Task.',
            ], 422);
        }

        foreach ($selectedRelations as $field => $model) {
            $exists = $model::where('organization_id', $user->organization_id)
                ->where('id', $validated[$field])
                ->exists();

            if (!$exists) {
                return response()->json([
                    'status' => false,
                    'message' => 'Selected related record was not found.',
                ], 422);
            }
        }

        $activity = Activity::create([
            ...$validated,
            'organization_id' => $user->organization_id,
            'created_by' => $user->id,
            'activity_at' => $validated['activity_at'] ?? now(),
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Activity created successfully.',
            'data' => $activity->load([
                'creator:id,name',
                'lead',
                'customer',
                'contact',
                'task',
            ]),
        ], 201);
    }

    // Update activity
    public function updateActivity(Request $request, $id)
    {
        $user = $request->user();

        $activity = Activity::where('organization_id', $user->organization_id)
            ->findOrFail($id);

        $validated = $request->validate([
            'type' => ['sometimes', 'required', Rule::in(['note', 'call', 'meeting', 'follow_up', 'email'])],
            'subject' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'activity_at' => 'nullable|date',
        ]);

        $activity->update($validated);

        return response()->json([
            'status' => true,
            'message' => 'Activity updated successfully.',
            'data' => $activity->fresh()->load('creator:id,name'),
        ]);
    }

    // Delete activity
    public function deleteActivity(Request $request, $id)
    {
        $user = $request->user();

        $activity = Activity::where('organization_id', $user->organization_id)
            ->findOrFail($id);

        $activity->delete();

        return response()->json([
            'status' => true,
            'message' => 'Activity deleted successfully.',
        ]);
    }
}
