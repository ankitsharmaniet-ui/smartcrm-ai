<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\TaskController;
use App\Http\Controllers\Api\LeadController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\ActivityController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\ContactController;


Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Task Management
    Route::get('/tasks', [TaskController::class, 'index']);
    Route::post('/tasks', [TaskController::class, 'store']);
    Route::put('/tasks/{id}', [TaskController::class, 'update']);
    Route::delete('/tasks/{id}', [TaskController::class, 'destroy']);

    // Lead Management
    Route::get('/leads', [LeadController::class, 'index']);
    Route::post('/leads', [LeadController::class, 'store']);
    Route::get('/leads/{id}', [LeadController::class, 'show']);
    Route::put('/leads/{id}', [LeadController::class, 'update']);
    Route::delete('/leads/{id}', [LeadController::class, 'destroy']);

    // Lead Activity Timeline
    Route::get('/leads/{leadId}/activities', [ActivityController::class, 'index']);
    Route::post('/leads/{leadId}/activities', [ActivityController::class, 'store']);

    Route::get('/customers/{customerId}/activities',[ActivityController::class, 'customerIndex']);
    Route::post('/customers/{customerId}/activities',[ActivityController::class, 'customerStore']);

    // Users 
    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);
    Route::put('/users/{id}', [UserController::class, 'update']);
    Route::delete('/users/{id}', [UserController::class, 'destroy']);

    Route::get('/user', function (Request $request) {
        return $request->user();
  
    });
    Route::get('/me', function (Request $request) {
        return response()->json([
            'status' => true,
            'user' => $request->user()
        ]);
    });
    
    // Customer Management
    Route::apiResource('customers', CustomerController::class);
    
    // Contact Management
    Route::apiResource('contacts', ContactController::class);

    // Central Activity Management
    Route::get('/activities', [ActivityController::class, 'allActivities']);
    Route::post('/activities', [ActivityController::class, 'createActivity']);
    Route::put('/activities/{id}', [ActivityController::class, 'updateActivity']);
    Route::delete('/activities/{id}', [ActivityController::class, 'deleteActivity']);
});
