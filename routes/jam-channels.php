<?php

use App\Jam\Broadcasting\JamChannel;
use App\Jam\Models\AnonymousGuest;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('jam.{uuid}', JamChannel::class, ['guards' => ['api', AnonymousGuest::GUARD]]);
