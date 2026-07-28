<?php

namespace App\Http\Middleware;

use App\Models\ApiToken;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ApiTokenAuth
{
    public function handle(Request $request, Closure $next, string $role): Response
    {
        $plainToken = str_replace('Bearer ', '', $request->header('Authorization', ''));
        $token = ApiToken::query()
            ->where('token_hash', hash('sha256', $plainToken))
            ->where('role', $role)
            ->first();

        if (!$plainToken || !$token) {
            return response()->json(['message' => 'Unauthorized.'], 401);
        }

        $request->attributes->set('auth_email', $token->email);
        $request->attributes->set('auth_role', $token->role);

        return $next($request);
    }
}
