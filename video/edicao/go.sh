set -e; cd /tmp/claude-0/s/951961968984/scratchpad
v/bin/python audio.py & A=$!; P=; for i in 0 1 2 3; do v/bin/python render.py $i 4 & P="$P $!"; done
for q in $A $P; do wait $q; done
for i in 0 1 2 3; do echo "file p$i.mp4"; done > l.txt
ffmpeg -v error -y -f concat -i l.txt -i mix.wav -c:v copy -af loudnorm=I=-14:TP=-1.5 -ar 44100 -c:a aac -b:a 192k -movflags +faststart -shortest tiktok_so_entra_humano.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,duration -of compact tiktok_so_entra_humano.mp4; ls -la tiktok*.mp4
