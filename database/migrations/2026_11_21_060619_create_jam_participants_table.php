<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('jam_participants', static function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('jam_session_id');
            $table->unsignedInteger('user_id');
            $table->timestamps();

            $table->unique(['jam_session_id', 'user_id']);
            $table->index('user_id');

            $table
                ->foreign('jam_session_id')
                ->references('id')
                ->on('jam_sessions')
                ->cascadeOnDelete()
                ->cascadeOnUpdate();
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete()->cascadeOnUpdate();
        });
    }
};
