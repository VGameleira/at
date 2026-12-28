/*
|--------------------------------------------------------------------------
| Default timezone
|--------------------------------------------------------------------------
|
| SQLite stores dates without an offset. Pinning Luxon to UTC guarantees that
| they are written and read in the same timezone, even when the TZ environment
| variable is missing.
|
*/

import { Settings } from 'luxon'

Settings.defaultZone = 'utc'
