/**
 * CSV / TXT import for easy website setup.
 *
 * Owners can download a sample CSV, fill it in, upload it, preview the parsed
 * data, and apply it to their website config. Nothing is published
 * automatically — the import only fills the working draft which the owner
 * reviews and publishes themselves.
 *
 * No external libraries are used; a small CSV parser handles quoted fields
 * and commas inside quotes, which is enough for the template format below.
 */

import type { Service, WebsiteContent } from "./website";

export const CSV_HEADERS = [
  "Business Name",
  "Business Description",
  "Business Category",
  "Contact Number",
  "Email",
  "Address",
  "WhatsApp",
  "Instagram",
  "Facebook",
  "Business Hours",
  "Product/Service Name",
  "Product/Service Description",
  "Price",
  "Image URL",
] as const;

/** One imported product/service row. */
export type ImportedItem = {
  name: string;
  description: string;
  price: string;
  imageUrl: string;
};

export type ImportedData = {
  businessName: string;
  description: string;
  category: string;
  phone: string;
  email: string;
  address: string;
  whatsapp: string;
  instagram: string;
  facebook: string;
  hours: string;
  items: ImportedItem[];
};

/** Minimal RFC-4180-ish CSV line parser (quoted fields + embedded commas). */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((f) => f.trim());
}

/** Parses a key: value TXT document (one label per line). */
function parseTxt(text: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (key) map[key] = value;
  }
  return map;
}

const ALIASES: Record<string, string> = {
  "business name": "businessName",
  "business description": "description",
  "business category": "category",
  "contact number": "phone",
  phone: "phone",
  email: "email",
  address: "address",
  whatsapp: "whatsapp",
  instagram: "instagram",
  facebook: "facebook",
  "business hours": "hours",
};

const ITEM_ALIASES: Record<string, string> = {
  "product/service name": "name",
  "product/service description": "description",
  "product name": "name",
  "product description": "description",
  price: "price",
  "image url": "imageUrl",
};

export type ParseResult =
  | { ok: true; data: ImportedData }
  | { ok: false; errors: string[] };

export function parseImportFile(
  fileName: string,
  text: string,
): ParseResult {
  const errors: string[] = [];
  const isCsv = /\.csv$/i.test(fileName) || text.includes(",");

  let businessName = "";
  let description = "";
  let category = "";
  let phone = "";
  let email = "";
  let address = "";
  let whatsapp = "";
  let instagram = "";
  let facebook = "";
  let hours = "";
  let items: ImportedItem[] = [];

  if (isCsv) {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      return {
        ok: false,
        errors: ["The file needs a header row and at least one data row."],
      };
    }
    const headers = splitCsvLine(lines[0]).map(
      (h) => h.toLowerCase() || "",
    );
    const known = headers.filter((h) => ITEM_ALIASES[h] || ALIASES[h]);
    if (known.length === 0) {
      return {
        ok: false,
        errors: [
          "Unrecognized columns. Please use the downloadable CSV template so the columns match.",
        ],
      };
    }
    for (const line of lines.slice(1)) {
      const cells = splitCsvLine(line);
      const row: Record<string, string> = {};
      headers.forEach((h, i) => {
        row[h] = cells[i] ?? "";
      });
      // Business-level fields: take the first non-empty value found.
      for (const [h, value] of Object.entries(row)) {
        const field = ALIASES[h];
        if (!field) continue;
        if (field === "businessName" && !businessName) businessName = value;
        else if (field === "description" && !description) description = value;
        else if (field === "category" && !category) category = value;
        else if (field === "phone" && !phone) phone = value;
        else if (field === "email" && !email) email = value;
        else if (field === "address" && !address) address = value;
        else if (field === "whatsapp" && !whatsapp) whatsapp = value;
        else if (field === "instagram" && !instagram) instagram = value;
        else if (field === "facebook" && !facebook) facebook = value;
        else if (field === "hours" && !hours) hours = value;
      }
      // Product row (only when some product field is present).
      const name = row["product/service name"] || row["product name"] || "";
      if (name || row["price"] || row["product/service description"]) {
        items.push({
          name,
          description: row["product/service description"] || "",
          price: row["price"] || "",
          imageUrl: row["image url"] || "",
        });
      }
    }
  } else {
    const map = parseTxt(text);
    const mapped: Record<string, string> = {};
    for (const [k, v] of Object.entries(map)) {
      const field = ALIASES[k];
      if (field) mapped[field] = v;
    }
    businessName = mapped.businessName ?? "";
    description = mapped.description ?? "";
    category = mapped.category ?? "";
    phone = mapped.phone ?? "";
    email = mapped.email ?? "";
    address = mapped.address ?? "";
    whatsapp = mapped.whatsapp ?? "";
    instagram = mapped.instagram ?? "";
    facebook = mapped.facebook ?? "";
    hours = mapped.hours ?? "";
    // TXT products: lines like "Product: name | description | price | image"
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      const m = line.match(/^product\s*:\s*(.+)$/i);
      if (!m) continue;
      const [name, desc = "", price = "", image = ""] = m[1]
        .split("|")
        .map((p) => p.trim());
      items.push({ name, description: desc, price, imageUrl: image });
    }
  }

  // Validation of required fields.
  if (!businessName.trim()) errors.push("Business Name is required.");
  if (items.length === 0) {
    errors.push("At least one product/service row is required.");
  }
  const nameless = items.filter((it) => !it.name.trim());
  if (nameless.length > 0) {
    errors.push(
      `${nameless.length} product/service row(s) are missing the Product/Service Name.`,
    );
  }
  items = items.filter((it) => it.name.trim());

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      businessName,
      description,
      category,
      phone,
      email,
      address,
      whatsapp,
      instagram,
      facebook,
      hours,
      items,
    },
  };
}

/** Applies imported data onto website content (the working draft only). */
export function applyImportedData(
  content: WebsiteContent,
  data: ImportedData,
): WebsiteContent {
  const now = Date.now();
  const services: Service[] = data.items.map((it, i) => ({
    id: `svc-imp-${now}-${i}`,
    name: it.name,
    description: it.description,
    price: it.price,
    imageUrl: it.imageUrl,
  }));

  return {
    ...content,
    businessName: data.businessName || content.businessName,
    aboutText: data.description || content.aboutText,
    phone: data.phone || content.phone,
    email: data.email || content.email,
    address: data.address || content.address,
    whatsapp: data.whatsapp || content.whatsapp,
    instagram: data.instagram || content.instagram,
    facebook: data.facebook || content.facebook,
    heroHeadline: data.businessName
      ? `Welcome to ${data.businessName}`
      : content.heroHeadline,
    services,
    hours:
      data.hours && data.hours !== content.hours.map((h) => `${h.days} ${h.time}`).join(" ")
        ? [{ id: `hrs-imp-${now}`, days: "Business Hours", time: data.hours }]
        : content.hours,
  };
}

/* ------------------------------------------------------------------ */
/* Sample template downloads                                           */
/* ------------------------------------------------------------------ */

const SAMPLE_ROWS = [
  CSV_HEADERS.join(","),
  '"Kopi Senja Roastery","Artisan coffee roastery serving fresh single-origin brews and cozy vibes in Bandung since 2019.","Food & Beverage","0812-9876-5432","hello@kopisenja.id","Jl. Braga No. 25, Bandung","6281298765432","kopisenja","KopiSenja","Mon–Fri 08:00–22:00, Sat–Sun 09:00–23:00","Es Kopi Senja","Signature iced milk coffee with our house blend","Rp 25.000",""',
  ',,,,,,,,"","","","Kopi Gula Aren","Traditional palm-sugar coffee, sweet and smooth","Rp 22.000",""',
  ',,,,,,,,"","","","Croissant Butter","Freshly baked butter croissant, flaky and golden","Rp 18.000",""',
  ',,,,,,,,"","","","Coffee Beans 250g","Take-home pack of our roasted house blend","Rp 85.000",""',
].join("\n");

const SAMPLE_TXT = `Business Name: Kopi Senja Roastery
Business Description: Artisan coffee roastery serving fresh single-origin brews and cozy vibes in Bandung since 2019.
Business Category: Food & Beverage
Contact Number: 0812-9876-5432
Email: hello@kopisenja.id
Address: Jl. Braga No. 25, Bandung
WhatsApp: 6281298765432
Instagram: kopisenja
Facebook: KopiSenja
Business Hours: Mon–Fri 08:00–22:00, Sat–Sun 09:00–23:00
Product: Es Kopi Senja | Signature iced milk coffee with our house blend | Rp 25.000
Product: Kopi Gula Aren | Traditional palm-sugar coffee, sweet and smooth | Rp 22.000
Product: Croissant Butter | Freshly baked butter croissant, flaky and golden | Rp 18.000
Product: Coffee Beans 250g | Take-home pack of our roasted house blend | Rp 85.000
`;

export function downloadSampleFile(kind: "csv" | "txt"): void {
  const fileName =
    kind === "csv"
      ? "nlbizflow-website-template.csv"
      : "nlbizflow-website-template.txt";
  const body = kind === "csv" ? SAMPLE_ROWS : SAMPLE_TXT;
  const blob = new Blob([body], {
    type: kind === "csv" ? "text/csv;charset=utf-8" : "text/plain;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
