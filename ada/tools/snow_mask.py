"""Builds data/snowmask.png: white where snow can lie (land, not water)."""
import sys
import numpy as np
from PIL import Image, ImageFilter
N = 1200
t = np.frombuffer(open(sys.argv[1] if len(sys.argv) > 1 else "data/terrain.bin", "rb").read(), np.uint8).reshape(N, N)
land = np.isin(t, [1, 2, 3, 5, 6, 7, 8]).astype(np.uint8) * 255
a = Image.fromarray(land, "L").resize((600, 600), Image.BILINEAR).filter(ImageFilter.GaussianBlur(1.2))
img = Image.merge("LA", (Image.new("L", a.size, 255), a))
img.save("data/snowmask.png", optimize=True)
