/**
 * Pictures from Wikimedia Commons for learner notes, used lawfully.
 *
 * Commons states every file's licence. Only these are taken:
 *   - public domain and CC0 (no conditions);
 *   - CC BY and CC BY-SA, any version (reuse allowed with credit to the
 *     author and the licence; the picture is used unchanged, so share-alike
 *     asks nothing more of the notes).
 * Anything else (GFDL-only, "non-commercial", "no derivatives", fair use,
 * files marked as trademarked or showing identifiable people) is skipped.
 *
 * Every picture keeps its credit, printed under it in the notes:
 *   Image: <author>, <licence>, via Wikimedia Commons (commons.wikimedia.org/?curid=<id>)
 * which gives the title (in the figure), author, source and licence, as the
 * Creative Commons licences ask.
 */
import sharp from "sharp";

const API = "https://commons.wikimedia.org/w/api.php";
// Wikimedia asks automated clients to say who they are.
const USER_AGENT = "KalaboBoardingAI/1.0 (https://kalaboboarding.com; school learner notes)";

export interface CommonsPicture {
  /** The file's page on Commons. */
  pageUrl: string;
  /** Short link that also works in print: commons.wikimedia.org/?curid=… */
  shortUrl: string;
  fileTitle: string;
  author: string;
  license: string;
  licenseUrl?: string;
  /** The line printed under the picture. */
  credit: string;
  imageUrl: string;
  width: number;
  height: number;
}

/** What the Commons API returns per file (formatversion=2, imageinfo with extmetadata). */
export interface CommonsPage {
  pageid: number;
  title: string;
  index?: number;
  imageinfo?: {
    url: string;
    thumburl?: string;
    descriptionurl: string;
    mime: string;
    width: number;
    height: number;
    extmetadata?: Record<string, { value?: string } | undefined>;
  }[];
}

const meta = (p: CommonsPage, key: string) => (p.imageinfo?.[0]?.extmetadata?.[key]?.value ?? "").toString();
const stripHtml = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();

/** Licences we may use, by Commons' licence code (and short name, for older files). */
export function usableLicense(code: string, shortName: string): boolean {
  const c = code.trim().toLowerCase();
  const n = shortName.trim().toLowerCase();
  if (/\b(nc|nd)\b|non-?commercial|no-?deriv|fair use/.test(`${c} ${n}`)) return false;
  return /^(pd|cc0|cc-zero|cc-by-[0-9.]+|cc-by-sa-[0-9.]+)$/.test(c)
    || /^(public domain|pd\b|cc0|cc by( |-)?[0-9.]+|cc by-sa [0-9.]+)/.test(n);
}

/** Language codes Commons puts at the end of translated diagrams' file names. */
const LANGS = new Set("en eng fr de es pt it nl pl ru uk az ar fa he hi bn ta te zh ja ko tr el cs sk sl hr sr bg ro hu fi sv no nb da et lv lt ca eu gl vi th id ms sw af sq mk be ka hy kk uz mn ur ne si lb ga cy is mt".split(" "));

const NOISE = new Set(["diagram", "diagrams", "labelled", "labeled", "label", "picture", "image", "photo", "photograph", "showing", "with", "from", "parts", "structure", "simple", "the", "and", "for", "of"]);
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length >= 3 && !NOISE.has(w));

/** The best usable file among the search results, or null. Pure: tested without the internet. */
export function pickPicture(pages: CommonsPage[], query: string): CommonsPicture | null {
  const want = words(query);
  const diagramWanted = /diagram|label|structure|cycle|parts|cross.?section|schema/i.test(query);
  const scored = pages
    .map((p) => {
      const info = p.imageinfo?.[0];
      if (!info) return null;
      if (!/^image\/(png|jpeg|svg\+xml|webp)$/.test(info.mime)) return null;
      if (info.width < 300 || info.height < 200) return null;
      if (!usableLicense(meta(p, "License"), meta(p, "LicenseShortName"))) return null;
      if (meta(p, "Restrictions").trim()) return null; // trademarked, personality rights …
      const author = stripHtml(meta(p, "Artist")).slice(0, 90);
      const pd = /^(pd|cc0|cc-zero)/i.test(meta(p, "License")) || /^(public domain|cc0)/i.test(meta(p, "LicenseShortName"));
      if (!author && !pd) return null; // CC BY needs a name to credit
      const name = p.title.replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, "");
      const have = new Set(words(name));
      const hits = want.filter((w) => have.has(w) || [...have].some((h) => h.startsWith(w) || w.startsWith(h))).length;
      if (want.length && hits === 0) return null; // nothing in common with what was asked for
      let score = hits * 10 - (p.index ?? 20);
      if (diagramWanted && info.mime === "image/svg+xml") score += 6;
      if (diagramWanted && /diagram|labell?ed|structure|_en\b|-en\b|english/i.test(name)) score += 5;
      if (/\b(stamp|coin|logo|flag|map of)\b/i.test(name) && !/stamp|coin|logo|flag|map/i.test(query)) score -= 20;
      // Diagrams come in many languages ("…-fr", "… az", "(es)"): labels must be English.
      // A code after "-", "_" or in brackets; after a space only on diagrams (photo names end in words like "air").
      const lang = (/[-_(]([a-z]{2,3})\)?$/i.exec(name) ?? (info.mime === "image/svg+xml" ? / ([a-z]{2,3})$/i.exec(name) : null))?.[1]?.toLowerCase();
      if (lang && LANGS.has(lang)) {
        if (lang !== "en" && lang !== "eng") return null; // labels learners cannot read
        score += 8;
      }
      return { p, info, author: author || "Unknown author", name, score };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.score - a.score);
  const best = scored[0];
  if (!best) return null;
  const license = meta(best.p, "LicenseShortName") || meta(best.p, "License").toUpperCase();
  const shortUrl = `commons.wikimedia.org/?curid=${best.p.pageid}`;
  return {
    pageUrl: best.info.descriptionurl,
    shortUrl,
    fileTitle: best.name.replace(/_/g, " "),
    author: best.author,
    license,
    licenseUrl: meta(best.p, "LicenseUrl") || undefined,
    credit: `Image: ${best.author}, ${license}, via Wikimedia Commons (${shortUrl})`,
    imageUrl: best.info.thumburl || best.info.url,
    width: best.info.width,
    height: best.info.height,
  };
}

/** Searches Commons for a picture of `query`; downloads the best usable one as a PNG. Null when nothing suitable is found or Commons cannot be reached. */
async function search(text: string, signal?: AbortSignal): Promise<CommonsPage[]> {
  const params = new URLSearchParams({
    action: "query", format: "json", formatversion: "2",
    generator: "search", gsrsearch: `${text} filetype:bitmap|drawing`, gsrnamespace: "6", gsrlimit: "20",
    prop: "imageinfo", iiprop: "url|mime|size|extmetadata", iiurlwidth: "1000",
    iiextmetadatafilter: "License|LicenseShortName|LicenseUrl|Artist|Restrictions",
  });
  const timeout = AbortSignal.timeout(12_000);
  const res = await fetch(`${API}?${params}`, { headers: { "User-Agent": USER_AGENT, "Api-User-Agent": USER_AGENT }, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (!res.ok) return [];
  return ((await res.json()) as { query?: { pages?: CommonsPage[] } }).query?.pages ?? [];
}

export async function findCommonsPicture(query: string, signal?: AbortSignal): Promise<{ picture: CommonsPicture; png: Buffer; width: number; height: number } | null> {
  try {
    let picture = pickPicture(await search(query, signal), query);
    // Nothing matched the exact phrase: try once more with just its main words ("flowering plant parts diagram" -> "flowering plant").
    const simpler = words(query).slice(0, 3).join(" ");
    if (!picture && simpler && simpler !== query.toLowerCase()) picture = pickPicture(await search(simpler, signal), query);
    if (!picture) return null;
    const img = await fetch(picture.imageUrl, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(20_000) });
    if (!img.ok) return null;
    const bytes = Buffer.from(await img.arrayBuffer());
    if (bytes.length > 8 * 1024 * 1024) return null;
    // Kept in colour (clearer for learners), on white, at most 1200 px.
    const { data, info } = await sharp(bytes).flatten({ background: "#ffffff" })
      .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
      .png({ compressionLevel: 9 }).toBuffer({ resolveWithObject: true });
    return { picture, png: data, width: info.width, height: info.height };
  } catch {
    return null; // offline, slow or refused: the notes go on without this picture
  }
}
