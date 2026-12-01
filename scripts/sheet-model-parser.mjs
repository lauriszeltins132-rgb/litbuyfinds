/**
 * Row-exact parser for the Google Sheets editor page (`/edit?gid=…`).
 *
 * The page embeds the sheet as `bootstrapData.changes.firstchunk`: a list of chunks, each
 * `[[gid, r0, r1, c0, c1], formulas, _, cells]` with `cells` in row-major order. A cell
 * `{"25": N}` means "same content as the N-th non-empty cell of this chunk".
 *
 * A product block is laid out in one row:  name | LINK | CNY | USD | image | QC
 * (Trending-style tabs use name | image | CNY | LINK | USD instead.)
 * The LINK cell carries the product hyperlink (field "24"). Every value is read from the
 * cells of that same row at fixed offsets: nothing is borrowed from a neighbouring product.
 * (The previous text-scanning parser took the name from before the link and the first price
 * after it, which mixed up neighbouring products whenever the sheet repeated a value.)
 */

const LINK_RE = /litbuy\.com\/product\/(weidian|taobao)\/(\d+)/i;

export function extractBootstrapData(html) {
  const marker = "var bootstrapData = ";
  const start = html.indexOf(marker);
  if (start < 0) return null;
  const text = html.slice(start + marker.length);
  // bootstrapData is a single JSON object literal; find its end by brace matching.
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return JSON.parse(text.slice(0, i + 1));
    }
  }
  return null;
}

/**
 * A cell arrives either as [ {"2":…, "3":…} ] or in a compact positional form
 * [v1, v2, v3, …] where element k holds field "k+1" (e.g. [null, 54, null, 19, null, 46, [value]]).
 */
function toCellObject(raw) {
  if (raw.length === 1 && raw[0] && typeof raw[0] === "object" && !Array.isArray(raw[0])) return raw[0];
  const cell = {};
  raw.forEach((value, k) => {
    if (value != null) cell[String(k + 1)] = value;
  });
  return cell;
}

function hasContent(cell) {
  return cell && (cell["3"] != null || cell["7"] != null);
}

/** Rebuild the sheet grid for one tab: Map<"row,col", cell>. Rows/cols are 0-based. */
export function decodeSheetGrid(html, gid) {
  const data = extractBootstrapData(html);
  const chunks = data?.changes?.firstchunk ?? [];
  const grid = new Map();

  for (const chunk of chunks) {
    let parsed;
    try {
      parsed = JSON.parse(chunk[1]);
    } catch {
      continue;
    }
    if (!Array.isArray(parsed) || !Array.isArray(parsed[0]) || parsed[0].length < 5) continue;
    const [rangeGid, r0, , c0, c1] = parsed[0];
    if (String(rangeGid) !== String(gid)) continue;
    const cells = Array.isArray(parsed[3]) ? parsed[3] : [];
    const width = c1 - c0;
    if (width <= 0) continue;

    const nonEmpty = [];
    cells.forEach((raw, i) => {
      // Empty cells ([] or null) are not counted: back-references index only non-empty cells.
      if (!Array.isArray(raw) || raw.length === 0) return;
      let cell = toCellObject(raw);
      if ("25" in cell) cell = nonEmpty[cell["25"]] ?? {};
      nonEmpty.push(cell);

      const key = `${r0 + Math.floor(i / width)},${c0 + (i % width)}`;
      const prev = grid.get(key);
      // Chunks overlap: never let an empty cell replace one that has content,
      // but keep a hyperlink that only the later chunk carries.
      if (!prev) grid.set(key, cell);
      else if (hasContent(cell) || (cell["24"] && !hasContent(prev))) grid.set(key, cell);
      else if (cell["24"] && !prev["24"]) grid.set(key, { ...prev, 24: cell["24"] });
    });
  }
  return grid;
}

/** Plain value of a cell: string, number or null. */
export function cellValue(cell) {
  if (!cell) return null;
  const v = cell["3"];
  if (Array.isArray(v) && v.length) {
    if (v[0] === 2) return v[1] ?? null;
    if (v[0] && typeof v[0] === "object") return v[0]["3"] ?? null;
  }
  const sub = cell["7"];
  if (Array.isArray(sub) && sub[0] && typeof sub[0] === "object") {
    if ("3" in sub[0]) return sub[0]["3"];
    if (Array.isArray(sub[0]["8"]) && typeof sub[0]["8"][0] === "string") return sub[0]["8"][0];
  }
  return null;
}

function toNumber(value) {
  if (typeof value === "number") return value;
  if (typeof value === "string" && /\d/.test(value)) {
    const n = Number(value.replace(/[^\d.]/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/**
 * Every product block in the tab, each read from its own row.
 * @returns {{row:number,col:number,platform:string,listingId:string,link:string,
 *            name:string,cny:number|null,usd:number|null,image:string,qc:string}[]}
 */
export function parseSheetModel(html, gid) {
  const grid = decodeSheetGrid(html, gid);
  const at = (r, c) => grid.get(`${r},${c}`);
  const blocks = [];

  for (const [key, cell] of grid) {
    const match = LINK_RE.exec(cell["24"] ?? "");
    if (!match) continue;
    const [r, c] = key.split(",").map(Number);
    // An image cell holds an IMAGE() URL or an embedded picture ({"8": …} inside "3"/"7").
    const isImage = (cell) => {
      if (!cell || cell["24"]) return false;
      const v = cellValue(cell);
      if (typeof v === "string" && /^https?:\/\//.test(v)) return true;
      return [cell["3"], cell["7"]].some(
        (x) => Array.isArray(x) && x[0] && typeof x[0] === "object" && "8" in x[0]
      );
    };
    // Two layouts exist. Standard tabs: name | LINK | CNY | USD | image | QC.
    // Trending/Mobile-style tabs:        name | image | CNY | LINK | USD.
    // The image cell's position decides which one this block uses.
    const compact = !isImage(at(r, c + 3)) && isImage(at(r, c - 2));
    const off = compact
      ? { name: -3, cny: -1, usd: 1, image: -2, qc: null }
      : { name: -1, cny: 1, usd: 2, image: 3, qc: 4 };

    // Standard layout: the name is just left of LINK, or (2-column merged cell) two left.
    // Use the second one only if it is plain text from this block (not the previous
    // block's QC/LINK cell, no hyperlink).
    let name = cellValue(at(r, c + off.name));
    if (!compact && (name == null || name === "")) {
      const left2 = at(r, c - 2);
      const v = cellValue(left2);
      if (typeof v === "string" && !left2?.["24"] && !/^(qc|link)$/i.test(v.trim())) name = v;
    }
    const image = cellValue(at(r, c + off.image));
    const qcCell = off.qc == null ? null : at(r, c + off.qc);
    const usd = toNumber(cellValue(at(r, c + off.usd)));
    blocks.push({
      row: r + 1,
      col: c + 1,
      platform: match[1].toLowerCase(),
      listingId: match[2],
      link: cell["24"],
      name: typeof name === "string" ? name.replace(/\s+/g, " ").trim() : "",
      cny: toNumber(cellValue(at(r, c + off.cny))),
      layout: compact ? "compact" : "standard",
      usd: usd == null ? null : Math.round(usd * 100) / 100,
      image: typeof image === "string" && /^https?:\/\//.test(image) ? image.trim() : "",
      qc: typeof qcCell?.["24"] === "string" ? qcCell["24"] : "",
    });
  }
  return blocks.sort((a, b) => a.row - b.row || a.col - b.col);
}

// Max raised from $400 to $1,000 for watches; CNY_PER_USD_RANGE below still guards units.
export const TRUSTED_PRICE_USD = { min: 3, max: 1000 };
// The sheet's $ column is ¥ ÷ 7; allow 6.0–7.6 so a hand-entered $ still passes.
export const CNY_PER_USD_RANGE = { min: 6.0, max: 7.6 };

/**
 * Guardrail for one block's price. Returns { price, issue }: price is null whenever the
 * block's own $ cell is missing, outside the trusted range, or disagrees with its own ¥ cell.
 */
export function checkBlockPrice(block) {
  const { usd, cny } = block;
  if (usd == null) return { price: null, issue: "price_missing" };
  if (usd < TRUSTED_PRICE_USD.min || usd > TRUSTED_PRICE_USD.max) {
    return { price: null, issue: "price_out_of_range" };
  }
  if (cny != null && cny > 0) {
    // A $ value at or above the ¥ value means a dollar amount sits in the ¥ column (the
    // Mobile tab's "37¥" pattern) or the columns are swapped: never convert, just reject.
    if (usd >= cny) return { price: null, issue: "usd_not_below_cny" };
    const rate = cny / usd;
    if (rate < CNY_PER_USD_RANGE.min || rate > CNY_PER_USD_RANGE.max) {
      return { price: null, issue: "price_cny_mismatch" };
    }
  }
  return { price: usd, issue: null };
}
