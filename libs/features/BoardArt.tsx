import { center, frame, vertices, type Shape } from "../shared/whiteboard";
function Caption({ s }: { s: Shape }) {
  const { x, y } = center(s);
  const lines = s.label.split("\n"),
    size = Math.min(
      s.kind === "text" ? 32 : 19,
      s.h / (lines.length * 1.6),
      s.w / (Math.max(...lines.map((l) => l.length), 1) * 0.76),
    );
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      direction="rtl"
      fontFamily="Tahoma, Arial, sans-serif"
      fontWeight="bold"
      fontSize={size}
      fill={s.ink}
      stroke="none"
    >
      {lines.map((l, i) => (
        <tspan
          key={i}
          x={x}
          y={y + (i - (lines.length - 1) / 2) * size * 1.4 + size * 0.32}
        >
          {l}
        </tspan>
      ))}
    </text>
  );
}
export function Art({ items }: { items: Shape[] }) {
  return (
    <g data-art="true">
      {items.map((s) => {
        const { kind, x, y, w, h, angle, ink, color, weight } = s,
          c = center(s);
        if (kind === "pen" || kind === "arrow") {
          const pts = vertices(s, items),
            [a, b] = pts,
            coords = pts.map((p) => p.x + "," + p.y).join(" ");
          return (
            <g
              key={s.id}
              data-node={s.id}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline
                points={coords}
                stroke="transparent"
                strokeWidth={weight + 14}
              />
              <polyline points={coords} stroke={ink} strokeWidth={weight} />
              {kind === "arrow" && (
                <path
                  d="M -12 -6 L 0 0 L -12 6"
                  transform={
                    "translate(" +
                    b.x +
                    " " +
                    b.y +
                    ") rotate(" +
                    (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI +
                    ")"
                  }
                  stroke={ink}
                  strokeWidth={weight}
                />
              )}
            </g>
          );
        }
        return (
          <g
            key={s.id}
            data-node={s.id}
            transform={"rotate(" + angle + " " + c.x + " " + c.y + ")"}
            fill={color}
            stroke={ink}
            strokeWidth={weight}
            strokeLinejoin="round"
          >
            {kind === "oval" ? (
              <ellipse cx={c.x} cy={c.y} rx={w / 2} ry={h / 2} />
            ) : kind === "diamond" ? (
              <polygon
                points={[c.x, y, x + w, c.y, c.x, y + h, x, c.y].join(" ")}
              />
            ) : kind === "note" ? (
              <>
                <rect
                  x={x + 3}
                  y={y + 6}
                  width={w}
                  height={h}
                  rx={6}
                  fill="#252444"
                  opacity=".09"
                  stroke="none"
                />
                <rect x={x} y={y} width={w} height={h} rx={6} stroke="none" />
                <path
                  d={
                    "M " +
                    (x + w) +
                    " " +
                    (y + h * 0.81) +
                    " L " +
                    (x + w * 0.85) +
                    " " +
                    (y + h) +
                    " V " +
                    (y + h * 0.81) +
                    " Z"
                  }
                  fill="#000000"
                  opacity=".13"
                  stroke="none"
                />
              </>
            ) : (
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx={Math.min(16, h / 4)}
                fill={kind === "text" ? "transparent" : color}
                stroke={kind === "text" ? "none" : ink}
              />
            )}
            <Caption s={s} />
          </g>
        );
      })}
    </g>
  );
}
function download(blob: Blob, ext: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "roozin-board." + ext;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
export async function exportArt(
  svg: SVGSVGElement,
  items: Shape[],
  ext: string,
) {
  if (ext === "json")
    return download(
      new Blob([JSON.stringify({ version: 1, items })], {
        type: "application/json",
      }),
      ext,
    );
  const { x, y, w, h } = frame(items);
  const doc = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const scale = Math.min(2, 4096 / Math.max(w + 80, h + 80));
  const width = Math.ceil((w + 80) * scale),
    height = Math.ceil((h + 80) * scale);
  doc.setAttribute("viewBox", [x - 40, y - 40, w + 80, h + 80].join(" "));
  doc.setAttribute("width", String(width));
  doc.setAttribute("height", String(height));
  doc.append(svg.querySelector("[data-art]")!.cloneNode(true));
  const blob = new Blob([new XMLSerializer().serializeToString(doc)], {
    type: "image/svg+xml;charset=utf-8",
  });
  if (ext === "svg") return download(blob, ext);
  const image = new Image();
  image.src = URL.createObjectURL(blob);
  try {
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "white";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0);
    const png = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve),
    );
    if (!png) throw Error();
    download(png, ext);
  } finally {
    URL.revokeObjectURL(image.src);
  }
}
