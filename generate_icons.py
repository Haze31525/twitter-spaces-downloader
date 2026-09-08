#!/usr/bin/env python3
"""Generate extension icons; requires the optional Pillow dependency."""

from pathlib import Path

from PIL import Image, ImageDraw

ICON_SIZES = (16, 48, 128)
ICON_DIRECTORY = Path(__file__).resolve().parent / "icons"


def create_icon(size: int) -> Image.Image:
    """Create a simple download icon"""
    # Create image with Twitter blue background
    img = Image.new("RGBA", (size, size), (29, 161, 242, 255))  # Twitter blue
    draw = ImageDraw.Draw(img)

    # Calculate dimensions
    center_x = size // 2
    center_y = size // 2
    arrow_width = size // 6
    arrow_height = size * 3 // 5

    # Draw white download arrow
    # Arrow shaft
    shaft_top = center_y - arrow_height // 3
    shaft_bottom = center_y + arrow_height // 4
    draw.rectangle(
        [
            center_x - arrow_width // 2,
            shaft_top,
            center_x + arrow_width // 2,
            shaft_bottom,
        ],
        fill="white",
    )

    # Arrow head (triangle)
    arrow_size = arrow_width * 2
    arrow_y = shaft_bottom
    draw.polygon(
        [
            (center_x, arrow_y + arrow_width),  # Bottom point
            (center_x - arrow_size // 2, arrow_y),  # Left point
            (center_x + arrow_size // 2, arrow_y),  # Right point
        ],
        fill="white",
    )

    # Download base line
    line_width = arrow_size
    line_y = center_y + arrow_height // 3
    line_height = size // 16
    draw.rectangle(
        [
            center_x - line_width // 2,
            line_y,
            center_x + line_width // 2,
            line_y + line_height,
        ],
        fill="white",
    )

    return img


def main() -> None:
    """Write the committed icon sizes relative to this script, not the caller's cwd."""
    ICON_DIRECTORY.mkdir(exist_ok=True)
    for size in ICON_SIZES:
        destination = ICON_DIRECTORY / f"icon{size}.png"
        create_icon(size).save(destination, "PNG")
        print(f"Created {destination}")


if __name__ == "__main__":
    main()
