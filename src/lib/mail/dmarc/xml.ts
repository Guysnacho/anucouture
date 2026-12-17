/**
 * A deliberately small XML reader for DMARC aggregate reports (no dependency).
 *
 * Anyone can email the DMARC address, so every report is hostile input. This
 * is not a general parser: it refuses DTDs and entity declarations outright
 * (no entity expansion tricks), reads elements and text only, ignores
 * attributes, and caps nesting depth and node count.
 */

export type XmlNode = {
  name: string;
  text: string;
  children: XmlNode[];
};

const MAX_DEPTH = 20;
const MAX_NODES = 100_000;

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

const decode = (text: string) =>
  text.replace(/&(amp|lt|gt|quot|apos);/g, (_, name: string) => ENTITIES[name]);

/** Local name of a tag: drops a namespace prefix. */
const localName = (tag: string) => tag.slice(tag.indexOf(":") + 1).toLowerCase();

export function parseXml(xml: string): XmlNode {
  if (/<!(DOCTYPE|ENTITY)/i.test(xml)) {
    throw new Error("report contains a DTD");
  }
  const source = xml.replace(/^﻿/, "");

  const root: XmlNode = { name: "#document", text: "", children: [] };
  const stack: XmlNode[] = [root];
  let nodes = 0;
  let at = 0;

  while (at < source.length) {
    const open = source.indexOf("<", at);
    if (open < 0) break;

    const top = stack[stack.length - 1];
    top.text += decode(source.slice(at, open));

    if (source.startsWith("<!--", open)) {
      const end = source.indexOf("-->", open + 4);
      if (end < 0) throw new Error("damaged XML");
      at = end + 3;
    } else if (source.startsWith("<![CDATA[", open)) {
      const end = source.indexOf("]]>", open + 9);
      if (end < 0) throw new Error("damaged XML");
      top.text += source.slice(open + 9, end);
      at = end + 3;
    } else if (source.startsWith("<?", open)) {
      const end = source.indexOf("?>", open + 2);
      if (end < 0) throw new Error("damaged XML");
      at = end + 2;
    } else {
      const end = source.indexOf(">", open + 1);
      if (end < 0) throw new Error("damaged XML");
      const tag = source.slice(open + 1, end);
      at = end + 1;

      if (tag.startsWith("/")) {
        if (stack.length < 2) throw new Error("damaged XML");
        stack.pop();
      } else {
        if (++nodes > MAX_NODES) throw new Error("report is too complex");
        const selfClosing = tag.endsWith("/");
        const name = localName(tag.replace(/\/$/, "").trim().split(/\s/)[0]);
        if (!name) throw new Error("damaged XML");
        const node: XmlNode = { name, text: "", children: [] };
        top.children.push(node);
        if (!selfClosing) {
          if (stack.length > MAX_DEPTH) throw new Error("report is nested too deeply");
          stack.push(node);
        }
      }
    }
  }

  if (stack.length !== 1) throw new Error("damaged XML");
  return root;
}

export const child = (node: XmlNode | undefined, name: string) =>
  node?.children.find((c) => c.name === name);

export const childrenOf = (node: XmlNode | undefined, name: string) =>
  node?.children.filter((c) => c.name === name) ?? [];

/** The trimmed text of a child element, or "" when it is not there. */
export const textOf = (node: XmlNode | undefined, name: string) =>
  child(node, name)?.text.trim() ?? "";
