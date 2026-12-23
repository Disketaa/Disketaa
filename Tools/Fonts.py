"""Subset one reviewed font original into WOFF2 without changing the original."""

from pathlib import Path
import sys

from fontTools import subset
from fontTools.ttLib import TTFont


REQUIRED_UNICODES = ",".join(
    [
        "U+0020-007E",
        "U+00A0-00FF",
        "U+0400-04FF",
        "U+0500-052F",
        "U+2000-206F",
        "U+20A0-20CF",
        "U+2190-21FF",
        "U+2200-22FF",
    ]
)


def main() -> int:
    if len(sys.argv) != 4:
        print("Usage: Fonts.py ORIGINAL OUTPUT.woff2 CHARACTERS.txt", file=sys.stderr)
        return 2
    original, output, characters = map(Path, sys.argv[1:])
    if original.resolve() == output.resolve():
        print("Refusing to overwrite a font original.", file=sys.stderr)
        return 2
    text = characters.read_text(encoding="utf-8")
    cmap = TTFont(original).getBestCmap() or {}
    missing = sorted(
        {
            ord(character)
            for character in text
            if not character.isspace() and ord(character) not in cmap
        }
    )
    if missing:
        values = ", ".join(f"U+{value:04X}" for value in missing[:20])
        print(f"Font {original} lacks used characters: {values}", file=sys.stderr)
        return 1
    output.parent.mkdir(parents=True, exist_ok=True)
    result = subset.main(
        [
            str(original),
            f"--text-file={characters}",
            f"--unicodes={REQUIRED_UNICODES}",
            "--layout-features=*",
            "--flavor=woff2",
            f"--output-file={output}",
            "--name-IDs=*",
            "--name-legacy",
            "--name-languages=*",
            "--notdef-glyph",
            "--notdef-outline",
            "--recommended-glyphs",
        ]
    )
    if result not in (None, 0) or not output.is_file() or output.stat().st_size == 0:
        print(f"FontTools did not produce {output}.", file=sys.stderr)
        return 1
    print(f"Created {output} ({output.stat().st_size} bytes); original preserved.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
