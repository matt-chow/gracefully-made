#!/bin/sh
# Street screenshots for docs/iso: shoot-street.sh <out.png> <x> <y> <hour> <season> <weather> [zoom] [w] [h] [extra-js]
# Needs `npm run dev` on :5173. Starts solo and drops you at (x, y) on the street with the clock, season and weather pinned.
out=$1; x=$2; y=$3; hour=$4; season=$5; weather=$6; zoom=${7:-0}; w=${8:-1920}; h=${9:-1080}; extra=${10:-}
JS="localStorage.setItem('gm.help','1'); setTimeout(()=>document.getElementById('play-solo').click(),300); setTimeout(()=>{ $extra },1500)"
node "$(dirname "$0")/shoot.mjs" "http://localhost:5173/?zone=street&x=$x&y=$y&hour=$hour&season=$season&weather=$weather&zoom=$zoom" "$out" "$w" "$h" 5000 "$JS"
