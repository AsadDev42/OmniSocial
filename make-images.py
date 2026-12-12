"""Generate OG image and PWA icons. Run by GitHub Actions because the
push tool used here cannot upload binary files."""
from PIL import Image, ImageDraw, ImageFont

def font(sz, bold=False):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    for base in ("/usr/share/fonts/truetype/dejavu/", ""):
        try:
            return ImageFont.truetype(base + name, sz)
        except Exception:
            pass
    return ImageFont.load_default()

img = Image.new("RGB", (1200, 630), (20, 20, 21))
d = ImageDraw.Draw(img)
d.ellipse([90, 90, 150, 150], fill=(139, 92, 246))
d.text((90, 200), "OmniSocial", font=font(92, True), fill=(237, 237, 237))
d.text((90, 320), "Free social media scheduler, one place.", font=font(42), fill=(161, 161, 166))
d.text((90, 390), "Queue, calendar, brand outreach. No login.", font=font(42), fill=(161, 161, 166))
d.text((90, 510), "Built by Asad Farooq, Pixel2Tech", font=font(32), fill=(157, 157, 164))
img.save("website/og.png", optimize=True)

for sz in (192, 512):
    ic = Image.new("RGB", (sz, sz), (25, 25, 27))
    dd = ImageDraw.Draw(ic)
    dd.ellipse([sz * .36, sz * .36, sz * .64, sz * .64], fill=(139, 92, 246))
    ic.save(f"icon-{sz}.png", optimize=True)
pv = Image.new("RGB", (1200, 630), (20, 20, 21))
pd = ImageDraw.Draw(pv)
pd.ellipse([90, 90, 150, 150], fill=(139, 92, 246))
pd.text((90, 200), "OmniSocial privacy", font=font(80, True), fill=(237, 237, 237))
pd.text((90, 320), "Your data stays in your browser.", font=font(42), fill=(161, 161, 166))
pd.text((90, 390), "No login needed. No tracking.", font=font(42), fill=(161, 161, 166))
pv.save("privacy-og.png", optimize=True)
print("images generated")
