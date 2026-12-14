import { execFileSync } from "node:child_process";
const args = ["-loglevel", "error", "-y", "-i", "media/inside.wav"];
for (let i = 0; i < 3; i++) args.push("-i", "public/call" + i + ".ogg");
args.push(
  "-filter_complex",
  "[1]adelay=4700[a];[2]adelay=22400[b];[3]adelay=41500[c];[0][a][b][c]amix=inputs=4:duration=first:normalize=0,alimiter=limit=0.87,afade=t=out:st=59:d=1",
  "-ar",
  "48000",
  "media/cabin.wav",
);
execFileSync("ffmpeg", args, { stdio: "inherit" });
