import os
from PIL import Image, ImageDraw

def create_icon(size):
    # Create an RGBA image
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    # Background circle with gradient effect or rounded rectangle
    margin = int(size * 0.06)
    radius = int(size * 0.28)
    
    # Rounded background: vibrant purple/indigo to cyan gradient base
    # We draw concentric rounded rectangles or antialiased base
    draw.rounded_rectangle(
        [(margin, margin), (size - margin, size - margin)],
        radius=radius,
        fill=(17, 24, 39, 255), # dark slate
        outline=(99, 102, 241, 230), # indigo border
        width=max(1, int(size * 0.04))
    )

    # Musical note + lyrics line motif
    # Center coordinates
    scale = size / 128.0
    
    # Draw musical notes / equalizer bars
    # Bar 1
    b1_x = int(32 * scale)
    b1_y = int(82 * scale)
    b1_h = int(36 * scale)
    draw.rounded_rectangle([(b1_x, b1_y - b1_h), (b1_x + int(10 * scale), b1_y)], radius=int(3*scale), fill=(168, 85, 247)) # purple

    # Bar 2
    b2_x = int(48 * scale)
    b2_y = int(82 * scale)
    b2_h = int(52 * scale)
    draw.rounded_rectangle([(b2_x, b2_y - b2_h), (b2_x + int(10 * scale), b2_y)], radius=int(3*scale), fill=(56, 189, 248)) # sky cyan

    # Bar 3
    b3_x = int(64 * scale)
    b3_y = int(82 * scale)
    b3_h = int(40 * scale)
    draw.rounded_rectangle([(b3_x, b3_y - b3_h), (b3_x + int(10 * scale), b3_y)], radius=int(3*scale), fill=(244, 114, 182)) # pink

    # Lyrics lines (representing text lines on the right)
    line_x = int(84 * scale)
    line_w = int(24 * scale)
    
    # Line 1
    draw.rounded_rectangle([(line_x, int(42 * scale)), (line_x + line_w, int(48 * scale))], radius=int(2*scale), fill=(224, 231, 255))
    # Line 2 (active glowing line)
    draw.rounded_rectangle([(line_x, int(54 * scale)), (line_x + int(28 * scale), int(60 * scale))], radius=int(2*scale), fill=(56, 189, 248))
    # Line 3
    draw.rounded_rectangle([(line_x, int(66 * scale)), (line_x + int(18 * scale), int(72 * scale))], radius=int(2*scale), fill=(148, 163, 184))
    # Line 4
    draw.rounded_rectangle([(line_x, int(78 * scale)), (line_x + line_w, int(84 * scale))], radius=int(2*scale), fill=(100, 116, 139))

    return image

os.makedirs("icons", exist_ok=True)
for s in [16, 32, 48, 96, 128]:
    icon = create_icon(s)
    icon.save(f"icons/icon-{s}.png", "PNG")
    print(f"Generated icons/icon-{s}.png")
