#!/bin/sh
# Renders src/content/cv.html (phone removed) to public/Ketan_Bhangale_CV.pdf. Run by hand after CV edits; the PDF is committed.
set -e
cd "$(dirname "$0")/.."
BROWSER="${BROWSER:-/Applications/Brave Browser.app/Contents/MacOS/Brave Browser}"
"$BROWSER" --headless --disable-gpu --no-pdf-header-footer --print-to-pdf="$PWD/public/Ketan_Bhangale_CV.pdf" "file://$PWD/src/content/cv.html" 2>/dev/null
ls -l public/Ketan_Bhangale_CV.pdf
