$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$voice = [System.Speech.Synthesis.SpeechSynthesizer]::new()
$voice.Rate = 1
$lines=Get-Content -Raw src/lines.json | ConvertFrom-Json
$path=Join-Path (Get-Location) "media/narrator.wav"
try {
 foreach ($line in $lines.PSObject.Properties) {
  $voice.SetOutputToWaveFile($path)
  $voice.Speak($line.Value)
  $voice.SetOutputToNull()
  $dest="public/voice-$($line.Name).ogg"
  ffmpeg -loglevel error -y -i $path -af "highpass=f=175,lowpass=f=4700,acompressor=threshold=0.09:ratio=3:makeup=1.8,aresample=24000" -c:a libvorbis -q:a 4 $dest
  if($LASTEXITCODE -ne 0){throw "Failed to encode $dest"}
 }
} finally { $voice.Dispose() }
