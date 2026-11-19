/**
 * The LevelForge wordmark, drawn as pixel letters made of the game's own
 * ground: a cell with open space above it gets grass, the rest is dirt.
 */
const GLYPHS: Record<string, string[]> = {
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  V: ["#...#", "#...#", "#...#", "#...#", ".#.#.", ".#.#.", "..#.."],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  G: [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###."],
};

const SVG_NS = "http://www.w3.org/2000/svg";

/** An SVG of `text` in pixel letters. Only the letters of "LEVELFORGE" are drawn. */
export function pixelWordmark(text: string, label: string): SVGSVGElement {
  const letters = [...text.toUpperCase()].filter((char) => GLYPHS[char]);
  const width = letters.length * 6 - 1;
  const height = 7;
  const filled = (col: number, row: number): boolean => {
    if (row < 0) return false;
    const letter = letters[Math.floor(col / 6)];
    const x = col % 6;
    return x < 5 && GLYPHS[letter]?.[row]?.[x] === "#";
  };

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);
  svg.setAttribute("shape-rendering", "crispEdges");
  svg.classList.add("pixel-wordmark");

  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      if (!filled(col, row)) continue;
      const grass = !filled(col, row - 1);
      const cell = document.createElementNS(SVG_NS, "rect");
      cell.setAttribute("x", String(col));
      cell.setAttribute("y", String(row));
      cell.setAttribute("width", "1");
      cell.setAttribute("height", "1");
      cell.setAttribute("class", grass ? "px-grass" : "px-dirt");
      svg.append(cell);
    }
  }
  return svg;
}
