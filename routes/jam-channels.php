<?php

use App\Jam\Broadcasting\JamChannel;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('jam.{uuid}', JamChannel::class);
