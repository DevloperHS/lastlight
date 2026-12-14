$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech
$voice = [System.Speech.Synthesis.SpeechSynthesizer]::new()
$voice.Rate = 1
$lines = @("Survey seven. Capture confirmed. Array is clear of the bay.", "Guidance, the rail is clear. Tracking the next departure.", "Survey seven. Switching to solar attenuation.")
try {
  for ($i=0; $i -lt $lines.Length; $i++) {
    $path = Join-Path (Get-Location) "media/radio$i.wav"
    $voice.SetOutputToWaveFile($path)
    $voice.Speak($lines[$i])
    $voice.SetOutputToNull()
    $dest = "public/call$i.ogg"
    ffmpeg -loglevel error -y -i $path -af "highpass=f=400,lowpass=f=2700,acompressor=threshold=0.06:ratio=5:makeup=2,volume=0.60,aresample=16000" -c:a libvorbis -q:a 4 $dest
    if ($LASTEXITCODE -ne 0) {throw "Radio export failed"}
  }
} finally {
  $voice.Dispose()
}
