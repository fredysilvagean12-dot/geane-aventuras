import zlib
import struct
import math

def make_png(width, height, pixel_func):
    raw_rows = []
    for y in range(height):
        row = bytearray([0]) # filter type 0 (None)
        for x in range(width):
            r, g, b, a = pixel_func(x, y, width, height)
            row.extend((r, g, b, a))
        raw_rows.append(bytes(row))
    raw_data = b''.join(raw_rows)
    compressed = zlib.compress(raw_data, 9)

    def chunk(tag, data):
        length = struct.pack('>I', len(data))
        crc = struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
        return length + tag + data + crc

    png = bytearray(b'\x89PNG\r\n\x1a\n')
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    png.extend(chunk(b'IHDR', ihdr))
    png.extend(chunk(b'IDAT', compressed))
    png.extend(chunk(b'IEND', b''))
    return bytes(png)

def draw_icon(x, y, w, h):
    nx = (x - w / 2) / (w / 2)
    ny = (y - h / 2) / (h / 2)
    dist = math.sqrt(nx * nx + ny * ny)

    # Rounded rectangle background
    rx = abs(nx)
    ry = abs(ny)
    corner = max(0, rx - 0.7)**2 + max(0, ry - 0.7)**2
    if rx > 0.96 or ry > 0.96 or corner > 0.07:
        return (0, 0, 0, 0)

    # Background gradient: vibrant Mario sky / blue gradient
    t = (ny + 1) / 2
    r_bg = int(45 + t * 25)
    g_bg = int(140 - t * 30)
    b_bg = int(240 - t * 60)

    # Golden border ring
    if dist > 0.88 and dist < 0.94:
        return (255, 215, 0, 255)
    if dist >= 0.94 and dist <= 0.96:
        return (180, 130, 0, 255)

    # Red cap / hat of Geane
    if ny > -0.7 and ny < -0.2 and abs(nx) < 0.55:
        # Cap bill
        if ny > -0.35 and ny < -0.2 and nx > -0.4 and nx < 0.65:
            return (220, 30, 30, 255)
        # Cap crown
        if ny <= -0.35 and (nx*nx / 0.28 + (ny+0.45)**2 / 0.08) < 1.0:
            # White emblem circle on cap
            if (nx*nx / 0.025 + (ny+0.48)**2 / 0.02) < 1.0:
                # "G" emblem in cap
                if nx > -0.08 and nx < 0.08 and ny > -0.56 and ny < -0.40:
                    return (30, 100, 220, 255)
                return (255, 255, 255, 255)
            return (235, 40, 40, 255)

    # Face (peach skin)
    if ny >= -0.25 and ny <= 0.2 and abs(nx) < 0.42:
        # Eyes
        if ny >= -0.15 and ny <= -0.03:
            if (nx > 0.08 and nx < 0.22) or (nx > -0.28 and nx < -0.14):
                # Pupil
                if (nx > 0.12 and nx < 0.20) or (nx > -0.24 and nx < -0.16):
                    return (20, 20, 40, 255)
                return (255, 255, 255, 255)

        # Cheeks / blush
        if ny > 0.02 and ny < 0.12:
            if (nx > 0.20 and nx < 0.34) or (nx > -0.34 and nx < -0.20):
                return (255, 170, 150, 255)

        # Happy smile
        if ny > 0.08 and ny < 0.16 and abs(nx) < 0.15:
            return (180, 40, 40, 255)

        return (255, 220, 185, 255)

    # Overalls / Shirt
    if ny > 0.2 and ny < 0.8:
        if abs(nx) < 0.6:
            # Red shirt shoulders
            if abs(nx) > 0.32:
                return (230, 40, 40, 255)
            # Blue overalls
            if abs(nx) < 0.32:
                # Yellow overall buttons
                if ny > 0.28 and ny < 0.36 and (abs(nx - 0.18) < 0.05 or abs(nx + 0.18) < 0.05):
                    return (255, 220, 0, 255)
                return (35, 110, 230, 255)

    # Bottom banner / Ground
    if ny >= 0.72:
        # Green ground / grass
        if ny < 0.80:
            return (60, 190, 40, 255)
        # Dirt block
        return (160, 90, 45, 255)

    return (r_bg, g_bg, b_bg, 255)

with open('icon-192.png', 'wb') as f:
    f.write(make_png(192, 192, draw_icon))

with open('icon-512.png', 'wb') as f:
    f.write(make_png(512, 512, draw_icon))

with open('favicon.png', 'wb') as f:
    f.write(make_png(64, 64, draw_icon))

print("Icons generated successfully!")
