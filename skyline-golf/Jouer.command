#!/bin/zsh
cd -- "${0:A:h}" || exit 1
open -a "Google Chrome" "$PWD/index.html" || open "$PWD/index.html"
