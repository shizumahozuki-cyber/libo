/** Turns the on-screen poster into a PNG. The picture is drawn away from the page, so its font has to travel inside it. */
async function fontCss(family: string): Promise<string> {
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRule[] = [];
    try {
      rules = Array.from(sheet.cssRules);
    } catch {
      continue; // a stylesheet from elsewhere
    }
    for (const r of rules) {
      if (!(r instanceof CSSFontFaceRule) || !r.style.getPropertyValue("font-family").includes(family)) continue;
      // The Latin file covers English, Filipino, ñ and ₱-free text; it is the one whose range starts at U+0.
      if (!/U\+0(000)?-(00)?FF/i.test(r.style.getPropertyValue("unicode-range"))) continue;
      const url = r.style.getPropertyValue("src").match(/url\(["']?([^"')]+)/)?.[1];
      if (!url) continue;
      const bytes = await (await fetch(new URL(url, sheet.href ?? location.href))).arrayBuffer();
      let bin = "";
      for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b);
      return `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${btoa(bin)}) format("woff2");font-weight:300 700}`;
    }
  }
  return "";
}

export async function posterPng(svg: SVGSVGElement, width = 2480): Promise<Blob> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const { width: w, height: h } = svg.viewBox.baseVal;
  const height = Math.round((width * h) / w);
  copy.setAttribute("width", String(width));
  copy.setAttribute("height", String(height));
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = await fontCss("Fredoka Variable");
  copy.prepend(style);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")!.drawImage(img, 0, 0, width, height);
    return await new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("The picture couldn't be made."))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}
