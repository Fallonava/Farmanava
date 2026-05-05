<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureIsManagement
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user() || ! $request->user()->isManagement()) {
            return response()->json(['message' => 'Unauthorized. Memerlukan akses level Manajemen (Owner/PJ Apoteker).'], 403);
        }

        return $next($request);
    }
}
