"""Generate OG images and PWA/favicon raster icons from the canonical OmniSocial L+dot mark."""
from PIL import Image, ImageDraw, ImageFont


def font(sz, bold=False):
    candidates = (
        ("DejaVuSans-Bold.ttf", "segoeuib.ttf", "arialbd.ttf")
        if bold
        else ("DejaVuSans.ttf", "segoeui.ttf", "arial.ttf")
    )
    bases = ("/usr/share/fonts/truetype/dejavu/", "C:/Windows/Fonts/", "")
    for base in bases:
        for name in candidates:
            try:
                return ImageFont.truetype(base + name, sz)
            except Exception:
                pass
    return ImageFont.load_default()


def draw_brand_mark(canvas, x0, y0, size, fill):
    """Draw the approved OmniSocial rounded L-shape + top-right circle mark (74x74 grid) supersampled 4x."""
    ss = 4
    w = max(1, int(round(size * ss)))
    scale = w / 74.0
    mask = Image.new("L", (w, w), 0)
    md = ImageDraw.Draw(mask)
    # Outer vertical stem + horizontal foot with bottom-left r=21 and outer caps r=11
    md.rounded_rectangle([0, 0, round(35 * scale), round(74 * scale)], radius=round(11 * scale), fill=255)
    md.rounded_rectangle([0, round(39 * scale), round(74 * scale), round(74 * scale)], radius=round(11 * scale), fill=255)
    # Clean bottom-left r=21 outer curve
    md.rectangle([0, round(53 * scale), round(21 * scale), round(74 * scale)], fill=0)
    md.pieslice([0, round(32 * scale), round(42 * scale), round(74 * scale)], 90, 180, fill=255)
    # Concave inner notch fillet at (35,39) with r=9
    md.rectangle([round(35 * scale), round(30 * scale), round(44 * scale), round(39 * scale)], fill=255)
    md.ellipse([round(35 * scale), round(21 * scale), round(53 * scale), round(39 * scale)], fill=0)
    # Top-right circle cx=57, cy=17, r=17
    md.ellipse([round(40 * scale), 0, round(74 * scale), round(34 * scale)], fill=255)

    out_sz = max(1, int(round(size)))
    mask = mask.resize((out_sz, out_sz), Image.Resampling.LANCZOS)
    solid = Image.new("RGBA", (out_sz, out_sz), fill + (255,) if len(fill) == 3 else fill)
    canvas.paste(solid, (int(round(x0)), int(round(y0))), mask)


def make_icon(sz, bg, fg, rounded=False):
    mode = "RGBA" if rounded else "RGB"
    img = Image.new(mode, (sz, sz), (0, 0, 0, 0) if rounded else bg)
    if rounded:
        ss = 4
        m = Image.new("L", (sz * ss, sz * ss), 0)
        ImageDraw.Draw(m).rounded_rectangle([0, 0, sz * ss - 1, sz * ss - 1], radius=round(sz * ss * 0.22), fill=255)
        m = m.resize((sz, sz), Image.Resampling.LANCZOS)
        img.paste(Image.new("RGBA", (sz, sz), bg + (255,)), (0, 0), m)
    mark_sz = sz * (0.64 if rounded else 0.56)
    pad = (sz - mark_sz) / 2.0
    draw_brand_mark(img, pad, pad, mark_sz, fg)
    return img


def main():
    img = Image.new("RGB", (1200, 630), (20, 20, 21))
    draw_brand_mark(img, 105, 94, 52, (185, 154, 255))
    d = ImageDraw.Draw(img)
    d.text((176, 94), "OmniSocial", font=font(46, True), fill=(245, 243, 248))
    d.text((105, 240), "Plan your social posts", font=font(68, True), fill=(245, 243, 248))
    d.text((105, 326), "in one workspace.", font=font(68, True), fill=(245, 243, 248))
    d.text((105, 444), "Free browser workspace. No sign-in required to start.", font=font(28), fill=(161, 161, 166))
    img.save("website/og.png", optimize=True)

    pv = Image.new("RGB", (1200, 630), (20, 20, 21))
    draw_brand_mark(pv, 105, 94, 52, (185, 154, 255))
    pd = ImageDraw.Draw(pv)
    pd.text((176, 94), "OmniSocial", font=font(46, True), fill=(245, 243, 248))
    pd.text((105, 240), "Privacy first by default.", font=font(66, True), fill=(245, 243, 248))
    pd.text((105, 344), "Your data stays in your browser.", font=font(36), fill=(161, 161, 166))
    pd.text((105, 404), "No login needed. No tracking.", font=font(36), fill=(161, 161, 166))
    pv.save("privacy-og.png", optimize=True)

    for sz in (192, 512):
        make_icon(sz, (20, 20, 21), (185, 154, 255)).save(f"icon-{sz}.png", optimize=True)
        make_icon(sz, (247, 247, 245), (116, 63, 228)).save(f"icon-{sz}-light.png", optimize=True)
    make_icon(180, (20, 20, 21), (185, 154, 255)).save("apple-touch-icon.png", optimize=True)
    make_icon(32, (20, 20, 21), (185, 154, 255), rounded=True).save("favicon-32x32.png", optimize=True)
    ico_48 = make_icon(48, (20, 20, 21), (185, 154, 255), rounded=True)
    ico_48.save("favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    print("images generated")


if __name__ == "__main__":
    main()
