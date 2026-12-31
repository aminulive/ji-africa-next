"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Link2,
  Unlink,
  ImagePlus,
  List,
  ListOrdered,
  Quote,
  Code2,
  Eye,
  Upload,
  Loader2,
  ExternalLink,
  X,
  Check,
  Undo2,
  Redo2,
  RemoveFormatting,
} from "lucide-react";

interface RichBlogEditorProps {
  value: string;
  onChange: (html: string) => void;
  apiUrl: string;
  getAuthHeaders: () => Record<string, string>;
}

type BlockTag = "H1" | "H2" | "H3" | "P" | "BLOCKQUOTE" | "MIXED";

interface ActiveFormatState {
  inEditor: boolean;
  blockTag: BlockTag;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  unorderedList: boolean;
  orderedList: boolean;
  inQuote: boolean;
  inTable: boolean;
  linkHref: string | null;
  hasSelection: boolean;
}

const DEFAULT_FORMAT: ActiveFormatState = {
  inEditor: false,
  blockTag: "P",
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
  unorderedList: false,
  orderedList: false,
  inQuote: false,
  inTable: false,
  linkHref: null,
  hasSelection: false,
};

function normalizeInitialHtml(raw: string): string {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  const hasBlockHtml =
    /<(h1|h2|h3|h4|p|div|ul|ol|blockquote|figure|img|table)\b/i.test(trimmed);
  if (hasBlockHtml) return trimmed;
  return trimmed
    .split(/\n{2,}/)
    .map((block) => "<p>" + block.replace(/\n/g, "<br />") + "</p>")
    .join("");
}

function escapeHtmlAttr(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function safeQueryState(command: string): boolean {
  try {
    return document.queryCommandState(command);
  } catch {
    return false;
  }
}

function getElementFromNode(node: Node | null): HTMLElement | null {
  if (!node) return null;
  return node.nodeType === Node.ELEMENT_NODE
    ? (node as HTMLElement)
    : node.parentElement;
}

function findAncestor(
  node: Node | null,
  root: HTMLElement,
  predicate: (el: HTMLElement) => boolean
): HTMLElement | null {
  let cur = getElementFromNode(node);
  while (cur && cur !== root && root.contains(cur)) {
    if (predicate(cur)) return cur;
    cur = cur.parentElement;
  }
  return null;
}

function getBlockTagForNode(
  node: Node | null,
  root: HTMLElement
): Exclude<BlockTag, "MIXED"> {
  let cur = getElementFromNode(node);
  let fallback: Exclude<BlockTag, "MIXED"> = "P";
  while (cur && cur !== root && root.contains(cur)) {
    const tag = cur.tagName.toUpperCase();
    if (tag === "H1") return "H1";
    if (tag === "H2") return "H2";
    if (tag === "H3") return "H3";
    if (tag === "BLOCKQUOTE") return "BLOCKQUOTE";
    if (tag === "P" || tag === "LI" || tag === "TD" || tag === "TH") {
      fallback = "P";
    }
    cur = cur.parentElement;
  }
  return fallback;
}

function hasExplicitInlineStyle(
  node: Node | null,
  root: HTMLElement,
  kind: "bold" | "italic" | "underline" | "strike"
): boolean {
  return Boolean(
    findAncestor(node, root, (el) => {
      const tag = el.tagName.toUpperCase();
      if (kind === "bold") {
        if (tag === "STRONG" || tag === "B") return true;
        const fw = el.style?.fontWeight;
        if (fw && (fw === "bold" || Number(fw) >= 600)) return true;
      } else if (kind === "italic") {
        if (tag === "EM" || tag === "I") return true;
        if (el.style?.fontStyle === "italic") return true;
      } else if (kind === "underline") {
        if (tag === "U") return true;
        const td = (el.style?.textDecoration || el.style?.textDecorationLine || "").toLowerCase();
        if (td.includes("underline")) return true;
      } else if (kind === "strike") {
        if (tag === "S" || tag === "STRIKE" || tag === "DEL") return true;
        const td = (el.style?.textDecoration || el.style?.textDecorationLine || "").toLowerCase();
        if (td.includes("line-through")) return true;
      }
      return false;
    })
  );
}

function formatLinkLabel(href: string): string {
  try {
    const parsed = new URL(href, "https://www.ji.africa");
    const host = parsed.hostname.replace(/^www\./, "");
    const path = parsed.pathname === "/" ? "" : parsed.pathname;
    const compact = `${host}${path}`;
    return compact.length > 36 ? compact.slice(0, 35) + "…" : compact;
  } catch {
    return href.length > 36 ? href.slice(0, 35) + "…" : href;
  }
}

export default function RichBlogEditor({
  value,
  onChange,
  apiUrl,
  getAuthHeaders,
}: RichBlogEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const activeAnchorRef = useRef<HTMLAnchorElement | null>(null);
  const lastEmittedRef = useRef<string>("");

  const [mode, setMode] = useState<"visual" | "html">("visual");
  const [activeFormat, setActiveFormat] = useState<ActiveFormatState>(DEFAULT_FORMAT);

  const [showLinkBar, setShowLinkBar] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkText, setLinkText] = useState("");
  const [linkNewTab, setLinkNewTab] = useState(true);

  const [showImageBar, setShowImageBar] = useState(false);
  const [imgUrl, setImgUrl] = useState("");
  const [imgCaption, setImgCaption] = useState("");
  const [imgWidth, setImgWidth] = useState<"full" | "medium">("full");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const [showCtaBar, setShowCtaBar] = useState(false);
  const [ctaLabel, setCtaLabel] = useState("Browse Verified Deals on ji.africa");
  const [ctaUrl, setCtaUrl] = useState("https://www.ji.africa");

  const detectFormatAtSelection = useCallback(() => {
    if (typeof window === "undefined" || mode !== "visual") return;
    const root = editorRef.current;
    if (!root) return;

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    if (!root.contains(range.commonAncestorContainer)) return;

    savedRangeRef.current = range.cloneRange();

    const startTag = getBlockTagForNode(range.startContainer, root);
    const endTag = getBlockTagForNode(range.endContainer, root);
    const blockTag: BlockTag =
      !range.collapsed && startTag !== endTag ? "MIXED" : startTag;

    const inHeading = blockTag === "H1" || blockTag === "H2" || blockTag === "H3";
    const inQuote =
      blockTag === "BLOCKQUOTE" ||
      Boolean(
        findAncestor(
          range.startContainer,
          root,
          (el) => el.tagName.toUpperCase() === "BLOCKQUOTE"
        )
      );
    const inTable = Boolean(
      findAncestor(range.startContainer, root, (el) => {
        const t = el.tagName.toUpperCase();
        return t === "TABLE" || t === "TD" || t === "TH";
      })
    );
    const anchorEl = findAncestor(
      range.startContainer,
      root,
      (el) => el.tagName.toUpperCase() === "A"
    ) as HTMLAnchorElement | null;
    activeAnchorRef.current = anchorEl;

    const unorderedList =
      safeQueryState("insertUnorderedList") ||
      Boolean(
        findAncestor(
          range.startContainer,
          root,
          (el) => el.tagName.toUpperCase() === "UL"
        )
      );
    const orderedList =
      safeQueryState("insertOrderedList") ||
      Boolean(
        findAncestor(
          range.startContainer,
          root,
          (el) => el.tagName.toUpperCase() === "OL"
        )
      );

    // Avoid false-positives from default CSS (headings are bold, quotes are italic, links are underlined)
    const bold = inHeading
      ? hasExplicitInlineStyle(range.startContainer, root, "bold")
      : hasExplicitInlineStyle(range.startContainer, root, "bold") ||
        safeQueryState("bold");

    const italic = inQuote
      ? hasExplicitInlineStyle(range.startContainer, root, "italic")
      : hasExplicitInlineStyle(range.startContainer, root, "italic") ||
        safeQueryState("italic");

    const underline = anchorEl
      ? hasExplicitInlineStyle(range.startContainer, root, "underline")
      : hasExplicitInlineStyle(range.startContainer, root, "underline") ||
        safeQueryState("underline");

    const strikeThrough =
      hasExplicitInlineStyle(range.startContainer, root, "strike") ||
      safeQueryState("strikeThrough");

    setActiveFormat({
      inEditor: true,
      blockTag,
      bold,
      italic,
      underline,
      strikeThrough,
      unorderedList,
      orderedList,
      inQuote,
      inTable,
      linkHref: anchorEl ? anchorEl.getAttribute("href") || "" : null,
      hasSelection: !range.collapsed,
    });
  }, [mode]);

  useEffect(() => {
    const normalized = normalizeInitialHtml(value);
    if (editorRef.current && normalized !== lastEmittedRef.current) {
      if (editorRef.current.innerHTML !== normalized) {
        editorRef.current.innerHTML = normalized;
      }
      lastEmittedRef.current = normalized;
    }
  }, [value, mode]);

  useEffect(() => {
    if (mode !== "visual") return;
    const onSelectionChange = () => {
      detectFormatAtSelection();
    };
    document.addEventListener("selectionchange", onSelectionChange);
    return () => {
      document.removeEventListener("selectionchange", onSelectionChange);
    };
  }, [mode, detectFormatAtSelection]);

  const syncFromEditor = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    lastEmittedRef.current = html;
    onChange(html);
  };

  const saveSelection = () => {
    detectFormatAtSelection();
  };

  const restoreSelection = () => {
    if (typeof window === "undefined") return;
    editorRef.current?.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      try {
        sel.removeAllRanges();
        sel.addRange(savedRangeRef.current);
      } catch {}
    }
  };

  const runExec = (command: string, commandValue?: string) => {
    if (mode !== "visual") return;
    restoreSelection();
    document.execCommand(command, false, commandValue);
    syncFromEditor();
    detectFormatAtSelection();
  };

  const applyBlockTag = (tag: "H1" | "H2" | "H3" | "P" | "BLOCKQUOTE") => {
    if (mode !== "visual") return;
    restoreSelection();
    const targetTag =
      tag !== "P" && activeFormat.blockTag === tag ? "P" : tag;
    document.execCommand("formatBlock", false, "<" + targetTag + ">");
    syncFromEditor();
    detectFormatAtSelection();
  };

  const handleUnlink = () => {
    if (mode !== "visual") return;
    restoreSelection();
    const root = editorRef.current;
    const anchor = activeAnchorRef.current;
    const sel = window.getSelection();
    if (anchor && root && root.contains(anchor) && sel && sel.isCollapsed) {
      const range = document.createRange();
      range.selectNodeContents(anchor);
      sel.removeAllRanges();
      sel.addRange(range);
    }
    document.execCommand("unlink", false);
    syncFromEditor();
    detectFormatAtSelection();
  };

  const handleClearFormatting = () => {
    if (mode !== "visual") return;
    restoreSelection();
    document.execCommand("removeFormat", false);
    syncFromEditor();
    detectFormatAtSelection();
  };

  const openLinkPopover = () => {
    detectFormatAtSelection();
    const existingAnchor = activeAnchorRef.current;
    const sel = typeof window !== "undefined" ? window.getSelection() : null;
    const selectedStr = sel ? sel.toString().trim() : "";

    if (existingAnchor && editorRef.current?.contains(existingAnchor)) {
      setLinkText(selectedStr || existingAnchor.textContent?.trim() || "");
      setLinkUrl(existingAnchor.getAttribute("href") || "https://www.ji.africa/");
      setLinkNewTab(existingAnchor.getAttribute("target") === "_blank");
    } else {
      setLinkText(selectedStr);
      setLinkUrl("https://www.ji.africa/");
      setLinkNewTab(true);
    }

    setShowImageBar(false);
    setShowCtaBar(false);
    setShowLinkBar((prev) => !prev);
  };

  const handleApplyLink = () => {
    const cleanHref = linkUrl.trim();
    if (!cleanHref) return;
    const safeHref = /^(https?:\/\/|mailto:|tel:|\/)/i.test(cleanHref)
      ? cleanHref
      : "https://" + cleanHref;

    const existingAnchor = activeAnchorRef.current;
    if (existingAnchor && editorRef.current?.contains(existingAnchor)) {
      existingAnchor.setAttribute("href", safeHref);
      if (linkNewTab) {
        existingAnchor.setAttribute("target", "_blank");
        existingAnchor.setAttribute("rel", "noopener noreferrer");
      } else {
        existingAnchor.removeAttribute("target");
        existingAnchor.removeAttribute("rel");
      }
      if (linkText.trim()) {
        existingAnchor.textContent = linkText.trim();
      }
      syncFromEditor();
      detectFormatAtSelection();
      setShowLinkBar(false);
      setLinkUrl("");
      setLinkText("");
      return;
    }

    restoreSelection();
    const sel = typeof window !== "undefined" ? window.getSelection() : null;
    const hasRangeSelection =
      sel && sel.rangeCount > 0 && !sel.getRangeAt(0).collapsed;
    const targetAttr = linkNewTab ? ' target="_blank" rel="noopener noreferrer"' : "";

    if (hasRangeSelection && sel) {
      const selectedHtml = sel.toString();
      const anchorHtml =
        '<a href="' +
        escapeHtmlAttr(safeHref) +
        '"' +
        targetAttr +
        ">" +
        escapeHtmlAttr(linkText.trim() || selectedHtml) +
        "</a>";
      document.execCommand("insertHTML", false, anchorHtml);
    } else {
      const label = linkText.trim() || safeHref;
      const anchorHtml =
        '<a href="' +
        escapeHtmlAttr(safeHref) +
        '"' +
        targetAttr +
        ">" +
        escapeHtmlAttr(label) +
        "</a> ";
      document.execCommand("insertHTML", false, anchorHtml);
    }

    syncFromEditor();
    detectFormatAtSelection();
    setShowLinkBar(false);
    setLinkUrl("");
    setLinkText("");
  };

  const handleUploadInlineImage = async (file: File) => {
    setUploadingImg(true);
    setUploadError("");
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(apiUrl + "/admin/blog/upload-image", {
        method: "POST",
        headers: getAuthHeaders(),
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        setImgUrl(data.url);
      } else {
        setUploadError(
          data.error || "Image upload failed. You can also paste an image URL."
        );
      }
    } catch {
      setUploadError("Network error uploading image.");
    } finally {
      setUploadingImg(false);
    }
  };

  const handleInsertImageBlock = () => {
    const cleanSrc = imgUrl.trim();
    if (!cleanSrc) return;
    const safeSrc = escapeHtmlAttr(cleanSrc);
    const safeCap = escapeHtmlAttr(imgCaption.trim());
    const widthClass = imgWidth === "medium" ? "max-w-md mx-auto" : "w-full";

    const figureHtml =
      '<figure class="ji-blog-figure ' +
      widthClass +
      '">' +
      '<img src="' +
      safeSrc +
      '" alt="' +
      (safeCap || "Article section image") +
      '" />' +
      (safeCap ? "<figcaption>" + safeCap + "</figcaption>" : "") +
      "</figure><p><br /></p>";

    if (mode === "html") {
      onChange((value || "") + "\n" + figureHtml);
    } else {
      restoreSelection();
      if (editorRef.current && !editorRef.current.innerHTML.trim()) {
        editorRef.current.innerHTML = figureHtml;
      } else {
        document.execCommand("insertHTML", false, figureHtml);
      }
      syncFromEditor();
      detectFormatAtSelection();
    }

    setShowImageBar(false);
    setImgUrl("");
    setImgCaption("");
  };

  const handleInsertCtaButton = () => {
    const label = ctaLabel.trim();
    const href = ctaUrl.trim();
    if (!label || !href) return;
    const safeHref = /^(https?:\/\/|\/)/i.test(href) ? href : "https://" + href;
    const btnHtml =
      '<p><a class="ji-blog-cta" href="' +
      escapeHtmlAttr(safeHref) +
      '" target="_blank" rel="noopener noreferrer">' +
      escapeHtmlAttr(label) +
      "</a></p><p><br /></p>";

    if (mode === "html") {
      onChange((value || "") + "\n" + btnHtml);
    } else {
      restoreSelection();
      document.execCommand("insertHTML", false, btnHtml);
      syncFromEditor();
      detectFormatAtSelection();
    }
    setShowCtaBar(false);
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openLinkPopover();
    }
  };

  const activeBtnClass =
    "bg-brand-orange text-white border-brand-orange shadow-xs";
  const inactiveTextBtnClass =
    "bg-white border-gray-200 text-gray-800 hover:border-brand-orange hover:text-brand-orange";
  const inactiveIconBtnClass =
    "bg-white border-gray-200 text-gray-700 hover:border-brand-orange hover:text-brand-orange";

  const isVisualActive = mode === "visual" && activeFormat.inEditor;
  const blockLabelMap: Record<BlockTag, string> = {
    H1: "Heading 1 (H1)",
    H2: "Heading 2 (H2)",
    H3: "Heading 3 (H3)",
    P: "Body Text",
    BLOCKQUOTE: "Quote Block",
    MIXED: "Mixed Styles",
  };

  const activeInlineBadges: string[] = [];
  if (isVisualActive) {
    if (activeFormat.bold) activeInlineBadges.push("Bold");
    if (activeFormat.italic) activeInlineBadges.push("Italic");
    if (activeFormat.underline) activeInlineBadges.push("Underline");
    if (activeFormat.strikeThrough) activeInlineBadges.push("Strike");
    if (activeFormat.unorderedList) activeInlineBadges.push("Bullet List");
    if (activeFormat.orderedList) activeInlineBadges.push("Numbered List");
    if (activeFormat.inTable) activeInlineBadges.push("Table");
  }

  const wordCount = value
    .replace(/<[^>]*>/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-xs">
      {/* Smart MS-Word-Style Formatting Toolbar */}
      <div className="bg-gray-50 border-b border-gray-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {/* Block Tag Group: H1 / H2 / H3 / Body */}
          <button
            type="button"
            disabled={mode !== "visual"}
            aria-pressed={isVisualActive && activeFormat.blockTag === "H1"}
            onMouseDown={(e) => {
              e.preventDefault();
              applyBlockTag("H1");
            }}
            title="Heading 1 (H1) — Note: Article Title is already the page's main H1 for SEO; prefer H2/H3 for sections"
            className={
              "px-2 py-1.5 rounded-lg text-xs font-black border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive && activeFormat.blockTag === "H1"
                ? activeBtnClass
                : inactiveTextBtnClass)
            }
          >
            H1
          </button>
          <button
            type="button"
            disabled={mode !== "visual"}
            aria-pressed={isVisualActive && activeFormat.blockTag === "H2"}
            onMouseDown={(e) => {
              e.preventDefault();
              applyBlockTag("H2");
            }}
            title="Main Section Heading (H2)"
            className={
              "px-2 py-1.5 rounded-lg text-xs font-black border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive && activeFormat.blockTag === "H2"
                ? activeBtnClass
                : inactiveTextBtnClass)
            }
          >
            H2
          </button>
          <button
            type="button"
            disabled={mode !== "visual"}
            aria-pressed={isVisualActive && activeFormat.blockTag === "H3"}
            onMouseDown={(e) => {
              e.preventDefault();
              applyBlockTag("H3");
            }}
            title="Sub-Heading (H3)"
            className={
              "px-2 py-1.5 rounded-lg text-xs font-extrabold border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive && activeFormat.blockTag === "H3"
                ? activeBtnClass
                : inactiveTextBtnClass)
            }
          >
            H3
          </button>
          <button
            type="button"
            disabled={mode !== "visual"}
            aria-pressed={
              isVisualActive &&
              activeFormat.blockTag === "P" &&
              !activeFormat.inQuote
            }
            onMouseDown={(e) => {
              e.preventDefault();
              applyBlockTag("P");
            }}
            title="Normal Body Paragraph"
            className={
              "px-2.5 py-1.5 rounded-lg text-xs font-semibold border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive &&
              activeFormat.blockTag === "P" &&
              !activeFormat.inQuote
                ? activeBtnClass
                : "bg-white border-gray-200 text-gray-600 hover:border-brand-orange hover:text-brand-orange")
            }
          >
            Body
          </button>

          <span className="h-5 w-px bg-gray-200 mx-1" />

          {/* Inline Text Formatting */}
          <button
            type="button"
            disabled={mode !== "visual"}
            aria-pressed={isVisualActive && activeFormat.bold}
            onMouseDown={(e) => {
              e.preventDefault();
              runExec("bold");
            }}
            title="Bold (Ctrl/Cmd + B)"
            className={
              "p-1.5 rounded-lg border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive && activeFormat.bold
                ? activeBtnClass
                : inactiveIconBtnClass)
            }
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={mode !== "visual"}
            aria-pressed={isVisualActive && activeFormat.italic}
            onMouseDown={(e) => {
              e.preventDefault();
              runExec("italic");
            }}
            title="Italic (Ctrl/Cmd + I)"
            className={
              "p-1.5 rounded-lg border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive && activeFormat.italic
                ? activeBtnClass
                : inactiveIconBtnClass)
            }
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={mode !== "visual"}
            aria-pressed={isVisualActive && activeFormat.underline}
            onMouseDown={(e) => {
              e.preventDefault();
              runExec("underline");
            }}
            title="Underline (Ctrl/Cmd + U)"
            className={
              "p-1.5 rounded-lg border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive && activeFormat.underline
                ? activeBtnClass
                : inactiveIconBtnClass)
            }
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={mode !== "visual"}
            aria-pressed={isVisualActive && activeFormat.strikeThrough}
            onMouseDown={(e) => {
              e.preventDefault();
              runExec("strikeThrough");
            }}
            title="Strikethrough"
            className={
              "p-1.5 rounded-lg border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive && activeFormat.strikeThrough
                ? activeBtnClass
                : inactiveIconBtnClass)
            }
          >
            <Strikethrough className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={mode !== "visual"}
            onMouseDown={(e) => {
              e.preventDefault();
              handleClearFormatting();
            }}
            title="Clear inline formatting on selection"
            className="p-1.5 rounded-lg bg-white border border-gray-200 text-gray-600 hover:border-brand-orange hover:text-brand-orange disabled:opacity-40 transition cursor-pointer"
          >
            <RemoveFormatting className="w-3.5 h-3.5" />
          </button>

          <span className="h-5 w-px bg-gray-200 mx-1" />

          {/* Links */}
          <button
            type="button"
            disabled={mode !== "visual"}
            aria-pressed={isVisualActive && Boolean(activeFormat.linkHref)}
            onMouseDown={(e) => {
              e.preventDefault();
              openLinkPopover();
            }}
            title="Add or edit link (Ctrl/Cmd + K)"
            className={
              "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive && Boolean(activeFormat.linkHref)
                ? activeBtnClass
                : "bg-white border-gray-200 text-gray-700 hover:border-brand-orange hover:text-brand-orange")
            }
          >
            <Link2
              className={
                "w-3.5 h-3.5 " +
                (isVisualActive && Boolean(activeFormat.linkHref)
                  ? "text-white"
                  : "text-brand-orange")
              }
            />{" "}
            Link
          </button>
          <button
            type="button"
            disabled={mode !== "visual"}
            onMouseDown={(e) => {
              e.preventDefault();
              handleUnlink();
            }}
            title="Remove Link"
            className={
              "p-1.5 rounded-lg border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive && Boolean(activeFormat.linkHref)
                ? "bg-red-50 border-red-200 text-red-600 hover:bg-red-100"
                : "bg-white border-gray-200 text-gray-600 hover:border-red-300 hover:text-red-600")
            }
          >
            <Unlink className="w-3.5 h-3.5" />
          </button>

          <span className="h-5 w-px bg-gray-200 mx-1" />

          {/* Lists & Blockquote */}
          <button
            type="button"
            disabled={mode !== "visual"}
            aria-pressed={isVisualActive && activeFormat.unorderedList}
            onMouseDown={(e) => {
              e.preventDefault();
              runExec("insertUnorderedList");
            }}
            title="Bullet List"
            className={
              "p-1.5 rounded-lg border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive && activeFormat.unorderedList
                ? activeBtnClass
                : inactiveIconBtnClass)
            }
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={mode !== "visual"}
            aria-pressed={isVisualActive && activeFormat.orderedList}
            onMouseDown={(e) => {
              e.preventDefault();
              runExec("insertOrderedList");
            }}
            title="Numbered List"
            className={
              "p-1.5 rounded-lg border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive && activeFormat.orderedList
                ? activeBtnClass
                : inactiveIconBtnClass)
            }
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={mode !== "visual"}
            aria-pressed={isVisualActive && activeFormat.inQuote}
            onMouseDown={(e) => {
              e.preventDefault();
              applyBlockTag("BLOCKQUOTE");
            }}
            title="Highlight Quote / Tip Box"
            className={
              "p-1.5 rounded-lg border disabled:opacity-40 transition cursor-pointer " +
              (isVisualActive && activeFormat.inQuote
                ? activeBtnClass
                : inactiveIconBtnClass)
            }
          >
            <Quote className="w-3.5 h-3.5" />
          </button>

          <span className="h-5 w-px bg-gray-200 mx-1" />

          {/* Undo / Redo */}
          <button
            type="button"
            disabled={mode !== "visual"}
            onMouseDown={(e) => {
              e.preventDefault();
              runExec("undo");
            }}
            title="Undo (Ctrl/Cmd + Z)"
            className="p-1.5 rounded-lg bg-white border border-gray-200 text-gray-600 hover:border-brand-orange hover:text-brand-orange disabled:opacity-40 transition cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={mode !== "visual"}
            onMouseDown={(e) => {
              e.preventDefault();
              runExec("redo");
            }}
            title="Redo (Ctrl/Cmd + Y)"
            className="p-1.5 rounded-lg bg-white border border-gray-200 text-gray-600 hover:border-brand-orange hover:text-brand-orange disabled:opacity-40 transition cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <span className="h-5 w-px bg-gray-200 mx-1" />

          {/* Insert Media & CTA */}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
              setShowLinkBar(false);
              setShowCtaBar(false);
              setUploadError("");
              setShowImageBar((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-black bg-orange-50 border border-orange-200 text-brand-orange hover:bg-orange-100 transition cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" /> Add Image
          </button>

          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
              setShowLinkBar(false);
              setShowImageBar(false);
              setShowCtaBar((prev) => !prev);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white border border-gray-200 text-gray-700 hover:border-brand-orange hover:text-brand-orange transition cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" /> CTA Button
          </button>
        </div>

        {/* Visual vs HTML Code Tab Switcher */}
        <div className="flex items-center bg-gray-200/80 p-0.5 rounded-lg text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setMode("visual")}
            className={
              "inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition cursor-pointer " +
              (mode === "visual"
                ? "bg-white text-gray-900 shadow-xs"
                : "text-gray-600 hover:text-gray-900")
            }
          >
            <Eye className="w-3 h-3" /> Visual
          </button>
          <button
            type="button"
            onClick={() => setMode("html")}
            className={
              "inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition cursor-pointer " +
              (mode === "html"
                ? "bg-white text-gray-900 shadow-xs"
                : "text-gray-600 hover:text-gray-900")
            }
          >
            <Code2 className="w-3 h-3" /> HTML
          </button>
        </div>
      </div>

      {/* Live Word-Style Format Inspector Strip */}
      {mode === "visual" && (
        <div className="bg-white border-b border-gray-100 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="font-bold text-gray-400 uppercase tracking-wide text-[10px]">
              {isVisualActive
                ? activeFormat.hasSelection
                  ? "Selected:"
                  : "Cursor:"
                : "Format:"}
            </span>
            {isVisualActive ? (
              <>
                <span className="px-2 py-0.5 rounded-md bg-orange-50 text-brand-orange border border-orange-200 font-black">
                  {blockLabelMap[activeFormat.blockTag]}
                </span>
                {activeInlineBadges.map((badge) => (
                  <span
                    key={badge}
                    className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-800 border border-gray-200 font-bold"
                  >
                    {badge}
                  </span>
                ))}
                {activeFormat.linkHref !== null && (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-semibold max-w-[260px]">
                    <Link2 className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {formatLinkLabel(activeFormat.linkHref || "#")}
                    </span>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        openLinkPopover();
                      }}
                      className="underline font-bold hover:text-blue-900 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleUnlink();
                      }}
                      className="text-red-600 font-bold hover:text-red-800 cursor-pointer"
                    >
                      Unlink
                    </button>
                  </span>
                )}
                {activeFormat.blockTag === "H1" && (
                  <span className="text-[10.5px] text-amber-700 font-semibold">
                    (SEO tip: Article title is already H1 — H2/H3 is best for sections)
                  </span>
                )}
              </>
            ) : (
              <span className="text-gray-400">
                Click or highlight text inside the article to inspect its tag &amp; style
              </span>
            )}
          </div>
          <span className="font-semibold text-gray-500 shrink-0">
            {wordCount} words
          </span>
        </div>
      )}

      {/* Inline Link Insertion / Edit Drawer */}
      {showLinkBar && (
        <div className="bg-blue-50/70 border-b border-blue-200 p-3 flex flex-wrap items-end gap-2.5">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-[10px] font-black text-gray-600 uppercase mb-1">
              Link Text / Selected Phrase
            </label>
            <input
              type="text"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder="e.g. Samsung Galaxy A57 listings"
              className="w-full px-3 py-1.5 bg-white border border-blue-200 rounded-lg text-xs outline-none focus:border-brand-orange"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-black text-gray-600 uppercase mb-1">
              Destination URL *
            </label>
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://www.ji.africa/..."
              className="w-full px-3 py-1.5 bg-white border border-blue-200 rounded-lg text-xs font-mono outline-none focus:border-brand-orange"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 pb-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={linkNewTab}
              onChange={(e) => setLinkNewTab(e.target.checked)}
              className="accent-brand-orange"
            />
            New tab
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleApplyLink}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-brand-orange hover:bg-orange-700 text-white rounded-lg text-xs font-black transition cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> Apply Link
            </button>
            <button
              type="button"
              onClick={() => setShowLinkBar(false)}
              className="p-1.5 text-gray-500 hover:text-gray-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Inline Section Image Uploader Drawer */}
      {showImageBar && (
        <div className="bg-orange-50/80 border-b border-orange-200 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-brand-orange">
              Insert Image at Cursor Position
            </span>
            <button
              type="button"
              onClick={() => setShowImageBar(false)}
              className="text-gray-500 hover:text-gray-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[10px] font-black text-gray-600 uppercase mb-1">
                1. Upload Photo (Cloudinary)
              </label>
              <label className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-dashed border-orange-300 rounded-lg text-xs font-bold text-gray-700 hover:border-brand-orange cursor-pointer transition">
                {uploadingImg ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-orange" /> Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5 text-brand-orange" /> Choose Image File
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingImg}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadInlineImage(f);
                    e.target.value = "";
                  }}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-[10px] font-black text-gray-600 uppercase mb-1">
                Or Paste Image URL
              </label>
              <input
                type="text"
                value={imgUrl}
                onChange={(e) => setImgUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/..."
                className="w-full px-3 py-2 bg-white border border-orange-200 rounded-lg text-xs font-mono outline-none focus:border-brand-orange"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-gray-600 uppercase mb-1">
                Caption / Alt Text (SEO)
              </label>
              <input
                type="text"
                value={imgCaption}
                onChange={(e) => setImgCaption(e.target.value)}
                placeholder="e.g. Samsung Galaxy A57 camera comparison"
                className="w-full px-3 py-2 bg-white border border-orange-200 rounded-lg text-xs outline-none focus:border-brand-orange"
              />
            </div>
          </div>

          {uploadError && <p className="text-[11px] font-bold text-red-600">{uploadError}</p>}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-gray-600">Size:</span>
              <button
                type="button"
                onClick={() => setImgWidth("full")}
                className={
                  "px-2.5 py-1 rounded-md font-bold border cursor-pointer " +
                  (imgWidth === "full"
                    ? "bg-gray-900 text-white border-gray-900"
                    : "bg-white text-gray-700 border-gray-200")
                }
              >
                Full Width
              </button>
              <button
                type="button"
                onClick={() => setImgWidth("medium")}
                className={
                  "px-2.5 py-1 rounded-md font-bold border cursor-pointer " +
                  (imgWidth === "medium"
                    ? "bg-gray-900 text-white border-gray-900"
                    : "bg-white text-gray-700 border-gray-200")
                }
              >
                Centered Medium
              </button>
            </div>

            <button
              type="button"
              disabled={!imgUrl.trim() || uploadingImg}
              onClick={handleInsertImageBlock}
              className="px-4 py-2 bg-brand-orange hover:bg-orange-700 disabled:opacity-40 text-white rounded-lg text-xs font-black transition cursor-pointer"
            >
              Insert Image into Article
            </button>
          </div>
        </div>
      )}

      {/* Inline CTA Button Builder Drawer */}
      {showCtaBar && (
        <div className="bg-emerald-50/80 border-b border-emerald-200 p-3 flex flex-wrap items-end gap-2.5">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-[10px] font-black text-gray-600 uppercase mb-1">
              Button Label
            </label>
            <input
              type="text"
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-emerald-200 rounded-lg text-xs outline-none focus:border-brand-orange"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-black text-gray-600 uppercase mb-1">
              Button Link URL
            </label>
            <input
              type="text"
              value={ctaUrl}
              onChange={(e) => setCtaUrl(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-emerald-200 rounded-lg text-xs font-mono outline-none focus:border-brand-orange"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleInsertCtaButton}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-black transition cursor-pointer"
            >
              Insert CTA Button
            </button>
            <button
              type="button"
              onClick={() => setShowCtaBar(false)}
              className="p-1.5 text-gray-500 hover:text-gray-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Editable Area (Visual WYSIWYG or HTML Code) */}
      {mode === "visual" ? (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={() => {
            syncFromEditor();
            detectFormatAtSelection();
          }}
          onFocus={detectFormatAtSelection}
          onBlur={() => {
            saveSelection();
            syncFromEditor();
          }}
          onKeyDown={handleEditorKeyDown}
          onKeyUp={detectFormatAtSelection}
          onMouseUp={detectFormatAtSelection}
          onClick={detectFormatAtSelection}
          data-placeholder="Write your article here... Highlight any text to see its active tag (H1, H2, H3, Body, Bold, Italic, Link) or format it directly."
          className="ji-blog-prose min-h-[340px] max-h-[650px] overflow-y-auto p-5 text-sm md:text-base text-gray-800 leading-relaxed outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 empty:before:pointer-events-none"
        />
      ) : (
        <textarea
          rows={15}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="<h2>Section Heading</h2><p>Paragraph with <a href='https://www.ji.africa'>linked text</a>...</p>"
          className="w-full p-4 font-mono text-xs text-gray-800 bg-gray-950/5 outline-none"
        />
      )}

      <div className="bg-gray-50 border-t border-gray-100 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500">
        <span>
          Shortcuts: <strong>Ctrl/Cmd + B / I / U</strong> for Bold/Italic/Underline, <strong>Ctrl/Cmd + K</strong> to insert or edit a link.
        </span>
        <span className="font-semibold text-gray-600">{wordCount} words</span>
      </div>

      <style jsx global>{`
        .ji-blog-prose h1 {
          font-size: 1.85rem;
          font-weight: 900;
          color: #111827;
          margin-top: 1.75rem;
          margin-bottom: 0.85rem;
          line-height: 1.25;
        }
        html.dark .ji-blog-prose h1 {
          color: #fafafa;
        }
        .ji-blog-prose h2 {
          font-size: 1.5rem;
          font-weight: 900;
          color: #111827;
          margin-top: 1.75rem;
          margin-bottom: 0.75rem;
          line-height: 1.3;
        }
        html.dark .ji-blog-prose h2 {
          color: #f4f4f5;
        }
        .ji-blog-prose h3 {
          font-size: 1.2rem;
          font-weight: 800;
          color: #1f2937;
          margin-top: 1.35rem;
          margin-bottom: 0.5rem;
          line-height: 1.35;
        }
        html.dark .ji-blog-prose h3 {
          color: #e4e4e7;
        }
        .ji-blog-prose p {
          margin-bottom: 0.9rem;
          line-height: 1.75;
        }
        .ji-blog-prose a {
          color: #ea580c;
          font-weight: 700;
          text-decoration: underline;
        }
        .ji-blog-prose ul {
          list-style-type: disc;
          padding-left: 1.5rem;
          margin-bottom: 1rem;
        }
        .ji-blog-prose ol {
          list-style-type: decimal;
          padding-left: 1.5rem;
          margin-bottom: 1rem;
        }
        .ji-blog-prose blockquote {
          border-left: 4px solid #ea580c;
          background: rgba(255, 237, 213, 0.45);
          padding: 0.75rem 1rem;
          margin: 1rem 0;
          border-radius: 0 0.75rem 0.75rem 0;
          font-style: italic;
        }
        .ji-blog-prose table {
          width: 100%;
          border-collapse: collapse;
          margin: 1.25rem 0;
          font-size: 0.875rem;
        }
        .ji-blog-prose th,
        .ji-blog-prose td {
          border: 1px solid #e5e7eb;
          padding: 0.5rem 0.75rem;
          text-align: left;
        }
        .ji-blog-prose th {
          background: #f9fafb;
          font-weight: 800;
        }
        .ji-blog-prose figure.ji-blog-figure {
          margin: 1.5rem 0;
          border-radius: 0.875rem;
          overflow: hidden;
          border: 1px solid #e5e7eb;
          background: #f9fafb;
        }
        .ji-blog-prose figure.ji-blog-figure img {
          width: 100%;
          max-height: 460px;
          object-fit: cover;
          display: block;
        }
        .ji-blog-prose figure.ji-blog-figure figcaption {
          padding: 0.5rem 0.75rem;
          font-size: 0.75rem;
          color: #6b7280;
          text-align: center;
          font-style: italic;
        }
        .ji-blog-prose a.ji-blog-cta {
          display: inline-block;
          background: #ea580c;
          color: #ffffff !important;
          text-decoration: none !important;
          font-weight: 800;
          font-size: 0.85rem;
          padding: 0.65rem 1.25rem;
          border-radius: 0.75rem;
          margin: 0.5rem 0;
        }
      `}</style>
    </div>
  );
}
