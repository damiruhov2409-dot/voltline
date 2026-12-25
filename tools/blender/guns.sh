#!/bin/sh
# Сборка оружия: guns.sh <blender> <временная папка> [имена]. Четыре процесса параллельно, маски сжимаются в webp.
B="$1";T="$2";shift 2;D=$(dirname "$0");O="$D/../../public/assets/guns";L="${*:-chizh strizh faza kulak osa shmel strekot molot duplet granit linza klin lis igla val}"
python "$D/guntex.py" "$D/../../public/assets/tex" >/dev/null
one(){ timeout 110 "$B" -b --disable-autoexec -P "$D/guns.py" -- "$O" "$T" "$@" >"$T/log_$1.txt" 2>&1; for n in "$@"; do ffmpeg -v error -y -i "$T/${n}_m.png" -c:v libwebp -quality 84 "$O/$n.webp"; done; }
set -- $L;i=0;for n in "$@";do i=$(((i+1)%4));eval "g$i=\"\$g$i $n\"";done
for i in 0 1 2 3;do eval "x=\$g$i";[ -n "$x" ]&&one $x&done;wait
grep -h "треугольников\|Error\|line [0-9]" "$T"/log_*.txt | grep -v HIP
