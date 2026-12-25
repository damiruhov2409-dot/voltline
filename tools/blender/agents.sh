#!/bin/bash
# Сборка агентов: agents.sh <blender> <папка с body_m.npz, bones.json> <куда> [имена]
B="$1"; T="$2"; O="$3"; shift 3; D="$(cd "$(dirname "$0")" && (pwd -W 2>/dev/null || pwd))"; [ $# = 0 ] && set -- nomad raven frost sentinel breach vanguard ghost phantom
for a in "$@"; do while [ $(jobs -rp | wc -l) -ge 3 ]; do sleep .3; done; timeout 280 "$B" --disable-autoexec -b --factory-startup -t 5 -P "$D/agents.py" -- "$T" $a full "$O" > "$T/f_$a.txt" 2>&1 & done; wait
for a in "$@"; do grep -h "упаковка\|уровень\|записан\|Error\|line \|готово" "$T/f_$a.txt" | cut -c1-200; done
