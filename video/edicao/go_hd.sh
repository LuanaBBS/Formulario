set -e; cd /tmp/claude-0/s/951961968984/scratchpad; export PART=$1
v/bin/python audio.py & P=$!; for i in 0 1 2 3; do v/bin/python render_hd.py $i 4 & P="$P $!"; done
for q in $P; do wait $q; done
for i in 0 1 2 3; do echo "file x${PART}_$i.mp4"; done > l$PART.txt
OUT=hd_elevador_roblox_parte$((PART-3)).mp4
ffmpeg -v error -y -f concat -i l$PART.txt -i mix$PART.wav -c:v copy -af loudnorm=I=-14:TP=-1.5 -ar 44100 -c:a aac -b:a 192k -movflags +faststart -shortest $OUT
ffprobe -v error -show_entries stream=codec_name,width,height,duration -of compact $OUT; ls -la $OUT
