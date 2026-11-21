<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('jam_sessions', static function (Blueprint $table): void {
            $table->id();
            $table->string('uuid', 36)->charset('ascii')->unique();
            $table->string('code', 8)->charset('ascii')->unique();
            $table->unsignedInteger('host_id');
            $table->string('name');
            $table->boolean('is_active')->default(true);
            $table->boolean('allow_guest_queue')->default(true);
            $table->boolean('allow_guest_control')->default(false);
            $table->timestamps();

            $table->index(['host_id', 'is_active']);

            $table->foreign('host_id')->references('id')->on('users')->cascadeOnDelete()->cascadeOnUpdate();
        });
    }
};
