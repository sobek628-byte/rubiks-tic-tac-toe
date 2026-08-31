param(
    [int]$Port = 5173
)

$root = Split-Path -Parent $PSScriptRoot
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Serving $root on http://localhost:$Port/"

$mime = @{
    ".html" = "text/html"
    ".js"   = "application/javascript"
    ".css"  = "text/css"
    ".json" = "application/json"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".svg"  = "image/svg+xml"
}

$logPath = Join-Path $PSScriptRoot "server-error.log"

while ($listener.IsListening) {
    try {
        $context = $listener.GetContext()
    } catch {
        "[$(Get-Date -Format o)] GetContext failed: $_" | Out-File -FilePath $logPath -Append -Encoding utf8
        break
    }
    $request = $context.Request
    $response = $context.Response
    try {
        try {
            $path = $request.Url.LocalPath
            if ($path -eq "/") { $path = "/index.html" }
            $filePath = Join-Path $root ($path.TrimStart("/"))
            if (Test-Path $filePath -PathType Leaf) {
                $ext = [System.IO.Path]::GetExtension($filePath)
                $contentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
                $bytes = [System.IO.File]::ReadAllBytes($filePath)
                $response.ContentType = $contentType
                $response.ContentLength64 = $bytes.Length
                $response.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $response.StatusCode = 404
                $notFound = [System.Text.Encoding]::UTF8.GetBytes("Not found: $path")
                $response.OutputStream.Write($notFound, 0, $notFound.Length)
            }
        } catch {
            "[$(Get-Date -Format o)] Request handling failed: $_" | Out-File -FilePath $logPath -Append -Encoding utf8
        } finally {
            $response.OutputStream.Close()
        }
    } catch {
        "[$(Get-Date -Format o)] Response close failed: $_" | Out-File -FilePath $logPath -Append -Encoding utf8
    }
}
$listener.Stop()
