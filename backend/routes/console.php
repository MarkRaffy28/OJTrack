<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('backup:automatic')->everyMinute()->withoutOverlapping();
Schedule::command('sanctum:prune-expired --hours=24')->daily();
