<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;


class UserController extends Controller
{
    // List all team members
    public function index(Request $request)
    {
        $users = User::where(
            'organization_id',
            $request->user()->organization_id
        )
        ->select('id', 'name', 'email', 'role')
        ->orderBy('name')
        ->get();

        return response()->json([
            'status' => true,
            'data' => $users
        ]);
    }

    // Create team member
    public function store(Request $request)
    {
        if (!$request->user()->canManageTeam()) {
            return response()->json([
                'status' => false,
                'message' => 'You are not authorized to manage team members.'
            ], 403);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'email',
                'max:255',
                'unique:users,email'
            ],
            'password' => ['required', 'string', 'min:8'],
            'role' => [
                'required',
                Rule::in([
                    User::ROLE_ADMIN,
                    User::ROLE_MANAGER,
                    User::ROLE_SALES_REP
                ])
            ],
        ]);

        $user = User::create([
            'organization_id' => $request->user()->organization_id,
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Team member created successfully.',
            'data' => $user->only([
                'id', 'name', 'email', 'role'
            ])
        ], 201);
    }

    // Update team member
    public function update(Request $request, $id)
    {
        if (!$request->user()->canManageTeam()) {
            return response()->json([
                'status' => false,
                'message' => 'You are not authorized to manage team members.'
            ], 403);
        }

        $user = User::where(
            'organization_id',
            $request->user()->organization_id
        )->findOrFail($id);

        if ($user->id === $request->user()->id) {
            return response()->json([
                'status' => false,
                'message' => 'You cannot edit your own team account here.'
            ], 403);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id)
            ],
            'role' => [
                'required',
                Rule::in([
                    User::ROLE_ADMIN,
                    User::ROLE_MANAGER,
                    User::ROLE_SALES_REP
                ])
            ],
            'password' => ['nullable', 'string', 'min:8'],
        ]);

        $user->name = $validated['name'];
        $user->email = $validated['email'];
        $user->role = $validated['role'];

        if (!empty($validated['password'])) {
            $user->password = Hash::make($validated['password']);
        }

        $user->save();

        return response()->json([
            'status' => true,
            'message' => 'Team member updated successfully.',
            'data' => $user->only([
                'id', 'name', 'email', 'role'
            ])
        ]);
    }

    // Delete team member
    public function destroy(Request $request, $id)
    {
        if (!$request->user()->canManageTeam()) {
            return response()->json([
                'status' => false,
                'message' => 'You are not authorized to manage team members.'
            ], 403);
        }

        $user = User::where(
            'organization_id',
            $request->user()->organization_id
        )->findOrFail($id);

        if ($user->id === $request->user()->id) {
            return response()->json([
                'status' => false,
                'message' => 'You cannot delete your own account.'
            ], 403);
        }

        if ($user->role === User::ROLE_OWNER) {
            return response()->json([
                'status' => false,
                'message' => 'Owner account cannot be deleted.'
            ], 403);
        }

        $user->delete();

        return response()->json([
            'status' => true,
            'message' => 'Team member deleted successfully.'
        ]);
    }
}
