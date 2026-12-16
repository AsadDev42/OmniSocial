"""Generate light shadcn/ui OG images and PWA/favicon raster icons from the canonical OmniSocial L+dot mark."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont


def font(sz, bold=False, semibold=False):
    if bold:
        candidates = ("DejaVuSans-Bold.ttf", "segoeuib.ttf", "arialbd.ttf")
    elif semibold:
        candidates = ("DejaVuSans-Bold.ttf", "seguisb.ttf", "segoeuib.ttf", "arialbd.ttf")
    else:
        candidates = ("DejaVuSans.ttf", "segoeui.ttf", "arial.ttf")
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
    md.rounded_rectangle([0, 0, round(35 * scale), round(74 * scale)], radius=round(11 * scale), fill=255)
    md.rounded_rectangle([0, round(39 * scale), round(74 * scale), round(74 * scale)], radius=round(11 * scale), fill=255)
    md.rectangle([0, round(53 * scale), round(21 * scale), round(74 * scale)], fill=0)
    md.pieslice([0, round(32 * scale), round(42 * scale), round(74 * scale)], 90, 180, fill=255)
    md.rectangle([round(35 * scale), round(30 * scale), round(44 * scale), round(39 * scale)], fill=255)
    md.ellipse([round(35 * scale), round(21 * scale), round(53 * scale), round(39 * scale)], fill=0)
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


def paste_rounded_panel(canvas, box, radius, fill, outline, shadow_alpha=18):
    """Render a crisp shadcn/ui card with subtle neutral elevation shadow and 1px hairline border."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    if shadow_alpha > 0:
        pad = 24
        sh = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
        sd = ImageDraw.Draw(sh)
        sd.rounded_rectangle([pad, pad + 6, pad + w, pad + h + 6], radius=radius, fill=(24, 24, 27, shadow_alpha))
        sh = sh.filter(ImageFilter.GaussianBlur(10))
        canvas.alpha_composite(sh, (x0 - pad, y0 - pad))
    ss = 2
    layer = Image.new("RGBA", (w * ss, h * ss), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    ld.rounded_rectangle(
        [0, 0, w * ss - 1, h * ss - 1],
        radius=radius * ss,
        fill=fill + (255,),
        outline=outline + (255,),
        width=max(2, ss),
    )
    layer = layer.resize((w, h), Image.Resampling.LANCZOS)
    canvas.alpha_composite(layer, (x0, y0))


def paste_rounded_image(canvas, src_img, box, radius, outline):
    """Fit an existing product capture cleanly into a rounded light shadcn/ui frame."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    pad = 24
    sh = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.rounded_rectangle([pad, pad + 8, pad + w, pad + h + 8], radius=radius, fill=(24, 24, 27, 22))
    sh = sh.filter(ImageFilter.GaussianBlur(12))
    canvas.alpha_composite(sh, (x0 - pad, y0 - pad))

    # Crop/resize preserving aspect ratio from top-left so sidebar + Calendar header stay sharp.
    sw, sh_in = src_img.size
    target_ratio = w / h
    crop_h = min(sh_in, int(round(sw / target_ratio)))
    cropped = src_img.crop((0, 0, sw, crop_h)).resize((w, h), Image.Resampling.LANCZOS).convert("RGBA")

    ss = 4
    mask = Image.new("L", (w * ss, h * ss), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w * ss - 1, h * ss - 1], radius=radius * ss, fill=255)
    mask = mask.resize((w, h), Image.Resampling.LANCZOS)

    framed = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    framed.paste(cropped, (0, 0), mask)
    border = Image.new("RGBA", (w * 2, h * 2), (0, 0, 0, 0))
    ImageDraw.Draw(border).rounded_rectangle([0, 0, w * 2 - 1, h * 2 - 1], radius=radius * 2, outline=outline + (255,), width=3)
    border = border.resize((w, h), Image.Resampling.LANCZOS)
    framed.alpha_composite(border)
    canvas.alpha_composite(framed, (x0, y0))


def make_og_images():
    root = Path(__file__).resolve().parent
    bg_canvas = (250, 250, 250)
    surface = (255, 255, 255)
    border = (228, 228, 231)
    ink = (9, 9, 11)
    wordmark_ink = (25, 23, 31)
    secondary = (82, 82, 91)
    brand_violet = (116, 63, 228)
    accent_text = (102, 52, 217)
    tint_bg = (245, 243, 255)
    tint_border = (221, 214, 254)

    # 1. Main website OG card (1200x630, white shadcn/ui + real light Calendar capture)
    og = Image.new("RGBA", (1200, 630), bg_canvas + (255,))
    paste_rounded_panel(og, (32, 32, 1168, 598), 20, surface, border, shadow_alpha=14)
    draw_brand_mark(og, 76, 80, 44, brand_violet)
    d = ImageDraw.Draw(og)
    d.text((134, 78), "OmniSocial", font=font(38, bold=True), fill=wordmark_ink)

    d.text((76, 174), "Plan your social", font=font(52, bold=True), fill=ink)
    d.text((76, 236), "posts in one", font=font(52, bold=True), fill=ink)
    d.text((76, 298), "workspace.", font=font(52, bold=True), fill=ink)

    d.text((76, 384), "Free browser planner. Queue, calendar,", font=font(22), fill=secondary)
    d.text((76, 416), "outreach, and analytics.", font=font(22), fill=secondary)

    pill_font = font(19, semibold=True)
    pill_text = "No sign-in required to start"
    pb = d.textbbox((0, 0), pill_text, font=pill_font)
    pill_w = (pb[2] - pb[0]) + 44
    pill_h = 46
    pill_x0, pill_y0 = 76, 482
    paste_rounded_panel(og, (pill_x0, pill_y0, pill_x0 + pill_w, pill_y0 + pill_h), 10, tint_bg, tint_border, shadow_alpha=0)
    d = ImageDraw.Draw(og)
    text_y = pill_y0 + (pill_h - (pb[3] - pb[1])) // 2 - pb[1]
    d.text((pill_x0 + 22, text_y), pill_text, font=pill_font, fill=accent_text)

    cal_path = root / "website/screens/calendar.webp"
    if cal_path.is_file():
        with Image.open(cal_path) as cal_img:
            paste_rounded_image(og, cal_img, (574, 76, 1126, 554), 14, border)
    else:
        paste_rounded_panel(og, (574, 76, 1126, 554), 14, bg_canvas, border, shadow_alpha=0)

    og.convert("RGB").save(root / "website/og.png", optimize=True)

    # 2. Privacy OG card (1200x630, crisp light shadcn/ui)
    pv = Image.new("RGBA", (1200, 630), bg_canvas + (255,))
    paste_rounded_panel(pv, (32, 32, 1168, 598), 20, surface, border, shadow_alpha=14)
    draw_brand_mark(pv, 88, 86, 48, brand_violet)
    pd = ImageDraw.Draw(pv)
    pd.text((152, 85), "OmniSocial", font=font(40, bold=True), fill=wordmark_ink)

    pd.text((88, 184), "Privacy first by default.", font=font(60, bold=True), fill=ink)
    pd.text((88, 276), "Your data stays in your browser.", font=font(30), fill=secondary)
    pd.text((88, 320), "No login needed. No tracking.", font=font(30), fill=secondary)

    cards = [
        ("Local by default", "Drafts stay in your browser"),
        ("Optional sync", "Only if you connect a server"),
        ("Zero tracking", "No ad scripts or analytics"),
    ]
    card_w, card_h, gap = 328, 114, 20
    start_x, start_y = 88, 420
    for idx, (title, desc) in enumerate(cards):
        cx0 = start_x + idx * (card_w + gap)
        paste_rounded_panel(pv, (cx0, start_y, cx0 + card_w, start_y + card_h), 12, bg_canvas, border, shadow_alpha=0)
        pd = ImageDraw.Draw(pv)
        pd.text((cx0 + 24, start_y + 26), title, font=font(21, semibold=True), fill=ink)
        pd.text((cx0 + 24, start_y + 62), desc, font=font(17), fill=secondary)

    pv.convert("RGB").save(root / "privacy-og.png", optimize=True)


def make_icons():
    root = Path(__file__).resolve().parent
    for sz in (192, 512):
        make_icon(sz, (20, 20, 21), (185, 154, 255)).save(root / f"icon-{sz}.png", optimize=True)
        make_icon(sz, (247, 247, 245), (116, 63, 228)).save(root / f"icon-{sz}-light.png", optimize=True)
    make_icon(180, (20, 20, 21), (185, 154, 255)).save(root / "apple-touch-icon.png", optimize=True)
    make_icon(32, (20, 20, 21), (185, 154, 255), rounded=True).save(root / "favicon-32x32.png", optimize=True)
    ico_48 = make_icon(48, (20, 20, 21), (185, 154, 255), rounded=True)
    ico_48.save(root / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--og-only", action="store_true", help="Regenerate only website/og.png and privacy-og.png (default safe mode)")
    parser.add_argument("--include-frozen-icons", action="store_true", help="Also regenerate SHA-256 frozen app/favicon icons (requires updating APPROVED-BRAND.sha256)")
    args = parser.parse_args()
    make_og_images()
    if args.include_frozen_icons and not args.og_only:
        make_icons()
    print("images generated")


if __name__ == "__main__":
    main()
