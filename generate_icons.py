#!/usr/bin/env python3
"""
Generate simple icons for Twitter Spaces Downloader extension
"""

try:
    from PIL import Image, ImageDraw
    print("[OK] PIL/Pillow found")
except ImportError:
    print("Installing Pillow...")
    import subprocess
    import sys
    subprocess.check_call([sys.executable, "-m", "pip", "install", "Pillow"])
    from PIL import Image, ImageDraw
    print("[OK] Pillow installed")

def create_icon(size):
    """Create a simple download icon"""
    # Create image with Twitter blue background
    img = Image.new('RGBA', (size, size), (29, 161, 242, 255))  # Twitter blue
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
        [center_x - arrow_width // 2, shaft_top, center_x + arrow_width // 2, shaft_bottom],
        fill='white'
    )

    # Arrow head (triangle)
    arrow_size = arrow_width * 2
    arrow_y = shaft_bottom
    draw.polygon(
        [
            (center_x, arrow_y + arrow_width),  # Bottom point
            (center_x - arrow_size // 2, arrow_y),  # Left point
            (center_x + arrow_size // 2, arrow_y)   # Right point
        ],
        fill='white'
    )

    # Download base line
    line_width = arrow_size
    line_y = center_y + arrow_height // 3
    line_height = size // 16
    draw.rectangle(
        [center_x - line_width // 2, line_y, center_x + line_width // 2, line_y + line_height],
        fill='white'
    )

    return img

# Generate icons
sizes = [16, 48, 128]
for size in sizes:
    print(f"Generating icon{size}.png...")
    icon = create_icon(size)
    icon.save(f'icons/icon{size}.png', 'PNG')
    print(f"[OK] icons/icon{size}.png created")

print("\n[SUCCESS] All icons generated successfully!")
print("\nNext steps:")
print("1. Go to chrome://extensions/")
print("2. Enable Developer mode")
print("3. Click 'Load unpacked'")
print("4. Select the twitter-spaces-downloader folder")
