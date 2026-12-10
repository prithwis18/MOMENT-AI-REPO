param(
    [string]$Port = 'COM3',
    [uri]$SiteUrl,
    [guid]$MachineId,
    [ValidateRange(2, 300)][int]$IntervalSeconds = 10,
    [switch]$LiveDetails,
    [switch]$Once,
    [switch]$DryRun,
    [string]$ReplayFile
)

$ErrorActionPreference = 'Stop'

function Convert-BenchTelemetry([string]$Line) {
    if (-not $Line.StartsWith('{') -or $Line.Length -gt 1024) { return }
    try { $snapshot = ConvertFrom-Json -InputObject $Line }
    catch { return }
    if ($snapshot.schema_version -ne 1 -or $snapshot.development_stage -cne 'BENCH_TESTING' -or
        $snapshot.clinical_validation -isnot [bool] -or $snapshot.clinical_validation) { return }
    return $snapshot
}

function Get-TransferVolume($Snapshot) {
    if ($Snapshot.system_fault -isnot [bool] -or $Snapshot.system_fault -or
        $Snapshot.calibration_valid -isnot [bool] -or -not $Snapshot.calibration_valid -or
        ($Snapshot.session_number -isnot [int] -and $Snapshot.session_number -isnot [long]) -or $Snapshot.session_number -lt 1 -or
        $Snapshot.estimated_fluid_ml -isnot [ValueType] -or $Snapshot.estimated_fluid_ml -is [bool]) { return }
    $volume = [double]$Snapshot.estimated_fluid_ml
    if ([double]::IsNaN($volume) -or [double]::IsInfinity($volume) -or $volume -lt 0 -or $volume -gt 10000) { return }
    return [int][Math]::Round($volume, [MidpointRounding]::AwayFromZero)
}

function Read-BenchTelemetry([System.IO.Ports.SerialPort]$Serial) {
    $Serial.DiscardInBuffer()
    $Serial.WriteLine('TELEMETRY')
    $timer = [Diagnostics.Stopwatch]::StartNew()
    while ($timer.ElapsedMilliseconds -lt 3000) {
        try { $line = $Serial.ReadLine().Trim() }
        catch [System.TimeoutException] { continue }
        $snapshot = Convert-BenchTelemetry $line
        if ($null -ne $snapshot) { return $snapshot }
    }
    throw 'ESP32 did not return a supported TELEMETRY reply within three seconds.'
}

function Send-BenchVolume([uri]$Endpoint, [string]$DeviceKey, [int]$Volume, $Snapshot) {
    $readingId = [guid]::NewGuid().ToString()
    $telemetry = @{
        net_mass_g = $Snapshot.net_weight_g
        rate_ml_min = $Snapshot.estimated_fluid_rate_ml_min
        session_elapsed_ms = $Snapshot.session_elapsed_ms
        remaining_capacity_g = $Snapshot.remaining_capacity_g
        warning_stage = $Snapshot.warning_stage
        delta_660_adc = $Snapshot.delta_660_adc
        delta_940_adc = $Snapshot.delta_940_adc
    }
    if ($LiveDetails) {
        $telemetry.esp32 = @{
            volume_ml = $Snapshot.estimated_fluid_ml
            uptime_ms = $Snapshot.uptime_ms
            session_number = $Snapshot.session_number
            calibration_valid = $Snapshot.calibration_valid
            near_capacity = $Snapshot.near_capacity
            system_fault = $Snapshot.system_fault
            buzzer_active = $Snapshot.buzzer_active
            oled_online = $Snapshot.oled_online
        }
    }
    $payload = @{
        reading_id = $readingId
        volume_ml = $Volume
        telemetry = $telemetry
    } | ConvertTo-Json -Compress
    for ($attempt = 1; $attempt -le 3; $attempt++) {
        try {
            $reply = Invoke-RestMethod -Uri $Endpoint -Method Post -ContentType 'application/json' `
                -Headers @{ Authorization = "Bearer $DeviceKey" } -Body $payload -TimeoutSec 8 -MaximumRedirection 0
        } catch {
            $response = $_.Exception.Response
            $statusCode = if ($response) { [int]$response.StatusCode } else { 0 }
            if ($statusCode -notin @(0, 429, 503) -or $attempt -eq 3) {
                throw "Delivery failed (HTTP $statusCode). Reading ID: $readingId. No more readings will be sent."
            }
            $delay = if ($statusCode -eq 429) { 60 } else { [Math]::Pow(2, $attempt) }
            Start-Sleep -Seconds $delay
            continue
        }
        if ($reply.reading_id -ne $readingId -or $reply.machine_id -ne $MachineId.ToString() -or
            $reply.volume_ml -ne $Volume -or $reply.source -cne 'device' -or -not $reply.recorded_at) {
            throw "Website did not confirm the expected receipt for reading $readingId."
        }
        $measurement = if ($LiveDetails -and $null -eq $Snapshot.estimated_fluid_ml) { 'ESP32 status (volume unavailable)' }
            elseif ($LiveDetails) { "$($Snapshot.estimated_fluid_ml) mL" }
            else { "$Volume mL" }
        "Received by website: $measurement at $($reply.recorded_at) (reading $readingId)."
        return
    }
}

if ($ReplayFile -and -not $DryRun) { throw 'A replay file is only allowed in dry-run mode.' }
if ($ReplayFile) {
    foreach ($line in (Get-Content -LiteralPath $ReplayFile)) {
        $snapshot = Convert-BenchTelemetry $line.Trim()
        $volume = Get-TransferVolume $snapshot
        if ($null -eq $volume) { 'Skipped: no valid calibrated bench volume.' }
        else { "Dry run: eligible bench volume $volume mL." }
    }
    return
}

if (-not $DryRun) {
    if (-not $SiteUrl -or -not $SiteUrl.IsAbsoluteUri -or $SiteUrl.Scheme -ne 'https' -or
        $SiteUrl.UserInfo -or $SiteUrl.Query -or $SiteUrl.Fragment -or $SiteUrl.AbsolutePath -ne '/' -or
        $MachineId -eq [guid]::Empty) { throw 'Supply an HTTPS site origin and a machine UUID.' }
    $endpoint = [uri]::new($SiteUrl, "/api/machines/$MachineId/readings")
    $deviceKey = $env:MOMENT_DEVICE_KEY
    if (-not $deviceKey) {
        $hidden = Read-Host 'Paste this machine device key' -AsSecureString
        $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($hidden)
        try { $deviceKey = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
        finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer); $hidden.Dispose() }
    }
    if ($deviceKey -cnotmatch '^mdev_[A-Za-z0-9_-]{43}$') { throw 'The device key format is invalid.' }
}

$serial = [System.IO.Ports.SerialPort]::new($Port, 115200)
$serial.ReadTimeout = 250
$serial.WriteTimeout = 1000
try {
    $serial.Open()
    Start-Sleep -Milliseconds 700
    do {
        $snapshot = Read-BenchTelemetry $serial
        $volume = Get-TransferVolume $snapshot
        if ($null -eq $volume -and $LiveDetails -and -not $DryRun -and $null -eq $snapshot.estimated_fluid_ml) {
            Send-BenchVolume $endpoint $deviceKey 0 $snapshot
        }
        elseif ($null -eq $volume) { 'Skipped: no valid calibrated bench volume.' }
        elseif ($DryRun) { "Dry run: eligible bench volume $volume mL." }
        else { Send-BenchVolume $endpoint $deviceKey $volume $snapshot }
        if (-not $Once) { Start-Sleep -Seconds $IntervalSeconds }
    } while (-not $Once)
} finally {
    $serial.Dispose()
    $deviceKey = $null
}
