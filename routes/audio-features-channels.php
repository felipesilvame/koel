<?php

use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('audio-features', static fn (User $user): bool => true);
