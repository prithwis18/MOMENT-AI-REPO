param(
    [Parameter(Mandatory)][guid]$MachineId,
    [string]$Port = 'COM3',
    [switch]$PauseMomentUsbGateway
)

$ErrorActionPreference = 'Stop'
$site = [uri]'https://moment-research.vercel.app'

# Use the Windows-validated certificate chain for the fixed MOMENT origin.
$tcp = [Net.Sockets.TcpClient]::new($site.Host, 443)
try {
    $tls = [Net.Security.SslStream]::new($tcp.GetStream())
    try {
        $tls.AuthenticateAsClient($site.Host)
        $leaf = [Security.Cryptography.X509Certificates.X509Certificate2]::new($tls.RemoteCertificate)
        $chain = [Security.Cryptography.X509Certificates.X509Chain]::new()
        try {
            $chain.ChainPolicy.RevocationMode = [Security.Cryptography.X509Certificates.X509RevocationMode]::NoCheck
            if (-not $chain.Build($leaf)) { throw 'Could not establish the trusted MOMENT certificate chain.' }
            $root = $chain.ChainElements[$chain.ChainElements.Count - 1].Certificate
            $base64 = [Convert]::ToBase64String($root.RawData, [Base64FormattingOptions]::InsertLineBreaks)
            $certificate = "-----BEGIN CERTIFICATE-----`n$base64`n-----END CERTIFICATE-----`n"
        } finally { $chain.Dispose(); $leaf.Dispose() }
    } finally { $tls.Dispose() }
} finally { $tcp.Dispose() }

$ssid = Read-Host 'Enter the ESP32 2.4 GHz Wi-Fi network name'
$password = Read-Host 'Enter the Wi-Fi password' -AsSecureString
$local = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'MOMENT\Gateway'
$scope = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($site.GetLeftPart([UriPartial]::Authority))).Replace('+','-').Replace('/','_').TrimEnd('=')
$savedKey = Join-Path $local "$scope-$MachineId.key"
$key = $null
if (Test-Path -LiteralPath $savedKey) {
    try { $key = (Get-Content -LiteralPath $savedKey -Raw).Trim() | ConvertTo-SecureString -ErrorAction Stop }
    catch { Write-Warning 'This Windows account could not read the saved device key.' }
}
if (-not $key) { $key = Read-Host 'Paste this machine device key' -AsSecureString }

$buffer = [byte[]]::new(2584)
function Copy-Field([string]$Text, [int]$Offset, [int]$Width, [int]$Minimum) {
    $bytes = [Text.Encoding]::UTF8.GetBytes($Text)
    try {
        if ($bytes.Length -lt $Minimum -or $bytes.Length -ge $Width -or $Text.Contains([char]0)) {
            throw 'Provisioning field length is invalid.'
        }
        [Array]::Copy($bytes, 0, $buffer, $Offset, $bytes.Length)
    } finally { [Array]::Clear($bytes, 0, $bytes.Length) }
}
function Copy-Secret([Security.SecureString]$Secret, [int]$Offset, [int]$Width, [int]$Minimum) {
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Secret)
    try { Copy-Field ([Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)) $Offset $Width $Minimum }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}

try {
    Copy-Field $ssid 0 33 1
    Copy-Secret $password 33 65 8
    Copy-Field $MachineId.ToString() 98 37 36
    Copy-Secret $key 135 49 48
    Copy-Field $certificate 184 2400 27
    $hex = [BitConverter]::ToString($buffer).Replace('-', '').ToLowerInvariant()
    if ($PauseMomentUsbGateway) {
        Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | ForEach-Object {
            if ($_.CommandLine -match '(?i)-EncodedCommand\s+([A-Za-z0-9+/=]+)') {
                $decoded = [Text.Encoding]::Unicode.GetString([Convert]::FromBase64String($Matches[1]))
                if ($decoded.StartsWith('$Host.UI.RawUI.WindowTitle = "MOMENT ESP32 USB Fallback"; & "') -and
                    $decoded.Contains('Connect-MomentEsp32.ps1') -and $decoded.Contains("-MachineId $MachineId")) {
                    Stop-Process -Id $_.ProcessId -ErrorAction Stop
                }
            }
        }
    }
    $serial = [IO.Ports.SerialPort]::new($Port, 115200)
    $serial.ReadTimeout = 400
    $serial.WriteTimeout = 2000
    try {
        $serial.Open()
        Start-Sleep -Milliseconds 500
        $serial.DiscardInBuffer()
        $serial.Write('@')
        for ($index = 0; $index -lt $hex.Length; $index += 64) {
            $serial.Write($hex.Substring($index, [Math]::Min(64, $hex.Length - $index)))
            Start-Sleep -Milliseconds 12
        }
        $serial.WriteLine('')
        $deadline = [DateTime]::UtcNow.AddSeconds(8)
        while ([DateTime]::UtcNow -lt $deadline) {
            try { $reply = $serial.ReadLine().Trim() } catch [TimeoutException] { continue }
            if ($reply -like 'WIFI SAVED*') { Write-Output $reply; return }
            if ($reply -like 'ERROR:*') { throw $reply }
        }
        throw 'ESP32 did not acknowledge Wi-Fi provisioning.'
    } finally { $serial.Dispose() }
} finally {
    [Array]::Clear($buffer, 0, $buffer.Length)
    $hex = $null
    $password.Dispose()
    $key.Dispose()
}
