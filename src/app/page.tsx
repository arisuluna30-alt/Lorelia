"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type FormEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Database, Json } from "@/lib/database.types";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  AudioLines,
  Bell,
  BookOpen,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Eye,
  Feather,
  FileText,
  Folder,
  Gamepad2,
  Heart,
  Image as ImageIcon,
  ImagePlus,
  Link as LinkIcon,
  LayoutGrid,
  Mail,
  MessageCircle,
  Moon,
  MoreHorizontal,
  MoreVertical,
  PanelLeft,
  PanelRight,
  Palette,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shield,
  Star,
  Quote,
  Trash2,
  Users,
  UserMinus,
  UserPlus,
  X,
  type LucideIcon,
} from "lucide-react";

type CoreTabId =
  | "start"
  | "messages"
  | "rpgs"
  | "stories"
  | "profile"
  | "settings"
  | "guide";
type TabId = CoreTabId | `rpg:${string}`;
type BoardFilter = "SFW" | "NSFW" | "PWP";
type RpgSubtab =
  | "Posts"
  | "Info"
  | "Rollen"
  | "Kapitel"
  | "Chat"
  | "Frames"
  | "Administration";
type LeftPanelTab = "friends" | "board";
type RightPanelTab = "vault" | "frames" | "palette";
type MessageTab = "Einzelchats" | "Gruppen" | "RPG-Chats";
type DashboardNews = Database["public"]["Tables"]["dashboard_news"]["Row"];
type ProfileEditorTab = "DESIGN" | "DATEN" | "BILDER";
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type AdminProfile = Pick<
  ProfileRow,
  "id" | "username" | "display_name" | "is_admin"
>;
type RpgRow = Database["public"]["Tables"]["rpgs"]["Row"];
type StoryRow = Database["public"]["Tables"]["stories"]["Row"];
type StoryChapterRow = Database["public"]["Tables"]["story_chapters"]["Row"];
type StoryKudosRow = Database["public"]["Tables"]["story_kudos"]["Row"];
type StoryCommentRow = Database["public"]["Tables"]["story_comments"]["Row"];
const storyCategories = [
  "Anime & Manga",
  "Bücher & Literatur",
  "Games & Videospiele",
  "Filme & Serien",
  "Original-Geschichten",
  "Gedichte & Kurzgeschichten",
] as const;
type CharacterRow = Database["public"]["Tables"]["characters"]["Row"];
type MessageRow = Database["public"]["Tables"]["messages"]["Row"];
type FriendshipRow = Database["public"]["Tables"]["friendships"]["Row"];
type FrameRow = Database["public"]["Tables"]["frames"]["Row"];
type RpgPostRow = Database["public"]["Tables"]["rpg_posts"]["Row"];
type RpgMemberRow = Database["public"]["Tables"]["rpg_members"]["Row"];
type RpgRoleRow = Database["public"]["Tables"]["rpg_roles"]["Row"];
type RpgRequestRow = Database["public"]["Tables"]["rpg_requests"]["Row"];
type RpgApplicationRow = Database["public"]["Tables"]["rpg_applications"]["Row"];
type RpgApplicationTarget =
  | { kind: "request"; request: RpgRequestRow }
  | { kind: "role"; role: RpgRoleRow };
type RpgChapterRow = Database["public"]["Tables"]["rpg_chapters"]["Row"];
type RpgOocMessageRow = Database["public"]["Tables"]["rpg_ooc_messages"]["Row"];
type CommunityGroupRow = Database["public"]["Tables"]["community_groups"]["Row"];
type CommunityGroupMessageRow = Database["public"]["Tables"]["community_group_messages"]["Row"];
type BulletinPostRow = Database["public"]["Tables"]["bulletin_posts"]["Row"];

type DirectoryProfile = Pick<
  ProfileRow,
  "id" | "username" | "display_name" | "avatar_url" | "status"
>;
type OnlinePresence = Pick<
  ProfileRow,
  "username" | "display_name" | "avatar_url" | "status"
> & {
  user_id: string;
};
type CharacterSheetDraft = {
  name: string;
  title: string;
  main_image_url: string;
  avatar_url: string;
  age: string;
  gender: string;
  accent_color: string;
  writing_style: "ff" | "star";
  is_open: boolean;
  bio: string;
  html_bio: string;
  image_crops: Json;
};

type ImageCrop = { x: number; y: number; zoom: number };
type ImageFormat = "banner" | "square" | "portrait";
const DEFAULT_IMAGE_CROP: ImageCrop = { x: 50, y: 50, zoom: 100 };
const readImageCrop = (
  crops: Json | null | undefined,
  key: string,
): ImageCrop => {
  if (typeof crops !== "object" || crops === null || Array.isArray(crops)) {
    return DEFAULT_IMAGE_CROP;
  }
  const crop = crops[key];
  if (
    typeof crop !== "object" ||
    crop === null ||
    Array.isArray(crop) ||
    typeof crop.x !== "number" ||
    typeof crop.y !== "number" ||
    typeof crop.zoom !== "number"
  ) {
    return DEFAULT_IMAGE_CROP;
  }
  return {
    x: Math.max(0, Math.min(100, crop.x)),
    y: Math.max(0, Math.min(100, crop.y)),
    zoom: Math.max(100, Math.min(250, crop.zoom)),
  };
};
const writeImageCrop = (
  crops: Json | null | undefined,
  key: string,
  crop: ImageCrop,
): Json => {
  const current =
    typeof crops === "object" && crops !== null && !Array.isArray(crops)
      ? crops
      : {};
  return { ...current, [key]: crop };
};
const characterSheetDraftFromRow = (
  source?: CharacterRow | RpgRoleRow,
): CharacterSheetDraft => ({
  name: source?.name ?? "",
  title: source?.title ?? "",
  main_image_url: source?.main_image_url ?? "",
  avatar_url: source?.avatar_url ?? "",
  age: source?.age ?? "",
  gender: source?.gender ?? "",
  accent_color: source?.accent_color ?? "#60a5fa",
  writing_style: source?.writing_style === "star" ? "star" : "ff",
  is_open: source?.is_open ?? false,
  bio: source?.bio ?? "",
  html_bio: source?.html_bio ?? "",
  image_crops: source?.image_crops ?? {},
});
type FrameRoleInfo = {
  name: string;
  title: string;
  main_image_url: string | null;
  avatar_url: string | null;
  age: string;
  gender: string;
};
const DEFAULT_FRAME_TEMPLATE =
  '<article class="rpg-post"><h2>{{CHAR_NAME}}</h2><div>{{TEXT}}</div></article>';
const FRAME_PREVIEW_ROLE: FrameRoleInfo = {
  name: "Kohana Kisaragi",
  title: "Schülerin · Fotografie",
  main_image_url: "",
  avatar_url: "",
  age: "21",
  gender: "Frau",
};
type CharacterSheetTarget =
  | { kind: "vault"; id: string | null }
  | { kind: "rpg"; id: string | null; rpgId: string };
type ProfileForm = Omit<
  Pick<
    ProfileRow,
    | "username"
    | "display_name"
    | "avatar_url"
    | "banner_url"
    | "image_crops"
    | "status"
    | "pronouns"
    | "birthday"
    | "discord_tag"
    | "bio"
    | "custom_html_css"
  >,
  "pronouns" | "discord_tag"
> & {
  pronouns: string;
  discord_tag: string;
};

const DEFAULT_EDITOR_CODE = `<style>
  .lorelia-card { font-family: Arial, sans-serif; color: #cbd5e1; }
  .lorelia-card h2 { color: #60a5fa; }
</style>
<section class="lorelia-card">
  <h2>Willkommen in meiner Welt</h2>
  <p>Hier beginnt eine neue Geschichte.</p>
</section>`;

const createDefaultProfile = (email: string): ProfileForm => {
  const emailName = email.split("@")[0] ?? "";
  return {
    username: emailName || "lorelia",
    display_name: emailName,
    avatar_url: null,
    banner_url: null,
    image_crops: {},
    status: "Unsichtbar",
    pronouns: "",
    birthday: null,
    discord_tag: "",
    bio: "",
    custom_html_css: DEFAULT_EDITOR_CODE,
  };
};

const calculateAge = (birthday: string | null) => {
  if (!birthday) return null;
  const [year, month, day] = birthday.split("-").map(Number);
  if (!year || !month || !day) return null;
  const today = new Date();
  const hadBirthdayThisYear =
    today.getMonth() + 1 > month ||
    (today.getMonth() + 1 === month && today.getDate() >= day);
  const age = today.getFullYear() - year - (hadBirthdayThisYear ? 0 : 1);
  return age >= 0 ? age : null;
};

const isRpgTab = (tab: TabId): tab is `rpg:${string}` =>
  tab.startsWith("rpg:");

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });

const markdownInline = (value: string) =>
  value
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
      '<a href="$2" rel="noopener noreferrer">$1</a>',
    )
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");

const renderStoryMarkdown = (content: string) => {
  const lines = escapeHtml(content).replace(/\r/g, "").split("\n");
  const blocks: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line?.trim()) {
      index += 1;
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      const level = heading[1]?.length ?? 2;
      blocks.push(`<h${level}>${markdownInline(heading[2] ?? "")}</h${level}>`);
      index += 1;
      continue;
    }
    if (line.startsWith("```")) {
      index += 1;
      const code: string[] = [];
      while (index < lines.length && !lines[index]?.startsWith("```")) {
        code.push(lines[index] ?? "");
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push(`<pre><code>${code.join("\n")}</code></pre>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (index < lines.length && /^>\s?/.test(lines[index] ?? "")) {
        quote.push((lines[index] ?? "").replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push(`<blockquote>${quote.map(markdownInline).join("<br>")}</blockquote>`);
      continue;
    }
    const listMatch = line.match(/^(\s*)([-*]|\d+\.)\s+(.+)$/);
    if (listMatch) {
      const ordered = /^\d/.test(listMatch[2] ?? "");
      const items: string[] = [];
      while (index < lines.length) {
        const item = lines[index]?.match(/^(\s*)([-*]|\d+\.)\s+(.+)$/);
        if (!item || /^\d/.test(item[2] ?? "") !== ordered) break;
        items.push(`<li>${markdownInline(item[3] ?? "")}</li>`);
        index += 1;
      }
      const tag = ordered ? "ol" : "ul";
      blocks.push(`<${tag}>${items.join("")}</${tag}>`);
      continue;
    }
    const paragraph: string[] = [];
    while (
      index < lines.length &&
      lines[index]?.trim() &&
      !/^(#{1,3})\s+/.test(lines[index] ?? "") &&
      !/^>\s?/.test(lines[index] ?? "") &&
      !/^(\s*)([-*]|\d+\.)\s+/.test(lines[index] ?? "")
    ) {
      paragraph.push(markdownInline(lines[index] ?? ""));
      index += 1;
    }
    blocks.push(`<p>${paragraph.join("<br>")}</p>`);
  }

  return blocks.join("\n");
};

const renderStoryDocument = (chapter: StoryChapterRow) => {
  const content =
    chapter.content_format === "html"
      ? chapter.content
      : renderStoryMarkdown(chapter.content);
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
    body{margin:0;padding:24px;background:#0c0f17;color:#e2e8f0;font:16px/1.8 Arial,sans-serif}
    h1,h2,h3{color:#93c5fd;line-height:1.3}a{color:#93c5fd}img{max-width:100%;height:auto}
    blockquote{margin:1rem 0;padding:.25rem 1rem;border-left:3px solid #60a5fa;color:#cbd5e1}
    pre,code{background:#161d2e;color:#bfdbfe}pre{overflow:auto;padding:1rem}
    code{padding:.1rem .3rem}ul,ol{padding-left:1.5rem}
  </style></head><body><main>${content}</main></body></html>`;
};

const normalizeStoryCoverUrl = (value: string) => {
  if (!value.trim()) return null;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Bitte gib eine gültige Cover-URL ein.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Cover-URLs müssen mit http:// oder https:// beginnen.");
  }
  return url.href;
};

const renderPostWithFrame = (
  template: string,
  content: string,
  characterName = "Dein Charakter",
  roleInfo?: Partial<FrameRoleInfo>,
) => {
  const renderedContent = escapeHtml(content).replace(/\n/g, "<br />");
  const name = roleInfo?.name || characterName;
  const portrait = roleInfo?.main_image_url || roleInfo?.avatar_url || "";
  const hasTextSlot =
    template.includes("{{TEXT}}") ||
    /<rp-text\b[^>]*>[\s\S]*?<\/rp-text\s*>/i.test(template);
  let renderedTemplate = template
    .replace(/<rp-text\b[^>]*>[\s\S]*?<\/rp-text\s*>/gi, renderedContent)
    .replaceAll("{{TEXT}}", renderedContent);
  const replacements: Record<string, string> = {
    "{{PORTRAIT}}": portrait
      ? `<img src="${escapeHtml(portrait)}" alt="${escapeHtml(name)}" />`
      : "",
    "{{AGE}}": escapeHtml(roleInfo?.age ?? ""),
    "{{GENDER}}": escapeHtml(roleInfo?.gender ?? ""),
    "{{TAGS}}": escapeHtml(roleInfo?.title ?? ""),
    "{{CHAR_NAME}}": escapeHtml(name),
  };
  for (const [placeholder, value] of Object.entries(replacements)) {
    renderedTemplate = renderedTemplate.replaceAll(placeholder, value);
  }
  const rpTagValues: Record<string, string> = {
    "rp-portrait": replacements["{{PORTRAIT}}"] ?? "",
    "rp-age": replacements["{{AGE}}"] ?? "",
    "rp-gender": replacements["{{GENDER}}"] ?? "",
    "rp-tags": replacements["{{TAGS}}"] ?? "",
  };
  for (const [tag, value] of Object.entries(rpTagValues)) {
    renderedTemplate = renderedTemplate.replace(
      new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}\\s*>`, "gi"),
      value,
    );
  }
  if (hasTextSlot) return renderedTemplate;

  const appendedContent = `<div style="white-space:pre-wrap">${renderedContent}</div>`;
  if (/<\/body\s*>/i.test(renderedTemplate)) {
    return renderedTemplate.replace(
      /<\/body\s*>/i,
      `${appendedContent}</body>`,
    );
  }
  if (/<\/html\s*>/i.test(renderedTemplate)) {
    return renderedTemplate.replace(
      /<\/html\s*>/i,
      `${appendedContent}</html>`,
    );
  }
  return `${renderedTemplate}${appendedContent}`;
};

const raised =
  "rounded-none border-2 border-t-[#2f3e63] border-l-[#2f3e63] border-r-[#07090e] border-b-[#07090e] bg-[#161d2e] text-[#eef2ff]";
const inset =
  "rounded-none border-2 border-t-[#07090e] border-l-[#07090e] border-r-[#2f3e63] border-b-[#2f3e63] bg-[#0c0f17] text-[#eef2ff]";
const boardCategoryTone: Record<BoardFilter, string> = {
  SFW: "border-[#166534] bg-[#14532d] text-[#86efac]",
  NSFW: "border-[#991b1b] bg-[#7f1d1d] text-[#fca5a5]",
  PWP: "border-[#6b21a8] bg-[#581c87] text-[#d8b4fe]",
};

const tabInfo: Record<CoreTabId, { label: string; icon: LucideIcon }> = {
  start: { label: "Start", icon: Moon },
  messages: { label: "Nachrichten", icon: Mail },
  rpgs: { label: "RPGs", icon: BookOpen },
  stories: { label: "Geschichten", icon: Feather },
  profile: { label: "Mein Profil", icon: Users },
  settings: { label: "Einstellungen", icon: Settings },
  guide: { label: "FAQ & Guides", icon: FileText },
};

const menuItems: { label: string; icon: LucideIcon }[] = [
  { label: "Mein Profil", icon: Users },
  { label: "Einstellungen", icon: Settings },
  { label: "Support", icon: MessageCircle },
  { label: "Vault", icon: Shield },
  { label: "Meine Rollen", icon: BookOpen },
  { label: "Bulletin Board", icon: FileText },
  { label: "Sprache wechseln", icon: ChevronDown },
  { label: "Theme wechseln", icon: Palette },
  { label: "Abmelden", icon: X },
];

type GuideId = "ki" | "codes" | "markdown";
type Guide = {
  id: GuideId;
  title: string;
  description: string;
  icon: LucideIcon;
  intro: string;
  examples: { title: string; code: string }[];
};

const guides: Guide[] = [
  {
    id: "ki",
    title: "KI-Guide",
    description: "Designs mit ChatGPT oder Claude bauen",
    icon: Feather,
    intro:
      "Beschreibe der KI zuerst den gewünschten Stil und bitte um eigenständiges, responsives HTML/CSS. Prüfe den Code anschließend in der Profil-Vorschau, bevor du speicherst.",
    examples: [
      {
        title: "Prompt für ein Profil-Design",
        code: "Erstelle ein responsives HTML/CSS-Profil für ein Fantasy-RPG.\nNutze eine dunkle Farbpalette, klare Abschnitte für Vorstellung,\nGeschichte und Beziehungen sowie gut lesbare Kontraste.\nGib nur eigenständiges HTML mit eingebettetem CSS zurück.\nVerwende keine externen Skripte.",
      },
      {
        title: "Kopierbare Profil-Grundlage",
        code: '<style>\n  .profil { background: #161d2e; color: #eef2ff; padding: 1.5rem; }\n  .profil h2 { color: #60a5fa; }\n</style>\n<section class="profil">\n  <h2>Charaktername</h2>\n  <p>Ein kurzer Satz, der deinen Charakter vorstellt.</p>\n</section>',
      },
    ],
  },
  {
    id: "codes",
    title: "Custom Codes",
    description: "Lorelia-Codes für Profile & Posts mit Beispielen",
    icon: Code2,
    intro:
      "Im Profil-Editor kannst du HTML/CSS gestalten. RPG-Frames ersetzen die folgenden Platzhalter beim Anzeigen automatisch durch Rollen- und Postdaten.",
    examples: [
      {
        title: "RPG-Post-Frame mit Platzhaltern",
        code: '<article class="rpg-post">\n  <h2>{{CHAR_NAME}}</h2>\n  <img src="{{PORTRAIT}}" alt="Porträt">\n  <p>{{AGE}} · {{GENDER}}</p>\n  <p>{{TAGS}}</p>\n  <div>{{TEXT}}</div>\n</article>',
      },
      {
        title: "Dieselben Platzhalter als Lorelia-Tags",
        code: '<article class="rpg-post">\n  <h2>{{CHAR_NAME}}</h2>\n  <rp-portrait></rp-portrait>\n  <p><rp-age></rp-age> · <rp-gender></rp-gender></p>\n  <p><rp-tags></rp-tags></p>\n  <rp-text></rp-text>\n</article>',
      },
      {
        title: "Profil-HTML mit CSS",
        code: '<style>\n  .karte { border: 1px solid #60a5fa; padding: 1rem; }\n</style>\n<section class="karte">\n  <h2>Über mich</h2>\n  <p>Dein Profiltext steht hier.</p>\n</section>',
      },
    ],
  },
  {
    id: "markdown",
    title: "Markdown",
    description: "Schreibweisen für RPG-Posts mit Beispielen",
    icon: FileText,
    intro:
      "Diese Schreibweisen helfen beim gemeinsamen Lesen und Strukturieren deiner Posts. RPG-Posttexte werden in Lorelia aktuell als Text mit erhaltenen Zeilenumbrüchen angezeigt; Markdown-Zeichen werden nicht automatisch in Formatierung umgewandelt.",
    examples: [
      {
        title: "Überschriften und Absätze",
        code: "# Kapitelüberschrift\n\n## Abschnitt\n\nEin neuer Absatz beginnt nach einer Leerzeile.",
      },
      {
        title: "Betonung und Zitat",
        code: "**Wichtiger Text**\n*Gedanke oder Betonung*\n> Ein Zitat oder eine erinnerte Aussage.",
      },
      {
        title: "Listen und Code",
        code: "- Erster Punkt\n- Zweiter Punkt\n\n`kurzer Code`\n\n```\nCodeblock oder Notiz\n```",
      },
    ],
  },
];

type FaqCategory = "Allgemeines" | "Chats" | "RPGs" | "Features";
const faqCategories: FaqCategory[] = ["Allgemeines", "Chats", "RPGs", "Features"];
const faqItems: {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
  isNew?: boolean;
}[] = [
  {
    id: "accountname-aendern",
    category: "Allgemeines",
    question: "Wie ändere ich meinen Accountnamen?",
    answer:
      "Öffne „Mein Profil“, wechsle im Profil-Editor zum Bereich „Daten“ und bearbeite dort den Benutzernamen. Den Anzeigenamen kannst du separat ändern. Speichere deine Profiländerungen anschließend über das Häkchen im Editor.",
  },
  {
    id: "profil-html-css",
    category: "Allgemeines",
    question: "Wie gestalte ich mein Profil mit HTML und CSS?",
    answer:
      "Öffne „Mein Profil“ und aktiviere den Bearbeitungsmodus. Unter „Design“ findest du den HTML/CSS-Editor mit Live-Vorschau. Die Werkzeugleiste kann häufige HTML-Elemente einfügen. Prüfe das Ergebnis in der Vorschau und speichere es danach über das Häkchen.",
  },
  {
    id: "passwort",
    category: "Allgemeines",
    question: "Wo ändere ich mein Passwort?",
    answer:
      "Die Passwortänderung findest du im Tab „Einstellungen“. Dort kannst du ein neues Passwort eingeben und bestätigen.",
  },
  {
    id: "globale-gruppenchats",
    category: "Chats",
    question: "Gibt es globale Gruppenchats?",
    answer:
      "Öffne „Nachrichten“ und wähle „Gruppen“. Community-Gruppen können beim Erstellen als öffentlich oder privat angelegt werden. Öffentliche Gruppen sind für die Community gedacht; private Gruppen sind auf ihre eingeladenen Mitglieder beschränkt.",
    isNew: true,
  },
  {
    id: "gruppe-erstellen",
    category: "Chats",
    question: "Wie erstelle ich eine Gruppe und lade Leute ein?",
    answer:
      "Gehe in „Nachrichten“ zum Bereich „Gruppen“ und wähle „Neue Gruppe“. Vergib einen Namen, stelle die Sichtbarkeit ein und wähle Mitglieder aus. Nach dem Erstellen kannst du den Gruppenchat öffnen und Nachrichten schreiben.",
  },
  {
    id: "rpg-loeschen",
    category: "RPGs",
    question: "Wer kann ein RPG löschen?",
    answer:
      "Nur die Person, die das RPG erstellt hat, kann seine Administration öffnen und es löschen. Vor dem Löschen fragt Lorelia zur Bestätigung; dabei werden auch die Beiträge und RPG-bezogenen Daten entfernt.",
  },
  {
    id: "html-in-posts",
    category: "RPGs",
    question: "Kann ich HTML direkt in RPG-Posts verwenden?",
    answer:
      "Der eingegebene Posttext wird als Text ausgegeben und HTML darin wird nicht ausgeführt. Für gestaltete Posts kannst du einen Frame mit HTML/CSS anlegen; Lorelia setzt darin {{TEXT}} oder <rp-text></rp-text> durch den Postinhalt ein.",
  },
  {
    id: "charakter-vault",
    category: "RPGs",
    question: "Was ist der Charakter-Vault?",
    answer:
      "Der Vault ist deine Sammlung für Charaktere und Steckbriefe. Du erreichst ihn über den Schnellzugriff oder das Atelier. Dort kannst du Charaktere anlegen und bearbeiten und gespeicherte Frames verwalten.",
    isNew: true,
  },
  {
    id: "rollen-import",
    category: "RPGs",
    question: "Wie importiere ich eine Rolle aus dem Charakter-Vault?",
    answer:
      "Öffne das gewünschte RPG und gehe zum Bereich „Rollen“. Wähle „Aus dem Vault“, suche den gewünschten Charakter aus und importiere ihn. Die neue RPG-Rolle wird mit den gespeicherten Charakterdaten angelegt.",
    isNew: true,
  },
  {
    id: "markdown-posts",
    category: "Features",
    question: "Wird Markdown in RPG-Posts automatisch formatiert?",
    answer:
      "Nein. RPG-Posttexte werden aktuell als sicherer Text mit Zeilenumbrüchen angezeigt. Schreibweisen wie **fett** oder *kursiv* werden nicht in typografische Markdown-Formatierung umgewandelt. Für gestaltete Inhalte kannst du den Post-Frame verwenden.",
  },
  {
    id: "post-frames",
    category: "Features",
    question: "Was sind RPG-Post-Frames und welche Codes gibt es?",
    answer:
      "Frames sind HTML/CSS-Vorlagen für RPG-Beiträge. Lorelia kennt {{TEXT}}, {{CHAR_NAME}}, {{PORTRAIT}}, {{AGE}}, {{GENDER}} und {{TAGS}} sowie die entsprechenden Tags <rp-text>, <rp-portrait>, <rp-age>, <rp-gender> und <rp-tags>. Den Custom-Codes-Guide oben findest du mit kopierbaren Beispielen.",
  },
];

function RetroButton({
  children,
  className = "",
  pressed = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean }) {
  return (
    <button
      className={`rounded-none border-2 px-2 py-1 text-[11px] font-semibold transition-colors ${
        pressed
          ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff]"
          : "border-t-[#2f3e63] border-l-[#2f3e63] border-r-[#07090e] border-b-[#07090e] bg-[#161d2e] text-[#eef2ff] hover:border-t-[#60a5fa] hover:border-l-[#60a5fa] hover:bg-[#2563eb] active:border-t-[#07090e] active:border-l-[#07090e] active:border-r-[#2f3e63] active:border-b-[#2f3e63]"
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

function IconButton({
  icon: Icon,
  label,
  className = "",
  pressed = false,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  label: string;
  pressed?: boolean;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      className={`${pressed ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff]" : raised} flex size-8 shrink-0 items-center justify-center hover:border-t-[#60a5fa] hover:border-l-[#60a5fa] hover:bg-[#2563eb] hover:text-[#eef2ff] active:border-t-[#07090e] active:border-l-[#07090e] active:border-r-[#2f3e63] active:border-b-[#2f3e63] ${className}`}
      {...props}
    >
      <Icon size={15} />
      {children}
    </button>
  );
}

function SectionTitle({
  icon: Icon,
  title,
  trailing,
}: {
  icon: LucideIcon;
  title: string;
  trailing?: ReactNode;
}) {
  return (
    <div className="mb-2 flex items-center justify-between border-b border-[#2f3e63] pb-1">
      <h2 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#eef2ff]">
        <Icon size={14} />
        {title}
      </h2>
      {trailing}
    </div>
  );
}

function CroppedImageLayer({
  value,
  crop = DEFAULT_IMAGE_CROP,
}: {
  value: string;
  crop?: ImageCrop;
}) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-cover"
      style={{
        backgroundImage: `url("${value}")`,
        backgroundPosition: `${crop.x}% ${crop.y}%`,
        transform: `scale(${crop.zoom / 100})`,
        transformOrigin: `${crop.x}% ${crop.y}%`,
      }}
    />
  );
}

function Avatar({
  initials,
  size = "size-9",
  className = "",
  imageUrl,
  crop = DEFAULT_IMAGE_CROP,
}: {
  initials: string;
  size?: string;
  className?: string;
  imageUrl?: string | null;
  crop?: ImageCrop;
}) {
  return (
    <span
      role={imageUrl ? "img" : undefined}
      aria-label={imageUrl ? initials : undefined}
      className={`relative flex shrink-0 items-center justify-center overflow-hidden border border-[#2f3e63] bg-[#1f2b44] font-bold text-[#dbeafe] ${size} ${className}`}
    >
      {imageUrl ? (
        <>
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-cover"
            style={{
              backgroundImage: `url("${imageUrl}")`,
              backgroundPosition: `${crop.x}% ${crop.y}%`,
              transform: `scale(${crop.zoom / 100})`,
              transformOrigin: `${crop.x}% ${crop.y}%`,
            }}
          />
          <span className="sr-only">{initials}</span>
        </>
      ) : (
        initials
      )}
    </span>
  );
}

function SearchField({
  placeholder,
  value,
  onChange,
}: {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className={`${inset} flex h-8 items-center gap-2 px-2 text-[#94a3b8]`}>
      <Search size={14} className="shrink-0" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[11px] text-[#eef2ff] outline-none placeholder:text-[#64748b]"
      />
    </label>
  );
}

function ImageCropPreview({
  value,
  crop,
  format,
  className = "",
}: {
  value: string;
  crop: ImageCrop;
  format: ImageFormat;
  className?: string;
}) {
  const aspectClass =
    format === "banner"
      ? "aspect-[3/1]"
      : format === "portrait"
        ? "aspect-[2/3]"
        : "aspect-square";

  return (
    <div
      className={`relative overflow-hidden border border-[#2f3e63] bg-[#0c0f17] ${aspectClass} ${className}`}
      role={value ? "img" : undefined}
      aria-label={value ? "Bildvorschau" : undefined}
    >
      {value ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-cover"
          style={{
            backgroundImage: `url("${value}")`,
            backgroundPosition: `${crop.x}% ${crop.y}%`,
            transform: `scale(${crop.zoom / 100})`,
            transformOrigin: `${crop.x}% ${crop.y}%`,
          }}
        />
      ) : (
        <span className="grid h-full place-items-center text-[10px] text-[#64748b]">
          Bildvorschau
        </span>
      )}
    </div>
  );
}

function ImagePickerField({
  label,
  value,
  crop,
  format,
  onValueChange,
  onCropChange,
  secondaryPreview,
}: {
  label: string;
  value: string;
  crop: ImageCrop;
  format: ImageFormat;
  onValueChange: (value: string) => void;
  onCropChange: (crop: ImageCrop) => void;
  secondaryPreview?: {
    label: string;
    value: string;
    crop: ImageCrop;
    format: ImageFormat;
  };
}) {
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [draftUrl, setDraftUrl] = useState(value);
  const [draftCrop, setDraftCrop] = useState(crop);
  const [imageError, setImageError] = useState("");

  const openPicker = () => {
    setDraftUrl(value);
    setDraftCrop(crop);
    setImageError("");
    setOpen(true);
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setImageError("");
    if (!file.type.startsWith("image/")) {
      setImageError("Bitte wähle eine Bilddatei aus.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setImageError("Das Bild darf höchstens 4 MB groß sein.");
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setImageError("Die Bilddatei konnte nicht gelesen werden.");
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDraftUrl(reader.result);
      } else {
        setImageError("Die Bilddatei konnte nicht als Vorschau geladen werden.");
      }
    };
    reader.readAsDataURL(file);
  };

  const saveImage = () => {
    onValueChange(draftUrl.trim());
    onCropChange(draftCrop);
    setOpen(false);
  };

  const removeImage = () => {
    onValueChange("");
    onCropChange(DEFAULT_IMAGE_CROP);
    setDraftUrl("");
    setDraftCrop(DEFAULT_IMAGE_CROP);
    setOpen(false);
  };

  const modal =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] grid place-items-center bg-[#07090e]/90 p-2 sm:p-5"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${inputId}-title`}
              className={`${raised} flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden`}
            >
              <header className="flex shrink-0 items-center gap-2 border-b border-[#2f3e63] bg-[#161d2e] p-3">
                <ImageIcon size={17} className="text-[#60a5fa]" />
                <h2 id={`${inputId}-title`} className="min-w-0 flex-1 truncate font-bold">
                  Bild wählen & zuschneiden · {label}
                </h2>
                <IconButton
                  icon={X}
                  type="button"
                  label="Bildauswahl schließen"
                  onClick={() => setOpen(false)}
                />
              </header>
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <label className="flex min-w-0 flex-col gap-1 text-[10px] font-bold">
                    Bild-URL
                    <input
                      type="text"
                      value={draftUrl}
                      onChange={(event) => setDraftUrl(event.target.value)}
                      className={`${inset} h-9 min-w-0 px-2 text-[11px] font-normal`}
                      placeholder="https://... oder Bilddatei hochladen"
                    />
                  </label>
                  <label
                    htmlFor={`${inputId}-file`}
                    className={`${raised} flex h-9 cursor-pointer items-center justify-center gap-1.5 self-end px-3`}
                  >
                    <ImagePlus size={14} /> Datei aus Galerie
                    <input
                      id={`${inputId}-file`}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(event) => {
                        handleFile(event.target.files?.[0]);
                        event.currentTarget.value = "";
                      }}
                    />
                  </label>
                </div>
                {imageError && (
                  <p role="alert" className="text-[10px] text-[#fca5a5]">
                    {imageError}
                  </p>
                )}
                <div
                  className={
                    secondaryPreview
                      ? "grid grid-cols-2 items-start gap-3 sm:gap-5"
                      : "mx-auto w-full max-w-xl"
                  }
                >
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold text-[#94a3b8]">{label}</p>
                    <ImageCropPreview
                      value={draftUrl}
                      crop={draftCrop}
                      format={format}
                      className={secondaryPreview ? "w-full" : ""}
                    />
                  </div>
                  {secondaryPreview && (
                    <div className="space-y-1">
                      <p className="text-[10px] font-semibold text-[#94a3b8]">
                        {secondaryPreview.label}
                      </p>
                      <ImageCropPreview
                        value={secondaryPreview.value}
                        crop={secondaryPreview.crop}
                        format={secondaryPreview.format}
                        className="w-full"
                      />
                    </div>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {([
                    ["X-Position", "x", 0, 100],
                    ["Y-Position", "y", 0, 100],
                    ["Zoom", "zoom", 100, 250],
                  ] as const).map(([sliderLabel, key, min, max]) => (
                    <label key={key} className="flex flex-col gap-1 text-[10px] font-bold">
                      <span className="flex justify-between">
                        {sliderLabel}
                        <span className="font-mono text-[#93c5fd]">
                          {draftCrop[key]}%
                        </span>
                      </span>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        value={draftCrop[key]}
                        onChange={(event) =>
                          setDraftCrop((current) => ({
                            ...current,
                            [key]: Number(event.target.value),
                          }))
                        }
                        className="w-full accent-[#2563eb]"
                      />
                    </label>
                  ))}
                </div>
              </div>
              <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-[#2f3e63] bg-[#161d2e] p-3">
                <button
                  type="button"
                  onClick={removeImage}
                  disabled={!draftUrl && !value}
                  className="mr-auto border border-[#991b1b] bg-[#7f1d1d] px-3 py-2 text-[10px] font-bold text-[#fecaca] hover:bg-[#991b1b] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Bild entfernen
                </button>
                <RetroButton type="button" onClick={() => setOpen(false)}>
                  Abbrechen
                </RetroButton>
                <RetroButton type="button" pressed onClick={saveImage}>
                  Bild übernehmen
                </RetroButton>
              </footer>
            </section>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <div className="flex flex-col gap-1 text-[10px] font-bold">
        <span>{label}</span>
        <div className="flex min-w-0 gap-1">
          <input
            type="text"
            value={value}
            aria-label={label}
            onChange={(event) => onValueChange(event.target.value)}
            className={`${inset} h-9 min-w-0 flex-1 px-2 text-[11px] font-normal`}
            placeholder="https://..."
          />
          <button
            type="button"
            onClick={openPicker}
            aria-label="Bild wählen & zuschneiden"
            title="Bild wählen & zuschneiden"
            className={`${raised} flex shrink-0 items-center gap-1 px-2 text-[10px] font-semibold hover:border-t-[#60a5fa]`}
          >
            <ImagePlus size={13} />
            <span className="hidden sm:inline">Bild wählen & zuschneiden</span>
            <span className="sm:hidden">Bild</span>
          </button>
        </div>
      </div>
      {modal}
    </>
  );
}

function CharacterBioPreview({ html, title }: { html: string; title: string }) {
  const [previewHeight, setPreviewHeight] = useState(360);
  const previewObserver = useRef<ResizeObserver | null>(null);

  useEffect(
    () => () => previewObserver.current?.disconnect(),
    [],
  );

  const previewDocument = `<style>html,body{min-height:100%;margin:0;background:#0c0f17;color:#eef2ff}body{box-sizing:border-box;padding:16px}</style>${html}`;

  return (
    <iframe
      title={title}
      srcDoc={previewDocument}
      sandbox="allow-same-origin"
      onLoad={(event) => {
        previewObserver.current?.disconnect();
        const document = event.currentTarget.contentDocument;
        if (!document) return;
        const measure = () => {
          setPreviewHeight(
            Math.max(
              240,
              document.documentElement.scrollHeight,
              document.body?.scrollHeight ?? 0,
            ),
          );
        };
        measure();
        if (typeof ResizeObserver !== "undefined") {
          previewObserver.current = new ResizeObserver(measure);
          previewObserver.current.observe(document.documentElement);
          if (document.body) previewObserver.current.observe(document.body);
        }
      }}
      style={{ height: previewHeight }}
      className="block w-full border-0 bg-[#0c0f17]"
    />
  );
}

function CharacterSheetView({
  draft,
  playerName,
  playerAvatar,
  rpgTitle,
  canEdit,
  applicationMode,
  applicationStatus,
  onBack,
  onEdit,
  onOpenRpg,
  onApply,
}: {
  draft: CharacterSheetDraft;
  playerName: string;
  playerAvatar: string | null;
  rpgTitle: string | null;
  canEdit: boolean;
  applicationMode: "apply" | "preview" | null;
  applicationStatus: RpgApplicationRow["status"] | null;
  onBack: () => void;
  onEdit: () => void;
  onOpenRpg: () => void;
  onApply: () => void;
}) {
  return (
    <article className="mx-auto w-full max-w-[1100px] pb-8">
      <nav className="mb-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1 text-[11px] text-[#94a3b8] hover:text-[#eef2ff]"
        >
          <ArrowLeft size={15} />
          {rpgTitle ? "Zurück zu Rollen" : "Zurück zum Vault"}
        </button>
        <div className="ml-auto">
          {canEdit && (
            <RetroButton
              type="button"
              onClick={onEdit}
              className="flex items-center gap-1.5"
            >
              <Pencil size={13} /> Bearbeiten
            </RetroButton>
          )}
        </div>
      </nav>

      <header className="mb-4 flex flex-row items-start gap-3 border-b border-[#2f3e63] pb-4 sm:gap-5">
        <div className="w-32 shrink-0 sm:w-44">
          <ImageCropPreview
            value={draft.main_image_url}
            crop={readImageCrop(draft.image_crops, "main")}
            format="portrait"
            className="w-full border-2"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#60a5fa]">
            {rpgTitle ? "RPG-Rolle" : "Charakter-Vault"}
          </p>
          <h1
            className="break-words text-3xl font-black tracking-wide sm:text-4xl"
            style={{ color: draft.accent_color }}
          >
            {draft.name || "Unbenannte Rolle"}
          </h1>
          {draft.title && (
            <p className="mt-2 text-sm text-[#cbd5e1]">{draft.title}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2 text-[10px] text-[#94a3b8]">
            {draft.age && <span className={`${raised} px-2 py-1`}>Alter · {draft.age}</span>}
            {draft.gender && <span className={`${raised} px-2 py-1`}>{draft.gender}</span>}
            <span className={`${raised} px-2 py-1`}>
              {draft.writing_style === "ff" ? "FF-Stil" : "Sternstil"}
            </span>
            {draft.is_open && (
              <span className="border border-[#166534] bg-[#14532d] px-2 py-1 text-[#86efac]">
                Bewerbungen offen
              </span>
            )}
            {draft.is_open && applicationMode === "preview" && (
              <RetroButton
                type="button"
                disabled
                className="cursor-not-allowed opacity-70"
              >
                Bewerben (Vorschau für Spieler)
              </RetroButton>
            )}
            {draft.is_open && applicationMode === "apply" && (
              <RetroButton
                type="button"
                pressed={!applicationStatus}
                disabled={Boolean(applicationStatus)}
                onClick={onApply}
                className="font-black tracking-wide"
              >
                {applicationStatus === "pending"
                  ? "Bewerbung ausstehend"
                  : applicationStatus === "accepted"
                    ? "Angenommen"
                    : applicationStatus === "rejected"
                      ? "Abgelehnt"
                      : "BEWERBEN"}
              </RetroButton>
            )}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#2f3e63] pt-3">
            <Avatar
              initials={playerName.slice(0, 2).toUpperCase()}
              imageUrl={playerAvatar}
              size="size-10"
            />
            <div className="min-w-0 flex-1">
              <span className="block text-[9px] uppercase tracking-wide text-[#64748b]">
                Spieler
              </span>
              <strong className="block truncate">{playerName}</strong>
            </div>
            {rpgTitle && (
              <RetroButton
                type="button"
                onClick={onOpenRpg}
                className="flex items-center gap-1.5"
              >
                <BookOpen size={13} /> {rpgTitle}
              </RetroButton>
            )}
          </div>
        </div>
      </header>

      <section className="w-full bg-[#0c0f17]">
        {draft.html_bio.trim() ? (
          <CharacterBioPreview
            html={draft.html_bio}
            title={`Steckbrief von ${draft.name}`}
          />
        ) : (
          draft.bio.trim() && (
            <p className="whitespace-pre-wrap text-[12px] leading-6 text-[#cbd5e1]">
              {draft.bio}
            </p>
          )
        )}
      </section>
    </article>
  );
}

function CharacterSheetEditor({
  draft,
  onChange,
  onSubmit,
  onCancel,
  playerOptions,
  selectedPlayerId,
  onPlayerChange,
  saving,
  error,
  codeMode,
  onCodeModeChange,
}: {
  draft: CharacterSheetDraft;
  onChange: (changes: Partial<CharacterSheetDraft>) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  playerOptions?: DirectoryProfile[];
  selectedPlayerId?: string | null;
  onPlayerChange?: (playerId: string | null) => void;
  saving: boolean;
  error: string;
  codeMode: boolean;
  onCodeModeChange: (codeMode: boolean) => void;
}) {
  const [codeScrollTop, setCodeScrollTop] = useState(0);
  const [playerPickerOpen, setPlayerPickerOpen] = useState(false);
  const lineNumbers = Array.from(
    { length: Math.max(1, draft.html_bio.split("\n").length) },
    (_, index) => index + 1,
  );

  return (
    <form onSubmit={onSubmit} className={`${raised} mx-auto w-full max-w-[1100px]`}>
      <header className="flex flex-wrap items-center gap-2 border-b border-[#2f3e63] bg-[#161d2e] p-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center gap-1 text-[10px] text-[#94a3b8] hover:text-[#eef2ff]"
        >
          <ArrowLeft size={14} /> Zur Ansicht
        </button>
        <h1 className="min-w-0 flex-1 font-bold">Steckbrief bearbeiten</h1>
        <RetroButton
          type="submit"
          pressed
          disabled={saving}
          className="flex shrink-0 items-center gap-1.5 px-3 py-1.5"
        >
          <Check size={14} /> {saving ? "Speichert ..." : "Speichern"}
        </RetroButton>
      </header>

      <div className="space-y-4 p-3">
        {error && (
          <div role="alert" className="border border-[#f87171] bg-[#351a22] p-2 text-[11px] text-[#fecaca]">
            {error}
          </div>
        )}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1 text-[10px] font-bold">
            Name
            <input
              required
              maxLength={120}
              value={draft.name}
              onChange={(event) => onChange({ name: event.target.value })}
              className={`${inset} h-9 px-2 text-[11px] font-normal`}
            />
          </label>
          <label className="flex flex-col gap-1 text-[10px] font-bold">
            Titel / Tags
            <input
              value={draft.title}
              onChange={(event) => onChange({ title: event.target.value })}
              className={`${inset} h-9 px-2 text-[11px] font-normal`}
            />
          </label>
          <label className="flex flex-col gap-1 text-[10px] font-bold">
            Alter
            <input
              value={draft.age}
              onChange={(event) => onChange({ age: event.target.value })}
              className={`${inset} h-9 px-2 text-[11px] font-normal`}
              placeholder="z. B. 23"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10px] font-bold">
            Geschlecht
            <input
              value={draft.gender}
              onChange={(event) => onChange({ gender: event.target.value })}
              className={`${inset} h-9 px-2 text-[11px] font-normal`}
            />
          </label>
          {playerOptions && onPlayerChange && (
            <div className="relative flex flex-col gap-1 text-[10px] font-bold sm:col-span-2 lg:col-span-3">
              <span>Spieler (optional)</span>
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={playerPickerOpen}
                onClick={() => setPlayerPickerOpen((open) => !open)}
                className={`${inset} flex min-h-10 items-center gap-2 px-2 text-left`}
              >
                {(() => {
                  const selectedPlayer = playerOptions.find(
                    (player) => player.id === selectedPlayerId,
                  );
                  return selectedPlayer ? (
                    <>
                      <Avatar
                        initials={(selectedPlayer.display_name || selectedPlayer.username)
                          .slice(0, 2)
                          .toUpperCase()}
                        imageUrl={selectedPlayer.avatar_url}
                        size="size-7"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] font-bold">
                          {selectedPlayer.display_name || selectedPlayer.username}
                        </span>
                        <span className="block truncate text-[9px] font-normal text-[#94a3b8]">
                          @{selectedPlayer.username}
                        </span>
                      </span>
                    </>
                  ) : (
                    <span className="min-w-0 flex-1 text-[10px] font-normal text-[#94a3b8]">
                      Kein Spieler (Offen / Bewerbungen möglich)
                    </span>
                  );
                })()}
                <ChevronDown
                  size={14}
                  className={`shrink-0 transition-transform ${playerPickerOpen ? "rotate-180" : ""}`}
                />
              </button>
              {playerPickerOpen && (
                <div
                  role="listbox"
                  aria-label="Spieler für die RPG-Rolle auswählen"
                  className={`${raised} absolute left-0 right-0 top-full z-[70] mt-1 max-h-64 overflow-y-auto p-1 shadow-[2px_2px_8px_rgba(0,0,0,0.45)]`}
                >
                  {playerOptions.map((player, index) => {
                    const name = player.display_name || player.username;
                    return (
                      <button
                        key={player.id}
                        type="button"
                        role="option"
                        aria-selected={selectedPlayerId === player.id}
                        onClick={() => {
                          onPlayerChange(player.id);
                          setPlayerPickerOpen(false);
                        }}
                        className="flex w-full items-center gap-2 border border-transparent p-2 text-left hover:border-[#60a5fa] hover:bg-[#202b44]"
                      >
                        <Avatar
                          initials={name.slice(0, 2).toUpperCase()}
                          imageUrl={player.avatar_url}
                          size="size-8"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[10px] font-bold">
                            {index === 0 ? `${name} · Du` : name}
                          </span>
                          <span className="block truncate text-[9px] font-normal text-[#94a3b8]">
                            @{player.username}
                          </span>
                        </span>
                        {selectedPlayerId === player.id && <Check size={13} />}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    role="option"
                    aria-selected={selectedPlayerId === null}
                    onClick={() => {
                      onPlayerChange(null);
                      setPlayerPickerOpen(false);
                    }}
                    className="flex w-full items-center gap-2 border border-transparent p-2 text-left text-[10px] text-[#94a3b8] hover:border-[#60a5fa] hover:bg-[#202b44]"
                  >
                    <span className="flex size-8 items-center justify-center border border-[#2f3e63] bg-[#0c0f17]">
                      <Users size={14} />
                    </span>
                    <span className="min-w-0 flex-1">
                      Kein Spieler (Offen / Bewerbungen möglich)
                    </span>
                    {selectedPlayerId === null && <Check size={13} />}
                  </button>
                </div>
              )}
            </div>
          )}
          <ImagePickerField
            label="Hauptbild / Portrait"
            value={draft.main_image_url}
            crop={readImageCrop(draft.image_crops, "main")}
            format="portrait"
            onValueChange={(main_image_url) => onChange({ main_image_url })}
            onCropChange={(crop) =>
              onChange({ image_crops: writeImageCrop(draft.image_crops, "main", crop) })
            }
            secondaryPreview={{
              label: "Avatar",
              value: draft.avatar_url,
              crop: readImageCrop(draft.image_crops, "avatar"),
              format: "square",
            }}
          />
          <ImagePickerField
            label="Avatar"
            value={draft.avatar_url}
            crop={readImageCrop(draft.image_crops, "avatar")}
            format="square"
            onValueChange={(avatar_url) => onChange({ avatar_url })}
            onCropChange={(crop) =>
              onChange({ image_crops: writeImageCrop(draft.image_crops, "avatar", crop) })
            }
            secondaryPreview={{
              label: "Hauptbild / Portrait",
              value: draft.main_image_url,
              crop: readImageCrop(draft.image_crops, "main"),
              format: "portrait",
            }}
          />
          <label className="flex flex-col gap-1 text-[10px] font-bold">
            Akzentfarbe
            <span className={`${inset} flex h-9 items-center gap-2 px-2`}>
              <input
                type="color"
                aria-label="Akzentfarbe wählen"
                value={draft.accent_color}
                onChange={(event) => onChange({ accent_color: event.target.value })}
                className="size-6 cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="font-mono font-normal">{draft.accent_color}</span>
            </span>
          </label>
          <fieldset className="flex flex-col gap-1 text-[10px] font-bold sm:col-span-2 lg:col-span-2">
            <legend>Schreibstil</legend>
            <div className="flex gap-2">
              {([
                ["ff", 'FF-Stil · „…“ //…//'],
                ["star", "Sternstil · *…*"],
              ] as const).map(([style, label]) => (
                <button
                  key={style}
                  type="button"
                  aria-pressed={draft.writing_style === style}
                  onClick={() => onChange({ writing_style: style })}
                  className={`${draft.writing_style === style ? "border-t-[#60a5fa] border-l-[#60a5fa] bg-[#2563eb]" : raised} border-2 px-3 py-2`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className={`${inset} p-2 font-normal text-[#cbd5e1]`}>
              Live-Vorschau:{" "}
              {draft.writing_style === "ff" ? (
                <>
                  „Hallo, Lorelia!“{" "}
                  <span style={{ color: draft.accent_color }}>
                    {"// Sie lächelt. //"}
                  </span>
                </>
              ) : (
                <>
                  <span style={{ color: draft.accent_color }}>*Sie lächelt.*</span> Hallo, Lorelia!
                </>
              )}
            </div>
          </fieldset>
          <label className="flex items-center gap-2 border border-[#2f3e63] bg-[#0c0f17] p-2 text-[11px] sm:col-span-2 lg:col-span-1">
            <input
              type="checkbox"
              checked={draft.is_open}
              onChange={(event) => onChange({ is_open: event.target.checked })}
            />
            Zur Bewerbung freigeben
          </label>
          <label className="flex flex-col gap-1 text-[10px] font-bold sm:col-span-2 lg:col-span-3">
            Kurzbeschreibung
            <textarea
              value={draft.bio}
              onChange={(event) => onChange({ bio: event.target.value })}
              rows={3}
              className={`${inset} resize-y p-2 text-[11px] font-normal`}
            />
          </label>
        </section>

        <section className="space-y-2">
          <header className="flex flex-wrap items-center gap-2 border-b border-[#2f3e63] pb-1">
            <h2 className="flex-1 text-[11px] font-bold uppercase tracking-wide">
              Beschreibung bearbeiten
            </h2>
            <button
              type="button"
              aria-pressed={codeMode}
              onClick={() => onCodeModeChange(true)}
              className={`${codeMode ? "bg-[#2563eb] text-[#eef2ff]" : "text-[#94a3b8]"} flex items-center gap-1 border border-[#2f3e63] px-2 py-1 text-[10px]`}
            >
              <Code2 size={13} /> HTML-Code
            </button>
            <button
              type="button"
              aria-pressed={!codeMode}
              onClick={() => onCodeModeChange(false)}
              className={`${!codeMode ? "bg-[#2563eb] text-[#eef2ff]" : "text-[#94a3b8]"} flex items-center gap-1 border border-[#2f3e63] px-2 py-1 text-[10px]`}
            >
              <Eye size={13} /> Live-Vorschau
            </button>
          </header>
          {codeMode ? (
            <div className={`${inset} flex h-[55vh] min-h-[320px] max-h-[70vh] overflow-hidden`}>
              <div
                aria-hidden="true"
                className="w-12 shrink-0 overflow-hidden border-r border-[#2f3e63] bg-[#161d2e] py-3 text-right font-mono text-[10px] leading-5 text-[#64748b]"
              >
                <div style={{ transform: `translateY(-${codeScrollTop}px)` }}>
                  {lineNumbers.map((line) => (
                    <span key={line} className="block px-2">
                      {line}
                    </span>
                  ))}
                </div>
              </div>
              <textarea
                aria-label="HTML-Steckbrief bearbeiten"
                value={draft.html_bio}
                onChange={(event) => onChange({ html_bio: event.target.value })}
                onScroll={(event) => setCodeScrollTop(event.currentTarget.scrollTop)}
                spellCheck={false}
                className="h-full min-w-0 flex-1 resize-none overflow-auto bg-[#0c0f17] p-3 font-mono text-[11px] leading-5 text-[#eef2ff] outline-none"
                placeholder="<section>Dein HTML/CSS-Steckbrief ...</section>"
              />
            </div>
          ) : draft.html_bio.trim() ? (
            <CharacterBioPreview
              html={draft.html_bio}
              title={`HTML-Vorschau: ${draft.name}`}
            />
          ) : (
            <div className={`${inset} min-h-40 p-4 text-[11px] text-[#94a3b8]`}>
              {draft.bio || "Noch kein HTML-Steckbrief vorhanden."}
            </div>
          )}
        </section>
      </div>
    </form>
  );
}

function FrameCreator({
  title,
  name,
  onNameChange,
  previewUrl,
  onPreviewUrlChange,
  template,
  onTemplateChange,
  onSubmit,
  onCancel,
  saving,
  error,
}: {
  title: string;
  name: string;
  onNameChange: (value: string) => void;
  previewUrl: string;
  onPreviewUrlChange: (value: string) => void;
  template: string;
  onTemplateChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
  saving: boolean;
  error: string;
}) {
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-[#07090e]/90 p-2 sm:p-5">
      <div className="h-[85vh] max-h-[85vh] w-full max-w-3xl">
        <form
          onSubmit={onSubmit}
          className={`${raised} flex h-full max-h-[85vh] w-full flex-col overflow-hidden`}
        >
          <header className="flex shrink-0 items-center gap-2 border-b border-[#2f3e63] bg-[#161d2e] p-3">
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-bold">{title}</h3>
              <p className="text-[10px] text-[#94a3b8]">HTML/CSS-Vorlage und Live-Vorschau</p>
            </div>
            <RetroButton
              type="submit"
              pressed
              disabled={saving}
              className="flex shrink-0 items-center gap-1.5 px-2 py-1.5"
            >
              <Check size={14} /> {saving ? "Speichert ..." : "Speichern"}
            </RetroButton>
            <IconButton
              icon={X}
              label="Frame-Erstellung schließen"
              type="button"
              onClick={onCancel}
            />
          </header>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
            {error && (
              <div role="alert" className="border border-[#f87171] bg-[#351a22] p-2 text-[11px] text-[#fecaca]">
                {error}
              </div>
            )}
            <label className="flex flex-col gap-1 text-[10px] font-bold">
              Frame-Name
              <input
                required
                maxLength={120}
                value={name}
                onChange={(event) => onNameChange(event.target.value)}
                className={`${inset} h-8 px-2 text-[11px] font-normal`}
              />
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-bold">
              Vorschaubild-URL
              <input
                type="url"
                value={previewUrl}
                onChange={(event) => onPreviewUrlChange(event.target.value)}
                className={`${inset} h-8 px-2 text-[11px] font-normal`}
                placeholder="https://..."
              />
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-bold">
              HTML / CSS-Vorlage
              <textarea
                required
                value={template}
                onChange={(event) => onTemplateChange(event.target.value)}
                spellCheck={false}
                className={`${inset} min-h-36 p-2 font-mono text-[10px] font-normal`}
              />
            </label>
            <p className="text-[10px] leading-4 text-[#94a3b8]">
              RPGLand-Tags und Platzhalter sind optional:{" "}
              {"<rp-text></rp-text>"} / {"{{TEXT}}"}, {"<rp-portrait></rp-portrait>"} /{" "}
              {"{{PORTRAIT}}"}, {"<rp-age></rp-age>"} / {"{{AGE}}"},{" "}
              {"<rp-gender></rp-gender>"} / {"{{GENDER}}"}, {"<rp-tags></rp-tags>"} /{" "}
              {"{{TAGS}}"} sowie {"{{CHAR_NAME}}"}.
            </p>
            <div className="space-y-1">
              <h4 className="text-[10px] font-bold text-[#94a3b8]">Live-Vorschau</h4>
              <iframe
                title={`Frame-Vorschau: ${name || "Neuer Frame"}`}
                srcDoc={renderPostWithFrame(
                  template,
                  "Dies ist ein Beispieltext für deinen RPG-Post.",
                  FRAME_PREVIEW_ROLE.name,
                  FRAME_PREVIEW_ROLE,
                )}
                sandbox=""
                className={`${inset} h-48 w-full border-0 bg-[#0c0f17]`}
              />
            </div>
          </div>
          <footer className="flex shrink-0 justify-end border-t border-[#2f3e63] bg-[#161d2e] p-3">
            <RetroButton type="button" onClick={onCancel}>
              Abbrechen
            </RetroButton>
          </footer>
        </form>
      </div>
    </div>
  );
}

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authUsername, setAuthUsername] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [dataError, setDataError] = useState("");
  const [messageError, setMessageError] = useState("");
  const [inboxError, setInboxError] = useState("");
  const [threadError, setThreadError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [dataLoading, setDataLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [rpgSaving, setRpgSaving] = useState(false);
  const [rpgDeletingIds, setRpgDeletingIds] = useState<string[]>([]);
  const [rpgMovingIds, setRpgMovingIds] = useState<string[]>([]);
  const [openRpgMenuId, setOpenRpgMenuId] = useState<string | null>(null);
  const [openRpgFolderMenuId, setOpenRpgFolderMenuId] = useState<string | null>(null);
  const [rpgFolderDraft, setRpgFolderDraft] = useState("");
  const [frameSaving, setFrameSaving] = useState(false);
  const [rpgPostSaving, setRpgPostSaving] = useState(false);
  const [rpgPostsLoading, setRpgPostsLoading] = useState(false);
  const [rpgPostsError, setRpgPostsError] = useState("");
  const [activeRpgError, setActiveRpgError] = useState("");
  const [rpgSubtabsById, setRpgSubtabsById] = useState<Record<string, RpgSubtab>>({});
  const [rpgMemberships, setRpgMemberships] = useState<RpgMemberRow[]>([]);
  const [activeRpgMembers, setActiveRpgMembers] = useState<RpgMemberRow[]>([]);
  const [rpgRequests, setRpgRequests] = useState<RpgRequestRow[]>([]);
  const [rpgApplications, setRpgApplications] = useState<RpgApplicationRow[]>([]);
  const [rpgApplicationNotifications, setRpgApplicationNotifications] =
    useState<RpgApplicationRow[]>([]);
  const [rpgNotificationError, setRpgNotificationError] = useState("");
  const [rpgSocialPanelMount, setRpgSocialPanelMount] =
    useState<HTMLDivElement | null>(null);
  const [rpgRequestSaving, setRpgRequestSaving] = useState(false);
  const [rpgApplicationSaving, setRpgApplicationSaving] = useState(false);
  const [showRpgRequestForm, setShowRpgRequestForm] = useState(false);
  const [editingRpgRequestId, setEditingRpgRequestId] = useState<string | null>(null);
  const [rpgRequestTitleDraft, setRpgRequestTitleDraft] = useState("");
  const [rpgRequestDescriptionDraft, setRpgRequestDescriptionDraft] = useState("");
  const [applicationTarget, setApplicationTarget] =
    useState<RpgApplicationTarget | null>(null);
  const [applicationCharacterId, setApplicationCharacterId] = useState("");
  const [applicationNewCharacterName, setApplicationNewCharacterName] = useState("");
  const [applicationMessage, setApplicationMessage] = useState("");
  const [applicationUsesNewCharacter, setApplicationUsesNewCharacter] =
    useState(false);
  const [rpgRoles, setRpgRoles] = useState<RpgRoleRow[]>([]);
  const [rpgChapters, setRpgChapters] = useState<RpgChapterRow[]>([]);
  const [rpgOocMessages, setRpgOocMessages] = useState<RpgOocMessageRow[]>([]);
  const [rpgOocDraft, setRpgOocDraft] = useState("");
  const [rpgOocSending, setRpgOocSending] = useState(false);
  const [rpgInfoEditingId, setRpgInfoEditingId] = useState<string | null>(null);
  const [rpgInfoDrafts, setRpgInfoDrafts] = useState<Record<string, string>>({});
  const [rpgInfoSaving, setRpgInfoSaving] = useState(false);
  const [rpgInfoPreviewHeight, setRpgInfoPreviewHeight] = useState(420);
  const [showVaultRoleImport, setShowVaultRoleImport] = useState(false);
  const [rpgRoleSaving, setRpgRoleSaving] = useState(false);
  const [characterSheetTarget, setCharacterSheetTarget] =
    useState<CharacterSheetTarget | null>(null);
  const [characterSheetPlayerId, setCharacterSheetPlayerId] =
    useState<string | null>(null);
  const [characterSheetDraft, setCharacterSheetDraft] =
    useState<CharacterSheetDraft | null>(null);
  const [characterSheetCodeMode, setCharacterSheetCodeMode] = useState(false);
  const [characterSheetEditing, setCharacterSheetEditing] = useState(false);
  const [characterSheetReturnTab, setCharacterSheetReturnTab] =
    useState<TabId | null>(null);
  const [characterSheetSaving, setCharacterSheetSaving] = useState(false);
  const [characterSheetError, setCharacterSheetError] = useState("");
  const [showRpgChapterForm, setShowRpgChapterForm] = useState(false);
  const [newRpgChapterTitle, setNewRpgChapterTitle] = useState("");
  const [newRpgChapterDescription, setNewRpgChapterDescription] = useState("");
  const [rpgChapterSaving, setRpgChapterSaving] = useState(false);
  const [rpgSettingsSaving, setRpgSettingsSaving] = useState(false);
  const [postComposerExpanded, setPostComposerExpanded] = useState(false);
  const [profile, setProfile] = useState<ProfileForm>(() =>
    createDefaultProfile(""),
  );
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminSearch, setAdminSearch] = useState("");
  const [faqSearch, setFaqSearch] = useState("");
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(null);
  const [activeGuideId, setActiveGuideId] = useState<GuideId | null>(null);
  const [copiedItemId, setCopiedItemId] = useState<string | null>(null);
  const [guideCopyError, setGuideCopyError] = useState("");
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [adminManagementBusy, setAdminManagementBusy] = useState(false);
  const [adminManagementError, setAdminManagementError] = useState("");
  const [adminManagementMessage, setAdminManagementMessage] = useState("");
  const [settingsPassword, setSettingsPassword] = useState("");
  const [settingsPasswordConfirmation, setSettingsPasswordConfirmation] = useState("");
  const [settingsPasswordBusy, setSettingsPasswordBusy] = useState(false);
  const [settingsPasswordError, setSettingsPasswordError] = useState("");
  const [settingsPasswordMessage, setSettingsPasswordMessage] = useState("");
  const [rpgs, setRpgs] = useState<RpgRow[]>([]);
  const [stories, setStories] = useState<StoryRow[]>([]);
  const [storyChapters, setStoryChapters] = useState<StoryChapterRow[]>([]);
  const [storyKudos, setStoryKudos] = useState<StoryKudosRow[]>([]);
  const [storyComments, setStoryComments] = useState<StoryCommentRow[]>([]);
  const [storiesLoading, setStoriesLoading] = useState(false);
  const [storiesError, setStoriesError] = useState("");
  const [storiesRefresh, setStoriesRefresh] = useState(0);
  const [storySearch, setStorySearch] = useState("");
  const [storyFandomSearch, setStoryFandomSearch] = useState("");
  const [storyTagFilter, setStoryTagFilter] = useState("Alle");
  const [storyCategoryFilter, setStoryCategoryFilter] = useState("Alle");
  const [selectedStoryFandom, setSelectedStoryFandom] = useState<string | null>(
    null,
  );
  const [showAllCategoryStories, setShowAllCategoryStories] = useState(false);
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);
  const [selectedStoryChapterId, setSelectedStoryChapterId] = useState<
    string | null
  >(null);
  const [showStoryEditor, setShowStoryEditor] = useState(false);
  const [editingStoryId, setEditingStoryId] = useState<string | null>(null);
  const [storyTitle, setStoryTitle] = useState("");
  const [storyDescription, setStoryDescription] = useState("");
  const [storyFandom, setStoryFandom] = useState("");
  const [storyGenre, setStoryGenre] = useState("");
  const [storyTagsDraft, setStoryTagsDraft] = useState("SFW");
  const [storyCoverUrl, setStoryCoverUrl] = useState("");
  const [storySaving, setStorySaving] = useState(false);
  const [showChapterEditor, setShowChapterEditor] = useState(false);
  const [editingStoryChapterId, setEditingStoryChapterId] = useState<
    string | null
  >(null);
  const [storyChapterTitle, setStoryChapterTitle] = useState("");
  const [storyChapterContent, setStoryChapterContent] = useState("");
  const [storyChapterFormat, setStoryChapterFormat] = useState<
    "markdown" | "html"
  >("markdown");
  const [storyChapterSaving, setStoryChapterSaving] = useState(false);
  const [storyKudosBusy, setStoryKudosBusy] = useState(false);
  const [storyCommentDraft, setStoryCommentDraft] = useState("");
  const [storyCommentSaving, setStoryCommentSaving] = useState(false);
  const [storyCommentError, setStoryCommentError] = useState("");
  const [characters, setCharacters] = useState<CharacterRow[]>([]);
  const [frames, setFrames] = useState<FrameRow[]>([]);
  const [rpgPosts, setRpgPosts] = useState<RpgPostRow[]>([]);
  const [rpgPostPreviewHeights, setRpgPostPreviewHeights] = useState<
    Record<string, number>
  >({});
  const [bulletinPosts, setBulletinPosts] = useState<BulletinPostRow[]>([]);
  const [bulletinError, setBulletinError] = useState("");
  const [bulletinSaving, setBulletinSaving] = useState(false);
  const [bulletinRpgActionBusy, setBulletinRpgActionBusy] = useState(false);
  const [showBulletinForm, setShowBulletinForm] = useState(false);
  const [selectedBulletinPost, setSelectedBulletinPost] =
    useState<BulletinPostRow | null>(null);
  const [newBulletinTitle, setNewBulletinTitle] = useState("");
  const [newBulletinCategory, setNewBulletinCategory] =
    useState<BoardFilter>("SFW");
  const [newBulletinRpgId, setNewBulletinRpgId] = useState("");
  const [newBulletinPreviewUrl, setNewBulletinPreviewUrl] = useState("");
  const [newBulletinImageCrop, setNewBulletinImageCrop] =
    useState<ImageCrop>(DEFAULT_IMAGE_CROP);
  const [newBulletinContent, setNewBulletinContent] = useState("");
  const [directoryProfiles, setDirectoryProfiles] = useState<DirectoryProfile[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<DirectoryProfile[]>([]);
  const [presenceError, setPresenceError] = useState("");
  const [friendships, setFriendships] = useState<FriendshipRow[]>([]);
  const [inboxMessages, setInboxMessages] = useState<MessageRow[]>([]);
  const [communityGroups, setCommunityGroups] = useState<CommunityGroupRow[]>([]);
  const [communityMessages, setCommunityMessages] = useState<CommunityGroupMessageRow[]>([]);
  const [activeCommunityGroupId, setActiveCommunityGroupId] = useState<string | null>(null);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupColor, setNewGroupColor] = useState("#60a5fa");
  const [newGroupPublic, setNewGroupPublic] = useState(true);
  const [newGroupMemberIds, setNewGroupMemberIds] = useState<string[]>([]);
  const [communityDraft, setCommunityDraft] = useState("");
  const [communitySaving, setCommunitySaving] = useState(false);
  const [communityError, setCommunityError] = useState("");
  const [activeChatProfile, setActiveChatProfile] =
    useState<DirectoryProfile | null>(null);
  const [threadMessages, setThreadMessages] = useState<MessageRow[]>([]);
  const [messageDraft, setMessageDraft] = useState("");
  const [messageSending, setMessageSending] = useState(false);
  const [showNewMessagePicker, setShowNewMessagePicker] = useState(false);
  const [newMessageSearch, setNewMessageSearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [contactBusyIds, setContactBusyIds] = useState<string[]>([]);
  const [showRpgForm, setShowRpgForm] = useState(false);
  const [newRpgTitle, setNewRpgTitle] = useState("");
  const [newRpgFolder, setNewRpgFolder] = useState("Ohne Zuweisung");
  const [newRpgFolderName, setNewRpgFolderName] = useState("");
  const [newRpgCoverUrl, setNewRpgCoverUrl] = useState("");
  const [newRpgCoverCrop, setNewRpgCoverCrop] =
    useState<ImageCrop>(DEFAULT_IMAGE_CROP);
  const [newRpgDescription, setNewRpgDescription] = useState("");
  const [showFrameForm, setShowFrameForm] = useState(false);
  const [frameEditorId, setFrameEditorId] = useState<string | null>(null);
  const [openFrameMenuId, setOpenFrameMenuId] = useState<string | null>(null);
  const [frameActionBusyIds, setFrameActionBusyIds] = useState<string[]>([]);
  const [dashboardNews, setDashboardNews] = useState<DashboardNews[]>([]);
  const [dashboardNewsIndex, setDashboardNewsIndex] = useState(0);
  const [dashboardNewsLoading, setDashboardNewsLoading] = useState(false);
  const [dashboardNewsSaving, setDashboardNewsSaving] = useState(false);
  const [dashboardNewsError, setDashboardNewsError] = useState("");
  const [editingDashboardNewsId, setEditingDashboardNewsId] = useState<string | null>(null);
  const [showCreateNews, setShowCreateNews] = useState(false);
  const [newsTitle, setNewsTitle] = useState("");
  const [newsDate, setNewsDate] = useState("");
  const [newsText, setNewsText] = useState("");
  const [selectedNews, setSelectedNews] = useState<DashboardNews | null>(null);
  const [newFrameName, setNewFrameName] = useState("");
  const [newFrameTemplate, setNewFrameTemplate] = useState(DEFAULT_FRAME_TEMPLATE);
  const [newFramePreviewUrl, setNewFramePreviewUrl] = useState("");
  const [postText, setPostText] = useState("");
  const [postRoleId, setPostRoleId] = useState("");
  const [postFrameId, setPostFrameId] = useState("");
  const [tabs, setTabs] = useState<TabId[]>(["start", "messages", "rpgs", "profile"]);
  const [activeTab, setActiveTab] = useState<TabId | null>("start");
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [leftTab, setLeftTab] = useState<LeftPanelTab>("friends");
  const [rightTab, setRightTab] = useState<RightPanelTab>("vault");
  const [activeFilter, setActiveFilter] = useState<BoardFilter>("SFW");
  const [pinnedPosts, setPinnedPosts] = useState<string[]>([]);
  const [boardSearchOpen, setBoardSearchOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [selectedFrameId, setSelectedFrameId] = useState("");
  const [friendSearch, setFriendSearch] = useState("");
  const [boardSearch, setBoardSearch] = useState("");
  const [rpgSearch, setRpgSearch] = useState("");
  const [vaultSearch, setVaultSearch] = useState("");
  const [frameSearch, setFrameSearch] = useState("");
  const [activeMessageTab, setActiveMessageTab] =
    useState<MessageTab>("Einzelchats");
  const [collapsedFolders, setCollapsedFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState("");
  const [profileEditorTab, setProfileEditorTab] =
    useState<ProfileEditorTab>("DESIGN");
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [profilePreviewHeight, setProfilePreviewHeight] = useState(320);
  const profilePreviewObserver = useRef<ResizeObserver | null>(null);
  const rpgInfoPreviewObserver = useRef<ResizeObserver | null>(null);
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [editorCode, setEditorCode] = useState(DEFAULT_EDITOR_CODE);
  const [editorScrollTop, setEditorScrollTop] = useState(0);
  const [editorSelection, setEditorSelection] = useState({
    start: DEFAULT_EDITOR_CODE.length,
    end: DEFAULT_EDITOR_CODE.length,
  });

  const userId = session?.user.id;
  const userEmail = session?.user.email ?? "";
  const visibleOnlineUsers: DirectoryProfile[] = [
    ...onlineUsers.filter((onlineUser) => onlineUser.id !== userId),
    ...(userId && profile.status !== "Unsichtbar"
      ? [
          {
            id: userId,
            username: profile.username,
            display_name: profile.display_name,
            avatar_url: profile.avatar_url,
            status: profile.status,
          },
        ]
      : []),
  ];

  useEffect(() => {
    if (!supabase || !userId) return;

    const client = supabase;
    let active = true;
    const channel = client.channel("online-users");

    channel.on("presence", { event: "sync" }, () => {
      if (!active) return;

      const users = new Map<string, DirectoryProfile>();
      for (const presenceList of Object.values(
        channel.presenceState<OnlinePresence>(),
      )) {
        for (const presence of presenceList) {
          if (
            !presence.user_id ||
            presence.user_id === userId ||
            !presence.username ||
            presence.status === "Unsichtbar"
          ) {
            continue;
          }
          users.set(presence.user_id, {
            id: presence.user_id,
            username: presence.username,
            display_name: presence.display_name,
            avatar_url: presence.avatar_url,
            status: presence.status,
          });
        }
      }

      setOnlineUsers(
        [...users.values()].sort((first, second) =>
          (first.display_name || first.username).localeCompare(
            second.display_name || second.username,
            "de",
          ),
        ),
      );
      setPresenceError("");
    });

    channel.subscribe((status, error) => {
      if (!active) return;

      if (status === "SUBSCRIBED") {
        if (profile.status === "Unsichtbar") return;

        void channel
          .track({
            user_id: userId,
            username: profile.username,
            display_name: profile.display_name,
            avatar_url: profile.avatar_url,
            status: profile.status,
          })
          .then((result) => {
            if (active && result !== "ok") {
              setPresenceError("Dein Online-Status konnte nicht veröffentlicht werden.");
            }
          })
          .catch((trackError: unknown) => {
            if (active) {
              setPresenceError(
                trackError instanceof Error
                  ? trackError.message
                  : "Dein Online-Status konnte nicht veröffentlicht werden.",
              );
            }
          });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        setOnlineUsers([]);
        setPresenceError(
          error instanceof Error
            ? error.message
            : "Die Online-Liste ist momentan nicht erreichbar.",
        );
      }
    });

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [
    profile.avatar_url,
    profile.display_name,
    profile.status,
    profile.username,
    userId,
  ]);

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !userId) {
      setSettingsPasswordError("Zum Ändern des Passworts ist eine Anmeldung erforderlich.");
      return;
    }
    if (settingsPassword !== settingsPasswordConfirmation) {
      setSettingsPasswordError("Die Passwörter stimmen nicht überein.");
      setSettingsPasswordMessage("");
      return;
    }

    setSettingsPasswordBusy(true);
    setSettingsPasswordError("");
    setSettingsPasswordMessage("");
    try {
      const { error } = await supabase.auth.updateUser({
        password: settingsPassword,
      });
      if (error) throw error;
      setSettingsPassword("");
      setSettingsPasswordConfirmation("");
      setSettingsPasswordMessage("Dein Passwort wurde geändert.");
    } catch (error: unknown) {
      setSettingsPasswordError(
        error instanceof Error
          ? error.message
          : "Das Passwort konnte nicht geändert werden.",
      );
    } finally {
      setSettingsPasswordBusy(false);
    }
  };

  const searchAdminProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const username = adminSearch.trim().replace(/^@/, "");
    if (!username) {
      setAdminProfile(null);
      setAdminManagementError("Bitte gib einen Benutzernamen ein.");
      setAdminManagementMessage("");
      return;
    }
    if (!supabase || !userId || !isAdmin) {
      setAdminManagementError("Für die Admin-Verwaltung ist ein Admin-Konto erforderlich.");
      return;
    }

    setAdminManagementBusy(true);
    setAdminManagementError("");
    setAdminManagementMessage("");
    setAdminProfile(null);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name, is_admin")
        .eq("username", username)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        setAdminManagementError(`Kein Konto mit dem Benutzernamen @${username} gefunden.`);
        return;
      }
      setAdminProfile(data);
    } catch (error: unknown) {
      setAdminManagementError(
        error instanceof Error
          ? error.message
          : "Das Profil konnte nicht gesucht werden.",
      );
    } finally {
      setAdminManagementBusy(false);
    }
  };

  const toggleProfileAdmin = async () => {
    if (!supabase || !userId || !isAdmin || !adminProfile) {
      setAdminManagementError("Für die Admin-Verwaltung ist ein Admin-Konto erforderlich.");
      return;
    }

    const nextIsAdmin = !adminProfile.is_admin;
    setAdminManagementBusy(true);
    setAdminManagementError("");
    setAdminManagementMessage("");
    try {
      const { error } = await supabase.rpc("set_profile_admin", {
        p_username: adminProfile.username,
        p_is_admin: nextIsAdmin,
      });
      if (error) throw error;
      setAdminProfile({ ...adminProfile, is_admin: nextIsAdmin });
      setAdminManagementMessage(
        nextIsAdmin
          ? `@${adminProfile.username} hat jetzt Admin-Rechte.`
          : `Die Admin-Rechte von @${adminProfile.username} wurden entfernt.`,
      );
    } catch (error: unknown) {
      setAdminManagementError(
        error instanceof Error
          ? error.message
          : "Die Admin-Rechte konnten nicht geändert werden.",
      );
    } finally {
      setAdminManagementBusy(false);
    }
  };
  const activeRpgId =
    activeTab && isRpgTab(activeTab) ? activeTab.slice("rpg:".length) : null;
  const activeRpgSubtab = activeRpgId
    ? rpgSubtabsById[activeRpgId] ?? "Posts"
    : "Posts";
  const setActiveRpgSubtab = (subtab: RpgSubtab) => {
    if (!activeRpgId) return;
    setRpgSubtabsById((current) => ({ ...current, [activeRpgId]: subtab }));
  };
  const rpgInfoEditing = activeRpgId !== null && rpgInfoEditingId === activeRpgId;
  const setRpgInfoEditing = (editing: boolean) => {
    if (!editing) {
      setRpgInfoEditingId(null);
    } else if (activeRpgId) {
      setRpgInfoEditingId(activeRpgId);
    }
  };
  const rpgInfoDraft = activeRpgId ? rpgInfoDrafts[activeRpgId] ?? "" : "";
  const setRpgInfoDraft = (draft: string) => {
    if (!activeRpgId) return;
    setRpgInfoDrafts((current) => ({ ...current, [activeRpgId]: draft }));
  };

  useEffect(() => {
    const openFaqFromHash = () => {
      const faqId = window.location.hash.startsWith("#faq-")
        ? window.location.hash.slice("#faq-".length)
        : "";
      if (!faqItems.some((faq) => faq.id === faqId)) return;
      setTabs((currentTabs) =>
        currentTabs.includes("guide") ? currentTabs : [...currentTabs, "guide"],
      );
      setActiveTab("guide");
      setExpandedFaqId(faqId);
    };
    const frameId = window.requestAnimationFrame(openFaqFromHash);
    window.addEventListener("hashchange", openFaqFromHash);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("hashchange", openFaqFromHash);
    };
  }, []);

  useEffect(() => {
    if (activeTab !== "profile" || isProfileEditing) {
      profilePreviewObserver.current?.disconnect();
      profilePreviewObserver.current = null;
    }
    return () => {
      profilePreviewObserver.current?.disconnect();
      profilePreviewObserver.current = null;
    };
  }, [activeTab, isProfileEditing]);

  useEffect(() => {
    if (activeRpgSubtab !== "Info" || rpgInfoEditing) {
      rpgInfoPreviewObserver.current?.disconnect();
      rpgInfoPreviewObserver.current = null;
    }
    return () => {
      rpgInfoPreviewObserver.current?.disconnect();
      rpgInfoPreviewObserver.current = null;
    };
  }, [activeRpgId, activeRpgSubtab, rpgInfoEditing]);

  const updateProfilePreviewHeight = (
    event: SyntheticEvent<HTMLIFrameElement>,
  ) => {
    profilePreviewObserver.current?.disconnect();
    profilePreviewObserver.current = null;

    const document = event.currentTarget.contentDocument;
    if (!document) return;

    const measure = () => {
      setProfilePreviewHeight(
        Math.max(
          320,
          document.documentElement.scrollHeight,
          document.body?.scrollHeight ?? 0,
        ),
      );
    };
    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(document.documentElement);
    if (document.body) observer.observe(document.body);
    profilePreviewObserver.current = observer;
  };

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setAuthError(error.message);
        } else {
          setSession(data.session);
        }
        setAuthLoading(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setAuthError(
          error instanceof Error ? error.message : "Anmeldung konnte nicht geprüft werden.",
        );
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
      setAuthError("");
      setAuthMessage("");
      setIsAdmin(false);
      setAdminProfile(null);
      setAdminSearch("");
      setAdminManagementError("");
      setAdminManagementMessage("");
      if (!nextSession) {
        setOnlineUsers([]);
        setPresenceError("");
        setSettingsPassword("");
        setSettingsPasswordConfirmation("");
        setSettingsPasswordError("");
        setSettingsPasswordMessage("");
        setProfile(createDefaultProfile(""));
        setEditorCode(DEFAULT_EDITOR_CODE);
        setEditorSelection({
          start: DEFAULT_EDITOR_CODE.length,
          end: DEFAULT_EDITOR_CODE.length,
        });
        setIsProfileEditing(false);
        setRpgs([]);
        setStories([]);
        setStoryChapters([]);
        setStoryKudos([]);
        setStoryComments([]);
        setStoriesError("");
        setStoryCommentError("");
        setSelectedStoryId(null);
        setSelectedStoryChapterId(null);
        setShowStoryEditor(false);
        setShowChapterEditor(false);
        setEditingStoryId(null);
        setEditingStoryChapterId(null);
        setStoryCommentDraft("");
        setCharacters([]);
        setFrames([]);
        setRpgPosts([]);
        setRpgPostsError("");
        setBulletinPosts([]);
        setBulletinError("");
        setSelectedBulletinPost(null);
        setDashboardNews([]);
        setDashboardNewsError("");
        setDashboardNewsLoading(false);
        setSelectedNews(null);
        setShowCreateNews(false);
        setEditingDashboardNewsId(null);
        setShowBulletinForm(false);
        setTabs(["start", "messages", "rpgs", "profile"]);
        setActiveTab("start");
        setDirectoryProfiles([]);
        setFriendships([]);
        setInboxMessages([]);
        setActiveChatProfile(null);
        setThreadMessages([]);
        setCharacterSheetTarget(null);
        setCharacterSheetDraft(null);
        setCharacterSheetEditing(false);
        setShowFrameForm(false);
        setFrameEditorId(null);
        setOpenFrameMenuId(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !userId) return;

    const client = supabase;
    let active = true;
    const loadDashboardNews = async () => {
      setDashboardNewsLoading(true);
      setDashboardNewsError("");
      try {
        const loaded: DashboardNews[] = [];
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await client
            .from("dashboard_news")
            .select("*")
            .order("created_at", { ascending: false })
            .range(offset, offset + 499);
          if (error) throw error;
          loaded.push(...data);
          if (data.length < 500) break;
        }
        if (!active) return;
        setDashboardNews(loaded);
        setDashboardNewsIndex(0);
      } catch (error: unknown) {
        if (!active) return;
        setDashboardNewsError(
          error instanceof Error
            ? error.message
            : "Ankündigungen konnten nicht geladen werden.",
        );
      } finally {
        if (active) setDashboardNewsLoading(false);
      }
    };

    void loadDashboardNews();
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!supabase || !userId) return;

    const client = supabase;
    let active = true;
    const loadUserData = async () => {
      setDataLoading(true);
      setDataError("");
      const loadDirectoryProfiles = async () => {
        const profiles: DirectoryProfile[] = [];
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await client
            .from("profiles")
            .select("id, username, display_name, avatar_url, status")
            .neq("id", userId)
            .order("username", { ascending: true })
            .range(offset, offset + 499);
          if (error) throw error;
          profiles.push(...data);
          if (data.length < 500) return profiles;
        }
      };
      const [
        profileResult,
        rpgResult,
        rpgMembershipResult,
        characterResult,
        frameResult,
        friendshipResult,
        bulletinResult,
        profileDirectory,
      ] = await Promise.all([
        client
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .maybeSingle(),
        client
          .from("rpgs")
          .select("*")
          .order("created_at", { ascending: false }),
        client
          .from("rpg_members")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
        client
          .from("characters")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
        client
          .from("frames")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
        client
          .from("friendships")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false }),
        client
          .from("bulletin_posts")
          .select("*")
          .order("created_at", { ascending: false }),
        loadDirectoryProfiles(),
      ]);
      if (!active) return;

      const errors = [
        profileResult.error,
        rpgResult.error,
        rpgMembershipResult.error,
        characterResult.error,
        frameResult.error,
        friendshipResult.error,
      ].filter((error) => error !== null);
      if (errors.length > 0) {
        setDataError(errors.map((error) => error.message).join(" · "));
      }

      const loadedProfile = profileResult.data;
      setIsAdmin(loadedProfile?.is_admin ?? false);
      setProfile(
        loadedProfile
          ? {
              username: loadedProfile.username,
              display_name: loadedProfile.display_name,
              avatar_url: loadedProfile.avatar_url,
              banner_url: loadedProfile.banner_url,
              image_crops: loadedProfile.image_crops ?? {},
              status: loadedProfile.status,
              pronouns: loadedProfile.pronouns ?? "",
              birthday: loadedProfile.birthday,
              discord_tag: loadedProfile.discord_tag ?? "",
              bio: loadedProfile.bio,
              custom_html_css: loadedProfile.custom_html_css,
            }
          : createDefaultProfile(userEmail),
      );
      const loadedEditorCode =
        loadedProfile?.custom_html_css || DEFAULT_EDITOR_CODE;
      setEditorCode(loadedEditorCode);
      setEditorSelection({
        start: loadedEditorCode.length,
        end: loadedEditorCode.length,
      });
      setRpgs(rpgResult.data ?? []);
      setRpgMemberships(rpgMembershipResult.data ?? []);
      setCharacters(characterResult.data ?? []);
      setFrames(frameResult.data ?? []);
      setDirectoryProfiles(profileDirectory);
      setFriendships(friendshipResult.data ?? []);
      setBulletinPosts(bulletinResult.data ?? []);
      setBulletinError(bulletinResult.error?.message ?? "");
      if (rpgResult.data?.[0]) {
        setSelectedFolder(rpgResult.data[0].folder_name);
      }
      if (frameResult.data?.[0]) {
        setSelectedFrameId((current) => current || frameResult.data[0].id);
        setPostFrameId((current) => current || frameResult.data[0].id);
      }
      setDataLoading(false);
    };

    void loadUserData().catch((error: unknown) => {
      if (!active) return;
      setDataError(
        error instanceof Error
          ? error.message
          : "Deine Lorelia-Daten konnten nicht geladen werden.",
      );
      setDataLoading(false);
    });

    return () => {
      active = false;
    };
  }, [userEmail, userId]);

  useEffect(() => {
    if (!supabase || !userId) return;

    const client = supabase;
    let active = true;
    const loadStories = async () => {
      setStoriesLoading(true);
      setStoriesError("");
      try {
        const loadedStories: StoryRow[] = [];
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await client
            .from("stories")
            .select("*")
            .order("updated_at", { ascending: false })
            .range(offset, offset + 499);
          if (error) throw error;
          loadedStories.push(...data);
          if (data.length < 500) break;
        }

        const loadedChapters: StoryChapterRow[] = [];
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await client
            .from("story_chapters")
            .select("*")
            .order("position", { ascending: true })
            .range(offset, offset + 499);
          if (error) throw error;
          loadedChapters.push(...data);
          if (data.length < 500) break;
        }

        const loadedKudos: StoryKudosRow[] = [];
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await client
            .from("story_kudos")
            .select("*")
            .range(offset, offset + 499);
          if (error) throw error;
          loadedKudos.push(...data);
          if (data.length < 500) break;
        }
        if (!active) return;
        setStories(loadedStories);
        setStoryChapters(loadedChapters);
        setStoryKudos(loadedKudos);
      } catch (error: unknown) {
        if (!active) return;
        setStoriesError(
          error instanceof Error
            ? error.message
            : "Geschichten konnten nicht geladen werden.",
        );
      } finally {
        if (active) setStoriesLoading(false);
      }
    };
    void loadStories();

    return () => {
      active = false;
    };
  }, [storiesRefresh, userId]);

  useEffect(() => {
    if (!supabase || !userId || !selectedStoryChapterId) return;

    const client = supabase;
    let active = true;
    const loadStoryComments = async () => {
      try {
        const { data, error } = await client
          .from("story_comments")
          .select("*")
          .eq("chapter_id", selectedStoryChapterId)
          .order("created_at", { ascending: true });
        if (!active) return;
        if (error) throw error;
        setStoryComments(data);
        setStoryCommentError("");
      } catch (error: unknown) {
        if (!active) return;
        setStoryCommentError(
          error instanceof Error
            ? error.message
            : "Kommentare konnten nicht geladen werden.",
        );
      }
    };
    void loadStoryComments();

    return () => {
      active = false;
    };
  }, [selectedStoryChapterId, userId]);

  useEffect(() => {
    if (!supabase || !userId || !leftOpen || leftTab !== "board") return;

    const client = supabase;
    let active = true;
    let refreshing = false;
    const refreshBulletin = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        const { data, error } = await client
          .from("bulletin_posts")
          .select("*")
          .order("created_at", { ascending: false });
        if (!active) return;
        if (error) {
          setBulletinError(error.message);
        } else {
          setBulletinPosts(data);
          setBulletinError("");
        }
      } catch (error: unknown) {
        if (!active) return;
        setBulletinError(
          error instanceof Error
            ? error.message
            : "Das Schwarze Brett konnte nicht geladen werden.",
        );
      } finally {
        refreshing = false;
      }
    };

    void refreshBulletin();
    const intervalId = window.setInterval(() => void refreshBulletin(), 15000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [leftOpen, leftTab, userId]);

  useEffect(() => {
    if (!supabase || !userId || !activeRpgId) return;

    const client = supabase;
    let active = true;
    let refreshing = false;
    let initialLoad = true;
    const loadPosts = async () => {
      if (refreshing) return;
      refreshing = true;
      if (initialLoad) setRpgPostsLoading(true);
      try {
        const { data, error } = await client
          .from("rpg_posts")
          .select("*")
          .eq("rpg_id", activeRpgId)
          .order("created_at", { ascending: true });
        if (!active) return;
        if (error) {
          setRpgPostsError(error.message);
          return;
        }
        setRpgPosts((current) => [
          ...current.filter((post) => post.rpg_id !== activeRpgId),
          ...data,
        ]);
        setRpgPostsError("");
      } catch (error: unknown) {
        if (!active) return;
        setRpgPostsError(
          error instanceof Error
            ? error.message
            : "RPG-Beiträge konnten nicht geladen werden.",
        );
      } finally {
        if (active) {
          setRpgPostsLoading(false);
          initialLoad = false;
        }
        refreshing = false;
      }
    };

    void loadPosts();
    const intervalId = window.setInterval(() => void loadPosts(), 5000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [activeRpgId, userId]);

  useEffect(() => {
    if (!supabase || !userId || !activeRpgId) return;

    const client = supabase;
    let active = true;
    const loadRpgSections = async () => {
      const [rolesResult, chaptersResult, membersResult, requestsResult, applicationsResult] =
        await Promise.all([
        client
          .from("rpg_roles")
          .select("*")
          .eq("rpg_id", activeRpgId)
          .order("created_at", { ascending: true }),
        client
          .from("rpg_chapters")
          .select("*")
          .eq("rpg_id", activeRpgId)
          .order("position", { ascending: true }),
        client
          .from("rpg_members")
          .select("*")
          .eq("rpg_id", activeRpgId)
          .order("created_at", { ascending: true }),
        client
          .from("rpg_requests")
          .select("*")
          .eq("rpg_id", activeRpgId)
          .order("created_at", { ascending: true }),
        client
          .from("rpg_applications")
          .select("*")
          .eq("rpg_id", activeRpgId)
          .order("created_at", { ascending: false }),
      ]);
      if (!active) return;
      const errors = [
        rolesResult.error,
        chaptersResult.error,
        membersResult.error,
        requestsResult.error,
        applicationsResult.error,
      ].filter(
        (error) => error !== null,
      );
      if (errors.length > 0) {
        setActiveRpgError(errors.map((error) => error.message).join(" · "));
      } else {
        setActiveRpgError("");
      }
      setRpgRoles(rolesResult.data ?? []);
      setRpgChapters(chaptersResult.data ?? []);
      setActiveRpgMembers(membersResult.data ?? []);
      if (!membersResult.error) {
        const currentMembership = (membersResult.data ?? []).find(
          (member) => member.user_id === userId,
        );
        setRpgMemberships((current) => {
          const existingMembership = current.find(
            (member) => member.rpg_id === activeRpgId,
          );
          if (
            existingMembership?.created_at === currentMembership?.created_at &&
            Boolean(existingMembership) === Boolean(currentMembership)
          ) {
            return current;
          }
          return [
            ...current.filter((member) => member.rpg_id !== activeRpgId),
            ...(currentMembership ? [currentMembership] : []),
          ];
        });
      }
      setRpgRequests(requestsResult.data ?? []);
      setRpgApplications(applicationsResult.data ?? []);
    };

    void loadRpgSections().catch((error: unknown) => {
      if (!active) return;
      setActiveRpgError(
        error instanceof Error
          ? error.message
          : "RPG-Rollen und Kapitel konnten nicht geladen werden.",
      );
    });
    const intervalId = window.setInterval(() => {
      void loadRpgSections().catch((error: unknown) => {
        if (!active) return;
        setActiveRpgError(
          error instanceof Error
            ? error.message
            : "RPG-Bereiche konnten nicht aktualisiert werden.",
        );
      });
    }, 15000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [activeRpgId, rpgMemberships, userId]);

  useEffect(() => {
    if (!supabase || !userId) return;
    const ownedRpgIds = rpgs
      .filter((rpg) => rpg.user_id === userId)
      .map((rpg) => rpg.id);
    if (ownedRpgIds.length === 0) {
      return;
    }

    const client = supabase;
    let active = true;
    let refreshing = false;
    const loadNotifications = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        const { data, error } = await client
          .from("rpg_applications")
          .select("*")
          .in("rpg_id", ownedRpgIds)
          .eq("status", "pending")
          .order("created_at", { ascending: false });
        if (!active) return;
        if (error) {
          setRpgNotificationError(error.message);
        } else {
          setRpgApplicationNotifications(data);
          setRpgNotificationError("");
        }
      } catch (error: unknown) {
        if (active) {
          setRpgNotificationError(
            error instanceof Error
              ? error.message
              : "RPG-Bewerbungen konnten nicht geladen werden.",
          );
        }
      } finally {
        refreshing = false;
      }
    };

    void loadNotifications();
    const intervalId = window.setInterval(() => void loadNotifications(), 15000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [rpgs, userId]);

  useEffect(() => {
    if (
      !supabase ||
      !userId ||
      !activeRpgId ||
      activeRpgSubtab !== "Chat"
    ) {
      return;
    }

    const client = supabase;
    let active = true;
    let refreshing = false;
    const refreshOocMessages = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        const { data, error } = await client
          .from("rpg_ooc_messages")
          .select("*")
          .eq("rpg_id", activeRpgId)
          .order("created_at", { ascending: true })
          .limit(500);
        if (!active) return;
        if (error) {
          setActiveRpgError(error.message);
        } else {
          setRpgOocMessages(data);
          setActiveRpgError("");
        }
      } catch (error: unknown) {
        if (!active) return;
        setActiveRpgError(
          error instanceof Error
            ? error.message
            : "Der RPG-Chat konnte nicht geladen werden.",
        );
      } finally {
        refreshing = false;
      }
    };

    void refreshOocMessages();
    const intervalId = window.setInterval(() => void refreshOocMessages(), 5000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [activeRpgId, activeRpgSubtab, userId]);

  useEffect(() => {
    if (!supabase || !userId) return;

    const client = supabase;
    let active = true;
    const loadCommunityGroups = async () => {
      try {
        const [groupsResult, messagesResult] = await Promise.all([
          client.from("community_groups").select("*").order("is_system", { ascending: false }).order("created_at", { ascending: true }),
          client.from("community_group_messages").select("*").order("created_at", { ascending: false }).limit(500),
        ]);
        if (!active) return;
        if (groupsResult.error) {
          setCommunityError(groupsResult.error.message);
          setCommunityGroups([]);
        } else {
          const loaded = groupsResult.data ?? [];
          setCommunityGroups(loaded);
        }
        if (!messagesResult.error) {
          setCommunityMessages(messagesResult.data ?? []);
        } else if (!groupsResult.error) {
          const missingSchema = /Could not find the table|relation .* does not exist/i.test(messagesResult.error.message);
          setCommunityError(missingSchema ? "" : messagesResult.error.message);
        }
      } catch (error: unknown) {
        if (!active) return;
        setCommunityGroups([]);
        setCommunityError(error instanceof Error ? error.message : "Unbekannter Supabase-Fehler beim Laden der Community-Gruppen.");
      }
    };

    void loadCommunityGroups();
    const intervalId = window.setInterval(() => void loadCommunityGroups(), 15000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [userId]);

  useEffect(() => {
    if (!supabase || !userId) return;

    const client = supabase;
    let active = true;
    let refreshing = false;
    const refreshInbox = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        const { data, error } = await client
          .from("messages")
          .select("*")
          .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
          .order("created_at", { ascending: false })
          .limit(1000);
        if (!active) return;
        if (error) {
          setInboxError(error.message);
          return;
        }
        setInboxMessages(data);
        setInboxError("");
      } catch (error: unknown) {
        if (!active) return;
        setInboxError(
          error instanceof Error
            ? error.message
            : "Nachrichten konnten nicht geladen werden.",
        );
      } finally {
        refreshing = false;
      }
    };

    void refreshInbox();
    const intervalId = window.setInterval(() => void refreshInbox(), 5000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [userId]);

  useEffect(() => {
    if (!supabase || !userId || !activeChatProfile) return;

    const client = supabase;
    const peerId = activeChatProfile.id;
    let active = true;
    let refreshing = false;
    const refreshThread = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        const { data, error } = await client
          .from("messages")
          .select("*")
          .or(
            `and(sender_id.eq.${userId},receiver_id.eq.${peerId}),and(sender_id.eq.${peerId},receiver_id.eq.${userId})`,
          )
          .order("created_at", { ascending: true });
        if (!active) return;
        if (error) {
          setThreadError(error.message);
          return;
        }

        const unreadIds = data
          .filter((message) => message.receiver_id === userId && !message.read_at)
          .map((message) => message.id);
        let messagesToDisplay = data;
        if (unreadIds.length > 0) {
          const readAt = new Date().toISOString();
          const { error: updateError } = await client
            .from("messages")
            .update({ read_at: readAt })
            .in("id", unreadIds)
            .eq("receiver_id", userId);
          if (!active) return;
          if (updateError) {
            setThreadError(updateError.message);
          } else {
            setInboxMessages((current) =>
              current.map((message) =>
                unreadIds.includes(message.id)
                  ? { ...message, read_at: readAt }
                  : message,
              ),
            );
            messagesToDisplay = data.map((message) =>
              unreadIds.includes(message.id)
                  ? { ...message, read_at: readAt }
                  : message,
            );
            setThreadError("");
          }
        }
        setThreadMessages(messagesToDisplay);
        if (unreadIds.length === 0) setThreadError("");
      } catch (error: unknown) {
        if (!active) return;
        setThreadError(
          error instanceof Error
            ? error.message
            : "Der Chat konnte nicht geladen werden.",
        );
      } finally {
        refreshing = false;
      }
    };

    void refreshThread();
    const intervalId = window.setInterval(() => void refreshThread(), 4000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [activeChatProfile, userId]);

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) {
      setAuthError("Bitte trage zuerst deine Supabase-Projekt-URL ein.");
      return;
    }

    setAuthBusy(true);
    setAuthError("");
    setAuthMessage("");
    try {
      if (authMode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (error) {
          setAuthError(error.message);
        } else if (data.session) {
          setSession(data.session);
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
          options: {
            data: {
              username: authUsername.trim(),
              display_name: authUsername.trim(),
            },
          },
        });
        if (error) {
          setAuthError(error.message);
        } else if (data.session) {
          setSession(data.session);
        } else {
          setAuthMessage(
            "Registrierung erfolgreich. Bitte bestätige deine E-Mail-Adresse, bevor du dich anmeldest.",
          );
        }
      }
    } catch (error: unknown) {
      setAuthError(
        error instanceof Error ? error.message : "Die Authentifizierung ist fehlgeschlagen.",
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const saveProfile = async () => {
    if (!supabase || !userId) {
      setDataError("Zum Speichern ist eine aktive Supabase-Verbindung erforderlich.");
      return;
    }

    setProfileSaving(true);
    setDataError("");
    setActionMessage("");
    const username =
      (profile.username ?? "").trim() ||
      `user-${userId.replaceAll("-", "").slice(0, 12)}`;
    const payload = {
      id: userId,
      username,
      display_name: (profile.display_name ?? "").trim() || username,
      avatar_url: profile.avatar_url,
      banner_url: profile.banner_url,
      image_crops: profile.image_crops,
      status: profile.status,
      bio: profile.bio,
      custom_html_css: editorCode,
      pronouns: (profile.pronouns ?? "").trim() || null,
      birthday: profile.birthday || null,
      discord_tag: (profile.discord_tag ?? "").trim() || null,
    };

    try {
      const { data, error } = await supabase
        .from("profiles")
        .upsert(payload, { onConflict: "id" })
        .select()
        .single();
      if (error) {
        setDataError(error.message);
      } else {
        setProfile({
          username: data.username,
          display_name: data.display_name,
          avatar_url: data.avatar_url,
          banner_url: data.banner_url,
          image_crops: data.image_crops,
          status: data.status,
          pronouns: data.pronouns ?? "",
          birthday: data.birthday,
          discord_tag: data.discord_tag ?? "",
          bio: data.bio,
          custom_html_css: data.custom_html_css,
        });
        setActionMessage("Profil wurde in Supabase gespeichert.");
        setIsProfileEditing(false);
      }
    } catch (error: unknown) {
      setDataError(
        error instanceof Error ? error.message : "Das Profil konnte nicht gespeichert werden.",
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const saveProfileStatus = async (status: ProfileRow["status"]) => {
    if (!supabase || !userId) {
      setDataError("Zum Speichern ist eine aktive Supabase-Verbindung erforderlich.");
      return;
    }

    setStatusSaving(true);
    setDataError("");
    setActionMessage("");
    const username =
      profile.username.trim() ||
      `user-${userId.replaceAll("-", "").slice(0, 12)}`;
    const displayName = profile.display_name.trim() || username;

    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({ status })
        .eq("id", userId)
        .select("id")
        .maybeSingle();
      if (error) throw error;

      if (!data) {
        const { error: insertError } = await supabase.from("profiles").insert({
          id: userId,
          username,
          display_name: displayName,
          status,
        });
        if (insertError) throw insertError;
      }

      setProfile((current) => ({ ...current, status }));
      setActionMessage("Online-Status wurde in Supabase gespeichert.");
    } catch (error: unknown) {
      setDataError(
        error instanceof Error
          ? error.message
          : "Der Online-Status konnte nicht gespeichert werden.",
      );
    } finally {
      setStatusSaving(false);
    }
  };

  const saveRpg = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !userId) {
      setDataError("Zum Speichern ist eine aktive Supabase-Verbindung erforderlich.");
      return;
    }

    const folderName =
      newRpgFolder === "__new_folder__"
        ? newRpgFolderName.trim()
        : newRpgFolder.trim();
    if (!folderName) {
      setDataError("Bitte wähle einen Ordner oder gib einen neuen Namen ein.");
      return;
    }

    setRpgSaving(true);
    setDataError("");
    setActionMessage("");
    try {
      const { data, error } = await supabase
        .from("rpgs")
        .insert({
          user_id: userId,
          title: newRpgTitle.trim(),
          folder_name: folderName,
          cover_url: newRpgCoverUrl.trim() || null,
          image_crops: writeImageCrop({}, "cover", newRpgCoverCrop),
          description: newRpgDescription.trim(),
        })
        .select()
        .single();
      if (error) {
        setDataError(error.message);
      } else {
        setRpgs((current) => [data, ...current]);
        setSelectedFolder(data.folder_name);
        setNewRpgTitle("");
        setNewRpgFolder("Ohne Zuweisung");
        setNewRpgFolderName("");
        setNewRpgCoverUrl("");
        setNewRpgCoverCrop(DEFAULT_IMAGE_CROP);
        setNewRpgDescription("");
        setShowRpgForm(false);
        setActionMessage("RPG wurde in Supabase gespeichert.");
      }
    } catch (error: unknown) {
      setDataError(
        error instanceof Error ? error.message : "Das RPG konnte nicht gespeichert werden.",
      );
    } finally {
      setRpgSaving(false);
    }
  };

  const openCharacterSheet = (
    target: CharacterSheetTarget,
    source?: CharacterRow | RpgRoleRow,
  ) => {
    setCharacterSheetTarget(target);
    setCharacterSheetPlayerId(
      target.kind === "rpg" &&
        source &&
        "rpg_id" in source &&
        !source.is_open
        ? source.user_id
        : null,
    );
    setCharacterSheetReturnTab(activeTab);
    const draft = characterSheetDraftFromRow(source);
    if (!source && target.kind === "rpg") draft.is_open = true;
    setCharacterSheetDraft(draft);
    setCharacterSheetCodeMode(!source?.html_bio);
    setCharacterSheetEditing(!target.id);
    setCharacterSheetError("");
    setRightOpen(false);
  };

  const backFromCharacterSheet = () => {
    const target = characterSheetTarget;
    setCharacterSheetTarget(null);
    setCharacterSheetPlayerId(null);
    setCharacterSheetDraft(null);
    setCharacterSheetEditing(false);
    setCharacterSheetError("");
    if (target?.kind === "vault") {
      if (characterSheetReturnTab) setActiveTab(characterSheetReturnTab);
      setRightTab("vault");
      setRightOpen(true);
      setLeftOpen(false);
    }
  };

  const cancelCharacterSheetEdit = () => {
    if (!characterSheetTarget?.id) {
      backFromCharacterSheet();
      return;
    }
    const source =
      characterSheetTarget.kind === "vault"
        ? characters.find((character) => character.id === characterSheetTarget.id)
        : rpgRoles.find((role) => role.id === characterSheetTarget.id);
    if (!source) {
      backFromCharacterSheet();
      return;
    }
    setCharacterSheetDraft(characterSheetDraftFromRow(source));
    setCharacterSheetPlayerId(
      characterSheetTarget.kind === "rpg" &&
        "rpg_id" in source &&
        !source.is_open
        ? source.user_id
        : null,
    );
    setCharacterSheetEditing(false);
    setCharacterSheetError("");
  };

  const saveCharacterSheet = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !userId || !characterSheetTarget || !characterSheetDraft) {
      setCharacterSheetError("Zum Speichern ist eine aktive Anmeldung erforderlich.");
      return;
    }
    const name = (characterSheetDraft.name ?? "").trim();
    if (!name) {
      setCharacterSheetError("Der Rollenname darf nicht leer sein.");
      return;
    }

    const payload = {
      name,
      title: (characterSheetDraft.title ?? "").trim(),
      main_image_url: (characterSheetDraft.main_image_url ?? "").trim() || null,
      avatar_url: (characterSheetDraft.avatar_url ?? "").trim() || null,
      age: (characterSheetDraft.age ?? "").trim(),
      gender: (characterSheetDraft.gender ?? "").trim(),
      accent_color: characterSheetDraft.accent_color || "#60a5fa",
      writing_style: characterSheetDraft.writing_style === "star" ? "star" : "ff",
      is_open: characterSheetDraft.is_open,
      bio: (characterSheetDraft.bio ?? "").trim(),
      html_bio: characterSheetDraft.html_bio ?? "",
      image_crops: characterSheetDraft.image_crops,
    };

    setCharacterSheetSaving(true);
    setCharacterSheetError("");
    setActionMessage("");
    try {
      if (characterSheetTarget.kind === "vault") {
        const result = characterSheetTarget.id
          ? await supabase
              .from("characters")
              .update(payload)
              .eq("id", characterSheetTarget.id)
              .eq("user_id", userId)
              .select()
              .single()
          : await supabase
              .from("characters")
              .insert({ ...payload, user_id: userId })
              .select()
              .single();
        if (result.error) {
          setCharacterSheetError(result.error.message);
          return;
        }
        setCharacters((current) => [
          result.data,
          ...current.filter((character) => character.id !== result.data.id),
        ]);
        setCharacterSheetTarget({
          kind: "vault",
          id: result.data.id,
        });
        setCharacterSheetDraft(characterSheetDraftFromRow(result.data));
        setActionMessage("Steckbrief wurde im Vault gespeichert.");
      } else {
        const rpgOwnerId = rpgs.find(
          (rpg) => rpg.id === characterSheetTarget.rpgId,
        )?.user_id;
        const canAssignRpgPlayers = rpgOwnerId === userId;
        const existingRpgRole = characterSheetTarget.id
          ? rpgRoles.find((role) => role.id === characterSheetTarget.id)
          : undefined;
        const assignedPlayerId = canAssignRpgPlayers
          ? characterSheetPlayerId
          : existingRpgRole?.user_id ?? userId;
        const rolePayload = {
          ...payload,
          rpg_id: characterSheetTarget.rpgId,
          user_id: assignedPlayerId ?? userId,
          character_id:
            canAssignRpgPlayers &&
            existingRpgRole?.user_id !== assignedPlayerId
              ? null
              : existingRpgRole?.character_id ?? null,
          is_open: canAssignRpgPlayers
            ? assignedPlayerId === null
            : payload.is_open,
        };
        const result = characterSheetTarget.id
          ? await supabase
              .from("rpg_roles")
              .update(rolePayload)
              .eq("id", characterSheetTarget.id)
              .eq("rpg_id", characterSheetTarget.rpgId)
              .select()
              .single()
          : await supabase
              .from("rpg_roles")
              .insert(rolePayload)
              .select()
              .single();
        if (result.error) {
          setCharacterSheetError(result.error.message);
          return;
        }
        setRpgRoles((current) => [
          ...current.filter((role) => role.id !== result.data.id),
          result.data,
        ]);
        setCharacterSheetTarget({
          kind: "rpg",
          id: result.data.id,
          rpgId: result.data.rpg_id,
        });
        setCharacterSheetDraft(characterSheetDraftFromRow(result.data));
        setActionMessage("RPG-Steckbrief wurde gespeichert.");
      }
      setCharacterSheetEditing(false);
    } catch (error: unknown) {
      setCharacterSheetError(
        error instanceof Error ? error.message : "Der Steckbrief konnte nicht gespeichert werden.",
      );
    } finally {
      setCharacterSheetSaving(false);
    }
  };

  const openNewFrameEditor = () => {
    setFrameEditorId(null);
    setOpenFrameMenuId(null);
    setNewFrameName("");
    setNewFramePreviewUrl("");
    setNewFrameTemplate(DEFAULT_FRAME_TEMPLATE);
    setDataError("");
    setShowFrameForm(true);
  };

  const openEditFrameEditor = (frame: FrameRow) => {
    setFrameEditorId(frame.id);
    setNewFrameName(frame.name);
    setNewFramePreviewUrl(frame.preview_url ?? "");
    setNewFrameTemplate(frame.html_template);
    setOpenFrameMenuId(null);
    setDataError("");
    setShowFrameForm(true);
  };

  const closeFrameEditor = () => {
    setShowFrameForm(false);
    setFrameEditorId(null);
    setDataError("");
  };

  const saveFrame = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !userId) {
      setDataError("Zum Speichern ist eine aktive Anmeldung erforderlich.");
      return;
    }
    const frameName = (newFrameName ?? "").trim();
    const frameTemplate = newFrameTemplate ?? "";
    if (!frameName) {
      setDataError("Der Frame-Name darf nicht leer sein.");
      return;
    }
    setFrameSaving(true);
    setDataError("");
    setActionMessage("");
    try {
      const payload = {
        name: frameName,
        html_template: frameTemplate,
        preview_url: (newFramePreviewUrl ?? "").trim() || null,
      };
      const result = frameEditorId
        ? await supabase
            .from("frames")
            .update(payload)
            .eq("id", frameEditorId)
            .eq("user_id", userId)
            .select()
            .single()
        : await supabase
            .from("frames")
            .insert({ ...payload, user_id: userId })
            .select()
            .single();
      if (result.error) {
        setDataError(result.error.message);
        return;
      }
      setFrames((current) => [
        result.data,
        ...current.filter((frame) => frame.id !== result.data.id),
      ]);
      setSelectedFrameId(result.data.id);
      setPostFrameId((current) => current || result.data.id);
      setFrameEditorId(null);
      setShowFrameForm(false);
      setActionMessage(
        frameEditorId ? "Frame wurde aktualisiert." : "Frame wurde in Supabase gespeichert.",
      );
    } catch (error: unknown) {
      setDataError(
        error instanceof Error ? error.message : "Der Frame konnte nicht gespeichert werden.",
      );
    } finally {
      setFrameSaving(false);
    }
  };

  const copyFrameToVault = async (frame: FrameRow) => {
    if (!supabase || !userId) {
      setDataError("Zum Kopieren ist eine aktive Anmeldung erforderlich.");
      return;
    }
    setFrameActionBusyIds((current) => [...current, frame.id]);
    setDataError("");
    try {
      const { data, error } = await supabase
        .from("frames")
        .insert({
          user_id: userId,
          name: `${frame.name} (Kopie)`.slice(0, 120),
          html_template: frame.html_template,
          preview_url: frame.preview_url,
        })
        .select()
        .single();
      if (error) {
        setDataError(error.message);
        return;
      }
      setFrames((current) => [data, ...current]);
      setSelectedFrameId(data.id);
      setOpenFrameMenuId(null);
      setActionMessage(`„${frame.name}“ wurde in den Vault kopiert.`);
    } catch (error: unknown) {
      setDataError(
        error instanceof Error ? error.message : "Der Frame konnte nicht kopiert werden.",
      );
    } finally {
      setFrameActionBusyIds((current) =>
        current.filter((id) => id !== frame.id),
      );
    }
  };

  const deleteFrame = async (frame: FrameRow) => {
    if (!supabase || !userId) {
      setDataError("Zum Löschen ist eine aktive Anmeldung erforderlich.");
      return;
    }
    if (
      !window.confirm(
        `Frame „${frame.name}“ wirklich löschen? Bereits veröffentlichte Posts bleiben erhalten.`,
      )
    ) {
      return;
    }

    setFrameActionBusyIds((current) => [...current, frame.id]);
    setDataError("");
    try {
      const { data, error } = await supabase
        .from("frames")
        .delete()
        .eq("id", frame.id)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();
      if (error) {
        setDataError(error.message);
        return;
      }
      if (!data) {
        setDataError("Der Frame wurde nicht gefunden oder gehört nicht zu deinem Konto.");
        return;
      }
      setFrames((current) => current.filter((item) => item.id !== frame.id));
      if (selectedFrameId === frame.id) setSelectedFrameId("");
      if (postFrameId === frame.id) setPostFrameId("");
      setOpenFrameMenuId(null);
      setActionMessage(`Frame „${frame.name}“ wurde gelöscht.`);
    } catch (error: unknown) {
      setDataError(
        error instanceof Error ? error.message : "Der Frame konnte nicht gelöscht werden.",
      );
    } finally {
      setFrameActionBusyIds((current) =>
        current.filter((id) => id !== frame.id),
      );
    }
  };

  const publishRpgPost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = postText.trim();
    if (!content || !activeRpgId) return;
    if (!supabase || !userId) {
      setRpgPostsError("Zum Veröffentlichen ist eine aktive Anmeldung erforderlich.");
      return;
    }

    const activeRpg = rpgs.find((rpg) => rpg.id === activeRpgId);
    const selectedFrame = activeRpg?.allow_frames
      ? frames.find((frame) => frame.id === postFrameId)
      : undefined;
    const renderedHtml = selectedFrame
      ? renderPostWithFrame(
          selectedFrame.html_template,
          content,
          frameRoleInfo.name,
          frameRoleInfo,
        )
      : `<article style="white-space:pre-wrap">${escapeHtml(content)}</article>`;

    setRpgPostSaving(true);
    setRpgPostsError("");
    setActionMessage("");
    try {
      const { data, error } = await supabase
        .from("rpg_posts")
        .insert({
          rpg_id: activeRpgId,
          user_id: userId,
          role_id: selectedPostRole?.id ?? null,
          character_id: null,
          frame_id: selectedFrame?.id ?? null,
          content,
          rendered_html: renderedHtml,
        })
        .select()
        .single();
      if (error) {
        setRpgPostsError(error.message);
      } else {
        setRpgPosts((current) =>
          [...current.filter((post) => post.id !== data.id), data].sort(
            (left, right) =>
              new Date(left.created_at).getTime() -
              new Date(right.created_at).getTime(),
          ),
        );
        setPostText("");
        setActionMessage("Beitrag wurde veröffentlicht.");
      }
    } catch (error: unknown) {
      setRpgPostsError(
        error instanceof Error ? error.message : "Der Beitrag konnte nicht veröffentlicht werden.",
      );
    } finally {
      setRpgPostSaving(false);
    }
  };

  const updateActiveRpg = (changes: Partial<RpgRow>) => {
    if (!activeRpgId) return;
    setRpgs((current) =>
      current.map((rpg) =>
        rpg.id === activeRpgId ? { ...rpg, ...changes } : rpg,
      ),
    );
  };

  const saveRpgInfo = async () => {
    const rpg = rpgs.find((item) => item.id === activeRpgId);
    if (!supabase || !userId || !rpg || rpg.user_id !== userId) {
      setActiveRpgError("Nur die RPG-Administration kann diese Info-Seite speichern.");
      return;
    }

    setRpgInfoSaving(true);
    setActiveRpgError("");
    try {
      const { error } = await supabase
        .from("rpgs")
        .update({ info_html: rpgInfoDraft })
        .eq("id", rpg.id)
        .eq("user_id", userId);
      if (error) {
        setActiveRpgError(error.message);
        return;
      }
      updateActiveRpg({ info_html: rpgInfoDraft });
      setRpgInfoEditing(false);
      setActionMessage("RPG-Info wurde gespeichert.");
    } catch (error: unknown) {
      setActiveRpgError(
        error instanceof Error ? error.message : "Die RPG-Info konnte nicht gespeichert werden.",
      );
    } finally {
      setRpgInfoSaving(false);
    }
  };

  const saveRpgRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !userId || !activeRpg || !activeRpgIsOwner) {
      setActiveRpgError("Nur die Spielleitung kann Gesuche verwalten.");
      return;
    }
    const title = rpgRequestTitleDraft.trim();
    const description = rpgRequestDescriptionDraft.trim();
    if (!title) {
      setActiveRpgError("Der Gesuch-Titel darf nicht leer sein.");
      return;
    }

    setRpgRequestSaving(true);
    setActiveRpgError("");
    try {
      const requestId = editingRpgRequestId;
      const result = requestId
        ? await supabase
            .from("rpg_requests")
            .update({ title, description })
            .eq("id", requestId)
            .eq("rpg_id", activeRpg.id)
            .select()
            .single()
        : await supabase
            .from("rpg_requests")
            .insert({
              rpg_id: activeRpg.id,
              created_by: userId,
              title,
              description,
            })
            .select()
            .single();
      if (result.error) {
        setActiveRpgError(result.error.message);
        return;
      }
      setRpgRequests((current) =>
        requestId
          ? current.map((request) =>
              request.id === result.data.id ? result.data : request,
            )
          : [...current, result.data],
      );
      setRpgRequestTitleDraft("");
      setRpgRequestDescriptionDraft("");
      setEditingRpgRequestId(null);
      setShowRpgRequestForm(false);
      setActionMessage(requestId ? "Gesuch wurde aktualisiert." : "Gesuch wurde erstellt.");
    } catch (error: unknown) {
      setActiveRpgError(
        error instanceof Error ? error.message : "Das Gesuch konnte nicht gespeichert werden.",
      );
    } finally {
      setRpgRequestSaving(false);
    }
  };

  const setRpgRequestOpen = async (request: RpgRequestRow, isOpen: boolean) => {
    if (!supabase || !userId || !activeRpgIsOwner) {
      setActiveRpgError("Nur die Spielleitung kann den Status eines Gesuchs ändern.");
      return;
    }
    try {
      const { data, error } = await supabase
        .from("rpg_requests")
        .update({ is_open: isOpen })
        .eq("id", request.id)
        .eq("rpg_id", request.rpg_id)
        .select()
        .single();
      if (error) {
        setActiveRpgError(error.message);
        return;
      }
      setRpgRequests((current) =>
        current.map((item) => (item.id === data.id ? data : item)),
      );
    } catch (error: unknown) {
      setActiveRpgError(
        error instanceof Error ? error.message : "Der Gesuch-Status konnte nicht geändert werden.",
      );
    }
  };

  const openRpgApplication = (target: RpgApplicationTarget) => {
    setApplicationTarget(target);
    setApplicationCharacterId(characters[0]?.id ?? "");
    setApplicationUsesNewCharacter(characters.length === 0);
    setApplicationNewCharacterName("");
    setApplicationMessage("");
    setActiveRpgError("");
  };

  const submitRpgApplication = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !userId || !applicationTarget) {
      setActiveRpgError("Zum Bewerben ist eine aktive Anmeldung erforderlich.");
      return;
    }
    const targetRpgId =
      applicationTarget.kind === "request"
        ? applicationTarget.request.rpg_id
        : applicationTarget.role.rpg_id;
    const proposedName = applicationNewCharacterName.trim();
    const selectedCharacter = characters.find(
      (character) => character.id === applicationCharacterId,
    );
    if (applicationUsesNewCharacter && !proposedName) {
      setActiveRpgError("Bitte gib einen Namen für deinen neuen Charakter an.");
      return;
    }
    if (!applicationUsesNewCharacter && !selectedCharacter) {
      setActiveRpgError("Bitte wähle einen Charakter aus deinem Vault aus.");
      return;
    }

    setRpgApplicationSaving(true);
    setActiveRpgError("");
    try {
      const { data, error } = await supabase
        .from("rpg_applications")
        .insert({
          request_id:
            applicationTarget.kind === "request"
              ? applicationTarget.request.id
              : null,
          role_id:
            applicationTarget.kind === "role" ? applicationTarget.role.id : null,
          rpg_id: targetRpgId,
          applicant_id: userId,
          character_id: applicationUsesNewCharacter ? null : applicationCharacterId,
          character_name: applicationUsesNewCharacter ? null : selectedCharacter?.name,
          character_avatar_url: applicationUsesNewCharacter
            ? null
            : selectedCharacter?.avatar_url,
          proposed_character_name: applicationUsesNewCharacter ? proposedName : null,
          message: applicationMessage.trim(),
        })
        .select()
        .single();
      if (error) {
        setActiveRpgError(
          error.code === "23505"
            ? "Du hast dich auf dieses Gesuch oder diese Rolle bereits beworben."
            : error.message,
        );
        return;
      }
      setRpgApplications((current) => [data, ...current]);
      setApplicationTarget(null);
      setApplicationMessage("");
      setApplicationNewCharacterName("");
      setActionMessage("Deine Bewerbung wurde an die Spielleitung gesendet.");
    } catch (error: unknown) {
      setActiveRpgError(
        error instanceof Error ? error.message : "Die Bewerbung konnte nicht gesendet werden.",
      );
    } finally {
      setRpgApplicationSaving(false);
    }
  };

  const reviewRpgApplication = async (
    application: RpgApplicationRow,
    accept: boolean,
  ) => {
    if (!supabase || !userId || !activeRpgIsOwner) {
      setActiveRpgError("Nur die Spielleitung kann Bewerbungen bearbeiten.");
      return;
    }
    setActiveRpgError("");
    try {
      const { error } = await supabase.rpc("review_rpg_application", {
        p_application_id: application.id,
        p_accept: accept,
      });
      if (error) {
        setActiveRpgError(error.message);
        return;
      }
      setRpgApplications((current) =>
        current.map((item) =>
          item.id === application.id
            ? { ...item, status: accept ? "accepted" : "rejected" }
            : item,
        ),
      );
      setRpgApplicationNotifications((current) =>
        current.filter((item) => item.id !== application.id),
      );
      if (accept && activeRpgId) {
        const [membersResult, rolesResult] = await Promise.all([
          supabase.from("rpg_members").select("*").eq("rpg_id", activeRpgId),
          supabase.from("rpg_roles").select("*").eq("rpg_id", activeRpgId),
        ]);
        const refreshErrors = [
          membersResult.error,
          rolesResult.error,
        ].filter((error) => error !== null);
        if (refreshErrors.length > 0) {
          setActiveRpgError(refreshErrors.map((error) => error.message).join(" · "));
          return;
        }
        setActiveRpgMembers(membersResult.data ?? []);
        setRpgRoles(rolesResult.data ?? []);
      }
      setActionMessage(
        accept ? "Bewerbung angenommen; Mitglied und Rolle wurden hinzugefügt." : "Bewerbung wurde abgelehnt.",
      );
    } catch (error: unknown) {
      setActiveRpgError(
        error instanceof Error ? error.message : "Die Bewerbung konnte nicht bearbeitet werden.",
      );
    }
  };

  const copyRpgInviteLink = async () => {
    if (!supabase || !userId || !activeRpgId) {
      setActiveRpgError("Zum Erstellen eines Einladungslinks ist eine aktive Anmeldung erforderlich.");
      return;
    }
    try {
      const { data: token, error } = await supabase.rpc(
        "get_or_create_rpg_invite",
        { p_rpg_id: activeRpgId },
      );
      if (error) throw error;
      const link = `${window.location.origin}${window.location.pathname}?invite=${encodeURIComponent(token)}`;
      await navigator.clipboard.writeText(link);
      setActionMessage("Einladungslink wurde kopiert.");
    } catch (error: unknown) {
      setActiveRpgError(
        error instanceof Error
          ? `Der Einladungslink konnte nicht kopiert werden: ${error.message}`
          : "Der Einladungslink konnte nicht kopiert werden.",
      );
    }
  };

  const saveRpgSettings = async () => {
    const rpg = rpgs.find((item) => item.id === activeRpgId);
    if (!supabase || !userId || !rpg || rpg.user_id !== userId) {
      setActiveRpgError("Nur der RPG-Ersteller kann die Einstellungen ändern.");
      return;
    }
    if (!rpg.title.trim()) {
      setActiveRpgError("Der RPG-Titel darf nicht leer sein.");
      return;
    }

    setRpgSettingsSaving(true);
    setActiveRpgError("");
    try {
      const { data, error } = await supabase
        .from("rpgs")
        .update({
          title: rpg.title.trim(),
          cover_url: rpg.cover_url,
          banner_url: rpg.banner_url,
          image_crops: rpg.image_crops,
          visibility: rpg.visibility,
          age_rating: rpg.age_rating,
          roles_public: rpg.roles_public,
          allow_frames: rpg.allow_frames,
        })
        .eq("id", rpg.id)
        .eq("user_id", userId)
        .select()
        .single();
      if (error) {
        setActiveRpgError(error.message);
        return;
      }
      updateActiveRpg(data);
      setActionMessage("RPG-Einstellungen wurden gespeichert.");
    } catch (error: unknown) {
      setActiveRpgError(
        error instanceof Error
          ? error.message
          : "Die RPG-Einstellungen konnten nicht gespeichert werden.",
      );
    } finally {
      setRpgSettingsSaving(false);
    }
  };

  const importVaultCharacter = async (character: CharacterRow) => {
    if (!supabase || !userId || !activeRpgId) {
      setActiveRpgError("Zum Importieren ist eine aktive Anmeldung erforderlich.");
      return;
    }
    if (
      rpgRoles.some(
        (role) => role.rpg_id === activeRpgId && role.character_id === character.id,
      )
    ) {
      return;
    }

    setRpgRoleSaving(true);
    setActiveRpgError("");
    try {
      const { data, error } = await supabase
        .from("rpg_roles")
        .insert({
          rpg_id: activeRpgId,
          user_id: userId,
          character_id: character.id,
          name: character.name,
          title: character.title,
          main_image_url: character.main_image_url,
          avatar_url: character.avatar_url,
          age: character.age,
          gender: character.gender,
          accent_color: character.accent_color,
          writing_style: character.writing_style,
          is_open: character.is_open,
          html_bio: character.html_bio,
          image_crops: character.image_crops,
          bio: character.bio,
        })
        .select()
        .single();
      if (error) {
        setActiveRpgError(error.message);
        return;
      }
      setRpgRoles((current) => [...current, data]);
      setShowVaultRoleImport(false);
      setActionMessage(`${character.name} wurde aus dem Vault importiert.`);
    } catch (error: unknown) {
      setActiveRpgError(
        error instanceof Error ? error.message : "Die Vault-Rolle konnte nicht importiert werden.",
      );
    } finally {
      setRpgRoleSaving(false);
    }
  };

  const saveRpgChapter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !userId || !activeRpgId) {
      setActiveRpgError("Zum Erstellen eines Kapitels ist eine aktive Anmeldung erforderlich.");
      return;
    }
    const title = newRpgChapterTitle.trim();
    if (!title) {
      setActiveRpgError("Der Kapitelname darf nicht leer sein.");
      return;
    }

    setRpgChapterSaving(true);
    setActiveRpgError("");
    try {
      const { data, error } = await supabase
        .from("rpg_chapters")
        .insert({
          rpg_id: activeRpgId,
          user_id: userId,
          title,
          description: newRpgChapterDescription.trim(),
          position: rpgChapters.length,
        })
        .select()
        .single();
      if (error) {
        setActiveRpgError(error.message);
        return;
      }
      setRpgChapters((current) => [...current, data]);
      setNewRpgChapterTitle("");
      setNewRpgChapterDescription("");
      setShowRpgChapterForm(false);
      setActionMessage("Kapitel wurde erstellt.");
    } catch (error: unknown) {
      setActiveRpgError(
        error instanceof Error ? error.message : "Das Kapitel konnte nicht erstellt werden.",
      );
    } finally {
      setRpgChapterSaving(false);
    }
  };

  const sendRpgOocMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = rpgOocDraft.trim();
    if (!content) return;
    if (!supabase || !userId || !activeRpgId) {
      setActiveRpgError("Zum Senden ist eine aktive Anmeldung erforderlich.");
      return;
    }

    setRpgOocSending(true);
    setActiveRpgError("");
    try {
      const { data, error } = await supabase
        .from("rpg_ooc_messages")
        .insert({ rpg_id: activeRpgId, user_id: userId, content })
        .select()
        .single();
      if (error) {
        setActiveRpgError(error.message);
      } else {
        setRpgOocMessages((current) => [...current, data]);
        setRpgOocDraft("");
      }
    } catch (error: unknown) {
      setActiveRpgError(
        error instanceof Error ? error.message : "Die Nachricht konnte nicht gesendet werden.",
      );
    } finally {
      setRpgOocSending(false);
    }
  };

  const joinAndOpenRpg = useCallback(async (rpgId: string) => {
    if (!supabase || !userId) {
      setDataError("Zum Öffnen ist eine aktive Anmeldung erforderlich.");
      return false;
    }

    const knownRpg = rpgs.find((rpg) => rpg.id === rpgId);
    const isOwner = knownRpg?.user_id === userId;
    const isMember = rpgMemberships.some((member) => member.rpg_id === rpgId);
    try {
      if (!isOwner && !isMember) {
        const { error: joinError } = await supabase
          .from("rpg_members")
          .insert({ rpg_id: rpgId, user_id: userId });
        if (joinError && joinError.code !== "23505") {
          setDataError(joinError.message);
          setBulletinError(joinError.message);
          return false;
        }
        const { data: membership, error: membershipError } = await supabase
          .from("rpg_members")
          .select("*")
          .eq("rpg_id", rpgId)
          .eq("user_id", userId)
          .single();
        if (membershipError) {
          setDataError(membershipError.message);
          setBulletinError(membershipError.message);
          return false;
        }
        setRpgMemberships((current) =>
          current.some((item) => item.rpg_id === rpgId)
            ? current
            : [...current, membership],
        );
      }

      if (!knownRpg) {
        const { data, error } = await supabase
          .from("rpgs")
          .select("*")
          .eq("id", rpgId)
          .single();
        if (error) {
          setDataError(error.message);
          setBulletinError(error.message);
          return false;
        }
        setRpgs((current) =>
          current.some((rpg) => rpg.id === rpgId) ? current : [data, ...current],
        );
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Das RPG konnte nicht geöffnet werden.";
      setDataError(message);
      setBulletinError(message);
      return false;
    }

    setLeftOpen(false);
    setRightOpen(false);
    setRpgSubtabsById((current) => ({ ...current, [rpgId]: "Posts" }));
    const rpgTab = `rpg:${rpgId}` as const;
    setTabs((currentTabs) =>
      currentTabs.includes(rpgTab) ? currentTabs : [...currentTabs, rpgTab],
    );
    setActiveTab(rpgTab);
    setCharacterSheetTarget(null);
    setCharacterSheetDraft(null);
    setCharacterSheetEditing(false);
    setProfileMenuOpen(false);
    return true;
  }, [rpgMemberships, rpgs, userId]);

  useEffect(() => {
    if (!userId || !supabase) return;
    const client = supabase;
    const inviteToken = new URLSearchParams(window.location.search).get("invite");
    if (!inviteToken) return;
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.hash}`,
    );
    void Promise.resolve().then(async () => {
      try {
        const { data: rpgId, error } = await client.rpc("join_rpg_by_invite", {
          p_token: inviteToken,
        });
        if (error) {
          setDataError(error.message);
          return;
        }
        await joinAndOpenRpg(rpgId);
      } catch (error: unknown) {
        setDataError(
          error instanceof Error
            ? error.message
            : "Der RPG-Einladungslink konnte nicht geöffnet werden.",
        );
      }
    });
  }, [joinAndOpenRpg, userId]);

  const openLeftSidebar = (tab: LeftPanelTab = leftTab) => {
    setLeftTab(tab);
    setLeftOpen(true);
    setRightOpen(false);
    setNotificationsOpen(false);
    setProfileMenuOpen(false);
  };

  const openRightSidebar = (tab: RightPanelTab = rightTab) => {
    setRightTab(tab);
    setRightOpen(true);
    setLeftOpen(false);
    setNotificationsOpen(false);
    setProfileMenuOpen(false);
  };

  const toggleLeftSidebar = () => {
    if (leftOpen) {
      setLeftOpen(false);
    } else {
      openLeftSidebar();
    }
  };

  const toggleRightSidebar = () => {
    if (rightOpen) {
      setRightOpen(false);
    } else {
      openRightSidebar();
    }
  };

  const openTab = (tab: TabId) => {
    setTabs((currentTabs) =>
      currentTabs.includes(tab) ? currentTabs : [...currentTabs, tab],
    );
    setActiveTab(tab);
    setCharacterSheetTarget(null);
    setCharacterSheetDraft(null);
    setCharacterSheetEditing(false);
    setProfileMenuOpen(false);
  };

  const copyGuideText = async (text: string, itemId: string) => {
    setGuideCopyError("");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedItemId(itemId);
    } catch (error: unknown) {
      setCopiedItemId(null);
      setGuideCopyError(
        error instanceof Error
          ? `Kopieren nicht möglich: ${error.message}`
          : "Kopieren nicht möglich. Bitte prüfe die Zwischenablage-Berechtigung.",
      );
    }
  };

  const openFaqLink = (faqId: string) => {
    const faq = faqItems.find((item) => item.id === faqId);
    if (!faq) return;
    openTab("guide");
    setActiveGuideId(null);
    setFaqSearch("");
    setExpandedFaqId(faqId);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}#faq-${faqId}`,
    );
    void copyGuideText(
      `${window.location.origin}${window.location.pathname}${window.location.search}#faq-${faqId}`,
      `faq-${faqId}`,
    );
  };

  const resetStoryEditor = () => {
    setShowStoryEditor(false);
    setEditingStoryId(null);
    setStoryTitle("");
    setStoryDescription("");
    setStoryFandom("");
    setStoryGenre("");
    setStoryTagsDraft("SFW");
    setStoryCoverUrl("");
  };

  const openNewStoryEditor = () => {
    setStoriesError("");
    setEditingStoryId(null);
    setStoryTitle("");
    setStoryDescription("");
    setStoryFandom("");
    setStoryGenre("");
    setStoryTagsDraft("SFW");
    setStoryCoverUrl("");
    setShowStoryEditor(true);
  };

  const openStory = (story: StoryRow) => {
    const chapters = storyChapters
      .filter((chapter) => chapter.story_id === story.id)
      .sort((a, b) => a.position - b.position);
    setSelectedStoryId(story.id);
    setSelectedStoryChapterId(chapters[0]?.id ?? null);
    setStoryComments([]);
    setStoryCommentError("");
    setStoriesError("");
    setShowChapterEditor(false);
  };

  const openEditStoryEditor = (story: StoryRow) => {
    setStoriesError("");
    setEditingStoryId(story.id);
    setStoryTitle(story.title);
    setStoryDescription(story.description);
    setStoryFandom(story.fandom);
    setStoryGenre(story.genre);
    setStoryTagsDraft(story.tags.join(", "));
    setStoryCoverUrl(story.cover_url ?? "");
    setShowStoryEditor(true);
  };

  const saveStory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !userId) {
      setStoriesError("Zum Speichern einer Geschichte musst du angemeldet sein.");
      return;
    }

    setStorySaving(true);
    setStoriesError("");
    try {
      const values = {
        title: storyTitle.trim(),
        description: storyDescription.trim(),
        fandom: storyFandom.trim(),
        genre: storyGenre.trim(),
        tags: storyTagsDraft
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        cover_url: normalizeStoryCoverUrl(storyCoverUrl),
      };
      const result = editingStoryId
        ? await supabase
            .from("stories")
            .update(values)
            .eq("id", editingStoryId)
            .eq("author_id", userId)
            .select("*")
            .single()
        : await supabase
            .from("stories")
            .insert({ ...values, author_id: userId, is_published: false })
            .select("*")
            .single();
      if (result.error) throw result.error;
      setStories((current) =>
        editingStoryId
          ? current.map((story) =>
              story.id === result.data.id ? result.data : story,
            )
          : [result.data, ...current],
      );
      setSelectedStoryId(result.data.id);
      setSelectedStoryChapterId(null);
      resetStoryEditor();
      setActionMessage(
        editingStoryId
          ? "Geschichte wurde gespeichert."
          : "Geschichte wurde als Entwurf angelegt. Füge jetzt Kapitel hinzu.",
      );
    } catch (error: unknown) {
      setStoriesError(
        error instanceof Error
          ? error.message
          : "Die Geschichte konnte nicht gespeichert werden.",
      );
    } finally {
      setStorySaving(false);
    }
  };

  const deleteStory = async (story: StoryRow) => {
    if (!supabase || !userId) {
      setStoriesError("Zum Löschen musst du angemeldet sein.");
      return;
    }
    if (
      !window.confirm(
        `„${story.title}“ und alle Kapitel, Kudos und Kommentare wirklich löschen?`,
      )
    ) {
      return;
    }
    setStorySaving(true);
    setStoriesError("");
    try {
      const { data, error } = await supabase
        .from("stories")
        .delete()
        .eq("id", story.id)
        .eq("author_id", userId)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Die Geschichte wurde nicht gefunden.");
      setStories((current) => current.filter((item) => item.id !== story.id));
      setStoryChapters((current) =>
        current.filter((chapter) => chapter.story_id !== story.id),
      );
      setStoryKudos((current) =>
        current.filter((kudos) => kudos.story_id !== story.id),
      );
      setStoryComments((current) =>
        current.filter((comment) => comment.story_id !== story.id),
      );
      setSelectedStoryId(null);
      setSelectedStoryChapterId(null);
      setActionMessage("Geschichte und zugehörige Inhalte wurden gelöscht.");
    } catch (error: unknown) {
      setStoriesError(
        error instanceof Error
          ? error.message
          : "Die Geschichte konnte nicht gelöscht werden.",
      );
    } finally {
      setStorySaving(false);
    }
  };

  const toggleStoryPublished = async (story: StoryRow) => {
    if (!supabase || !userId) {
      setStoriesError("Zum Veröffentlichen musst du angemeldet sein.");
      return;
    }
    if (!story.is_published && !storyChapters.some((chapter) => chapter.story_id === story.id)) {
      setStoriesError("Füge mindestens ein Kapitel hinzu, bevor du veröffentlichst.");
      return;
    }
    setStorySaving(true);
    setStoriesError("");
    try {
      const { data, error } = await supabase
        .from("stories")
        .update({ is_published: !story.is_published })
        .eq("id", story.id)
        .eq("author_id", userId)
        .select("*")
        .single();
      if (error) throw error;
      setStories((current) =>
        current.map((item) => (item.id === data.id ? data : item)),
      );
      setActionMessage(
        data.is_published
          ? "Deine Geschichte ist jetzt veröffentlicht."
          : "Deine Geschichte ist jetzt ein privater Entwurf.",
      );
    } catch (error: unknown) {
      setStoriesError(
        error instanceof Error
          ? error.message
          : "Der Veröffentlichungsstatus konnte nicht geändert werden.",
      );
    } finally {
      setStorySaving(false);
    }
  };

  const openNewStoryChapterEditor = () => {
    setStoriesError("");
    setEditingStoryChapterId(null);
    setStoryChapterTitle("");
    setStoryChapterContent("");
    setStoryChapterFormat("markdown");
    setShowChapterEditor(true);
  };

  const openEditStoryChapterEditor = (chapter: StoryChapterRow) => {
    setStoriesError("");
    setEditingStoryChapterId(chapter.id);
    setStoryChapterTitle(chapter.title);
    setStoryChapterContent(chapter.content);
    setStoryChapterFormat(chapter.content_format);
    setShowChapterEditor(true);
  };

  const saveStoryChapter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !userId || !selectedStoryId) {
      setStoriesError("Zum Speichern eines Kapitels musst du angemeldet sein.");
      return;
    }
    setStoryChapterSaving(true);
    setStoriesError("");
    try {
      const result = editingStoryChapterId
        ? await supabase
            .from("story_chapters")
            .update({
              title: storyChapterTitle.trim(),
              content: storyChapterContent,
              content_format: storyChapterFormat,
            })
            .eq("id", editingStoryChapterId)
            .select("*")
            .single()
        : await supabase
            .from("story_chapters")
            .insert({
              story_id: selectedStoryId,
              position:
                Math.max(
                  0,
                  ...storyChapters
                    .filter((chapter) => chapter.story_id === selectedStoryId)
                    .map((chapter) => chapter.position),
                ) + 1,
              title: storyChapterTitle.trim(),
              content: storyChapterContent,
              content_format: storyChapterFormat,
            })
            .select("*")
            .single();
      if (result.error) throw result.error;
      setStoryChapters((current) =>
        editingStoryChapterId
          ? current.map((chapter) =>
              chapter.id === result.data.id ? result.data : chapter,
            )
          : [...current, result.data].sort((a, b) => a.position - b.position),
      );
      setSelectedStoryChapterId(result.data.id);
      setStoryComments([]);
      setShowChapterEditor(false);
      setEditingStoryChapterId(null);
      setActionMessage(
        editingStoryChapterId ? "Kapitel wurde gespeichert." : "Kapitel wurde hinzugefügt.",
      );
    } catch (error: unknown) {
      setStoriesError(
        error instanceof Error
          ? error.message
          : "Das Kapitel konnte nicht gespeichert werden.",
      );
    } finally {
      setStoryChapterSaving(false);
    }
  };

  const deleteStoryChapter = async (chapter: StoryChapterRow) => {
    if (!supabase || !userId) {
      setStoriesError("Zum Löschen musst du angemeldet sein.");
      return;
    }
    const story = stories.find((item) => item.id === chapter.story_id);
    if (
      story?.is_published &&
      storyChapters.filter((item) => item.story_id === story.id).length === 1
    ) {
      setStoriesError(
        "Ziehe die Veröffentlichung zurück, bevor du das letzte Kapitel löschst.",
      );
      return;
    }
    if (!window.confirm(`Kapitel „${chapter.title}“ wirklich löschen?`)) return;
    setStoryChapterSaving(true);
    setStoriesError("");
    try {
      const { data, error } = await supabase
        .from("story_chapters")
        .delete()
        .eq("id", chapter.id)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Das Kapitel wurde nicht gefunden.");
      const remaining = storyChapters
        .filter((item) => item.story_id === chapter.story_id && item.id !== chapter.id)
        .sort((a, b) => a.position - b.position);
      setStoryChapters((current) =>
        current.filter((item) => item.id !== chapter.id),
      );
      setStoryComments((current) =>
        current.filter((comment) => comment.chapter_id !== chapter.id),
      );
      if (selectedStoryChapterId === chapter.id) {
        setSelectedStoryChapterId(remaining[0]?.id ?? null);
      }
      setActionMessage("Kapitel wurde gelöscht.");
    } catch (error: unknown) {
      setStoriesError(
        error instanceof Error
          ? error.message
          : "Das Kapitel konnte nicht gelöscht werden.",
      );
    } finally {
      setStoryChapterSaving(false);
    }
  };

  const toggleStoryKudos = async (story: StoryRow) => {
    if (!supabase || !userId || storyKudosBusy) return;
    setStoryKudosBusy(true);
    setStoriesError("");
    const existing = storyKudos.find(
      (kudos) => kudos.story_id === story.id && kudos.user_id === userId,
    );
    try {
      if (existing) {
        const { error } = await supabase
          .from("story_kudos")
          .delete()
          .eq("story_id", story.id)
          .eq("user_id", userId);
        if (error) throw error;
        setStoryKudos((current) =>
          current.filter(
            (kudos) =>
              kudos.story_id !== story.id || kudos.user_id !== userId,
          ),
        );
      } else {
        const { data, error } = await supabase
          .from("story_kudos")
          .insert({ story_id: story.id, user_id: userId })
          .select("*")
          .single();
        if (error) throw error;
        setStoryKudos((current) => [...current, data]);
      }
    } catch (error: unknown) {
      setStoriesError(
        error instanceof Error
          ? error.message
          : "Kudos konnten nicht gespeichert werden.",
      );
    } finally {
      setStoryKudosBusy(false);
    }
  };

  const submitStoryComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !userId || !selectedStoryId || !selectedStoryChapterId) {
      setStoryCommentError("Zum Kommentieren musst du angemeldet sein.");
      return;
    }
    setStoryCommentSaving(true);
    setStoryCommentError("");
    try {
      const { data, error } = await supabase
        .from("story_comments")
        .insert({
          story_id: selectedStoryId,
          chapter_id: selectedStoryChapterId,
          user_id: userId,
          content: storyCommentDraft.trim(),
        })
        .select("*")
        .single();
      if (error) throw error;
      setStoryComments((current) => [...current, data]);
      setStoryCommentDraft("");
    } catch (error: unknown) {
      setStoryCommentError(
        error instanceof Error
          ? error.message
          : "Der Kommentar konnte nicht gespeichert werden.",
      );
    } finally {
      setStoryCommentSaving(false);
    }
  };

  const closeTab = (tab: TabId) => {
    const tabIndex = tabs.indexOf(tab);
    const remainingTabs = tabs.filter((openTabId) => openTabId !== tab);
    setTabs(remainingTabs);
    if (activeTab === tab) {
      setActiveTab(remainingTabs[Math.max(0, tabIndex - 1)] ?? null);
    }
  };

  const deleteRpg = async (rpg: RpgRow) => {
    if (!supabase || !userId) {
      setDataError("Zum Löschen ist eine aktive Anmeldung erforderlich.");
      return;
    }
    if (!window.confirm(`„${rpg.title}“ und alle Beiträge wirklich löschen?`)) return;

    const rpgTab = `rpg:${rpg.id}` as const;
    setRpgDeletingIds((current) => [...current, rpg.id]);
    setDataError("");
    try {
      const { data, error } = await supabase
        .from("rpgs")
        .delete()
        .eq("id", rpg.id)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();
      if (error) {
        setDataError(error.message);
      } else if (!data) {
        setDataError("Das RPG wurde nicht gefunden oder gehört nicht zu deinem Konto.");
      } else {
        setRpgs((current) => current.filter((item) => item.id !== rpg.id));
        setRpgPosts((current) => current.filter((post) => post.rpg_id !== rpg.id));
        setRpgMemberships((current) =>
          current.filter((member) => member.rpg_id !== rpg.id),
        );
        setRpgRoles((current) => current.filter((role) => role.rpg_id !== rpg.id));
        setRpgChapters((current) =>
          current.filter((chapter) => chapter.rpg_id !== rpg.id),
        );
        setRpgOocMessages((current) =>
          current.filter((message) => message.rpg_id !== rpg.id),
        );
        closeTab(rpgTab);
        setActionMessage("RPG und zugehörige Beiträge wurden gelöscht.");
      }
    } catch (error: unknown) {
      setDataError(
        error instanceof Error ? error.message : "Das RPG konnte nicht gelöscht werden.",
      );
    } finally {
      setRpgDeletingIds((current) => current.filter((id) => id !== rpg.id));
    }
  };

  const moveRpgToFolder = async (rpg: RpgRow, folderName: string) => {
    const nextFolderName = folderName.trim();
    if (!nextFolderName || nextFolderName === rpg.folder_name) return;
    if (!supabase || !userId || rpg.user_id !== userId) {
      setDataError("Nur eigene RPGs können in einen anderen Ordner verschoben werden.");
      return;
    }

    setRpgMovingIds((current) => [...current, rpg.id]);
    setDataError("");
    try {
      const { data, error } = await supabase
        .from("rpgs")
        .update({ folder_name: nextFolderName })
        .eq("id", rpg.id)
        .eq("user_id", userId)
        .select()
        .single();
      if (error) {
        setDataError(error.message);
        return;
      }
      setRpgs((current) =>
        current.map((item) => (item.id === rpg.id ? data : item)),
      );
      setSelectedFolder(nextFolderName);
      setCollapsedFolders((current) =>
        current.filter((folder) => folder !== nextFolderName),
      );
      setOpenRpgFolderMenuId(null);
      setOpenRpgMenuId(null);
      setRpgFolderDraft("");
      setActionMessage(`„${rpg.title}“ wurde nach „${nextFolderName}“ verschoben.`);
    } catch (error: unknown) {
      setDataError(
        error instanceof Error ? error.message : "Das RPG konnte nicht verschoben werden.",
      );
    } finally {
      setRpgMovingIds((current) => current.filter((id) => id !== rpg.id));
    }
  };

  const openInbox = () => {
    setActiveChatProfile(null);
    setThreadMessages([]);
    setThreadError("");
    setShowNewMessagePicker(false);
    openTab("messages");
  };

  const persistFriendship = async (
    profile: DirectoryProfile,
    isFriend: boolean,
    isFavorite: boolean,
  ) => {
    if (!supabase || !userId) {
      setDataError("Zum Verwalten von Kontakten ist eine aktive Anmeldung erforderlich.");
      return;
    }

    const existing = friendships.find((friendship) => friendship.friend_id === profile.id);
    setContactBusyIds((current) => [...current, profile.id]);
    setDataError("");
    try {
      if (!isFriend && existing) {
        const { error } = await supabase
          .from("friendships")
          .delete()
          .eq("user_id", userId)
          .eq("friend_id", profile.id);
        if (error) {
          setDataError(error.message);
        } else {
          setFriendships((current) =>
            current.filter((friendship) => friendship.friend_id !== profile.id),
          );
        }
        return;
      }

      if (existing) {
        const { data, error } = await supabase
          .from("friendships")
          .update({ is_favorite: isFavorite })
          .eq("user_id", userId)
          .eq("friend_id", profile.id)
          .select()
          .single();
        if (error) {
          setDataError(error.message);
        } else {
          setFriendships((current) =>
            current.map((friendship) =>
              friendship.friend_id === profile.id ? data : friendship,
            ),
          );
        }
      } else {
        const { data, error } = await supabase
          .from("friendships")
          .insert({
            user_id: userId,
            friend_id: profile.id,
            is_favorite: isFavorite,
          })
          .select()
          .single();
        if (error) {
          setDataError(error.message);
        } else {
          setFriendships((current) => [data, ...current]);
        }
      }
    } catch (error: unknown) {
      setDataError(
        error instanceof Error ? error.message : "Der Kontakt konnte nicht gespeichert werden.",
      );
    } finally {
      setContactBusyIds((current) => current.filter((id) => id !== profile.id));
    }
  };

  const toggleFriendship = (profile: DirectoryProfile) => {
    const isFriend = friendships.some(
      (friendship) => friendship.friend_id === profile.id,
    );
    void persistFriendship(profile, !isFriend, false);
  };

  const toggleFavorite = (profile: DirectoryProfile) => {
    const existing = friendships.find(
      (friendship) => friendship.friend_id === profile.id,
    );
    void persistFriendship(profile, true, !existing?.is_favorite);
  };

  const openCommunityGroup = (groupId: string) => {
    setActiveCommunityGroupId(groupId);
    setActiveChatProfile(null);
    setCommunityDraft("");
    setCommunityError("");
  };

  const createCommunityGroup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newGroupName.trim();
    if (!name) {
      setCommunityError("Bitte gib der Gruppe einen Namen.");
      return;
    }
    if (!supabase || !userId) {
      setCommunityError("Zum Erstellen ist eine aktive Anmeldung erforderlich.");
      return;
    }

    setCommunitySaving(true);
    setCommunityError("");
    try {
      const { data, error } = await supabase
        .from("community_groups")
        .insert({ owner_id: userId, name, color: newGroupColor, is_public: isAdmin && newGroupPublic, is_system: false })
        .select()
        .single();
      if (error) throw error;

      if (!newGroupPublic && newGroupMemberIds.length > 0) {
        const { error: memberError } = await supabase
          .from("community_group_members")
          .insert(newGroupMemberIds.map((memberId) => ({ group_id: data.id, user_id: memberId })));
        if (memberError) throw memberError;
      }

      setCommunityGroups((current) => [data, ...current]);
      setNewGroupName("");
      setNewGroupColor("#60a5fa");
      setNewGroupPublic(isAdmin);
      setNewGroupMemberIds([]);
      setShowCreateGroup(false);
      setActiveCommunityGroupId(data.id);
    } catch (error: unknown) {
      setCommunityError(error instanceof Error ? error.message : "Die Gruppe konnte nicht erstellt werden.");
    } finally {
      setCommunitySaving(false);
    }
  };

  const sendCommunityMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = communityDraft.trim();
    if (!content || !activeCommunityGroupId) return;
    if (!supabase || !userId) {
      setCommunityError("Zum Senden ist eine aktive Anmeldung erforderlich.");
      return;
    }

    setCommunitySaving(true);
    setCommunityError("");
    try {
      const { data, error } = await supabase
        .from("community_group_messages")
        .insert({ group_id: activeCommunityGroupId, user_id: userId, content })
        .select()
        .single();
      if (error) {
        setCommunityError(error.message);
        return;
      }
      setCommunityMessages((current) => [data, ...current]);
      setCommunityDraft("");
    } catch (error: unknown) {
      setCommunityError(error instanceof Error ? error.message : "Unbekannter Supabase-Fehler beim Senden der Nachricht.");
    } finally {
      setCommunitySaving(false);
    }
  };

  const resetDashboardNewsForm = () => {
    setEditingDashboardNewsId(null);
    setNewsTitle("");
    setNewsDate("");
    setNewsText("");
    setDashboardNewsError("");
    setShowCreateNews(false);
  };

  const startEditingDashboardNews = (news: DashboardNews) => {
    setEditingDashboardNewsId(news.id);
    setNewsTitle(news.title);
    setNewsDate(news.date);
    setNewsText(news.text);
    setDashboardNewsError("");
    setSelectedNews(null);
    setShowCreateNews(true);
  };

  const saveDashboardNews = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = newsTitle.trim();
    const text = newsText.trim();
    if (!title || !text) return;
    if (!supabase || !userId) {
      setDashboardNewsError("Zum Veröffentlichen ist eine Anmeldung erforderlich.");
      return;
    }

    setDashboardNewsSaving(true);
    setDashboardNewsError("");
    const payload = {
      title,
      date:
        newsDate.trim() ||
        new Date().toLocaleDateString("de-DE", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      text,
    };
    try {
      const result = editingDashboardNewsId
        ? await supabase
            .from("dashboard_news")
            .update(payload)
            .eq("id", editingDashboardNewsId)
            .select("*")
            .single()
        : await supabase
            .from("dashboard_news")
            .insert({ ...payload, author_id: userId })
            .select("*")
            .single();
      if (result.error) throw result.error;

      const savedNews = result.data;
      setDashboardNews((current) =>
        [savedNews, ...current.filter((news) => news.id !== savedNews.id)].sort(
          (left, right) =>
            new Date(right.created_at).getTime() -
            new Date(left.created_at).getTime(),
        ),
      );
      setDashboardNewsIndex(0);
      if (editingDashboardNewsId) {
        setSelectedNews(savedNews);
      } else {
        setSelectedNews(null);
      }
      resetDashboardNewsForm();
    } catch (error: unknown) {
      setDashboardNewsError(
        error instanceof Error
          ? error.message
          : "Ankündigung konnte nicht gespeichert werden.",
      );
    } finally {
      setDashboardNewsSaving(false);
    }
  };

  const deleteDashboardNews = async (news: DashboardNews) => {
    if (!supabase || !userId) {
      setDashboardNewsError("Zum Löschen ist eine Anmeldung erforderlich.");
      return;
    }
    if (!window.confirm(`„${news.title}“ wirklich löschen?`)) return;

    setDashboardNewsSaving(true);
    setDashboardNewsError("");
    try {
      const { error } = await supabase
        .from("dashboard_news")
        .delete()
        .eq("id", news.id)
        .select("id")
        .single();
      if (error) throw error;
      setDashboardNews((current) =>
        current.filter((entry) => entry.id !== news.id),
      );
      setDashboardNewsIndex((current) =>
        Math.min(current, Math.max(0, dashboardNews.length - 2)),
      );
      setSelectedNews(null);
    } catch (error: unknown) {
      setDashboardNewsError(
        error instanceof Error
          ? error.message
          : "Ankündigung konnte nicht gelöscht werden.",
      );
    } finally {
      setDashboardNewsSaving(false);
    }
  };

  const openChat = (profile: DirectoryProfile) => {
    setActiveChatProfile(profile);
    setThreadMessages([]);
    setMessageError("");
    setThreadError("");
    setMessageDraft("");
    setShowNewMessagePicker(false);
    setNotificationsOpen(false);
    setLeftOpen(false);
    setRightOpen(false);
    setProfileMenuOpen(false);
    setActiveMessageTab("Einzelchats");
    openTab("messages");
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = messageDraft.trim();
    if (!content || !activeChatProfile) return;
    if (!supabase || !userId) {
      setMessageError("Zum Senden ist eine aktive Anmeldung erforderlich.");
      return;
    }

    setMessageSending(true);
    setMessageError("");
    try {
      const { data, error } = await supabase
        .from("messages")
        .insert({
          sender_id: userId,
          receiver_id: activeChatProfile.id,
          content,
        })
        .select()
        .single();
      if (error) {
        setMessageError(error.message);
      } else {
        setThreadMessages((current) => [...current, data]);
        setInboxMessages((current) => [data, ...current]);
        setMessageDraft("");
      }
    } catch (error: unknown) {
      setMessageError(
        error instanceof Error ? error.message : "Die Nachricht konnte nicht gesendet werden.",
      );
    } finally {
      setMessageSending(false);
    }
  };

  const markAllNotificationsRead = async () => {
    if (!supabase || !userId || unreadMessages.length === 0) return;

    const readAt = new Date().toISOString();
    setMessageError("");
    try {
      const { error } = await supabase
        .from("messages")
        .update({ read_at: readAt })
        .eq("receiver_id", userId)
        .is("read_at", null);
      if (error) {
        setMessageError(error.message);
      } else {
        setInboxMessages((current) =>
          current.map((message) =>
            message.receiver_id === userId && !message.read_at
              ? { ...message, read_at: readAt }
              : message,
          ),
        );
      }
    } catch (error: unknown) {
      setMessageError(
        error instanceof Error ? error.message : "Benachrichtigungen konnten nicht aktualisiert werden.",
      );
    }
  };

  const saveBulletinPost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !userId) {
      setBulletinError("Zum Erstellen eines Eintrags ist eine aktive Anmeldung erforderlich.");
      return;
    }

    setBulletinSaving(true);
    setBulletinError("");
    try {
      const { data, error } = await supabase
        .from("bulletin_posts")
        .insert({
          user_id: userId,
          title: newBulletinTitle.trim(),
          category: newBulletinCategory,
          rpg_id: newBulletinRpgId || null,
          preview_url: newBulletinPreviewUrl.trim() || null,
          image_crops: writeImageCrop({}, "preview", newBulletinImageCrop),
          content: newBulletinContent.trim(),
        })
        .select()
        .single();
      if (error) {
        setBulletinError(error.message);
      } else {
        setBulletinPosts((current) => [
          data,
          ...current.filter((post) => post.id !== data.id),
        ]);
        setActiveFilter(data.category);
        setBoardSearch("");
        setBoardSearchOpen(false);
        setNewBulletinTitle("");
        setNewBulletinCategory("SFW");
        setNewBulletinRpgId("");
        setNewBulletinPreviewUrl("");
        setNewBulletinImageCrop(DEFAULT_IMAGE_CROP);
        setNewBulletinContent("");
        setShowBulletinForm(false);
        setSelectedBulletinPost(null);
      }
    } catch (error: unknown) {
      setBulletinError(
        error instanceof Error
          ? error.message
          : "Der Eintrag konnte nicht gespeichert werden.",
      );
    } finally {
      setBulletinSaving(false);
    }
  };

  const takeOverBulletinPost = async (post: BulletinPostRow) => {
    if (!supabase || !userId) {
      setBulletinError("Zum Übernehmen ist eine aktive Anmeldung erforderlich.");
      return;
    }

    setBulletinRpgActionBusy(true);
    setBulletinError("");
    try {
      const { data, error } = await supabase
        .from("rpgs")
        .insert({
          user_id: userId,
          title: post.title,
          folder_name: "Ohne Zuweisung",
          cover_url: post.preview_url,
          image_crops: writeImageCrop(
            {},
            "cover",
            readImageCrop(post.image_crops, "preview"),
          ),
          description: post.content,
        })
        .select()
        .single();
      if (error) {
        setBulletinError(error.message);
        return;
      }

      setRpgs((current) => [data, ...current]);
      setSelectedFolder(data.folder_name);
      setSelectedBulletinPost(null);
      setLeftOpen(false);
      openTab(`rpg:${data.id}`);
      setActionMessage("Gesuch wurde als neues RPG übernommen.");
    } catch (error: unknown) {
      setBulletinError(
        error instanceof Error ? error.message : "Das Gesuch konnte nicht übernommen werden.",
      );
    } finally {
      setBulletinRpgActionBusy(false);
    }
  };

  const openBulletinRpg = async (post: BulletinPostRow) => {
    if (!post.rpg_id) return;
    setBulletinRpgActionBusy(true);
    setBulletinError("");
    try {
      const opened = await joinAndOpenRpg(post.rpg_id);
      if (opened) {
        setSelectedBulletinPost(null);
        setActionMessage("RPG wurde geöffnet.");
      }
    } catch (error: unknown) {
      setBulletinError(
        error instanceof Error ? error.message : "Das RPG konnte nicht geöffnet werden.",
      );
    } finally {
      setBulletinRpgActionBusy(false);
    }
  };

  const togglePin = (id: string) => {
    setPinnedPosts((current) =>
      current.includes(id)
        ? current.filter((postId) => postId !== id)
        : [...current, id],
    );
  };

  const toggleFolder = (name: string) => {
    setCollapsedFolders((current) =>
      current.includes(name)
        ? current.filter((folder) => folder !== name)
        : [...current, name],
    );
  };

  const wrapEditorSelection = (
    openingTag: string,
    closingTag: string,
    placeholder = "Text",
  ) => {
    const start = Math.min(editorSelection.start, editorCode.length);
    const end = Math.min(editorSelection.end, editorCode.length);
    const selectedText = editorCode.slice(start, end) || placeholder;
    const nextCode =
      editorCode.slice(0, start) +
      openingTag +
      selectedText +
      closingTag +
      editorCode.slice(end);
    setEditorCode(nextCode);
    const selectionStart = start + openingTag.length;
    const selectionEnd = selectionStart + selectedText.length;
    setEditorSelection({ start: selectionStart, end: selectionEnd });
    window.requestAnimationFrame(() => {
      const textarea = document.getElementById("profile-editor-code");
      if (!(textarea instanceof HTMLTextAreaElement)) return;
      textarea.focus();
      textarea.setSelectionRange(selectionStart, selectionEnd);
    });
  };

  const insertEditorText = (text: string) => {
    const start = Math.min(editorSelection.start, editorCode.length);
    const end = Math.min(editorSelection.end, editorCode.length);
    setEditorCode(editorCode.slice(0, start) + text + editorCode.slice(end));
    const caret = start + text.length;
    setEditorSelection({ start: caret, end: caret });
    window.requestAnimationFrame(() => {
      const textarea = document.getElementById("profile-editor-code");
      if (!(textarea instanceof HTMLTextAreaElement)) return;
      textarea.focus();
      textarea.setSelectionRange(caret, caret);
    });
  };

  const currentUserProfile: DirectoryProfile | null = userId
    ? {
      id: userId,
      username: profile.username || "Du",
      display_name: profile.display_name || profile.username || "Du",
      avatar_url: profile.avatar_url,
      status: profile.status,
    }
    : null;
  const rpgPlayerOptions = [
    ...(currentUserProfile ? [currentUserProfile] : []),
    ...directoryProfiles,
  ];
  const profilesById = new Map(
    directoryProfiles.map((profile) => [profile.id, profile]),
  );
  if (currentUserProfile) {
    profilesById.set(currentUserProfile.id, currentUserProfile);
  }
  const selectedBulletinAuthor = selectedBulletinPost
    ? profilesById.get(selectedBulletinPost.user_id)
    : undefined;
  const selectedBulletinRpg = selectedBulletinPost?.rpg_id
    ? rpgs.find((rpg) => rpg.id === selectedBulletinPost.rpg_id)
    : undefined;
  const normalizedProfileCode = (editorCode ?? "").trim();
  const hasCustomProfile =
    normalizedProfileCode !== "" &&
    normalizedProfileCode !== DEFAULT_EDITOR_CODE.trim();
  const showAboutMe = !hasCustomProfile && Boolean((profile.bio ?? "").trim());
  const savedFriendIds = new Set(friendships.map((friendship) => friendship.friend_id));
  const friendSearchTerm = friendSearch.trim().toLowerCase();
  const filteredFriends = directoryProfiles.filter((profile) => {
    const matchesSearch =
      `${profile.display_name} ${profile.username}`
        .toLowerCase()
        .includes(friendSearchTerm);
    return matchesSearch && (friendSearchTerm !== "" || savedFriendIds.has(profile.id));
  });
  const newMessageCandidates = [
    ...(currentUserProfile ? [currentUserProfile] : []),
    ...directoryProfiles,
  ].filter((candidate) =>
    `${candidate.display_name} ${candidate.username}`
      .toLowerCase()
      .includes(newMessageSearch.trim().toLowerCase()),
  );
  const filteredPosts = bulletinPosts
    .filter((post) => {
      const author = profilesById.get(post.user_id);
      return (
        post.category === activeFilter &&
        `${post.title} ${post.content} ${author?.display_name ?? ""} ${author?.username ?? ""}`
          .toLowerCase()
          .includes(boardSearch.trim().toLowerCase())
      );
    })
    .sort(
      (left, right) =>
        Number(pinnedPosts.includes(right.id)) -
        Number(pinnedPosts.includes(left.id)),
    );
  const filteredCharacters = characters.filter((character) =>
    `${character.name} ${character.title}`
      .toLowerCase()
      .includes(vaultSearch.toLowerCase()),
  );
  const filteredFrames = frames.filter((frame) =>
    frame.name.toLowerCase().includes(frameSearch.toLowerCase()),
  );
  const conversationSummaries = new Map<
    string,
    { profile: DirectoryProfile; lastMessage: MessageRow; unreadCount: number }
  >();
  for (const message of inboxMessages) {
    const peerId = message.sender_id === userId ? message.receiver_id : message.sender_id;
    const peer = profilesById.get(peerId);
    if (!peer) continue;
    const summary = conversationSummaries.get(peerId);
    if (summary) {
      if (message.receiver_id === userId && !message.read_at) {
        summary.unreadCount += 1;
      }
    } else {
      conversationSummaries.set(peerId, {
        profile: peer,
        lastMessage: message,
        unreadCount:
          message.receiver_id === userId && !message.read_at ? 1 : 0,
      });
    }
  }
  const activeCommunityGroup = communityGroups.find((group) => group.id === activeCommunityGroupId);
  const activeCommunityMessages = communityMessages
    .filter((message) => message.group_id === activeCommunityGroupId)
    .slice()
    .reverse();
  const visibleConversations =
    activeMessageTab === "Einzelchats"
      ? [...conversationSummaries.values()]
      : [];
  const unreadMessages = inboxMessages.filter(
    (message) => message.receiver_id === userId && !message.read_at,
  );
  const rpgFolders = Array.from(new Set(rpgs.map((rpg) => rpg.folder_name))).map(
    (name) => ({
      name,
      count: rpgs.filter((rpg) => rpg.folder_name === name).length,
      items: rpgs.filter((rpg) => rpg.folder_name === name),
    }),
  );
  const existingRpgFolders = rpgFolders.map((folder) => folder.name);
  const selectableRpgFolders = Array.from(
    new Set(["Fantasy", "Honkai", "Genshin", ...existingRpgFolders]),
  ).filter((folderName) => folderName !== "Ohne Zuweisung");
  const activeRpg = activeRpgId
    ? rpgs.find((rpg) => rpg.id === activeRpgId)
    : undefined;
  const activeRpgIsOwner = activeRpg?.user_id === userId;
  const activeRpgIsMember =
    activeRpgIsOwner ||
    rpgMemberships.some((member) => member.rpg_id === activeRpgId);
  const activeRpgPlayerIds = Array.from(
    new Set([
      ...(activeRpg?.user_id ? [activeRpg.user_id] : []),
      ...activeRpgMembers
        .filter((member) => member.rpg_id === activeRpgId)
        .map((member) => member.user_id),
    ]),
  );
  const activeRpgApplications = rpgApplications.filter(
    (application) => application.rpg_id === activeRpgId,
  );
  const visibleRpgApplicationNotifications = rpgApplicationNotifications.filter(
    (application) =>
      userId &&
      rpgs.some(
        (rpg) => rpg.id === application.rpg_id && rpg.user_id === userId,
      ),
  );
  const selectedSheetRpgRole =
    characterSheetTarget?.kind === "rpg" && characterSheetTarget.id
      ? rpgRoles.find((role) => role.id === characterSheetTarget.id)
      : undefined;
  const selectedSheetRpg =
    characterSheetTarget?.kind === "rpg"
      ? rpgs.find((rpg) => rpg.id === characterSheetTarget.rpgId)
      : undefined;
  const selectedSheetRpgApplication = selectedSheetRpgRole
    ? rpgApplications.find(
        (application) =>
          application.role_id === selectedSheetRpgRole.id &&
          application.applicant_id === userId,
      )
    : undefined;
  const characterSheetApplicationMode =
    selectedSheetRpgRole?.is_open && selectedSheetRpg
      ? selectedSheetRpg.user_id === userId
        ? "preview"
        : "apply"
      : null;
  const characterSheetReadOnly =
    characterSheetTarget?.kind === "rpg" &&
    Boolean(characterSheetTarget.id) &&
    selectedSheetRpgRole?.user_id !== userId &&
    selectedSheetRpg?.user_id !== userId;
  const activeRpgAuthor = activeRpg
    ? profilesById.get(activeRpg.user_id)
    : undefined;
  const rpgSubtabs: { label: RpgSubtab; icon: LucideIcon }[] = [
    { label: "Posts", icon: Feather },
    { label: "Info", icon: FileText },
    { label: "Rollen", icon: Users },
    { label: "Kapitel", icon: BookOpen },
    { label: "Chat", icon: MessageCircle },
    { label: "Frames", icon: ImageIcon },
    { label: "Administration", icon: Settings },
  ];
  const activeRpgPosts = activeRpgId
    ? rpgPosts.filter((post) => post.rpg_id === activeRpgId)
    : [];
  const activeRpgRoles = rpgRoles.filter((role) => role.rpg_id === activeRpgId);
  const renderOpenRoleCard = (role: RpgRoleRow) => {
    const roleApplications = activeRpgApplications.filter(
      (application) => application.role_id === role.id,
    );
    const ownApplication = roleApplications.find(
      (application) => application.applicant_id === userId,
    );
    return (
      <article key={role.id} className={`${inset} space-y-2 p-2`}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              openCharacterSheet(
                { kind: "rpg", id: role.id, rpgId: role.rpg_id },
                role,
              )
            }
            className="flex min-w-0 flex-1 items-center gap-2 text-left hover:text-[#bfdbfe]"
          >
            {role.main_image_url && (
              <span
                aria-hidden="true"
                className="relative h-12 w-12 shrink-0 overflow-hidden border border-[#2f3e63]"
              >
                <CroppedImageLayer
                  value={role.main_image_url}
                  crop={readImageCrop(role.image_crops, "main")}
                />
              </span>
            )}
            <Avatar
              initials={role.name.slice(0, 2).toUpperCase()}
              imageUrl={role.avatar_url}
              crop={readImageCrop(role.image_crops, "avatar")}
              size="size-10"
            />
            <span className="min-w-0 flex-1">
              <strong className="block truncate" style={{ color: role.accent_color }}>
                {role.name}
              </strong>
              <span className="block truncate text-[10px] text-[#94a3b8]">
                {[role.title, role.age, role.gender].filter(Boolean).join(" · ") ||
                  role.bio ||
                  "Freie Rolle"}
              </span>
            </span>
            <Pencil size={13} className="shrink-0 text-[#94a3b8]" />
          </button>
          {activeRpgIsOwner ? (
            <RetroButton type="button" disabled className="cursor-not-allowed opacity-70">
              Bewerben (Vorschau für Spieler)
            </RetroButton>
          ) : ownApplication ? (
            <span className={`${raised} px-2 py-1 text-[9px] font-bold`}>
              {ownApplication.status === "pending"
                ? "Bewerbung ausstehend"
                : ownApplication.status === "accepted"
                  ? "Angenommen"
                  : "Abgelehnt"}
            </span>
          ) : (
            <RetroButton
              type="button"
              pressed
              onClick={() => openRpgApplication({ kind: "role", role })}
              className="font-black tracking-wide"
            >
              BEWERBEN
            </RetroButton>
          )}
        </div>
        {activeRpgIsOwner && roleApplications.length > 0 && (
          <div className="space-y-2 border-t border-[#2f3e63] pt-2">
            {roleApplications.map((application) => {
              const applicant = profilesById.get(application.applicant_id);
              const applicantName =
                applicant?.display_name || applicant?.username || "Lorelia-Mitglied";
              return (
                <div
                  key={application.id}
                  className={`${raised} flex flex-wrap items-center gap-2 p-2`}
                >
                  <Avatar
                    initials={applicantName.slice(0, 2).toUpperCase()}
                    imageUrl={applicant?.avatar_url}
                    size="size-8"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold">
                      {applicantName}{" "}
                      <span className="font-normal text-[#94a3b8]">
                        @{applicant?.username ?? "unbekannt"}
                      </span>
                    </p>
                    <p className="text-[10px] text-[#bfdbfe]">
                      Charakter:{" "}
                      {application.character_name ||
                        application.proposed_character_name ||
                        "Vault-Charakter nicht mehr verfügbar"}
                    </p>
                    {application.message && (
                      <p className="mt-1 whitespace-pre-wrap text-[10px] text-[#94a3b8]">
                        {application.message}
                      </p>
                    )}
                  </div>
                  {application.status === "pending" ? (
                    <div className="flex gap-1">
                      <RetroButton
                        pressed
                        onClick={() => void reviewRpgApplication(application, true)}
                      >
                        Annehmen
                      </RetroButton>
                      <RetroButton
                        onClick={() => void reviewRpgApplication(application, false)}
                      >
                        Ablehnen
                      </RetroButton>
                    </div>
                  ) : (
                    <span className="text-[9px] text-[#94a3b8]">
                      {application.status === "accepted" ? "Angenommen" : "Abgelehnt"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </article>
    );
  };
  const activePostRoles = activeRpgRoles.filter(
    (role) =>
      !role.is_open &&
      role.user_id === userId,
  );
  const activeRpgChapters = rpgChapters.filter(
    (chapter) => chapter.rpg_id === activeRpgId,
  );
  const activeRpgOocMessages = rpgOocMessages.filter(
    (message) => message.rpg_id === activeRpgId,
  );
  const getTabInfo = (tab: TabId) =>
    isRpgTab(tab)
      ? {
          label: rpgs.find((rpg) => rpg.id === tab.slice("rpg:".length))?.title ?? "RPG",
          icon: Gamepad2,
        }
      : tabInfo[tab];
  const selectedStory = stories.find((story) => story.id === selectedStoryId);
  const selectedStoryChapters = storyChapters
    .filter((chapter) => chapter.story_id === selectedStoryId)
    .sort((a, b) => a.position - b.position);
  const selectedStoryChapter =
    selectedStoryChapters.find(
      (chapter) => chapter.id === selectedStoryChapterId,
    ) ??
    selectedStoryChapters[0] ??
    null;
  const isStoryOwner = selectedStory?.author_id === userId;
  const hasStoryKudos = Boolean(
    selectedStory &&
      storyKudos.some(
        (kudos) =>
          kudos.story_id === selectedStory.id && kudos.user_id === userId,
      ),
  );
  const storyTagOptions = [
    ...new Set([
      "SFW",
      "NSFW",
      "Oneshot",
      "Mehrteilig",
      ...stories.flatMap((story) => story.tags),
    ]),
  ].sort((a, b) => a.localeCompare(b, "de"));
  const accessibleStories = stories.filter(
    (story) => story.is_published || story.author_id === userId,
  );
  const storyCategoryCounts = new Map([
    ["Alle", accessibleStories.length],
    ...storyCategories.map((category) => [
      category,
      accessibleStories.filter((story) => story.genre === category).length,
    ] as const),
  ]);
  const categoryStories = accessibleStories.filter(
    (story) => story.genre === storyCategoryFilter,
  );
  const storyFandomFolders = Array.from(
    categoryStories.reduce((folders, story) => {
      const fandom = story.fandom.trim() || "Eigenes Universum";
      folders.set(fandom, (folders.get(fandom) ?? 0) + 1);
      return folders;
    }, new Map<string, number>()),
    ([name, count]) => ({ name, count }),
  ).sort((a, b) => a.name.localeCompare(b.name, "de"));
  const visibleStoryFandomFolders = storyFandomFolders.filter((folder) =>
    folder.name.toLocaleLowerCase("de").includes(storyFandomSearch.trim().toLocaleLowerCase("de")),
  );
  const isDirectStoryCategory =
    storyCategoryFilter === "Original-Geschichten" ||
    storyCategoryFilter === "Gedichte & Kurzgeschichten";
  const isStoryFandomDirectory =
    storyCategoryFilter !== "Alle" &&
    !isDirectStoryCategory &&
    selectedStoryFandom === null &&
    !showAllCategoryStories;
  const visibleStories = accessibleStories.filter((story) => {
    const author = profilesById.get(story.author_id);
    const searchable = [
      story.title,
      story.description,
      story.fandom,
      story.genre,
      story.tags.join(" "),
      author?.display_name,
      author?.username,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return (
      searchable.includes(storySearch.trim().toLowerCase()) &&
      (storyCategoryFilter === "Alle" ||
        story.genre === storyCategoryFilter) &&
      (selectedStoryFandom === null ||
        (story.fandom.trim() || "Eigenes Universum") === selectedStoryFandom) &&
      (storyTagFilter === "Alle" ||
        story.tags.some(
          (tag) => tag.toLowerCase() === storyTagFilter.toLowerCase(),
        ))
    );
  });
  const profileDisplayName =
    profile.display_name || userEmail.split("@")[0] || "Lorelia";
  const characterSheetOwnerId =
    characterSheetTarget?.kind === "rpg"
      ? selectedSheetRpgRole?.user_id ?? userId
      : userId;
  const characterSheetOwnerProfile = characterSheetOwnerId
    ? profilesById.get(characterSheetOwnerId)
    : undefined;
  const characterSheetPlayerName =
    characterSheetOwnerId === userId
      ? profileDisplayName
      : characterSheetOwnerProfile?.display_name ||
        characterSheetOwnerProfile?.username ||
        "Unbekannter Spieler";
  const characterSheetPlayerAvatar =
    characterSheetOwnerId === userId
      ? profile.avatar_url
      : characterSheetOwnerProfile?.avatar_url ?? null;
  const characterSheetRpgTitle =
    characterSheetTarget?.kind === "rpg"
      ? rpgs.find((rpg) => rpg.id === characterSheetTarget.rpgId)?.title ?? "RPG"
      : null;
  const selectedPostRole = activePostRoles.find(
    (role) => role.id === postRoleId,
  );
  const selectedPostCharacter = selectedPostRole?.character_id
    ? characters.find((character) => character.id === selectedPostRole.character_id)
    : undefined;
  const frameRoleInfo: FrameRoleInfo = selectedPostRole
    ? {
        name: selectedPostRole.name,
        title: selectedPostRole.title,
        main_image_url: selectedPostRole.main_image_url,
        avatar_url: selectedPostRole.avatar_url,
        age: selectedPostRole.age,
        gender: selectedPostRole.gender,
      }
    : selectedPostCharacter
      ? {
          name: selectedPostCharacter.name,
          title: selectedPostCharacter.title,
          main_image_url: selectedPostCharacter.main_image_url,
          avatar_url: selectedPostCharacter.avatar_url,
          age: selectedPostCharacter.age,
          gender: selectedPostCharacter.gender,
        }
      : {
          name: profileDisplayName,
          title: "",
          main_image_url: profile.avatar_url ?? "",
          avatar_url: profile.avatar_url ?? "",
          age: "",
          gender: "",
        };
  const framePreviewRoleInfo = selectedPostRole
    ? frameRoleInfo
    : FRAME_PREVIEW_ROLE;
  const profileHandle = profile.username ? `@${profile.username}` : "@lorelia";
  const profileInitials =
    profileDisplayName
      .split(/\s+/)
      .map((part) => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "LO";

  const handleMenuItem = async (label: string) => {
    if (label === "Mein Profil") openTab("profile");
    if (label === "Einstellungen") openTab("settings");
    if (label === "Vault" || label === "Meine Rollen") {
      openRightSidebar("vault");
    }
    if (label === "Bulletin Board") {
      openLeftSidebar("board");
    }
    setProfileMenuOpen(false);
    if (label === "Abmelden" && supabase) {
      try {
        const { error } = await supabase.auth.signOut();
        if (error) setDataError(error.message);
      } catch (error: unknown) {
        setDataError(
          error instanceof Error
            ? error.message
            : "Du konntest nicht abgemeldet werden.",
        );
      }
    }
  };

  if (authLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#0c0f17] font-[Arial] text-[#eef2ff]">
        <div className={`${raised} flex items-center gap-3 px-5 py-4`}>
          <Moon size={20} className="text-[#60a5fa]" />
          <span>Verbindung zu Lorelia wird hergestellt ...</span>
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="min-h-screen bg-[#0c0f17] px-3 py-8 font-[Arial] text-[#eef2ff] sm:px-6">
        <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl flex-col justify-center">
          <header className="mb-5 flex items-center justify-center gap-3">
            <span className="relative text-[#60a5fa] drop-shadow-[0_0_8px_#2563eb]">
              <Moon size={34} />
              <Star size={10} className="absolute -right-1 -top-1 fill-[#60a5fa]" />
              <Star size={7} className="absolute -left-1 top-0 fill-[#bfdbfe]" />
            </span>
            <h1
              className="bg-gradient-to-b from-[#eef2ff] via-[#bfdbfe] to-[#60a5fa] bg-clip-text text-2xl font-black italic tracking-[0.18em] text-transparent sm:text-3xl"
              style={{
                textShadow: "2px 2px 0 #07090e, 0 0 10px rgba(37,99,235,0.75)",
              }}
            >
              LORELIA
            </h1>
          </header>

          <div className="grid overflow-hidden border-2 border-t-[#2f3e63] border-l-[#2f3e63] border-r-[#07090e] border-b-[#07090e] bg-[#161d2e] shadow-[0_18px_55px_rgba(0,0,0,0.45)] md:grid-cols-[1.05fr_0.95fr]">
            <section className="relative flex min-h-72 flex-col justify-between overflow-hidden border-b border-[#2f3e63] bg-[#111827] p-6 md:border-b-0 md:border-r">
              <div
                className="pointer-events-none absolute inset-0 opacity-40"
                style={{
                  backgroundImage:
                    "linear-gradient(90deg, rgba(47,62,99,0.28) 1px, transparent 1px), linear-gradient(rgba(47,62,99,0.28) 1px, transparent 1px)",
                  backgroundSize: "10px 10px",
                }}
              />
              <div className="relative">
                <span className="mb-3 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#60a5fa]">
                  <Star size={12} /> Dein nächstes Kapitel beginnt hier
                </span>
                <h2 className="max-w-md text-2xl font-bold leading-tight text-[#eef2ff] sm:text-3xl">
                  Ein Ort für Welten, die ihr gemeinsam erschafft.
                </h2>
                <p className="mt-3 max-w-md text-sm leading-6 text-[#94a3b8]">
                  Verwalte deine RPGs, Figuren und Nachrichten an einem
                  geschützten Ort — und finde zurück in deine Geschichten.
                </p>
              </div>
              <div className="relative mt-8 flex items-center gap-2 border-t border-[#2f3e63] pt-3 text-[10px] text-[#94a3b8]">
                <Shield size={13} className="text-[#60a5fa]" />
                Deine Inhalte bleiben mit deinem Konto verknüpft.
              </div>
            </section>

            <section className="bg-[#0c0f17] p-5 sm:p-7">
              <div className="mb-4 flex border-b border-[#2f3e63]">
                {(["login", "register"] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => {
                      setAuthMode(mode);
                      setAuthError("");
                      setAuthMessage("");
                    }}
                    aria-pressed={authMode === mode}
                    className={`border-2 border-b-0 px-4 py-2 text-xs font-bold ${
                      authMode === mode
                        ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] bg-[#2563eb] text-[#eef2ff]"
                        : "border-t-[#2f3e63] border-l-[#2f3e63] border-r-[#07090e] bg-[#161d2e] text-[#94a3b8]"
                    }`}
                  >
                    {mode === "login" ? "Anmelden" : "Konto erstellen"}
                  </button>
                ))}
              </div>

              <h2 className="text-xl font-bold">
                {authMode === "login" ? "Willkommen zurück" : "Werde Teil von Lorelia"}
              </h2>
              <p className="mb-4 mt-1 text-xs text-[#94a3b8]">
                {authMode === "login"
                  ? "Melde dich an, um deine Geschichten fortzusetzen."
                  : "Erstelle ein Konto und beginne dein nächstes RPG."}
              </p>

              {!isSupabaseConfigured && (
                <div
                  role="alert"
                  className="mb-3 border border-[#f87171] bg-[#351a22] p-2 text-[11px] leading-5 text-[#fecaca]"
                >
                  Die Supabase-Projekt-URL ist noch nicht konfiguriert. Trage
                  die Projekt-URL in <code>.env.local</code> ein; die Anmeldung
                  wird danach freigeschaltet.
                </div>
              )}
              {authError && (
                <div role="alert" className="mb-3 border border-[#f87171] bg-[#351a22] p-2 text-[11px] text-[#fecaca]">
                  {authError}
                </div>
              )}
              {authMessage && (
                <div role="status" className="mb-3 border border-[#60a5fa] bg-[#14213a] p-2 text-[11px] text-[#bfdbfe]">
                  {authMessage}
                </div>
              )}

              <form onSubmit={submitAuth} className="space-y-3">
                {authMode === "register" && (
                  <label className="block text-xs font-semibold">
                    Benutzername
                    <input
                      required
                      value={authUsername}
                      onChange={(event) => setAuthUsername(event.target.value)}
                      autoComplete="username"
                      className={`${inset} mt-1 h-10 w-full px-3 font-normal outline-none focus:border-[#60a5fa]`}
                      placeholder="Dein Schreibname"
                    />
                  </label>
                )}
                <label className="block text-xs font-semibold">
                  E-Mail-Adresse
                  <input
                    required
                    type="email"
                    value={authEmail}
                    onChange={(event) => setAuthEmail(event.target.value)}
                    autoComplete="email"
                    className={`${inset} mt-1 h-10 w-full px-3 font-normal outline-none focus:border-[#60a5fa]`}
                    placeholder="name@example.com"
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Passwort
                  <input
                    required
                    type="password"
                    minLength={8}
                    value={authPassword}
                    onChange={(event) => setAuthPassword(event.target.value)}
                    autoComplete={authMode === "login" ? "current-password" : "new-password"}
                    className={`${inset} mt-1 h-10 w-full px-3 font-normal outline-none focus:border-[#60a5fa]`}
                    placeholder="Mindestens 8 Zeichen"
                  />
                </label>
                <button
                  type="submit"
                  disabled={!isSupabaseConfigured || authBusy}
                  className="flex h-10 w-full items-center justify-center gap-2 border-2 border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] px-3 text-sm font-bold text-[#eef2ff] hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {authBusy
                    ? "Bitte warten ..."
                    : authMode === "login"
                      ? "Anmelden"
                      : "Registrieren"}
                </button>
              </form>
              <p className="mt-4 text-center text-[10px] text-[#64748b]">
                Mit dem Fortfahren akzeptierst du die Community-Regeln von Lorelia.
              </p>
            </section>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0c0f17] font-[Arial] text-[11px] text-[#eef2ff]">
      <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col border-x border-[#2f3e63] bg-[#0c0f17] shadow-[0_0_12px_rgba(0,0,0,0.55)]">
        <header
          className="relative z-50 flex h-14 shrink-0 items-center gap-2 border-b border-[#2f3e63] bg-[#161d2e] px-3"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(47,62,99,0.2) 1px, transparent 1px), linear-gradient(rgba(47,62,99,0.2) 1px, transparent 1px)",
            backgroundSize: "8px 8px",
          }}
        >
          <div className="relative shrink-0">
            <IconButton
              icon={PanelLeft}
              label={leftOpen ? "Freundesleiste schließen" : "Freundesleiste öffnen"}
              pressed={leftOpen}
              onClick={toggleLeftSidebar}
            />
            {friendships.length > 0 && (
              <span className="pointer-events-none absolute -right-1 -top-1 flex min-w-[17px] items-center justify-center border border-[#2f3e63] bg-[#ef4444] px-1 text-[9px] font-bold text-[#eef2ff] shadow-sm">
                {friendships.length}
              </span>
            )}
          </div>
          <button
            onClick={() => openTab("start")}
            className={`${raised} flex h-10 items-center gap-2 px-3 text-sm font-extrabold sm:px-4`}
          >
            <span className="relative flex items-center text-[#60a5fa] drop-shadow-[0_0_7px_#2563eb]">
              <Moon size={21} />
              <Star size={8} className="absolute -right-1 -top-1 fill-[#60a5fa]" />
              <Star size={6} className="absolute -left-1 top-0 fill-[#bfdbfe]" />
            </span>
            <span
              className="bg-gradient-to-b from-[#eef2ff] via-[#bfdbfe] to-[#60a5fa] bg-clip-text text-base font-black italic tracking-[0.16em] text-transparent sm:text-xl"
              style={{
                textShadow: "2px 2px 0 #07090e, 0 0 9px rgba(37,99,235,0.75)",
              }}
            >
              LORELIA
            </span>
          </button>
          <RetroButton
            pressed={activeTab === "rpgs"}
            onClick={() => openTab("rpgs")}
            className="flex h-10 items-center gap-2 px-3 text-sm hover:bg-[#2563eb] hover:text-[#eef2ff] sm:px-4 sm:text-base"
          >
            <Gamepad2 size={14} /> RPGs
          </RetroButton>
          <RetroButton
            pressed={activeTab === "messages"}
            onClick={openInbox}
            className="flex h-10 items-center gap-2 px-3 text-sm hover:bg-[#2563eb] hover:text-[#eef2ff] sm:px-4 sm:text-base"
          >
            <Mail size={14} /> PNs
            {unreadMessages.length > 0 && (
              <span className="flex size-5 items-center justify-center border border-[#f87171] bg-[#ef4444] text-[10px] font-bold text-[#eef2ff]">
                {unreadMessages.length > 99 ? "99+" : unreadMessages.length}
              </span>
            )}
          </RetroButton>

          <div className="ml-auto flex shrink-0 items-center gap-1">
            <div className="relative">
              <IconButton
                icon={Bell}
                label="Benachrichtigungen"
                className="relative"
                pressed={notificationsOpen}
                aria-expanded={notificationsOpen}
                onClick={() => {
                  const opening = !notificationsOpen;
                  setNotificationsOpen(opening);
                  if (opening) {
                    setProfileMenuOpen(false);
                    setLeftOpen(false);
                    setRightOpen(false);
                  }
                }}
              >
                {unreadMessages.length + visibleRpgApplicationNotifications.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex min-w-4 items-center justify-center border border-[#2f3e63] bg-[#ef4444] px-1 text-[9px] font-bold text-[#eef2ff]">
                    {unreadMessages.length + visibleRpgApplicationNotifications.length > 99
                      ? "99+"
                      : unreadMessages.length + visibleRpgApplicationNotifications.length}
                  </span>
                )}
              </IconButton>
              {notificationsOpen && (
                <div
                  role="dialog"
                  aria-label="Benachrichtigungen"
                  className={`${raised} absolute right-0 top-full z-50 mt-1 w-[min(340px,calc(100vw-24px))] p-2 shadow-[2px_2px_8px_rgba(0,0,0,0.45)]`}
                >
                  <div className="mb-2 flex items-center gap-2 border-b border-[#2f3e63] pb-2">
                    <strong className="flex-1">Benachrichtigungen</strong>
                    <button
                      onClick={() => void markAllNotificationsRead()}
                      disabled={unreadMessages.length === 0}
                      className="text-[10px] text-[#93c5fd] hover:text-[#eef2ff] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Nachrichten als gelesen markieren
                    </button>
                  </div>
                  <div className="max-h-72 space-y-1 overflow-y-auto">
                    {rpgNotificationError && (
                      <p role="alert" className="p-2 text-[10px] text-[#fecaca]">
                        RPG-Bewerbungen: {rpgNotificationError}
                      </p>
                    )}
                    {visibleRpgApplicationNotifications.slice(0, 20).map((application) => {
                      const applicant = profilesById.get(application.applicant_id);
                      const rpg = rpgs.find((item) => item.id === application.rpg_id);
                      const applicantName =
                        applicant?.display_name || applicant?.username || "Jemand";
                      return (
                        <button
                          key={application.id}
                          onClick={() => {
                            setNotificationsOpen(false);
                            void joinAndOpenRpg(application.rpg_id).then((opened) => {
                              if (opened) {
                                setRpgSubtabsById((current) => ({
                                  ...current,
                                  [application.rpg_id]: application.role_id
                                    ? "Rollen"
                                    : "Info",
                                }));
                              }
                            });
                          }}
                          className={`${inset} flex w-full items-start gap-2 p-2 text-left hover:border-[#60a5fa]`}
                        >
                          <Avatar
                            initials={applicantName.slice(0, 2).toUpperCase()}
                            size="size-8"
                            imageUrl={applicant?.avatar_url}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block font-bold">
                              Neue RPG-Bewerbung von {applicantName}
                            </span>
                            <span className="block truncate text-[#94a3b8]">
                              {rpg?.title || "RPG"} ·{" "}
                              {application.character_name ||
                                application.proposed_character_name ||
                                "Charakter"}
                            </span>
                            <span className="mt-1 block text-[9px] text-[#64748b]">
                              {new Date(application.created_at).toLocaleString("de-DE")}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                    {unreadMessages.slice(0, 20).map((message) => {
                      const sender = profilesById.get(message.sender_id);
                      if (!sender) return null;
                      return (
                        <button
                          key={message.id}
                          onClick={() => openChat(sender)}
                          className={`${inset} flex w-full items-start gap-2 p-2 text-left hover:border-[#60a5fa]`}
                        >
                          <Avatar
                            initials={(sender.display_name || sender.username)
                              .slice(0, 2)
                              .toUpperCase()}
                            size="size-8"
                            imageUrl={sender.avatar_url}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block font-bold">
                              Neue Nachricht von {sender.display_name || sender.username}
                            </span>
                            <span className="block truncate text-[#94a3b8]">
                              {message.content}
                            </span>
                            <span className="mt-1 block text-[9px] text-[#64748b]">
                              {new Date(message.created_at).toLocaleString("de-DE")}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                    {unreadMessages.length === 0 &&
                      visibleRpgApplicationNotifications.length === 0 && (
                      <p className="p-3 text-center text-[#94a3b8]">
                        Keine neuen Benachrichtigungen.
                      </p>
                      )}
                  </div>
                </div>
              )}
            </div>
            <div className="relative">
              <button
                onClick={() => {
                  const opening = !profileMenuOpen;
                  setProfileMenuOpen(opening);
                  if (opening) {
                    setNotificationsOpen(false);
                    setLeftOpen(false);
                    setRightOpen(false);
                  }
                }}
                aria-expanded={profileMenuOpen}
                aria-label="Profilmenü öffnen"
                className={`${raised} flex size-8 items-center justify-center`}
              >
                <Avatar initials={profileInitials} size="size-6" />
              </button>
              {profileMenuOpen && (
                <div className={`absolute right-0 top-full z-50 mt-1 w-52 p-1 shadow-[2px_2px_5px_rgba(45,48,65,0.25)] ${raised}`}>
                  <div className="mb-1 border-b border-[#2f3e63] px-2 py-1 font-bold">
                    {profileDisplayName}{" "}
                    <span className="font-normal text-[#94a3b8]">{profileHandle}</span>
                  </div>
                  {menuItems.map(({ label, icon: Icon }) => (
                    <button
                      key={label}
                      onClick={() => void handleMenuItem(label)}
                      className="flex w-full items-center gap-2 px-2 py-1.5 text-left hover:bg-[#2563eb] hover:text-[#eef2ff]"
                    >
                      <Icon size={13} />
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <IconButton
              icon={PanelRight}
              label={rightOpen ? "Atelier schließen" : "Atelier öffnen"}
              pressed={rightOpen}
              onClick={toggleRightSidebar}
            />
          </div>
        </header>

        {activeRpg &&
          rpgSocialPanelMount &&
          createPortal(
            <div className="mx-auto w-full max-w-[1100px] space-y-3">
        <section className={`${raised} space-y-3 p-3`}>
          <header className="flex flex-wrap items-center gap-2">
            <div className="mr-auto">
              <h2 className="font-bold">Gesuche</h2>
              <p className="text-[10px] text-[#94a3b8]">
                Offene Rollen und Bewerbungen für {activeRpg.title}
              </p>
            </div>
            {activeRpgIsOwner && (
              <RetroButton
                onClick={() => void copyRpgInviteLink()}
                className="flex items-center gap-1"
              >
                <Copy size={12} /> Einladungslink kopieren
              </RetroButton>
            )}
            {activeRpgIsOwner && (
              <RetroButton
                onClick={() => {
                  setEditingRpgRequestId(null);
                  setRpgRequestTitleDraft("");
                  setRpgRequestDescriptionDraft("");
                  setShowRpgRequestForm((show) => !show);
                }}
                className="flex items-center gap-1"
              >
                <Plus size={12} /> Gesuch erstellen
              </RetroButton>
            )}
          </header>

          {(showRpgRequestForm || editingRpgRequestId) &&
            activeRpgIsOwner && (
              <form
                onSubmit={saveRpgRequest}
                className={`${inset} grid gap-2 p-3`}
              >
                <label className="grid gap-1 text-[10px] font-bold">
                  Gesuch / Rolle
                  <input
                    required
                    maxLength={120}
                    value={rpgRequestTitleDraft}
                    onChange={(event) =>
                      setRpgRequestTitleDraft(event.target.value)
                    }
                    className={`${raised} h-9 px-2 text-[11px] font-normal`}
                    placeholder="+ your role +"
                  />
                </label>
                <label className="grid gap-1 text-[10px] font-bold">
                  Beschreibung
                  <textarea
                    maxLength={2000}
                    rows={3}
                    value={rpgRequestDescriptionDraft}
                    onChange={(event) =>
                      setRpgRequestDescriptionDraft(event.target.value)
                    }
                    className={`${raised} resize-y p-2 text-[11px] font-normal`}
                    placeholder="Wen oder was sucht ihr?"
                  />
                </label>
                <div className="flex justify-end gap-2">
                  <RetroButton
                    type="button"
                    onClick={() => {
                      setShowRpgRequestForm(false);
                      setEditingRpgRequestId(null);
                    }}
                  >
                    Abbrechen
                  </RetroButton>
                  <RetroButton type="submit" pressed disabled={rpgRequestSaving}>
                    {rpgRequestSaving ? "Speichert ..." : "Speichern"}
                  </RetroButton>
                </div>
              </form>
            )}

          {(activeRpgIsOwner
            ? rpgRequests.filter((request) => request.rpg_id === activeRpg.id)
            : rpgRequests.filter(
                (request) => request.rpg_id === activeRpg.id && request.is_open,
              )
          ).map((request) => {
            const ownApplication = activeRpgApplications.find(
              (application) =>
                application.request_id === request.id &&
                application.applicant_id === userId,
            );
            const requestApplications = activeRpgApplications.filter(
              (application) => application.request_id === request.id,
            );
            return (
              <article
                key={request.id}
                className={`${inset} space-y-2 p-3`}
              >
                <div className="flex flex-wrap items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-[#bfdbfe]">{request.title}</h3>
                    {request.description && (
                      <p className="mt-1 whitespace-pre-wrap text-[11px] leading-5 text-[#94a3b8]">
                        {request.description}
                      </p>
                    )}
                  </div>
                  {activeRpgIsOwner ? (
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRpgRequestId(request.id);
                          setRpgRequestTitleDraft(request.title);
                          setRpgRequestDescriptionDraft(request.description);
                          setShowRpgRequestForm(false);
                        }}
                        className={`${raised} flex size-8 items-center justify-center`}
                        aria-label={`Gesuch ${request.title} bearbeiten`}
                      >
                        <Pencil size={13} />
                      </button>
                      <RetroButton
                        onClick={() =>
                          void setRpgRequestOpen(request, !request.is_open)
                        }
                      >
                        {request.is_open ? "Schließen" : "Wieder öffnen"}
                      </RetroButton>
                    </div>
                  ) : ownApplication ? (
                    <span className={`${raised} px-2 py-1 text-[10px] font-bold`}>
                      {ownApplication.status === "pending"
                        ? "Bewerbung ausstehend"
                        : ownApplication.status === "accepted"
                          ? "Angenommen"
                          : "Abgelehnt"}
                    </span>
                  ) : (
                    <RetroButton
                      pressed
                      onClick={() =>
                        openRpgApplication({ kind: "request", request })
                      }
                      className="shrink-0 font-black tracking-wide"
                    >
                      BEWERBEN
                    </RetroButton>
                  )}
                </div>
                {activeRpgIsOwner && requestApplications.length > 0 && (
                  <div className="space-y-2 border-t border-[#2f3e63] pt-2">
                    <h4 className="text-[10px] font-bold uppercase tracking-wide text-[#93c5fd]">
                      Bewerbungen ({requestApplications.length})
                    </h4>
                    {requestApplications.map((application) => {
                      const applicant = profilesById.get(application.applicant_id);
                      const applicantName =
                        applicant?.display_name ||
                        applicant?.username ||
                        "Lorelia-Mitglied";
                      return (
                        <div
                          key={application.id}
                          className={`${raised} flex flex-wrap items-center gap-2 p-2`}
                        >
                          <Avatar
                            initials={applicantName.slice(0, 2).toUpperCase()}
                            imageUrl={applicant?.avatar_url}
                            size="size-8"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-bold">
                              {applicantName}{" "}
                              <span className="font-normal text-[#94a3b8]">
                                @{applicant?.username ?? "unbekannt"}
                              </span>
                            </p>
                            <p className="text-[10px] text-[#bfdbfe]">
                              Charakter:{" "}
                              {application.character_name ||
                                application.proposed_character_name ||
                                "Vault-Charakter nicht mehr verfügbar"}
                            </p>
                            {application.message && (
                              <p className="mt-1 whitespace-pre-wrap text-[10px] text-[#94a3b8]">
                                {application.message}
                              </p>
                            )}
                          </div>
                          {application.status === "pending" ? (
                            <div className="flex gap-1">
                              <RetroButton
                                pressed
                                onClick={() =>
                                  void reviewRpgApplication(application, true)
                                }
                              >
                                Annehmen
                              </RetroButton>
                              <RetroButton
                                onClick={() =>
                                  void reviewRpgApplication(application, false)
                                }
                              >
                                Ablehnen
                              </RetroButton>
                            </div>
                          ) : (
                            <span className="text-[9px] text-[#94a3b8]">
                              {application.status === "accepted"
                                ? "Angenommen"
                                : "Abgelehnt"}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
          {!rpgRequests.some(
            (request) =>
              request.rpg_id === activeRpg.id &&
              (activeRpgIsOwner || request.is_open),
          ) && (
            <p className={`${inset} p-4 text-center text-[10px] text-[#94a3b8]`}>
              {activeRpgIsOwner
                ? "Noch keine Gesuche. Erstelle das erste Rollen-Gesuch."
                : "Aktuell gibt es keine offenen Gesuche."}
            </p>
          )}
        </section>

        <section className={`${raised} space-y-3 p-3`}>
          <header>
            <h2 className="font-bold">Spieler</h2>
            <p className="text-[10px] text-[#94a3b8]">
              {activeRpgPlayerIds.length}{" "}
              {activeRpgPlayerIds.length === 1 ? "Mitglied" : "Mitglieder"}
            </p>
          </header>
          <div className="grid gap-2 sm:grid-cols-2">
            {activeRpgPlayerIds.map((playerId) => {
              const player = profilesById.get(playerId);
              const isOwner = playerId === activeRpg.user_id;
              const name =
                player?.display_name ||
                player?.username ||
                (playerId === userId ? profileDisplayName : "Lorelia-Mitglied");
              const roles = activeRpgRoles.filter(
                (role) =>
                  role.user_id === playerId &&
                  (role.character_id !== null || !role.is_open),
              );
              return (
                <article key={playerId} className={`${inset} p-2`}>
                  <div className="flex items-center gap-2">
                    <Avatar
                      initials={name.slice(0, 2).toUpperCase()}
                      imageUrl={
                        player?.avatar_url ||
                        (playerId === userId ? profile.avatar_url : null)
                      }
                      size="size-10"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-bold">{name}</p>
                      <p className="truncate text-[10px] text-[#94a3b8]">
                        @{player?.username || (playerId === userId ? profile.username : "unbekannt")}
                      </p>
                    </div>
                    {isOwner && (
                      <span className="border border-[#60a5fa] bg-[#14213a] px-2 py-1 text-[9px] font-bold text-[#bfdbfe]">
                        Spielleitung
                      </span>
                    )}
                  </div>
                  {roles.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[#2f3e63] pt-2">
                      {roles.map((role) => (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() =>
                            openCharacterSheet(
                              { kind: "rpg", id: role.id, rpgId: role.rpg_id },
                              role,
                            )
                          }
                          className="flex items-center gap-1.5 border border-[#2f3e63] bg-[#161d2e] px-1.5 py-1 text-[9px] hover:border-[#60a5fa]"
                          title={`Steckbrief von ${role.name} öffnen`}
                        >
                          <Avatar
                            initials={role.name.slice(0, 2).toUpperCase()}
                            imageUrl={role.avatar_url}
                            crop={readImageCrop(role.image_crops, "avatar")}
                            size="size-5"
                          />
                          <span className="max-w-32 truncate">{role.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
            </div>,
            rpgSocialPanelMount,
          )}

        <nav
          role="tablist"
          aria-label="Geöffnete Bereiche"
          className="flex h-9 shrink-0 items-end gap-1 border-b border-[#2f3e63] bg-[#161d2e] px-2 pt-1"
        >
          {tabs.map((tab) => {
            const { label, icon: Icon } = getTabInfo(tab);
            const isActive = activeTab === tab;
            return (
              <div
                key={tab}
                className={`flex h-7 items-center gap-2 border-2 border-b-0 px-2 ${
                  isActive
                    ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] bg-[#2563eb] text-[#eef2ff]"
                    : "border-t-[#2f3e63] border-l-[#2f3e63] border-r-[#07090e] bg-[#161d2e]"
                }`}
              >
                <button
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveTab(tab);
                    setCharacterSheetTarget(null);
                    setCharacterSheetDraft(null);
                    setCharacterSheetEditing(false);
                  }}
                  className="flex h-full items-center gap-1.5 whitespace-nowrap"
                >
                  <Icon size={13} />
                  {label}
                </button>
                <button
                  onClick={() => closeTab(tab)}
                  aria-label={`${label} schließen`}
                  className="flex size-4 items-center justify-center hover:bg-[#161d2e]"
                >
                  <X size={12} />
                </button>
              </div>
            );
          })}
          <button
            onClick={() => openTab("messages")}
            aria-label="Nachrichten-Tab öffnen"
            className="mb-1 flex size-6 items-center justify-center border border-transparent hover:border-[#2f3e63]"
          >
            <Plus size={14} />
          </button>
        </nav>

        <div className="relative flex min-h-[calc(100vh-92px)] flex-1 overflow-hidden bg-[#0c0f17]">
          <section className="min-w-0 flex-1 overflow-y-auto p-3 sm:p-4">
            {(dataLoading || dataError || messageError || inboxError || threadError || actionMessage) && (
              <div className="mx-auto mb-3 max-w-[1100px] space-y-2" aria-live="polite">
                {dataLoading && (
                  <div className={`${raised} px-3 py-2 text-[#94a3b8]`}>
                    Deine Lorelia-Daten werden geladen ...
                  </div>
                )}
                {dataError && (
                  <div role="alert" className="border border-[#f87171] bg-[#351a22] px-3 py-2 text-[#fecaca]">
                    Supabase: {dataError}
                  </div>
                )}
                {messageError && (
                  <div role="alert" className="border border-[#f87171] bg-[#351a22] px-3 py-2 text-[#fecaca]">
                    Nachrichten: {messageError}
                  </div>
                )}
                {inboxError && (
                  <div role="alert" className="border border-[#f87171] bg-[#351a22] px-3 py-2 text-[#fecaca]">
                    Posteingang: {inboxError}
                  </div>
                )}
                {threadError && (
                  <div role="alert" className="border border-[#f87171] bg-[#351a22] px-3 py-2 text-[#fecaca]">
                    Chat: {threadError}
                  </div>
                )}
                {actionMessage && (
                  <div role="status" className="border border-[#60a5fa] bg-[#14213a] px-3 py-2 text-[#bfdbfe]">
                    {actionMessage}
                  </div>
                )}
              </div>
            )}
            {characterSheetTarget && characterSheetDraft ? (
              characterSheetEditing ? (
                <CharacterSheetEditor
                  draft={characterSheetDraft}
                  playerOptions={
                    characterSheetTarget.kind === "rpg" &&
                    selectedSheetRpg?.user_id === userId
                      ? rpgPlayerOptions
                      : undefined
                  }
                  selectedPlayerId={characterSheetPlayerId}
                  onPlayerChange={setCharacterSheetPlayerId}
                  onChange={(changes) =>
                    setCharacterSheetDraft((current) =>
                      current ? { ...current, ...changes } : current,
                    )
                  }
                  onSubmit={saveCharacterSheet}
                  onCancel={cancelCharacterSheetEdit}
                  saving={characterSheetSaving}
                  error={characterSheetError}
                  codeMode={characterSheetCodeMode}
                  onCodeModeChange={setCharacterSheetCodeMode}
                />
              ) : (
                <CharacterSheetView
                  draft={characterSheetDraft}
                  playerName={characterSheetPlayerName}
                  playerAvatar={characterSheetPlayerAvatar}
                  rpgTitle={characterSheetRpgTitle}
                  canEdit={!characterSheetReadOnly}
                  applicationMode={characterSheetApplicationMode}
                  applicationStatus={selectedSheetRpgApplication?.status ?? null}
                  onBack={backFromCharacterSheet}
                  onEdit={() => {
                    setCharacterSheetError("");
                    setCharacterSheetEditing(true);
                  }}
                  onOpenRpg={() => {
                    const target = characterSheetTarget;
                    if (target.kind === "rpg") {
                      backFromCharacterSheet();
                      void joinAndOpenRpg(target.rpgId);
                    }
                  }}
                  onApply={() => {
                    if (selectedSheetRpgRole) {
                      openRpgApplication({
                        kind: "role",
                        role: selectedSheetRpgRole,
                      });
                    }
                  }}
                />
              )
            ) : (
              <>
            {activeTab === "start" && (
              <div className="mx-auto max-w-[1100px] space-y-3">
                <section className={`${raised} flex items-center gap-3 p-4`}>
                  <Avatar initials={profileInitials} size="size-14" imageUrl={profile.avatar_url} />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase text-[#94a3b8]">Lorelia Dashboard</p>
                    <h1 className="truncate text-lg font-bold sm:text-xl">Willkommen zurück, {profileDisplayName}</h1>
                  </div>
                </section>

                <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-7">
                  {[
                    { label: "RPGs", icon: BookOpen, action: () => openTab("rpgs") },
                    { label: "Geschichten", icon: Feather, action: () => openTab("stories") },
                    { label: "PNs", icon: Mail, action: openInbox },
                    { label: "Mein Profil", icon: Users, action: () => openTab("profile") },
                    { label: "Vault", icon: Shield, action: () => openRightSidebar("vault") },
                    { label: "FAQ & Guides", icon: FileText, action: () => openTab("guide") },
                    { label: "Einstellungen", icon: Settings, action: () => openTab("settings") },
                  ].map(({ label, icon: Icon, action }) => (
                    <button key={label} onClick={action} className={`${raised} flex min-h-20 flex-col items-center justify-center gap-2 p-2 text-center hover:bg-[#202b44]`}>
                      <Icon size={20} className="text-[#60a5fa]" />
                      <span className="text-[11px] font-bold sm:text-xs">{label}</span>
                    </button>
                  ))}
                </section>

                <section className={`${raised} p-3`}>
                  <div className="mb-3 flex items-center gap-2">
                    <h2 className="flex-1 font-bold">Neuigkeiten</h2>
                    <div className="flex items-center gap-1">
                      <IconButton
                        icon={ChevronRight}
                        label="Vorherige Neuigkeit"
                        onClick={() => setDashboardNewsIndex((current) => (current - 1 + dashboardNews.length) % dashboardNews.length)}
                        className="rotate-180"
                        disabled={dashboardNews.length < 2}
                      />
                      <span className="min-w-12 text-center text-[11px] text-[#94a3b8]">
                        {dashboardNews.length === 0
                          ? "0/0"
                          : `${dashboardNewsIndex + 1}/${dashboardNews.length}`}
                      </span>
                      <IconButton
                        icon={ChevronRight}
                        label="Nächste Neuigkeit"
                        onClick={() => setDashboardNewsIndex((current) => (current + 1) % dashboardNews.length)}
                        disabled={dashboardNews.length < 2}
                      />
                    </div>
                  </div>
                  {dashboardNewsLoading && (
                    <p className="py-3 text-[11px] text-[#94a3b8]">
                      Neuigkeiten werden geladen ...
                    </p>
                  )}
                  {dashboardNewsError && (
                    <p role="alert" className="mb-3 text-[11px] text-[#fca5a5]">
                      {dashboardNewsError}
                    </p>
                  )}
                  {!dashboardNewsLoading && dashboardNews.length === 0 && (
                    <p className="py-3 text-[11px] text-[#94a3b8]">
                      Noch keine Neuigkeiten vorhanden.
                    </p>
                  )}
                  {dashboardNews[dashboardNewsIndex] && (
                    <article className={`${inset} p-4`}>
                      <time className="text-[10px] font-bold text-[#60a5fa]">{dashboardNews[dashboardNewsIndex].date}</time>
                      <h3 className="mt-1 font-bold">{dashboardNews[dashboardNewsIndex].title}</h3>
                      <p className="mt-2 line-clamp-3 text-[12px] leading-5 text-[#cbd5e1]">{dashboardNews[dashboardNewsIndex].text}</p>
                      <button onClick={() => setSelectedNews(dashboardNews[dashboardNewsIndex])} className="mt-3 text-[11px] font-bold text-[#93c5fd] hover:text-white">Weiterlesen</button>
                    </article>
                  )}
                  {isAdmin && (
                    <RetroButton
                      className="mt-3 flex items-center gap-1.5"
                      onClick={() => {
                        if (showCreateNews) {
                          resetDashboardNewsForm();
                        } else {
                          setEditingDashboardNewsId(null);
                          setNewsTitle("");
                          setNewsDate("");
                          setNewsText("");
                          setDashboardNewsError("");
                          setShowCreateNews(true);
                        }
                      }}
                    >
                      <Plus size={13} /> Neue Ankündigung
                    </RetroButton>
                  )}
                  {isAdmin && showCreateNews && (
                    <form onSubmit={saveDashboardNews} className={`${inset} mt-3 space-y-2 p-3`}>
                      <h3 className="text-[12px] font-bold">
                        {editingDashboardNewsId
                          ? "Ankündigung bearbeiten"
                          : "Neue Ankündigung"}
                      </h3>
                      <input value={newsTitle} onChange={(event) => setNewsTitle(event.target.value)} maxLength={120} placeholder="Titel" className={`${inset} w-full px-3 py-2 text-[12px] outline-none`} />
                      <input value={newsDate} onChange={(event) => setNewsDate(event.target.value)} maxLength={80} placeholder="Datum" className={`${inset} w-full px-3 py-2 text-[12px] outline-none`} />
                      <textarea value={newsText} onChange={(event) => setNewsText(event.target.value)} maxLength={5000} rows={5} placeholder="Text der Ankündigung" className={`${inset} w-full resize-y px-3 py-2 text-[12px] outline-none`} />
                      <div className="flex flex-wrap gap-2">
                        <RetroButton
                          type="submit"
                          disabled={dashboardNewsSaving || !newsTitle.trim() || !newsText.trim()}
                          className="flex items-center gap-1.5"
                        >
                          <Send size={13} />
                          {dashboardNewsSaving
                            ? "Speichert ..."
                            : editingDashboardNewsId
                              ? "Änderungen speichern"
                              : "Veröffentlichen"}
                        </RetroButton>
                        {editingDashboardNewsId && (
                          <RetroButton
                            type="button"
                            disabled={dashboardNewsSaving}
                            onClick={resetDashboardNewsForm}
                          >
                            Abbrechen
                          </RetroButton>
                        )}
                      </div>
                    </form>
                  )}
                </section>

                <div className="grid gap-3 lg:grid-cols-2">
                  <section className={`${raised} p-3`}>
                    <h2 className="mb-3 font-bold">Letzte Nachrichten</h2>
                    <div className="space-y-1">
                      {[...conversationSummaries.values()].slice(0, 5).map(({ profile: peer, lastMessage, unreadCount }) => (
                        <button key={peer.id} onClick={() => openChat(peer)} className={`${inset} flex w-full items-center gap-2 p-2 text-left hover:border-[#60a5fa]`}>
                          <Avatar initials={(peer.display_name || peer.username).slice(0, 2).toUpperCase()} size="size-9" imageUrl={peer.avatar_url} />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <strong className="truncate text-[12px]">{peer.display_name || peer.username}</strong>
                              {unreadCount > 0 && <span className="flex size-5 items-center justify-center border border-[#f87171] bg-[#ef4444] text-[9px]">{unreadCount > 9 ? "9+" : unreadCount}</span>}
                            </span>
                            <span className="block truncate text-[11px] text-[#94a3b8]">{lastMessage.sender_id === userId ? "Du: " : ""}{lastMessage.content}</span>
                          </span>
                        </button>
                      ))}
                      {[...conversationSummaries.values()].length === 0 && <p className={`${inset} p-5 text-center text-[11px] text-[#94a3b8]`}>Noch keine Nachrichten.</p>}
                    </div>
                  </section>

                  <section className={`${raised} p-3`}>
                    <h2 className="mb-3 font-bold">Benachrichtigungen</h2>
                    <div className="space-y-1">
                      {unreadMessages.slice(0, 5).map((message) => {
                        const sender = profilesById.get(message.sender_id);
                        return (
                          <button key={message.id} onClick={() => sender && openChat(sender)} className={`${inset} w-full p-2 text-left hover:border-[#60a5fa]`}>
                            <strong className="block text-[12px]">Neue Nachricht von {sender?.display_name || sender?.username || "Lorelia"}</strong>
                            <span className="block truncate text-[11px] text-[#94a3b8]">{message.content}</span>
                            <time className="mt-1 block text-[9px] text-[#64748b]">{new Date(message.created_at).toLocaleString("de-DE")}</time>
                          </button>
                        );
                      })}
                      {unreadMessages.length === 0 && <p className={`${inset} p-5 text-center text-[11px] text-[#94a3b8]`}>Keine neuen Benachrichtigungen.</p>}
                    </div>
                  </section>
                </div>

                {selectedNews && (
                  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#07090e]/80 p-4" role="dialog" aria-modal="true" aria-label={selectedNews.title}>
                    <article className={`${raised} max-h-[70vh] w-full max-w-xl overflow-y-auto p-4`}>
                      <div className="mb-3 flex items-start gap-2">
                        <div className="flex-1">
                          <time className="text-[10px] font-bold text-[#60a5fa]">{selectedNews.date}</time>
                          <h2 className="mt-1 font-bold">{selectedNews.title}</h2>
                        </div>
                        <IconButton icon={X} label="Neuigkeit schließen" onClick={() => setSelectedNews(null)} />
                      </div>
                      <p className="whitespace-pre-wrap text-[12px] leading-6 text-[#cbd5e1]">{selectedNews.text}</p>
                      {dashboardNewsError && (
                        <p role="alert" className="mt-3 text-[11px] text-[#fca5a5]">
                          {dashboardNewsError}
                        </p>
                      )}
                      {isAdmin && (
                        <div className="mt-4 flex flex-wrap gap-2 border-t border-[#2f3e63] pt-3">
                          <RetroButton
                            type="button"
                            disabled={dashboardNewsSaving}
                            onClick={() => startEditingDashboardNews(selectedNews)}
                            className="flex items-center gap-1.5"
                          >
                            <Pencil size={13} /> Bearbeiten
                          </RetroButton>
                          <RetroButton
                            type="button"
                            disabled={dashboardNewsSaving}
                            onClick={() => void deleteDashboardNews(selectedNews)}
                            className="flex items-center gap-1.5"
                          >
                            <Trash2 size={13} /> Löschen
                          </RetroButton>
                        </div>
                      )}
                    </article>
                  </div>
                )}
              </div>
            )}
            {activeTab === "rpgs" && (
              <div className="mx-auto max-w-[1100px]">
                <div className="mb-3 flex items-center gap-2">
                  <h1 className="text-lg font-bold">RPGs</h1>
                  <div className="ml-auto flex gap-1">
                    <RetroButton
                      onClick={() => setShowRpgForm((show) => !show)}
                      className="flex items-center gap-1.5"
                    >
                      <Plus size={13} /> Neues RPG
                    </RetroButton>
                    <IconButton icon={LayoutGrid} label="Ansicht wechseln" />
                    <IconButton icon={MoreHorizontal} label="Weitere Aktionen" />
                  </div>
                </div>
                {showRpgForm && (
                  <form
                    onSubmit={saveRpg}
                    className={`${raised} mb-3 grid gap-2 p-3 sm:grid-cols-2`}
                  >
                    <h2 className="font-bold sm:col-span-2">Neues RPG anlegen</h2>
                    <label className="flex flex-col gap-1 font-semibold">
                      Titel
                      <input
                        required
                        maxLength={160}
                        value={newRpgTitle}
                        onChange={(event) => setNewRpgTitle(event.target.value)}
                        className={`${inset} h-8 px-2 font-normal`}
                      />
                    </label>
                    <label className="flex flex-col gap-1 font-semibold">
                      Ordner
                      <select
                        value={newRpgFolder}
                        onChange={(event) => setNewRpgFolder(event.target.value)}
                        className={`${raised} h-8 px-2 font-normal`}
                      >
                        <option value="Ohne Zuweisung">Ohne Zuweisung</option>
                        {selectableRpgFolders.map((folderName) => (
                          <option key={folderName} value={folderName}>
                            {folderName}
                          </option>
                        ))}
                        <option value="__new_folder__">+ Neuen Ordner anlegen</option>
                      </select>
                    </label>
                    {newRpgFolder === "__new_folder__" && (
                      <label className="flex flex-col gap-1 font-semibold">
                        Neuer Ordnername
                        <input
                          required
                          maxLength={120}
                          value={newRpgFolderName}
                          onChange={(event) => setNewRpgFolderName(event.target.value)}
                          className={`${inset} h-8 px-2 font-normal`}
                        />
                      </label>
                    )}
                    <ImagePickerField
                      label="RPG-Cover"
                      value={newRpgCoverUrl}
                      crop={newRpgCoverCrop}
                      format="square"
                      onValueChange={setNewRpgCoverUrl}
                      onCropChange={setNewRpgCoverCrop}
                    />
                    <label className="flex flex-col gap-1 font-semibold sm:col-span-2">
                      Beschreibung
                      <textarea
                        value={newRpgDescription}
                        onChange={(event) => setNewRpgDescription(event.target.value)}
                        className={`${inset} min-h-16 p-2 font-normal`}
                      />
                    </label>
                    <div className="flex gap-2 sm:col-span-2">
                      <RetroButton type="submit" disabled={rpgSaving}>
                        {rpgSaving ? "Speichert ..." : "Speichern"}
                      </RetroButton>
                      <RetroButton type="button" onClick={() => setShowRpgForm(false)}>
                        Abbrechen
                      </RetroButton>
                    </div>
                  </form>
                )}
                <div className="mb-3 flex max-w-[520px]">
                  <SearchField
                    placeholder="RPGs durchsuchen"
                    value={rpgSearch}
                    onChange={setRpgSearch}
                  />
                </div>
                <div className="space-y-2">
                  {rpgFolders.map((folder) => {
                    const isCollapsed = collapsedFolders.includes(folder.name);
                    const folderItems = folder.items.filter((item) =>
                      `${item.title} ${folder.name} ${item.description}`
                        .toLowerCase()
                        .includes(rpgSearch.toLowerCase()),
                    );
                    return (
                      <section key={folder.name}>
                        <button
                          onClick={() => {
                            setSelectedFolder(folder.name);
                            toggleFolder(folder.name);
                          }}
                          aria-expanded={!isCollapsed}
                          className={`flex min-h-10 w-full items-center gap-2 border-2 px-2 text-left font-bold ${
                            selectedFolder === folder.name
                              ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff]"
                              : raised
                          }`}
                        >
                          <ChevronDown
                            size={14}
                            className={isCollapsed ? "-rotate-90" : ""}
                          />
                          <Folder size={15} />
                          <span className="flex-1">{folder.name}</span>
                          <span className="border border-[#2f3e63] bg-[#0c0f17] px-1.5 py-0.5 text-[10px]">
                            {folder.count}
                          </span>
                          <MoreHorizontal size={15} />
                        </button>
                        {!isCollapsed && (
                          <div className="space-y-1 px-3 pb-1 pt-1">
                            {folderItems.map((item) => (
                              <div
                                key={item.id}
                                className={`${raised} flex min-h-16 w-full items-stretch`}
                              >
                                <button
                                  onClick={() => void joinAndOpenRpg(item.id)}
                                  className="flex min-w-0 flex-1 items-center gap-2 p-1.5 text-left hover:bg-[#202b44]"
                                >
                                  <span
                                    className="relative flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden border border-[#2f3e63] bg-[#0c0f17]"
                                  >
                                    {item.cover_url && (
                                      <CroppedImageLayer
                                        value={item.cover_url}
                                        crop={readImageCrop(item.image_crops, "cover")}
                                      />
                                    )}
                                    {!item.cover_url && <BookOpen size={16} />}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate font-semibold">{item.title}</span>
                                    <span className="block truncate text-[10px] text-[#94a3b8]">
                                      {item.user_id === userId
                                        ? item.description || folder.name
                                        : `Mitglied · ${item.description || folder.name}`}
                                    </span>
                                  </span>
                                  <ChevronRight size={13} />
                                </button>
                                <div className="relative flex shrink-0 border-l border-[#2f3e63]">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenRpgMenuId((current) =>
                                        current === item.id ? null : item.id,
                                      );
                                      setOpenRpgFolderMenuId(null);
                                      setRpgFolderDraft("");
                                    }}
                                    aria-label={`Aktionen für RPG ${item.title}`}
                                    aria-haspopup="true"
                                    aria-expanded={openRpgMenuId === item.id}
                                    title="RPG-Aktionen"
                                    className="flex w-9 items-center justify-center text-[#94a3b8] hover:bg-[#202b44] hover:text-[#eef2ff]"
                                  >
                                    <MoreVertical size={16} />
                                  </button>
                                  {openRpgMenuId === item.id && (
                                    <div
                                      role="dialog"
                                      aria-label={`Aktionen für ${item.title}`}
                                      className={`${raised} absolute right-0 top-full z-40 mt-1 w-56 space-y-1 p-1.5 shadow-[2px_2px_10px_rgba(0,0,0,0.6)]`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenRpgMenuId(null);
                                          void joinAndOpenRpg(item.id);
                                        }}
                                        className="flex w-full items-center gap-2 px-2 py-2 text-left hover:bg-[#202b44]"
                                      >
                                        <BookOpen size={14} />
                                        RPG öffnen
                                      </button>
                                      {item.user_id === userId && (
                                        <>
                                          <button
                                            type="button"
                                            aria-expanded={openRpgFolderMenuId === item.id}
                                            onClick={() => {
                                              setOpenRpgFolderMenuId((current) =>
                                                current === item.id ? null : item.id,
                                              );
                                              setRpgFolderDraft("");
                                            }}
                                            className="flex w-full items-center gap-2 border-t border-[#2f3e63] px-2 py-2 text-left hover:bg-[#202b44]"
                                          >
                                            <Folder size={14} />
                                            Ordner wechseln
                                            <ChevronRight
                                              size={13}
                                              className={`ml-auto ${
                                                openRpgFolderMenuId === item.id
                                                  ? "rotate-90"
                                                  : ""
                                              }`}
                                            />
                                          </button>
                                          {openRpgFolderMenuId === item.id && (
                                            <div className="space-y-1 border-t border-[#2f3e63] py-1">
                                              <div className="max-h-28 space-y-0.5 overflow-y-auto">
                                                {Array.from(
                                                  new Set([
                                                    "Ohne Zuweisung",
                                                    "Fantasy",
                                                    "Honkai",
                                                    "Genshin",
                                                    ...existingRpgFolders,
                                                  ]),
                                                )
                                                  .filter(
                                                    (folderName) =>
                                                      folderName !== item.folder_name,
                                                  )
                                                  .map((folderName) => (
                                                    <button
                                                      key={folderName}
                                                      type="button"
                                                      disabled={rpgMovingIds.includes(item.id)}
                                                      onClick={() =>
                                                        void moveRpgToFolder(item, folderName)
                                                      }
                                                      className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-[10px] hover:bg-[#202b44] disabled:opacity-50"
                                                    >
                                                      <Folder size={12} />
                                                      {folderName}
                                                    </button>
                                                  ))}
                                              </div>
                                              <form
                                                onSubmit={(event) => {
                                                  event.preventDefault();
                                                  void moveRpgToFolder(item, rpgFolderDraft);
                                                }}
                                                className="flex gap-1 border-t border-[#2f3e63] px-1 pt-2"
                                              >
                                                <input
                                                  required
                                                  maxLength={80}
                                                  aria-label="Neuen RPG-Ordner eingeben"
                                                  placeholder="Neuer Ordner ..."
                                                  value={rpgFolderDraft}
                                                  onChange={(event) =>
                                                    setRpgFolderDraft(event.target.value)
                                                  }
                                                  className={`${inset} h-7 min-w-0 flex-1 px-1.5 text-[10px]`}
                                                />
                                                <button
                                                  type="submit"
                                                  disabled={
                                                    rpgMovingIds.includes(item.id) ||
                                                    !rpgFolderDraft.trim()
                                                  }
                                                  className={`${raised} px-2 text-[10px] disabled:opacity-50`}
                                                >
                                                  {rpgMovingIds.includes(item.id)
                                                    ? "..."
                                                    : "OK"}
                                                </button>
                                              </form>
                                            </div>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() => void deleteRpg(item)}
                                            disabled={rpgDeletingIds.includes(item.id)}
                                            className="flex w-full items-center gap-2 border-t border-[#2f3e63] px-2 py-2 text-left text-[#fca5a5] hover:bg-[#351a22] disabled:opacity-50"
                                          >
                                            <Trash2 size={14} />
                                            {rpgDeletingIds.includes(item.id)
                                              ? "Wird gelöscht ..."
                                              : "RPG löschen"}
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    );
                  })}
                  {!dataLoading && rpgFolders.length === 0 && (
                    <div className={`${inset} p-5 text-center text-[#94a3b8]`}>
                      Noch keine RPGs gespeichert. Lege dein erstes RPG mit dem Ordner-Button an.
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeRpgId && (
              <div className="mx-auto w-full max-w-[1100px] space-y-3">
                {activeRpg ? (
                  <>
                    <div className="flex items-center gap-1 text-[11px] text-[#94a3b8]">
                      <button
                        onClick={() => openTab("rpgs")}
                        className="flex items-center gap-1 hover:text-[#eef2ff]"
                      >
                        <ArrowLeft size={13} /> RPGs
                      </button>
                      <ChevronRight size={12} />
                      <span className="truncate font-semibold text-[#eef2ff]">
                        {activeRpg.title}
                      </span>
                    </div>
                    <header className={`${raised} overflow-hidden`}>
                      <div
                        className="relative h-52 overflow-hidden border-b border-[#2f3e63] bg-[#1f2b44]"
                      >
                        {activeRpg.banner_url && (
                          <CroppedImageLayer
                            value={activeRpg.banner_url}
                            crop={readImageCrop(activeRpg.image_crops, "banner")}
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0f17] via-[#0c0f17]/20 to-transparent" />
                        <div className="absolute bottom-3 left-32 right-3">
                          <p className="text-[10px] uppercase tracking-widest text-[#93c5fd]">
                            {activeRpg.folder_name}
                          </p>
                          <h1 className="truncate text-xl font-bold text-[#eef2ff] sm:text-2xl">
                            {activeRpg.title}
                          </h1>
                        </div>
                        <div
                          className="absolute -bottom-8 left-4 flex size-24 items-center justify-center overflow-hidden border-2 border-[#60a5fa] bg-[#161d2e] text-[#94a3b8] shadow-[3px_3px_0_#07090e]"
                        >
                          {activeRpg.cover_url && (
                            <CroppedImageLayer
                              value={activeRpg.cover_url}
                              crop={readImageCrop(activeRpg.image_crops, "cover")}
                            />
                          )}
                          {!activeRpg.cover_url && <BookOpen size={30} />}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 bg-[#0c0f17] px-3 pb-2 pt-10 sm:px-4">
                        <Avatar
                          initials={(activeRpgAuthor?.display_name ||
                            activeRpgAuthor?.username ||
                            (activeRpgIsOwner ? profileDisplayName : "RPG"))
                            .slice(0, 2)
                            .toUpperCase()}
                          imageUrl={
                            activeRpgAuthor?.avatar_url ||
                            (activeRpgIsOwner ? profile.avatar_url : null)
                          }
                          size="size-7"
                        />
                        <span className="mr-auto text-[10px] text-[#94a3b8]">
                          von{" "}
                          <strong className="text-[#eef2ff]">
                            {activeRpgAuthor?.display_name ||
                              activeRpgAuthor?.username ||
                              (activeRpgIsOwner ? profileDisplayName : "Lorelia")}
                          </strong>
                          {" · "}
                          <time dateTime={activeRpg.created_at}>
                            {new Date(activeRpg.created_at).toLocaleDateString("de-DE")}
                          </time>
                        </span>
                        <span className={`${raised} px-2 py-1 text-[9px] font-bold`}>
                          {activeRpg.age_rating}
                        </span>
                        <span className={`${raised} px-2 py-1 text-[9px]`}>
                          {activeRpg.visibility === "public" ? "Öffentlich" : "Privat"}
                        </span>
                        {!activeRpgIsMember && (
                          <RetroButton
                            onClick={() => void joinAndOpenRpg(activeRpg.id)}
                            className="flex items-center gap-1"
                          >
                            <Plus size={12} /> Beitreten
                          </RetroButton>
                        )}
                        {activeRpg.description && (
                          <p className="w-full border-t border-[#2f3e63] pt-2 text-[11px] text-[#94a3b8]">
                            {activeRpg.description}
                          </p>
                        )}
                      </div>
                    </header>

                    <div ref={setRpgSocialPanelMount} />

                    <nav
                      role="tablist"
                      aria-label="RPG-Bereiche"
                      className="flex gap-1 overflow-x-auto border-b border-[#2f3e63] bg-[#161d2e] p-1"
                    >
                      {rpgSubtabs.map(({ label, icon: Icon }) => (
                        <button
                          key={label}
                          role="tab"
                          aria-selected={activeRpgSubtab === label}
                          onClick={() => setActiveRpgSubtab(label)}
                          className={`flex shrink-0 items-center gap-1.5 border-2 px-2 py-1.5 text-[10px] font-bold ${
                            activeRpgSubtab === label
                              ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff]"
                              : raised
                          }`}
                        >
                          <Icon size={13} />
                          {label}
                        </button>
                      ))}
                    </nav>

                    {(activeRpgError || rpgPostsError) && (
                      <div role="alert" className="border border-[#f87171] bg-[#351a22] px-3 py-2 text-[10px] text-[#fecaca]">
                        {activeRpgError || rpgPostsError}
                      </div>
                    )}

                    {activeRpgSubtab === "Posts" && (
                      <div className="space-y-2">
                        {rpgPostsLoading && activeRpgPosts.length === 0 && (
                          <div className={`${raised} p-3 text-[#94a3b8]`}>
                            Beiträge werden geladen ...
                          </div>
                        )}
                        {activeRpgPosts.map((post) => {
                          const character = characters.find(
                            (item) => item.id === post.character_id,
                          );
                          const rpgCharacterRole = activeRpgRoles.find(
                            (role) => role.id === post.role_id,
                          ) ?? activeRpgRoles.find(
                            (role) => role.character_id === post.character_id,
                          );
                          const authorProfile =
                            post.user_id === userId
                              ? null
                              : profilesById.get(post.user_id);
                          const authorName =
                            character?.name ||
                            rpgCharacterRole?.name ||
                            (post.user_id === userId
                              ? profileDisplayName
                              : authorProfile?.display_name ||
                                authorProfile?.username ||
                                "Lorelia");
                          const avatarUrl =
                            character?.avatar_url ||
                            rpgCharacterRole?.avatar_url ||
                            (post.user_id === userId
                              ? profile.avatar_url
                              : authorProfile?.avatar_url);
                          const avatarCrop = character
                            ? readImageCrop(character.image_crops, "avatar")
                            : rpgCharacterRole
                              ? readImageCrop(rpgCharacterRole.image_crops, "avatar")
                              : post.user_id === userId
                                ? readImageCrop(profile.image_crops, "avatar")
                                : DEFAULT_IMAGE_CROP;
                          return (
                            <article key={post.id} className={`${raised} overflow-hidden`}>
                              <header className="flex items-center gap-2 border-b border-[#2f3e63] bg-[#161d2e] px-2 py-1.5">
                                <Avatar
                                  initials={authorName.slice(0, 2).toUpperCase()}
                                  imageUrl={avatarUrl}
                                  crop={avatarCrop}
                                />
                                <strong className="min-w-0 flex-1 truncate">{authorName}</strong>
                                <time
                                  dateTime={post.created_at}
                                  className="shrink-0 text-[10px] text-[#94a3b8]"
                                >
                                  {new Date(post.created_at).toLocaleString("de-DE")}
                                </time>
                              </header>
                              <iframe
                                title={`Beitrag von ${authorName}`}
                                srcDoc={post.rendered_html}
                                sandbox="allow-same-origin"
                                onLoad={(event) => {
                                  const document = event.currentTarget.contentDocument;
                                  if (document) {
                                    setRpgPostPreviewHeights((current) => ({
                                      ...current,
                                      [post.id]: Math.max(
                                        160,
                                        document.documentElement.scrollHeight,
                                        document.body?.scrollHeight ?? 0,
                                      ),
                                    }));
                                  }
                                }}
                                style={{ height: rpgPostPreviewHeights[post.id] ?? 160 }}
                                className={`${inset} w-full border-0 bg-[#0c0f17]`}
                              />
                            </article>
                          );
                        })}
                        {!rpgPostsLoading && activeRpgPosts.length === 0 && (
                          <div className={`${inset} p-5 text-center text-[#94a3b8]`}>
                            Noch keine Beiträge. Veröffentliche den ersten Post.
                          </div>
                        )}
                        {activeRpgIsMember ? (
                          <form
                            onSubmit={publishRpgPost}
                            className={`${raised} sticky bottom-0 z-10 grid gap-2 p-2 shadow-[0_-6px_16px_rgba(7,9,14,0.35)]`}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <Avatar
                                initials={
                                  (
                                    selectedPostCharacter?.name ||
                                    selectedPostRole?.name ||
                                    profileDisplayName
                                  )
                                    .slice(0, 2)
                                    .toUpperCase()
                                }
                                imageUrl={
                                  selectedPostCharacter?.avatar_url ||
                                  selectedPostRole?.avatar_url ||
                                  profile.avatar_url
                                }
                                size="size-8"
                              />
                              <select
                                aria-label="Rolle für den Post auswählen"
                                value={selectedPostRole?.id ?? ""}
                                onChange={(event) => setPostRoleId(event.target.value)}
                                className={`${raised} h-8 min-w-36 flex-1 px-2 text-[10px]`}
                              >
                                <option value="">Als du schreiben</option>
                                {activePostRoles.map((role) => (
                                <option
                                  key={role.id}
                                  value={role.id}
                                >
                                  {role.name}
                                  </option>
                                ))}
                              </select>
                              <select
                                aria-label="Design-Frame auswählen"
                                value={activeRpg.allow_frames ? postFrameId : ""}
                                disabled={!activeRpg.allow_frames}
                                onChange={(event) => setPostFrameId(event.target.value)}
                                className={`${raised} h-8 min-w-28 px-2 text-[10px] disabled:opacity-50`}
                              >
                                <option value="">
                                  {activeRpg.allow_frames ? "Ohne Frame" : "Frames deaktiviert"}
                                </option>
                                {activeRpg.allow_frames &&
                                  frames.map((frame) => (
                                    <option key={frame.id} value={frame.id}>
                                      {frame.name}
                                    </option>
                                  ))}
                              </select>
                              <button
                                type="button"
                                aria-expanded={postComposerExpanded}
                                aria-label={
                                  postComposerExpanded
                                    ? "Post-Editor einklappen"
                                    : "Post-Editor erweitern"
                                }
                                onClick={() =>
                                  setPostComposerExpanded((expanded) => !expanded)
                                }
                                className={`${raised} flex size-8 items-center justify-center`}
                              >
                                <ChevronDown
                                  size={14}
                                  className={postComposerExpanded ? "rotate-180" : ""}
                                />
                              </button>
                            </div>
                            <div className="flex items-end gap-2">
                              <textarea
                                required
                                maxLength={50000}
                                rows={postComposerExpanded ? 8 : 2}
                                value={postText}
                                onChange={(event) => setPostText(event.target.value)}
                                className={`${inset} min-h-10 min-w-0 flex-1 resize-y p-2 text-[11px] leading-5`}
                                placeholder="Post schreiben ..."
                              />
                              <RetroButton
                                type="submit"
                                disabled={rpgPostSaving || !postText.trim()}
                                className="flex h-9 shrink-0 items-center gap-1.5"
                              >
                                <Send size={13} />
                                {rpgPostSaving ? "..." : "Senden"}
                              </RetroButton>
                            </div>
                          </form>
                        ) : (
                          <div className={`${raised} flex items-center justify-between gap-2 p-3`}>
                            <span className="text-[11px] text-[#94a3b8]">
                              Tritt diesem RPG bei, um mitzuschreiben.
                            </span>
                            <RetroButton onClick={() => void joinAndOpenRpg(activeRpg.id)}>
                              Beitreten
                            </RetroButton>
                          </div>
                        )}
                      </div>
                    )}

                    {activeRpgSubtab === "Info" && (
                      <section className="relative w-full bg-[#0c0f17]">
                        {rpgInfoEditing ? (
                          <textarea
                            aria-label="RPG-Info HTML und CSS bearbeiten"
                            value={rpgInfoDraft}
                            onChange={(event) => setRpgInfoDraft(event.target.value)}
                            spellCheck={false}
                            className={`${inset} min-h-[65vh] w-full resize-y p-3 font-mono text-[11px] leading-5`}
                            placeholder="HTML/CSS für Story und Regeln ..."
                          />
                        ) : activeRpg.info_html ? (
                          <iframe
                            title={`Info-Seite von ${activeRpg.title}`}
                            srcDoc={`<style>html,body{min-height:100%;margin:0;background:#0c0f17;color:#eef2ff}</style>${activeRpg.info_html}`}
                            sandbox="allow-same-origin"
                            onLoad={(event) => {
                              rpgInfoPreviewObserver.current?.disconnect();
                              const document = event.currentTarget.contentDocument;
                              if (!document) return;
                              const measure = () => {
                                setRpgInfoPreviewHeight(
                                  Math.max(
                                    420,
                                    document.documentElement.scrollHeight,
                                    document.body?.scrollHeight ?? 0,
                                  ),
                                );
                              };
                              measure();
                              if (typeof ResizeObserver !== "undefined") {
                                const observer = new ResizeObserver(measure);
                                observer.observe(document.documentElement);
                                if (document.body) observer.observe(document.body);
                                rpgInfoPreviewObserver.current = observer;
                              }
                            }}
                            style={{ height: rpgInfoPreviewHeight }}
                            className="block w-full bg-[#0c0f17]"
                          />
                        ) : (
                          <div className={`${inset} min-h-48 p-6 text-center text-[#94a3b8]`}>
                            Für dieses RPG gibt es noch keine Info-Seite.
                          </div>
                        )}
                        {activeRpgIsOwner && (
                          <div className="fixed bottom-5 right-5 z-40 flex gap-2">
                            {rpgInfoEditing && (
                              <button
                                onClick={() => void saveRpgInfo()}
                                disabled={rpgInfoSaving}
                                aria-label="RPG-Info speichern"
                                className={`${raised} flex size-11 items-center justify-center bg-[#2563eb] text-[#eef2ff] disabled:opacity-50`}
                              >
                                <Check size={18} />
                              </button>
                            )}
                            <button
                              onClick={() => {
                                if (rpgInfoEditing) {
                                  setRpgInfoEditing(false);
                                } else {
                                  setRpgInfoDraft(activeRpg.info_html);
                                  setRpgInfoEditing(true);
                                }
                              }}
                              aria-label={
                                rpgInfoEditing ? "Info-Bearbeitung schließen" : "Info bearbeiten"
                              }
                              className={`${raised} flex size-11 items-center justify-center`}
                            >
                              {rpgInfoEditing ? <X size={18} /> : <Pencil size={18} />}
                            </button>
                          </div>
                        )}
                        <section className={`${raised} mx-auto mt-3 max-w-[1100px] space-y-2 p-3`}>
                          <h2 className="font-bold">Offene Rollen</h2>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {activeRpgRoles
                              .filter((role) => role.is_open)
                              .map(renderOpenRoleCard)}
                            {activeRpgRoles.every((role) => !role.is_open) && (
                              <p className="text-[10px] text-[#94a3b8]">
                                Aktuell gibt es keine freien Rollen.
                              </p>
                            )}
                          </div>
                        </section>
                      </section>
                    )}

                    {activeRpgSubtab === "Rollen" && (
                      <section className="space-y-3">
                        <div className="flex flex-wrap gap-2">
                          <RetroButton
                            onClick={() =>
                              activeRpgId &&
                              openCharacterSheet({
                                kind: "rpg",
                                id: null,
                                rpgId: activeRpgId,
                              })
                            }
                            disabled={!activeRpgIsMember}
                            className="flex items-center gap-1"
                          >
                            <Plus size={13} /> Rolle / Steckbrief anlegen
                          </RetroButton>
                          <RetroButton
                            onClick={() => setShowVaultRoleImport((show) => !show)}
                            disabled={!activeRpgIsMember}
                            className="flex items-center gap-1"
                          >
                            <Users size={13} /> Aus dem Vault
                          </RetroButton>
                        </div>
                        {showVaultRoleImport && (
                          <div className={`${raised} space-y-2 p-3`}>
                            <h2 className="font-bold">Rolle aus dem Vault importieren</h2>
                            {characters
                              .filter(
                                (character) =>
                                  !activeRpgRoles.some(
                                    (role) => role.character_id === character.id,
                                  ),
                              )
                              .map((character) => (
                                <button
                                  key={character.id}
                                  type="button"
                                  onClick={() => void importVaultCharacter(character)}
                                  disabled={rpgRoleSaving}
                                  className="flex w-full items-center gap-2 border border-[#2f3e63] p-2 text-left hover:bg-[#202b44]"
                                >
                                  <Avatar
                                    initials={character.name.slice(0, 2).toUpperCase()}
                                    imageUrl={character.avatar_url}
                                    crop={readImageCrop(character.image_crops, "avatar")}
                                  />
                                  <span className="min-w-0 flex-1 truncate">{character.name}</span>
                                  <Plus size={13} />
                                </button>
                              ))}
                            {characters.length === 0 && (
                              <p className="text-[10px] text-[#94a3b8]">
                                Dein Vault enthält noch keine Rollen.
                              </p>
                            )}
                          </div>
                        )}
                        {!activeRpgIsMember && (
                          <p className="text-[10px] text-[#94a3b8]">
                            Für die Rollenverwaltung musst du dem RPG beitreten.
                          </p>
                        )}
                        {(["Besetzte Rollen", "Offene / freie Rollen"] as const).map(
                          (group) => {
                            const open = group.startsWith("Offene");
                            const roles = activeRpgRoles.filter(
                              (role) => role.is_open === open,
                            );
                            return (
                              <section key={group} className={`${raised} p-3`}>
                                <h2 className="mb-2 font-bold">{group} ({roles.length})</h2>
                                <div className="grid gap-2 sm:grid-cols-2">
                                  {roles.map((role) =>
                                    open ? (
                                      renderOpenRoleCard(role)
                                    ) : (
                                    <button
                                      key={role.id}
                                      type="button"
                                      onClick={() =>
                                        openCharacterSheet(
                                          {
                                            kind: "rpg",
                                            id: role.id,
                                            rpgId: role.rpg_id,
                                          },
                                          role,
                                        )
                                      }
                                      className={`${inset} flex w-full items-center gap-2 p-2 text-left hover:border-[#60a5fa]`}
                                    >
                                      {role.main_image_url && (
                                        <span
                                          aria-hidden="true"
                                          className="relative h-12 w-12 shrink-0 overflow-hidden border border-[#2f3e63]"
                                        >
                                          <CroppedImageLayer
                                            value={role.main_image_url}
                                            crop={readImageCrop(role.image_crops, "main")}
                                          />
                                        </span>
                                      )}
                                      <Avatar
                                        initials={role.name.slice(0, 2).toUpperCase()}
                                        imageUrl={role.avatar_url}
                                        crop={readImageCrop(role.image_crops, "avatar")}
                                        size="size-10"
                                      />
                                      <div className="min-w-0">
                                        <h3
                                          className="truncate font-bold"
                                          style={{ color: role.accent_color }}
                                        >
                                          {role.name}
                                        </h3>
                                        <p className="truncate text-[10px] text-[#94a3b8]">
                                          {[role.title, role.age, role.gender]
                                            .filter(Boolean)
                                            .join(" · ") ||
                                            role.bio ||
                                            (open ? "Frei" : "Besetzt")}
                                        </p>
                                      </div>
                                      <Pencil size={13} className="ml-auto shrink-0" />
                                    </button>
                                    ),
                                  )}
                                  {roles.length === 0 && (
                                    <p className="text-[10px] text-[#64748b]">
                                      Noch keine Einträge.
                                    </p>
                                  )}
                                </div>
                              </section>
                            );
                          },
                        )}
                      </section>
                    )}

                    {activeRpgSubtab === "Kapitel" && (
                      <section className="space-y-2">
                        <div className="flex items-center">
                          <h2 className="flex-1 font-bold">Kapitel</h2>
                          <RetroButton
                            onClick={() => setShowRpgChapterForm((show) => !show)}
                            disabled={!activeRpgIsMember}
                            className="flex items-center gap-1"
                          >
                            <Plus size={13} /> Kapitel erstellen
                          </RetroButton>
                        </div>
                        {showRpgChapterForm && (
                          <form onSubmit={saveRpgChapter} className={`${raised} grid gap-2 p-3`}>
                            <input
                              required
                              maxLength={160}
                              value={newRpgChapterTitle}
                              onChange={(event) => setNewRpgChapterTitle(event.target.value)}
                              className={`${inset} h-8 px-2`}
                              placeholder="Kapitelname"
                            />
                            <textarea
                              value={newRpgChapterDescription}
                              onChange={(event) =>
                                setNewRpgChapterDescription(event.target.value)
                              }
                              className={`${inset} min-h-16 p-2`}
                              placeholder="Zusammenfassung / Beschreibung"
                            />
                            <RetroButton type="submit" disabled={rpgChapterSaving}>
                              {rpgChapterSaving ? "Speichert ..." : "Kapitel speichern"}
                            </RetroButton>
                          </form>
                        )}
                        <div className="space-y-2">
                          {activeRpgChapters.map((chapter, index) => (
                            <article
                              key={chapter.id}
                              className={`${raised} flex items-start gap-3 p-3`}
                            >
                              <span className="flex size-8 shrink-0 items-center justify-center border border-[#2f3e63] bg-[#0c0f17] font-bold text-[#60a5fa]">
                                {index + 1}
                              </span>
                              <div>
                                <h3 className="font-bold">{chapter.title}</h3>
                                {chapter.description && (
                                  <p className="mt-1 whitespace-pre-wrap text-[10px] text-[#94a3b8]">
                                    {chapter.description}
                                  </p>
                                )}
                              </div>
                            </article>
                          ))}
                          {activeRpgChapters.length === 0 && (
                            <div className={`${inset} p-5 text-center text-[10px] text-[#94a3b8]`}>
                              Noch keine Kapitel angelegt.
                            </div>
                          )}
                        </div>
                      </section>
                    )}

                    {activeRpgSubtab === "Chat" && (
                      <section className={`${raised} flex min-h-[60vh] flex-col`}>
                        <header className="border-b border-[#2f3e63] bg-[#161d2e] p-2 font-bold">
                          OOC-Gruppenchat · {activeRpg.title}
                        </header>
                        {activeRpgIsMember ? (
                          <>
                            <div className="flex-1 space-y-2 bg-[#0c0f17] p-3">
                              {activeRpgOocMessages.map((message) => {
                                const author = profilesById.get(message.user_id);
                                const name =
                                  message.user_id === userId
                                    ? profileDisplayName
                                    : author?.display_name || author?.username || "Lorelia";
                                return (
                                  <article key={message.id} className="flex gap-2">
                                    <Avatar
                                      initials={name.slice(0, 2).toUpperCase()}
                                      imageUrl={
                                        message.user_id === userId
                                          ? profile.avatar_url
                                          : author?.avatar_url
                                      }
                                      size="size-7"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-baseline gap-2">
                                        <strong className="text-[10px]">{name}</strong>
                                        <time className="text-[9px] text-[#64748b]">
                                          {new Date(message.created_at).toLocaleString("de-DE")}
                                        </time>
                                      </div>
                                      <p className="whitespace-pre-wrap break-words text-[11px] leading-5 text-[#cbd5e1]">
                                        {message.content}
                                      </p>
                                    </div>
                                  </article>
                                );
                              })}
                              {activeRpgOocMessages.length === 0 && (
                                <p className="text-center text-[10px] text-[#64748b]">
                                  Noch keine OOC-Nachrichten.
                                </p>
                              )}
                            </div>
                            <form onSubmit={sendRpgOocMessage} className="flex gap-2 border-t border-[#2f3e63] p-2">
                              <textarea
                                required
                                maxLength={10000}
                                rows={2}
                                value={rpgOocDraft}
                                onChange={(event) => setRpgOocDraft(event.target.value)}
                                className={`${inset} min-w-0 flex-1 resize-y p-2 text-[11px]`}
                                placeholder="Nachricht an die RPG-Gruppe ..."
                              />
                              <RetroButton
                                type="submit"
                                disabled={rpgOocSending || !rpgOocDraft.trim()}
                                className="flex items-center gap-1"
                              >
                                <Send size={13} /> Senden
                              </RetroButton>
                            </form>
                          </>
                        ) : (
                          <div className="p-5 text-center text-[11px] text-[#94a3b8]">
                            <p className="mb-2">Tritt dem RPG bei, um am OOC-Chat teilzunehmen.</p>
                            <RetroButton onClick={() => void joinAndOpenRpg(activeRpg.id)}>
                              Beitreten
                            </RetroButton>
                          </div>
                        )}
                      </section>
                    )}

                    {activeRpgSubtab === "Frames" && (
                      <section className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="flex-1 font-bold">Deine Design-Frames</h2>
                          <RetroButton
                            type="button"
                            onClick={() => {
                              setRightTab("frames");
                              setRightOpen(true);
                              setLeftOpen(false);
                              setProfileMenuOpen(false);
                              setNotificationsOpen(false);
                            }}
                            className="flex items-center gap-1.5"
                          >
                            <Folder size={13} /> Aus dem Vault
                          </RetroButton>
                          <RetroButton
                            type="button"
                            onClick={openNewFrameEditor}
                            className="flex items-center gap-1.5"
                          >
                            <Plus size={13} /> Neuer Frame
                          </RetroButton>
                        </div>
                        {!activeRpg.allow_frames && (
                          <div className={`${inset} p-3 text-[10px] text-[#94a3b8]`}>
                            Frames sind für dieses RPG deaktiviert.
                          </div>
                        )}
                        <div className="grid gap-3 md:grid-cols-2">
                          {frames.map((frame) => (
                            <article
                              key={frame.id}
                              className={`${raised} min-w-0 space-y-2 p-2`}
                            >
                              <header className="flex items-center gap-2">
                                {frame.preview_url && (
                                  <span
                                    aria-hidden="true"
                                    className="size-8 shrink-0 border border-[#2f3e63] bg-cover bg-center"
                                    style={{
                                      backgroundImage: `url("${frame.preview_url}")`,
                                    }}
                                  />
                                )}
                                <h3 className="min-w-0 flex-1 truncate font-bold">
                                  {frame.name}
                                </h3>
                                <div className="relative">
                                  <button
                                    type="button"
                                    aria-label={`Aktionen für Frame ${frame.name}`}
                                    aria-haspopup="true"
                                    aria-expanded={openFrameMenuId === frame.id}
                                    onClick={() =>
                                      setOpenFrameMenuId((current) =>
                                        current === frame.id ? null : frame.id,
                                      )
                                    }
                                    className={`${raised} flex size-8 items-center justify-center`}
                                  >
                                    <MoreVertical size={15} />
                                  </button>
                                  {openFrameMenuId === frame.id && (
                                    <div
                                      role="dialog"
                                      aria-label={`Aktionen für ${frame.name}`}
                                      className={`${raised} absolute right-0 top-full z-30 mt-1 w-48 p-1 shadow-[2px_2px_10px_rgba(0,0,0,0.6)]`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => openEditFrameEditor(frame)}
                                        className="flex w-full items-center gap-2 px-2 py-2 text-left hover:bg-[#202b44]"
                                      >
                                        <Pencil size={13} /> Bearbeiten
                                      </button>
                                      <button
                                        type="button"
                                        disabled={frameActionBusyIds.includes(frame.id)}
                                        onClick={() => void copyFrameToVault(frame)}
                                        className="flex w-full items-center gap-2 border-t border-[#2f3e63] px-2 py-2 text-left hover:bg-[#202b44] disabled:opacity-50"
                                      >
                                        <Copy size={13} /> In den Vault kopieren
                                      </button>
                                      <button
                                        type="button"
                                        disabled={frameActionBusyIds.includes(frame.id)}
                                        onClick={() => void deleteFrame(frame)}
                                        className="flex w-full items-center gap-2 border-t border-[#2f3e63] px-2 py-2 text-left text-[#fca5a5] hover:bg-[#351a22] disabled:opacity-50"
                                      >
                                        <Trash2 size={13} /> Löschen
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </header>
                              <iframe
                                title={`Live-Vorschau: ${frame.name}`}
                                srcDoc={renderPostWithFrame(
                                  frame.html_template,
                                  "Hier erscheint dein RPG-Post.",
                                  framePreviewRoleInfo.name,
                                  framePreviewRoleInfo,
                                )}
                                sandbox=""
                                className={`${inset} h-56 w-full border-0 bg-[#0c0f17]`}
                              />
                              <footer className="flex justify-end">
                                <RetroButton
                                  type="button"
                                  onClick={() => {
                                    setPostFrameId(frame.id);
                                    setSelectedFrameId(frame.id);
                                    setActiveRpgSubtab("Posts");
                                  }}
                                  disabled={!activeRpg.allow_frames}
                                >
                                  Für Posts auswählen
                                </RetroButton>
                              </footer>
                            </article>
                          ))}
                        </div>
                        {frames.length === 0 && (
                          <div className={`${inset} p-5 text-center text-[10px] text-[#94a3b8]`}>
                            Du hast noch keine Frames im Atelier angelegt.
                          </div>
                        )}
                      </section>
                    )}

                    {activeRpgSubtab === "Administration" && (
                      <section className={`${raised} space-y-3 p-3`}>
                        {activeRpgIsOwner ? (
                          <>
                            <h2 className="font-bold">RPG-Einstellungen</h2>
                            <label className="flex flex-col gap-1 text-[10px] font-bold">
                              RPG-Titel
                              <input
                                value={activeRpg.title}
                                onChange={(event) =>
                                  updateActiveRpg({ title: event.target.value })
                                }
                                className={`${inset} h-8 px-2 text-[11px] font-normal`}
                              />
                            </label>
                            <div className="grid gap-2 sm:grid-cols-2">
                              <ImagePickerField
                                label="RPG-Cover"
                                value={activeRpg.cover_url ?? ""}
                                crop={readImageCrop(activeRpg.image_crops, "cover")}
                                format="square"
                                onValueChange={(cover_url) =>
                                  updateActiveRpg({ cover_url: cover_url || null })
                                }
                                onCropChange={(crop) =>
                                  updateActiveRpg({
                                    image_crops: writeImageCrop(
                                      activeRpg.image_crops,
                                      "cover",
                                      crop,
                                    ),
                                  })
                                }
                              />
                              <ImagePickerField
                                label="RPG-Banner"
                                value={activeRpg.banner_url ?? ""}
                                crop={readImageCrop(activeRpg.image_crops, "banner")}
                                format="banner"
                                onValueChange={(banner_url) =>
                                  updateActiveRpg({ banner_url: banner_url || null })
                                }
                                onCropChange={(crop) =>
                                  updateActiveRpg({
                                    image_crops: writeImageCrop(
                                      activeRpg.image_crops,
                                      "banner",
                                      crop,
                                    ),
                                  })
                                }
                              />
                              <label className="flex flex-col gap-1 text-[10px] font-bold">
                                Sichtbarkeit
                                <select
                                  value={activeRpg.visibility}
                                  onChange={(event) => {
                                    if (
                                      event.target.value === "public" ||
                                      event.target.value === "private"
                                    ) {
                                      updateActiveRpg({
                                        visibility: event.target.value,
                                      });
                                    }
                                  }}
                                  className={`${raised} h-8 px-2 text-[11px] font-normal`}
                                >
                                  <option value="public">Öffentlich</option>
                                  <option value="private">Privat</option>
                                </select>
                              </label>
                              <label className="flex flex-col gap-1 text-[10px] font-bold">
                                Altersstufe
                                <select
                                  value={activeRpg.age_rating}
                                  onChange={(event) => {
                                    if (
                                      event.target.value === "SFW" ||
                                      event.target.value === "NSFW"
                                    ) {
                                      updateActiveRpg({
                                        age_rating: event.target.value,
                                      });
                                    }
                                  }}
                                  className={`${raised} h-8 px-2 text-[11px] font-normal`}
                                >
                                  <option value="SFW">SFW</option>
                                  <option value="NSFW">NSFW</option>
                                </select>
                              </label>
                            </div>
                            <label className="flex items-center gap-2 border-t border-[#2f3e63] pt-3 text-[11px]">
                              <input
                                type="checkbox"
                                checked={activeRpg.roles_public}
                                onChange={(event) =>
                                  updateActiveRpg({ roles_public: event.target.checked })
                                }
                              />
                              Rollen öffentlich anzeigen
                            </label>
                            <label className="flex items-center gap-2 text-[11px]">
                              <input
                                type="checkbox"
                                checked={activeRpg.allow_frames}
                                onChange={(event) =>
                                  updateActiveRpg({ allow_frames: event.target.checked })
                                }
                              />
                              Frames erlauben
                            </label>
                            <div className="flex flex-wrap justify-between gap-2 border-t border-[#2f3e63] pt-3">
                              <RetroButton
                                onClick={() => void saveRpgSettings()}
                                disabled={rpgSettingsSaving}
                              >
                                {rpgSettingsSaving ? "Speichert ..." : "Einstellungen speichern"}
                              </RetroButton>
                              <RetroButton
                                onClick={() => void deleteRpg(activeRpg)}
                                disabled={rpgDeletingIds.includes(activeRpg.id)}
                                className="flex items-center gap-1 text-[#fecaca]"
                              >
                                <Trash2 size={13} /> RPG löschen
                              </RetroButton>
                            </div>
                          </>
                        ) : (
                          <p className="text-[11px] text-[#94a3b8]">
                            Nur der RPG-Ersteller kann die Administration öffnen.
                          </p>
                        )}
                      </section>
                    )}
                  </>
                ) : (
                  <div className={`${inset} p-5 text-center text-[#94a3b8]`}>
                    Dieses RPG ist nicht verfügbar.
                  </div>
                )}
              </div>
            )}

            {activeTab === "messages" && (
              <div className="mx-auto max-w-[1100px]">
                {activeCommunityGroup ? (
                  <section className={`${raised} flex min-h-[70vh] flex-col`}>
                    <header className="flex items-center gap-2 border-b border-[#2f3e63] bg-[#161d2e] p-2">
                      <IconButton
                        icon={ArrowLeft}
                        label="Zur Nachrichtenübersicht"
                        onClick={() => setActiveCommunityGroupId(null)}
                      />
                      <span
                        className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-[#07090e] text-xs font-bold text-white"
                        style={{ backgroundColor: activeCommunityGroup.color }}
                      >
                        {activeCommunityGroup.name
                          .split(/[\s/]+/) 
                          .filter(Boolean)
                          .map((word) => word[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h1 className="truncate font-bold">{activeCommunityGroup.name}</h1>
                        <p className="truncate text-[10px] text-[#94a3b8]">
                          {activeCommunityGroup.is_public ? "Öffentliche Community-Gruppe" : "Private Gruppe"}
                        </p>
                      </div>
                    </header>
                    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-[#0c0f17] p-3">
                      {activeCommunityMessages.map((message) => {
                        const sender = profilesById.get(message.user_id);
                        const isOwnMessage = message.user_id === userId;
                        return (
                          <div key={message.id} className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}>
                            <div className={`max-w-[85%] border-2 px-3 py-2 ${isOwnMessage ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#142b52]" : "border-t-[#2f3e63] border-l-[#2f3e63] border-r-[#07090e] border-b-[#07090e] bg-[#161d2e]"}`}>
                              <p className="mb-1 text-[9px] font-bold text-[#60a5fa]">
                                {isOwnMessage ? "Du" : sender?.display_name || sender?.username || "Community-Mitglied"}
                              </p>
                              <p className="whitespace-pre-wrap break-words text-[12px] leading-5">{message.content}</p>
                              <time className="mt-1 block text-right text-[9px] text-[#94a3b8]" dateTime={message.created_at}>
                                {new Date(message.created_at).toLocaleString("de-DE")}
                              </time>
                            </div>
                          </div>
                        );
                      })}
                      {activeCommunityMessages.length === 0 && (
                        <p className="m-auto p-5 text-center text-[#94a3b8]">Noch keine Nachrichten. Starte die Unterhaltung.</p>
                      )}
                    </div>
                    {communityError && <p className="border-t border-[#7f1d1d] bg-[#450a0a] px-3 py-2 text-[11px] text-[#fecaca]">{communityError}</p>}
                    <form onSubmit={sendCommunityMessage} className="flex items-end gap-2 border-t border-[#2f3e63] bg-[#161d2e] p-2">
                      <textarea
                        value={communityDraft}
                        onChange={(event) => setCommunityDraft(event.target.value)}
                        maxLength={10000}
                        rows={2}
                        aria-label="Gruppennachricht schreiben"
                        placeholder="Nachricht an die Gruppe ..."
                        className={`${inset} min-h-12 flex-1 resize-y p-2 text-[12px] outline-none`}
                      />
                      <RetroButton type="submit" disabled={communitySaving || !communityDraft.trim()} className="flex h-10 items-center gap-1.5">
                        <Send size={13} /> {communitySaving ? "Sendet ..." : "Senden"}
                      </RetroButton>
                    </form>
                  </section>
                ) : activeChatProfile ? (
                  <section className={`${raised} flex min-h-[70vh] flex-col`}>
                    <header className="flex items-center gap-2 border-b border-[#2f3e63] bg-[#161d2e] p-2">
                      <IconButton
                        icon={ArrowLeft}
                        label="Zur Nachrichtenübersicht"
                        onClick={() => {
                          setActiveChatProfile(null);
                          setThreadMessages([]);
                        }}
                      />
                      <Avatar
                        initials={(activeChatProfile.display_name || activeChatProfile.username)
                          .slice(0, 2)
                          .toUpperCase()}
                        imageUrl={activeChatProfile.avatar_url}
                      />
                      <div className="min-w-0 flex-1">
                        <h1 className="truncate font-bold">
                          {activeChatProfile.display_name || activeChatProfile.username}
                        </h1>
                        <p className="truncate text-[10px] text-[#94a3b8]">
                          @{activeChatProfile.username}
                        </p>
                      </div>
                    </header>
                    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-[#0c0f17] p-3">
                      {threadMessages.map((message) => {
                        const isOwnMessage = message.sender_id === userId;
                        return (
                          <div
                            key={message.id}
                            className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[85%] border-2 px-3 py-2 ${
                                isOwnMessage
                                  ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#142b52]"
                                  : "border-t-[#2f3e63] border-l-[#2f3e63] border-r-[#07090e] border-b-[#07090e] bg-[#161d2e]"
                              }`}
                            >
                              <p className="whitespace-pre-wrap break-words text-[12px] leading-5">
                                {message.content}
                              </p>
                              <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-[#94a3b8]">
                                <time dateTime={message.created_at}>
                                  {new Date(message.created_at).toLocaleString("de-DE")}
                                </time>
                                {isOwnMessage && (
                                  message.read_at ? (
                                    <CheckCheck size={12} className="text-[#60a5fa]" />
                                  ) : (
                                    <Check size={12} />
                                  )
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {threadMessages.length === 0 && (
                        <p className="m-auto p-5 text-center text-[#94a3b8]">
                          Noch keine Nachrichten. Schreib den ersten Satz.
                        </p>
                      )}
                    </div>
                    <form
                      onSubmit={sendMessage}
                      className="flex items-end gap-2 border-t border-[#2f3e63] bg-[#161d2e] p-2"
                    >
                      <textarea
                        value={messageDraft}
                        onChange={(event) => setMessageDraft(event.target.value)}
                        maxLength={20000}
                        rows={2}
                        aria-label="Nachricht schreiben"
                        placeholder="Nachricht schreiben ..."
                        className={`${inset} min-h-12 flex-1 resize-y p-2 text-[12px] outline-none`}
                      />
                      <RetroButton
                        type="submit"
                        disabled={messageSending || !messageDraft.trim()}
                        className="flex h-10 items-center gap-1.5"
                      >
                        <Send size={13} />
                        {messageSending ? "Sendet ..." : "Senden"}
                      </RetroButton>
                    </form>
                  </section>
                ) : (
                  <>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h1 className="text-lg font-bold">Nachrichten</h1>
                      {activeMessageTab === "Gruppen" ? (
                        <RetroButton
                          className="flex items-center gap-1.5"
                          onClick={() => setShowCreateGroup((show) => !show)}
                        >
                          <Plus size={13} /> Neue Gruppe
                        </RetroButton>
                      ) : (
                        <RetroButton
                          className="flex items-center gap-1.5"
                          onClick={() => setShowNewMessagePicker((show) => !show)}
                        >
                          <Plus size={13} /> Neue Nachricht
                        </RetroButton>
                      )}
                    </div>
                    {showNewMessagePicker && (
                      <section className={`${raised} mb-3 space-y-2 p-2`}>
                        <div className="flex items-center gap-2">
                          <h2 className="flex-1 font-bold">Empfänger auswählen</h2>
                          <IconButton
                            icon={X}
                            label="Neue Nachricht schließen"
                            onClick={() => setShowNewMessagePicker(false)}
                          />
                        </div>
                        <SearchField
                          placeholder="Nutzername oder Anzeigename suchen"
                          value={newMessageSearch}
                          onChange={setNewMessageSearch}
                        />
                        <div className="max-h-56 space-y-1 overflow-y-auto">
                          {newMessageCandidates.map((profile) => (
                            <button
                              key={profile.id}
                              type="button"
                              onClick={() => openChat(profile)}
                              className={`${inset} flex w-full items-center gap-2 p-2 text-left hover:border-[#60a5fa]`}
                            >
                              <Avatar
                                initials={(profile.display_name || profile.username)
                                  .slice(0, 2)
                                  .toUpperCase()}
                                imageUrl={profile.avatar_url}
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-bold">
                                  {profile.display_name || profile.username}
                                </span>
                                <span className="block truncate text-[10px] text-[#94a3b8]">
                                  @{profile.username}
                                </span>
                                {profile.id === userId && (
                                  <span className="block truncate text-[10px] text-[#60a5fa]">
                                    (Du · Notiz- / Test-Chat)
                                  </span>
                                )}
                              </span>
                              <MessageCircle size={15} />
                            </button>
                          ))}
                          {newMessageCandidates.length === 0 && (
                            <p className="p-3 text-center text-[#94a3b8]">
                              Keine passenden Nutzer gefunden.
                            </p>
                          )}
                        </div>
                      </section>
                    )}
                    <div className="mb-3 grid grid-cols-3 gap-1">
                      {(["Einzelchats", "Gruppen", "RPG-Chats"] as const).map(
                        (tab) => (
                          <button
                            key={tab}
                            onClick={() => setActiveMessageTab(tab)}
                            aria-pressed={activeMessageTab === tab}
                            className={`min-h-10 border-2 px-2 text-center font-bold ${
                              activeMessageTab === tab
                                ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff]"
                                : "border-t-[#2f3e63] border-l-[#2f3e63] border-r-[#07090e] border-b-[#07090e] bg-[#161d2e]"
                            }`}
                          >
                            {tab}
                          </button>
                        ),
                      )}
                    </div>
                    {activeMessageTab === "Gruppen" ? (
                      <>
                        {showCreateGroup && (
                          <form onSubmit={createCommunityGroup} className={`${raised} mb-3 space-y-3 p-3`}>
                            <div className="flex items-center gap-2">
                              <h2 className="flex-1 font-bold">Neue Community-Gruppe</h2>
                              <IconButton icon={X} label="Dialog schließen" onClick={() => setShowCreateGroup(false)} />
                            </div>
                            <label className="block text-[11px] font-bold">
                              Gruppenname
                              <input
                                value={newGroupName}
                                onChange={(event) => setNewGroupName(event.target.value)}
                                maxLength={80}
                                placeholder="z. B. Schreibwerkstatt"
                                className={`${inset} mt-1 w-full px-3 py-2 text-[12px] outline-none`}
                              />
                            </label>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <label className="flex items-center gap-2 text-[11px] font-bold">
                                Farbe
                                <input type="color" value={newGroupColor} onChange={(event) => setNewGroupColor(event.target.value)} className="size-9 border-2 border-[#07090e] bg-[#161d2e] p-1" />
                              </label>
                              {isAdmin && (
                                <label className="flex items-center gap-2 text-[11px] font-bold">
                                  <input type="checkbox" checked={newGroupPublic} onChange={(event) => setNewGroupPublic(event.target.checked)} />
                                  Öffentliche Gruppe
                                </label>
                              )}
                            </div>
                            {!newGroupPublic && (
                              <div className="max-h-40 space-y-1 overflow-y-auto">
                                {directoryProfiles.map((profile) => (
                                  <label key={profile.id} className={`${inset} flex cursor-pointer items-center gap-2 p-2 text-[11px]`}>
                                    <input
                                      type="checkbox"
                                      checked={newGroupMemberIds.includes(profile.id)}
                                      onChange={(event) => setNewGroupMemberIds((current) => event.target.checked ? [...current, profile.id] : current.filter((id) => id !== profile.id))}
                                    />
                                    {profile.display_name || profile.username}
                                  </label>
                                ))}
                              </div>
                            )}
                            {communityError && <p className="text-[11px] text-[#fca5a5]">{communityError}</p>}
                            <RetroButton type="submit" disabled={communitySaving || !newGroupName.trim()}>
                              {communitySaving ? "Erstellt ..." : "Gruppe erstellen"}
                            </RetroButton>
                          </form>
                        )}
                        <div className="space-y-1">
                          {communityGroups.map((group) => {
                            const lastMessage = communityMessages.find((message) => message.group_id === group.id);
                            const sender = lastMessage ? profilesById.get(lastMessage.user_id) : null;
                            const initials = group.name.split(/[\s/]+/).filter(Boolean).map((word) => word[0]).join("").slice(0, 2).toUpperCase();
                            return (
                              <button
                                key={group.id}
                                onClick={() => openCommunityGroup(group.id)}
                                className={`${raised} flex min-h-[68px] w-full items-center gap-3 px-2 py-2 text-left hover:bg-[#202b44]`}
                              >
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-[#07090e] text-xs font-bold text-white" style={{ backgroundColor: group.color }}>
                                  {initials}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate font-bold">{group.name}</span>
                                  <span className="mt-1 block truncate text-[11px] text-[#94a3b8]">
                                    {lastMessage ? `${sender?.display_name || sender?.username || "Mitglied"}: ${lastMessage.content}` : "Noch keine Nachrichten"}
                                  </span>
                                </span>
                                <span className="flex size-5 shrink-0 items-center justify-center border border-[#2f3e63] bg-[#161d2e] text-[10px] font-bold text-[#94a3b8]">0</span>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    ) : activeMessageTab === "Einzelchats" ? (
                      <div className="space-y-1">
                        {visibleConversations.map((conversation) => {
                          const { profile, lastMessage, unreadCount } = conversation;
                          const isOwnMessage = lastMessage.sender_id === userId;
                          return (
                            <button
                              key={profile.id}
                              onClick={() => openChat(profile)}
                              className={`${raised} flex min-h-[68px] w-full items-center gap-3 px-2 py-2 text-left hover:bg-[#202b44]`}
                            >
                              <Avatar
                                initials={(profile.display_name || profile.username)
                                  .slice(0, 2)
                                  .toUpperCase()}
                                size="size-10"
                                imageUrl={profile.avatar_url}
                              />
                              <span className="min-w-0 flex-1">
                                <span className="flex items-center justify-between gap-2">
                                  <span className="truncate font-bold">
                                    {profile.display_name || profile.username}
                                  </span>
                                  <time className="shrink-0 text-[10px] text-[#94a3b8]">
                                    {new Date(lastMessage.created_at).toLocaleString("de-DE")}
                                  </time>
                                </span>
                                <span className="block text-[10px] text-[#94a3b8]">
                                  @{profile.username}
                                </span>
                                <span className="mt-1 block truncate text-[11px]">
                                  {isOwnMessage ? "Du: " : ""}
                                  {lastMessage.content}
                                </span>
                              </span>
                              {unreadCount > 0 ? (
                                <span className="flex size-5 shrink-0 items-center justify-center border border-[#f87171] bg-[#ef4444] text-[10px] font-bold">
                                  {unreadCount > 9 ? "9+" : unreadCount}
                                </span>
                              ) : isOwnMessage && lastMessage.read_at ? (
                                <CheckCheck size={16} className="shrink-0 text-[#60a5fa]" />
                              ) : isOwnMessage ? (
                                <Check size={15} className="shrink-0 text-[#94a3b8]" />
                              ) : null}
                            </button>
                          );
                        })}
                        {!dataLoading && visibleConversations.length === 0 && (
                          <div className={`${inset} p-6 text-center text-[#94a3b8]`}>
                            Noch keine Einzelchats. Starte über „Neue Nachricht“ einen Chat.
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className={`${inset} p-6 text-center text-[#94a3b8]`}>
                        Für {activeMessageTab} sind noch keine Unterhaltungen vorhanden.
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {activeTab === "profile" && (
              <div className="mx-auto max-w-[1100px] pb-20">
                <div className="mb-2 flex items-center gap-2">
                  <h1 className="text-lg font-bold">Mein Profil</h1>
                  {isProfileEditing && (
                    <span className="text-[10px] text-[#94a3b8]">Bearbeitungsmodus</span>
                  )}
                </div>
                <section className={`${raised} mb-3 bg-[#0c0f17]`}>
                  <div
                    className="relative h-36 overflow-hidden border-b-2 border-[#2f3e63] bg-[#1f2b44]"
                  >
                    {profile.banner_url && (
                      <CroppedImageLayer
                        value={profile.banner_url}
                        crop={readImageCrop(profile.image_crops, "banner")}
                      />
                    )}
                    {!profile.banner_url && (
                      <>
                        <div className="absolute inset-y-0 right-0 w-2/5 border-l border-[#2f3e63]/70 bg-[#1b2942]" />
                        <div className="absolute right-12 top-4 size-20 border-2 border-[#2f3e63]/70 bg-[#161d2e]" />
                        <div className="absolute right-20 top-8 size-12 border border-[#2f3e63] bg-[#0c0f17]" />
                      </>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0c0f17]/90 via-transparent to-transparent" />
                    <span className="absolute bottom-2 left-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#60a5fa]">
                      {profileDisplayName} · LORELIA
                    </span>
                  </div>
                  <div className="flex flex-wrap items-end gap-3 px-3 pb-3">
                    <Avatar
                      initials={profileInitials}
                      imageUrl={profile.avatar_url}
                      crop={readImageCrop(profile.image_crops, "avatar")}
                      size="size-[76px]"
                      className="-mt-8 border-4 border-[#2f3e63] text-lg"
                    />
                    <div className="min-w-[180px] flex-1 pb-1">
                      {isProfileEditing ? (
                        <input
                          aria-label="Anzeigename"
                          value={profile.display_name}
                          onChange={(event) =>
                            setProfile((current) => ({
                              ...current,
                              display_name: event.target.value,
                            }))
                          }
                          className="w-full bg-transparent text-base font-bold outline-none focus:border-b focus:border-[#60a5fa]"
                          placeholder="Dein Anzeigename"
                        />
                      ) : (
                        <h2 className="text-base font-bold">{profileDisplayName}</h2>
                      )}
                      <p className="text-[10px] text-[#94a3b8]">@{profile.username}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
                        {isProfileEditing ? (
                          <label className="inline-flex items-center gap-1">
                            Status
                            <select
                              value={profile.status}
                              onChange={(event) =>
                                void saveProfileStatus(event.target.value)
                              }
                              disabled={statusSaving || profileSaving}
                              className={`${raised} h-6 px-1`}
                            >
                              <option>Unsichtbar</option>
                              <option>Online</option>
                              <option>Beschäftigt</option>
                              <option>Abwesend</option>
                            </select>
                          </label>
                        ) : (
                          <select
                            aria-label="Online-Status"
                            value={profile.status}
                            onChange={(event) =>
                              void saveProfileStatus(event.target.value)
                            }
                            disabled={statusSaving || profileSaving}
                            className={`${raised} px-2 py-1`}
                          >
                            <option>Unsichtbar</option>
                            <option>Online</option>
                            <option>Beschäftigt</option>
                            <option>Abwesend</option>
                          </select>
                        )}
                        <span className="text-[#94a3b8]">
                          {profile.pronouns || "Pronomen nicht angegeben"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 border-t border-[#2f3e63] bg-[#0c0f17] px-3 py-2 text-[10px] sm:grid-cols-4">
                    <span className="text-[#94a3b8]">
                      <b>Zuletzt online:</b>{" "}
                      {session.user.last_sign_in_at
                        ? new Date(session.user.last_sign_in_at).toLocaleDateString("de-DE")
                        : "gerade eben"}
                    </span>
                    <span className="text-[#94a3b8]">
                      <b>Dabei seit:</b>{" "}
                      {new Date(session.user.created_at).toLocaleDateString("de-DE")}
                    </span>
                    <span className="text-[#94a3b8]">
                      <b>Geburtsdatum / Alter:</b>{" "}
                      {profile.birthday
                        ? `${new Date(`${profile.birthday}T00:00:00`).toLocaleDateString("de-DE")}${
                            calculateAge(profile.birthday) === null
                              ? ""
                              : ` · ${calculateAge(profile.birthday)} Jahre`
                          }`
                        : "Nicht angegeben"}
                    </span>
                    <span className="text-[#94a3b8]">
                      <b>Discord:</b> {profile.discord_tag || "Nicht angegeben"}
                    </span>
                  </div>
                </section>

                {showAboutMe && (
                  <section className={`${raised} mb-3 bg-[#0c0f17] p-3`}>
                    <SectionTitle icon={Feather} title="Über mich" />
                    {isProfileEditing ? (
                      <textarea
                        aria-label="Über mich"
                        value={profile.bio}
                        onChange={(event) =>
                          setProfile((current) => ({
                            ...current,
                            bio: event.target.value,
                          }))
                        }
                        placeholder="Erzähl etwas über dich und deine Geschichten."
                        className={`${inset} min-h-24 w-full resize-y p-2 text-[11px] leading-5 outline-none`}
                      />
                    ) : (
                      <p className="min-h-10 whitespace-pre-wrap text-[11px] leading-5 text-[#cbd5e1]">
                        {profile.bio}
                      </p>
                    )}
                  </section>
                )}

                {!isProfileEditing && (
                  <div className="mb-3 w-full bg-[#0c0f17]">
                    <iframe
                      title="Gerendertes Profil"
                      srcDoc={`<style>html,body{min-height:100%;margin:0;background:#0c0f17;color:#eef2ff}</style>${editorCode}`}
                      sandbox="allow-same-origin"
                      onLoad={updateProfilePreviewHeight}
                      style={{ height: profilePreviewHeight }}
                      className="block w-full bg-[#0c0f17]"
                    />
                  </div>
                )}

                {isProfileEditing && (
                <section className={raised}>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2f3e63] bg-[#161d2e] px-2 py-1">
                    <div className="flex gap-1">
                      {(["DESIGN", "DATEN", "BILDER"] as const).map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setProfileEditorTab(tab)}
                          aria-pressed={profileEditorTab === tab}
                          className={`border-2 px-2 py-1 text-[10px] font-bold ${
                            profileEditorTab === tab
                              ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff]"
                              : "border-t-[#2f3e63] border-l-[#2f3e63] border-r-[#07090e] border-b-[#07090e] bg-[#161d2e]"
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                    <span className="text-[10px] font-bold">Profil-Editor</span>
                  </div>

                  {profileEditorTab === "DESIGN" && (
                    <>
                      <div className="flex flex-wrap items-center gap-1 border-b border-[#2f3e63] bg-[#0c0f17] p-1">
                        {[
                          { label: "B", title: "Fett", onClick: () => wrapEditorSelection("<strong>", "</strong>") },
                          { label: "I", title: "Kursiv", onClick: () => wrapEditorSelection("<em>", "</em>") },
                          { label: "U", title: "Unterstrichen", onClick: () => wrapEditorSelection("<u>", "</u>") },
                          { label: "{}", title: "Code", icon: Code2, onClick: () => wrapEditorSelection("<code>", "</code>") },
                          { label: "Link", title: "Link einfügen", icon: LinkIcon, onClick: () => wrapEditorSelection('<a href="https://example.com">', "</a>", "Linktext") },
                          { label: "Bild", title: "Bild einfügen", icon: ImagePlus, onClick: () => insertEditorText('<img src="https://example.com/bild.jpg" alt="Beschreibung">') },
                          { label: "H1", title: "Überschrift 1", onClick: () => wrapEditorSelection("<h1>", "</h1>") },
                          { label: "H2", title: "Überschrift 2", onClick: () => wrapEditorSelection("<h2>", "</h2>") },
                          { label: "H3", title: "Überschrift 3", onClick: () => wrapEditorSelection("<h3>", "</h3>") },
                          { label: "Zitat", title: "Zitat einfügen", icon: Quote, onClick: () => wrapEditorSelection("<blockquote>", "</blockquote>") },
                          { label: "Audio", title: "Audio-Player einfügen", icon: AudioLines, onClick: () => insertEditorText('<audio controls src="https://example.com/audio.mp3"></audio>') },
                        ].map((tool) => (
                          <RetroButton
                            key={tool.label}
                            title={tool.title}
                            onClick={tool.onClick}
                            className={`flex min-w-7 items-center gap-1 px-1 ${tool.label === "I" ? "italic" : ""} ${tool.label === "U" ? "underline" : ""}`}
                          >
                            {tool.icon && <tool.icon size={12} />}
                            {tool.label}
                          </RetroButton>
                        ))}
                        <span className="mx-1 h-5 border-l border-[#2f3e63]" />
                        <IconButton
                          icon={AlignLeft}
                          label="Linksbündig"
                          className="size-7"
                          onClick={() => wrapEditorSelection('<p style="text-align:left">', "</p>")}
                        />
                        <IconButton
                          icon={AlignCenter}
                          label="Zentriert"
                          className="size-7"
                          onClick={() => wrapEditorSelection('<p style="text-align:center">', "</p>")}
                        />
                        <IconButton
                          icon={AlignRight}
                          label="Rechtsbündig"
                          className="size-7"
                          onClick={() => wrapEditorSelection('<p style="text-align:right">', "</p>")}
                        />
                        <button
                          onClick={() => setShowLivePreview((show) => !show)}
                          aria-pressed={showLivePreview}
                          className={`${raised} ml-auto flex items-center gap-1 px-2 py-1 text-[10px]`}
                        >
                          <Eye size={13} /> Live-Code-Ansicht
                        </button>
                      </div>
                      <div
                        className={`grid gap-1 p-2 ${
                          showLivePreview ? "md:grid-cols-2" : "grid-cols-1"
                        }`}
                      >
                        <div className="flex min-h-52 flex-col gap-1 text-[10px] font-bold">
                          HTML / CSS
                          <div className={`${inset} flex min-h-52 flex-1 overflow-hidden font-mono text-[10px] font-normal leading-4`}>
                            <div
                              aria-hidden="true"
                              className="w-10 shrink-0 select-none overflow-hidden border-r border-[#2f3e63] py-2 pr-2 text-right text-[#64748b]"
                            >
                              <div style={{ transform: `translateY(-${editorScrollTop}px)` }}>
                                {editorCode.split("\n").map((_, index) => (
                                  <div key={index}>{index + 1}</div>
                                ))}
                              </div>
                            </div>
                            <textarea
                              id="profile-editor-code"
                              value={editorCode}
                              onChange={(event) => {
                                setEditorCode(event.target.value);
                                setEditorSelection({
                                  start: event.currentTarget.selectionStart,
                                  end: event.currentTarget.selectionEnd,
                                });
                              }}
                              onSelect={(event) =>
                                setEditorSelection({
                                  start: event.currentTarget.selectionStart,
                                  end: event.currentTarget.selectionEnd,
                                })
                              }
                              onScroll={(event) => setEditorScrollTop(event.currentTarget.scrollTop)}
                              spellCheck={false}
                              aria-label="Profil-HTML und CSS bearbeiten"
                              className="min-h-52 min-w-0 flex-1 resize-y bg-transparent p-2 font-mono text-[10px] leading-4 outline-none"
                            />
                          </div>
                        </div>
                        {showLivePreview && (
                          <div className="flex min-h-52 flex-col gap-1 text-[10px] font-bold">
                            Live-Vorschau
                            <iframe
                              title="Live-Vorschau des Profilbereichs"
                              srcDoc={editorCode}
                              sandbox=""
                              className={`${inset} min-h-52 w-full flex-1 bg-[#0c0f17]`}
                            />
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {profileEditorTab === "DATEN" && (
                    <div className="grid gap-2 p-3 sm:grid-cols-2">
                      <label className="flex flex-col gap-1 font-bold">
                        Anzeigename
                        <input
                          value={profile.display_name}
                          onChange={(event) =>
                            setProfile((current) => ({
                              ...current,
                              display_name: event.target.value,
                            }))
                          }
                          className={`${inset} h-8 px-2 font-normal`}
                        />
                      </label>
                      <label className="flex flex-col gap-1 font-bold">
                        Benutzername
                        <input
                          value={profile.username}
                          onChange={(event) =>
                            setProfile((current) => ({
                              ...current,
                              username: event.target.value,
                            }))
                          }
                          className={`${inset} h-8 px-2 font-normal`}
                        />
                      </label>
                      <label className="flex flex-col gap-1 font-bold">
                        Status
                        <select
                          value={profile.status}
                          onChange={(event) =>
                            void saveProfileStatus(event.target.value)
                          }
                          disabled={statusSaving || profileSaving}
                          className={`${raised} h-8 px-2 font-normal`}
                        >
                          <option>Unsichtbar</option>
                          <option>Online</option>
                          <option>Beschäftigt</option>
                          <option>Abwesend</option>
                        </select>
                      </label>
                      <label className="flex flex-col gap-1 font-bold">
                        Geschlecht / Pronomen
                        <input
                          maxLength={80}
                          value={profile.pronouns}
                          onChange={(event) =>
                            setProfile((current) => ({
                              ...current,
                              pronouns: event.target.value,
                            }))
                          }
                          className={`${inset} h-8 px-2 font-normal`}
                          placeholder="z. B. sie/ihr"
                        />
                      </label>
                      <label className="flex flex-col gap-1 font-bold">
                        Geburtsdatum
                        <input
                          type="date"
                          value={profile.birthday ?? ""}
                          onChange={(event) =>
                            setProfile((current) => ({
                              ...current,
                              birthday: event.target.value || null,
                            }))
                          }
                          className={`${inset} h-8 px-2 font-normal`}
                        />
                      </label>
                      <label className="flex flex-col gap-1 font-bold">
                        Discord-Tag
                        <input
                          maxLength={100}
                          value={profile.discord_tag}
                          onChange={(event) =>
                            setProfile((current) => ({
                              ...current,
                              discord_tag: event.target.value,
                            }))
                          }
                          className={`${inset} h-8 px-2 font-normal`}
                          placeholder="name oder name#0000"
                        />
                      </label>
                      <label className="flex flex-col gap-1 font-bold sm:col-span-2">
                        Über mich
                        <textarea
                          value={profile.bio}
                          onChange={(event) =>
                            setProfile((current) => ({
                              ...current,
                              bio: event.target.value,
                            }))
                          }
                          className={`${inset} min-h-20 p-2 font-normal`}
                        />
                      </label>
                    </div>
                  )}

                  {profileEditorTab === "BILDER" && (
                    <div className="grid gap-3 p-3 sm:grid-cols-2">
                      <ImagePickerField
                        label="Profilbild"
                        value={profile.avatar_url ?? ""}
                        crop={readImageCrop(profile.image_crops, "avatar")}
                        format="square"
                        onValueChange={(avatar_url) =>
                          setProfile((current) => ({
                            ...current,
                            avatar_url: avatar_url || null,
                          }))
                        }
                        onCropChange={(crop) =>
                          setProfile((current) => ({
                            ...current,
                            image_crops: writeImageCrop(current.image_crops, "avatar", crop),
                          }))
                        }
                      />
                      <ImagePickerField
                        label="Profilbanner"
                        value={profile.banner_url ?? ""}
                        crop={readImageCrop(profile.image_crops, "banner")}
                        format="banner"
                        onValueChange={(banner_url) =>
                          setProfile((current) => ({
                            ...current,
                            banner_url: banner_url || null,
                          }))
                        }
                        onCropChange={(crop) =>
                          setProfile((current) => ({
                            ...current,
                            image_crops: writeImageCrop(current.image_crops, "banner", crop),
                          }))
                        }
                      />
                    </div>
                  )}
                </section>
                )}
                <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2">
                  {isProfileEditing && (
                    <button
                      onClick={() => void saveProfile()}
                      disabled={profileSaving || statusSaving}
                      aria-label="Profil speichern"
                      title={profileSaving ? "Speichert ..." : "Profil speichern"}
                      className="flex size-12 items-center justify-center rounded-full border-2 border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff] shadow-[0_4px_16px_rgba(0,0,0,0.5)] hover:bg-[#1d4ed8] disabled:opacity-50"
                    >
                      {profileSaving ? (
                        <span className="text-xs">...</span>
                      ) : (
                        <Check size={20} />
                      )}
                    </button>
                  )}
                  <button
                    onClick={() => setIsProfileEditing((editing) => !editing)}
                    aria-label={
                      isProfileEditing
                        ? "Bearbeitungsmodus schließen"
                        : "Profil bearbeiten"
                    }
                    title={
                      isProfileEditing
                        ? "Bearbeitungsmodus schließen"
                        : "Profil bearbeiten"
                    }
                    className={`${raised} flex size-12 items-center justify-center rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.5)] hover:bg-[#2563eb]`}
                  >
                    <Pencil size={18} />
                  </button>
                </div>
              </div>
            )}

            {activeTab === "stories" && (
              <div className="mx-auto max-w-[1100px] space-y-3 pb-20">
                {storiesError && (
                  <div role="alert" className="border border-[#f87171] bg-[#351a22] px-3 py-2 text-[11px] text-[#fecaca]">
                    Geschichten: {storiesError}
                  </div>
                )}
                {selectedStory ? (
                  <article className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <RetroButton
                        type="button"
                        onClick={() => {
                          setSelectedStoryId(null);
                          setSelectedStoryChapterId(null);
                          setStoryComments([]);
                          setStoriesError("");
                        }}
                        className="flex items-center gap-1"
                      >
                        <ArrowLeft size={13} /> Geschichten
                      </RetroButton>
                      <span className="min-w-0 flex-1" />
                      {isStoryOwner && (
                        <>
                          <RetroButton
                            type="button"
                            onClick={() => openEditStoryEditor(selectedStory)}
                            className="flex items-center gap-1"
                          >
                            <Pencil size={13} /> Bearbeiten
                          </RetroButton>
                          <RetroButton
                            type="button"
                            disabled={
                              storySaving ||
                              (!selectedStory.is_published &&
                                selectedStoryChapters.length === 0)
                            }
                            onClick={() =>
                              void toggleStoryPublished(selectedStory)
                            }
                            className="flex items-center gap-1"
                            pressed={!selectedStory.is_published}
                          >
                            {selectedStory.is_published
                              ? "Veröffentlichung zurückziehen"
                              : "Geschichte veröffentlichen"}
                          </RetroButton>
                          <RetroButton
                            type="button"
                            disabled={storySaving}
                            onClick={() => void deleteStory(selectedStory)}
                            className="flex items-center gap-1 text-[#fecaca]"
                          >
                            <Trash2 size={13} /> Löschen
                          </RetroButton>
                        </>
                      )}
                    </div>
                    <header className={`${raised} overflow-hidden`}>
                      <div className="relative h-48 overflow-hidden bg-[#1f2b44] sm:h-64">
                        {selectedStory.cover_url && (
                          <CroppedImageLayer value={selectedStory.cover_url} />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0f17] via-[#0c0f17]/50 to-transparent" />
                        <div className="absolute inset-x-4 bottom-4">
                          {!selectedStory.is_published && (
                            <span className="mb-2 inline-flex border border-[#f59e0b] bg-[#422006] px-2 py-1 text-[10px] font-bold text-[#fde68a]">
                              ENTWURF · nur für dich sichtbar
                            </span>
                          )}
                          <h1 className="text-xl font-bold text-white sm:text-3xl">
                            {selectedStory.title}
                          </h1>
                          <p className="mt-1 text-[11px] text-[#cbd5e1]">
                            {selectedStory.fandom || "Eigenes Universum"}
                            {selectedStory.genre
                              ? ` · ${selectedStory.genre}`
                              : ""}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2 p-3 sm:p-4">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#94a3b8]">
                          <Avatar
                            initials={(
                              profilesById.get(selectedStory.author_id)
                                ?.display_name ||
                              profilesById.get(selectedStory.author_id)
                                ?.username ||
                              "L"
                            )
                              .slice(0, 2)
                              .toUpperCase()}
                            imageUrl={
                              profilesById.get(selectedStory.author_id)
                                ?.avatar_url
                            }
                            size="size-7"
                          />
                          <span className="mr-auto">
                            von{" "}
                            <strong className="text-[#eef2ff]">
                              {profilesById.get(selectedStory.author_id)
                                ?.display_name ||
                                profilesById.get(selectedStory.author_id)
                                  ?.username ||
                                "Lorelia-Mitglied"}
                            </strong>
                          </span>
                          <span>
                            {selectedStoryChapters.length}{" "}
                            {selectedStoryChapters.length === 1
                              ? "Kapitel"
                              : "Kapitel"}
                          </span>
                          {selectedStory.is_published && (
                            <RetroButton
                              type="button"
                              disabled={storyKudosBusy}
                              aria-pressed={hasStoryKudos}
                              onClick={() =>
                                void toggleStoryKudos(selectedStory)
                              }
                              className={`flex items-center gap-1 ${
                                hasStoryKudos
                                  ? "border-t-[#f87171] border-l-[#f87171] bg-[#7f1d1d]"
                                  : ""
                              }`}
                            >
                              <Heart
                                size={13}
                                className={
                                  hasStoryKudos
                                    ? "fill-[#f87171] text-[#fecaca]"
                                    : ""
                                }
                              />
                              Kudos{" "}
                              {
                                storyKudos.filter(
                                  (kudos) =>
                                    kudos.story_id === selectedStory.id,
                                ).length
                              }
                            </RetroButton>
                          )}
                        </div>
                        {selectedStory.description && (
                          <p className="whitespace-pre-wrap text-[12px] leading-5 text-[#cbd5e1]">
                            {selectedStory.description}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-1.5">
                          {selectedStory.tags.map((tag) => (
                            <span
                              key={tag}
                              className={`border px-2 py-0.5 text-[9px] font-bold ${
                                tag.toUpperCase() === "NSFW"
                                  ? "border-[#991b1b] bg-[#7f1d1d] text-[#fecaca]"
                                  : tag.toUpperCase() === "SFW"
                                    ? "border-[#166534] bg-[#14532d] text-[#bbf7d0]"
                                    : "border-[#2f3e63] bg-[#0c0f17] text-[#bfdbfe]"
                              }`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </header>

                    <div className="grid gap-3 lg:grid-cols-[240px_minmax(0,1fr)]">
                      <aside className={`${raised} h-fit p-3`}>
                        <div className="mb-2 flex items-center gap-2">
                          <h2 className="flex-1 font-bold">Kapitel</h2>
                          <span className="text-[10px] text-[#94a3b8]">
                            {selectedStoryChapters.length}
                          </span>
                        </div>
                        <div className="space-y-1">
                          {selectedStoryChapters.map((chapter) => (
                            <button
                              key={chapter.id}
                              type="button"
                              aria-current={
                                selectedStoryChapter?.id === chapter.id
                                  ? "page"
                                  : undefined
                              }
                              onClick={() => {
                                setSelectedStoryChapterId(chapter.id);
                                setStoryComments([]);
                                setStoryCommentError("");
                              }}
                              className={`flex w-full items-center gap-2 border px-2 py-2 text-left text-[11px] ${
                                selectedStoryChapter?.id === chapter.id
                                  ? "border-[#60a5fa] bg-[#14213a] text-[#eef2ff]"
                                  : "border-[#2f3e63] bg-[#0c0f17] text-[#cbd5e1] hover:border-[#60a5fa]"
                              }`}
                            >
                              <span className="text-[9px] text-[#60a5fa]">
                                {String(chapter.position).padStart(2, "0")}
                              </span>
                              <span className="min-w-0 flex-1 truncate">
                                {chapter.title}
                              </span>
                              <ChevronRight size={12} />
                            </button>
                          ))}
                        </div>
                        {isStoryOwner && (
                          <RetroButton
                            type="button"
                            onClick={openNewStoryChapterEditor}
                            className="mt-2 flex w-full items-center justify-center gap-1"
                          >
                            <Plus size={13} /> Kapitel hinzufügen
                          </RetroButton>
                        )}
                        {selectedStoryChapters.length === 0 && (
                          <p className="mt-2 text-[10px] leading-4 text-[#94a3b8]">
                            {isStoryOwner
                              ? "Füge ein Kapitel hinzu, um deine Geschichte veröffentlichen zu können."
                              : "Für diese Geschichte gibt es noch keine Kapitel."}
                          </p>
                        )}
                      </aside>

                      <div className="min-w-0 space-y-3">
                        {showChapterEditor && isStoryOwner && (
                          <form
                            onSubmit={saveStoryChapter}
                            className={`${raised} space-y-2 p-3`}
                          >
                            <h2 className="font-bold">
                              {editingStoryChapterId
                                ? "Kapitel bearbeiten"
                                : "Neues Kapitel"}
                            </h2>
                            <label className="flex flex-col gap-1 text-[10px] font-bold">
                              Kapiteltitel
                              <input
                                required
                                maxLength={160}
                                value={storyChapterTitle}
                                onChange={(event) =>
                                  setStoryChapterTitle(event.target.value)
                                }
                                className={`${inset} h-9 px-2 text-xs font-normal`}
                              />
                            </label>
                            <label className="flex flex-col gap-1 text-[10px] font-bold">
                              Schreibformat
                              <select
                                value={storyChapterFormat}
                                onChange={(event) =>
                                  setStoryChapterFormat(
                                    event.target.value as "markdown" | "html",
                                  )
                                }
                                className={`${inset} h-9 px-2 text-xs font-normal`}
                              >
                                <option value="markdown">Markdown</option>
                                <option value="html">HTML</option>
                              </select>
                            </label>
                            <label className="flex flex-col gap-1 text-[10px] font-bold">
                              Kapiteltext
                              <textarea
                                required
                                maxLength={100000}
                                rows={14}
                                value={storyChapterContent}
                                onChange={(event) =>
                                  setStoryChapterContent(event.target.value)
                                }
                                spellCheck={storyChapterFormat === "markdown"}
                                className={`${inset} resize-y p-3 font-mono text-[11px] font-normal leading-5`}
                                placeholder={
                                  storyChapterFormat === "markdown"
                                    ? "# Kapitelüberschrift\n\nDeine Geschichte beginnt hier ..."
                                    : "<article><h1>Kapitelüberschrift</h1><p>Deine Geschichte beginnt hier ...</p></article>"
                                }
                              />
                            </label>
                            <p className="text-[10px] leading-4 text-[#94a3b8]">
                              HTML wird in einer isolierten Vorschau ohne
                              Skriptausführung angezeigt.
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <RetroButton
                                type="submit"
                                pressed
                                disabled={
                                  storyChapterSaving ||
                                  !storyChapterTitle.trim() ||
                                  !storyChapterContent.trim()
                                }
                                className="flex items-center gap-1"
                              >
                                <Check size={13} />{" "}
                                {storyChapterSaving
                                  ? "Speichert ..."
                                  : "Kapitel speichern"}
                              </RetroButton>
                              <RetroButton
                                type="button"
                                onClick={() => setShowChapterEditor(false)}
                              >
                                Abbrechen
                              </RetroButton>
                            </div>
                          </form>
                        )}

                        {selectedStoryChapter ? (
                          <>
                            <section className={`${raised} overflow-hidden`}>
                              <header className="flex flex-wrap items-center gap-2 border-b border-[#2f3e63] bg-[#161d2e] p-3">
                                <div className="min-w-0 flex-1">
                                  <p className="text-[9px] font-bold uppercase tracking-widest text-[#60a5fa]">
                                    Kapitel {selectedStoryChapter.position}
                                  </p>
                                  <h2 className="text-base font-bold">
                                    {selectedStoryChapter.title}
                                  </h2>
                                </div>
                                {isStoryOwner && (
                                  <>
                                    <RetroButton
                                      type="button"
                                      onClick={() =>
                                        openEditStoryChapterEditor(
                                          selectedStoryChapter,
                                        )
                                      }
                                      className="flex items-center gap-1"
                                    >
                                      <Pencil size={12} /> Bearbeiten
                                    </RetroButton>
                                    <RetroButton
                                      type="button"
                                      disabled={
                                        storyChapterSaving ||
                                        (selectedStory.is_published &&
                                          selectedStoryChapters.length === 1)
                                      }
                                      title={
                                        selectedStory.is_published &&
                                        selectedStoryChapters.length === 1
                                          ? "Ziehe zuerst die Veröffentlichung zurück."
                                          : undefined
                                      }
                                      onClick={() =>
                                        void deleteStoryChapter(
                                          selectedStoryChapter,
                                        )
                                      }
                                      className="flex items-center gap-1 text-[#fecaca]"
                                    >
                                      <Trash2 size={12} /> Löschen
                                    </RetroButton>
                                  </>
                                )}
                              </header>
                              <iframe
                                title={`${selectedStory.title} – ${selectedStoryChapter.title}`}
                                srcDoc={renderStoryDocument(
                                  selectedStoryChapter,
                                )}
                                sandbox=""
                                className="h-[70vh] min-h-[480px] w-full border-0 bg-[#0c0f17]"
                              />
                            </section>
                            {selectedStory.is_published && (
                              <section className={`${raised} space-y-3 p-3`}>
                                <h2 className="flex items-center gap-2 font-bold">
                                  <MessageCircle
                                    size={14}
                                    className="text-[#60a5fa]"
                                  />
                                  Kommentare
                                </h2>
                                {storyCommentError && (
                                  <p
                                    role="alert"
                                    className="text-[11px] text-[#fca5a5]"
                                  >
                                    {storyCommentError}
                                  </p>
                                )}
                                <div className="space-y-2">
                                  {storyComments.map((comment) => {
                                    const author = profilesById.get(
                                      comment.user_id,
                                    );
                                    return (
                                      <article
                                        key={comment.id}
                                        className={`${inset} p-2`}
                                      >
                                        <div className="mb-1 flex items-center gap-2 text-[10px]">
                                          <strong>
                                            {author?.display_name ||
                                              author?.username ||
                                              "Lorelia-Mitglied"}
                                          </strong>
                                          <time className="text-[#64748b]">
                                            {new Date(
                                              comment.created_at,
                                            ).toLocaleString("de-DE")}
                                          </time>
                                        </div>
                                        <p className="whitespace-pre-wrap text-[11px] leading-5 text-[#cbd5e1]">
                                          {comment.content}
                                        </p>
                                      </article>
                                    );
                                  })}
                                  {storyComments.length === 0 && (
                                    <p className="text-[11px] text-[#94a3b8]">
                                      Noch keine Kommentare. Schreib den ersten!
                                    </p>
                                  )}
                                </div>
                                <form
                                  onSubmit={submitStoryComment}
                                  className="space-y-2"
                                >
                                  <label
                                    htmlFor="story-comment"
                                    className="sr-only"
                                  >
                                    Kommentar schreiben
                                  </label>
                                  <textarea
                                    id="story-comment"
                                    required
                                    maxLength={4000}
                                    rows={3}
                                    value={storyCommentDraft}
                                    onChange={(event) =>
                                      setStoryCommentDraft(
                                        event.target.value,
                                      )
                                    }
                                    className={`${inset} w-full resize-y p-2 text-[11px]`}
                                    placeholder="Dein Kommentar ..."
                                  />
                                  <RetroButton
                                    type="submit"
                                    pressed
                                    disabled={
                                      storyCommentSaving ||
                                      !storyCommentDraft.trim()
                                    }
                                    className="flex items-center gap-1"
                                  >
                                    <Send size={12} />
                                    {storyCommentSaving
                                      ? "Wird gesendet ..."
                                      : "Kommentar senden"}
                                  </RetroButton>
                                </form>
                              </section>
                            )}
                          </>
                        ) : (
                          <div
                            className={`${inset} grid min-h-56 place-items-center p-6 text-center text-[11px] text-[#94a3b8]`}
                          >
                            {isStoryOwner
                              ? "Erstelle dein erstes Kapitel über „Kapitel hinzufügen“."
                              : "Dieses Werk hat noch kein Kapitel."}
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                ) : (
                  <>
                    <header className="flex flex-wrap items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#60a5fa]">
                          Lorelia-Bibliothek
                        </p>
                        <h1 className="text-lg font-bold">Geschichten</h1>
                        <p className="text-[11px] text-[#94a3b8]">
                          Solo-Geschichten, Fanfiktion und neue Kapitel aus der Community.
                        </p>
                      </div>
                      <RetroButton
                        type="button"
                        onClick={() =>
                          setStoriesRefresh((current) => current + 1)
                        }
                        disabled={storiesLoading}
                        className="flex items-center gap-1"
                      >
                        <RefreshCw
                          size={13}
                          className={storiesLoading ? "animate-spin" : ""}
                        />
                        Aktualisieren
                      </RetroButton>
                      <RetroButton
                        type="button"
                        pressed
                        onClick={openNewStoryEditor}
                        className="flex items-center gap-1"
                      >
                        <Plus size={13} /> Neue Geschichte
                      </RetroButton>
                    </header>
                    <nav
                      aria-label="Brotkrumennavigation"
                      className="flex flex-wrap items-center gap-1 text-[11px]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setStoryCategoryFilter("Alle");
                          setSelectedStoryFandom(null);
                          setShowAllCategoryStories(false);
                          setStoryFandomSearch("");
                          setStorySearch("");
                          setStoryTagFilter("Alle");
                        }}
                        className={`font-semibold ${
                          storyCategoryFilter === "Alle"
                            ? "text-[#dbeafe]"
                            : "text-[#94a3b8] hover:text-[#dbeafe]"
                        }`}
                      >
                        Geschichten
                      </button>
                      {storyCategoryFilter !== "Alle" && (
                        <>
                          <ChevronRight
                            size={12}
                            aria-hidden="true"
                            className="text-[#64748b]"
                          />
                          {selectedStoryFandom !== null ||
                          showAllCategoryStories ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedStoryFandom(null);
                                setShowAllCategoryStories(false);
                                setStoryFandomSearch("");
                                setStorySearch("");
                                setStoryTagFilter("Alle");
                              }}
                              className="text-[#94a3b8] hover:text-[#dbeafe]"
                            >
                              {storyCategoryFilter}
                            </button>
                          ) : (
                            <span className="font-semibold text-[#dbeafe]">
                              {storyCategoryFilter}
                            </span>
                          )}
                        </>
                      )}
                      {selectedStoryFandom !== null && (
                        <>
                          <ChevronRight
                            size={12}
                            aria-hidden="true"
                            className="text-[#64748b]"
                          />
                          <span className="font-semibold text-[#dbeafe]">
                            {selectedStoryFandom}
                          </span>
                        </>
                      )}
                    </nav>
                    {!isStoryFandomDirectory && (
                      <section className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_220px]">
                        <label className={`${inset} flex h-10 items-center gap-2 px-3`}>
                          <Search
                            size={14}
                            aria-hidden="true"
                            className="shrink-0 text-[#94a3b8]"
                          />
                          <input
                            type="search"
                            aria-label="Geschichten durchsuchen"
                            placeholder="Titel, Autor, Fandom oder Genre suchen"
                            value={storySearch}
                            onChange={(event) =>
                              setStorySearch(event.target.value)
                            }
                            className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-[#64748b]"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-[9px] font-bold uppercase tracking-wide text-[#94a3b8]">
                          Tag filtern
                          <select
                            value={storyTagFilter}
                            onChange={(event) =>
                              setStoryTagFilter(event.target.value)
                            }
                            className={`${inset} h-10 px-2 text-xs font-normal normal-case tracking-normal`}
                          >
                            <option value="Alle">Alle Tags</option>
                            {storyTagOptions.map((tag) => (
                              <option key={tag} value={tag}>
                                {tag}
                              </option>
                            ))}
                          </select>
                        </label>
                      </section>
                    )}
                    {storiesLoading && (
                      <p className="py-3 text-center text-[11px] text-[#94a3b8]">
                        Geschichten werden geladen ...
                      </p>
                    )}
                    {storyCategoryFilter === "Alle" && (
                      <section className="space-y-2">
                        <h2 className="text-xs font-bold text-[#cbd5e1]">
                          Kategorien
                        </h2>
                        <nav
                          aria-label="Geschichten-Kategorien"
                          className="grid gap-2 sm:grid-cols-2"
                        >
                          {storyCategories.map((category) => (
                            <button
                              key={category}
                              type="button"
                              onClick={() => {
                                setStoryCategoryFilter(category);
                                setSelectedStoryFandom(null);
                                setShowAllCategoryStories(false);
                                setStoryFandomSearch("");
                                setStorySearch("");
                                setStoryTagFilter("Alle");
                              }}
                              className={`${raised} flex min-h-12 items-center gap-3 px-3 py-2 text-left text-xs font-semibold text-[#cbd5e1] transition-colors hover:border-t-[#60a5fa] hover:border-l-[#60a5fa] hover:bg-[#1b2942]`}
                            >
                              <Folder
                                size={16}
                                aria-hidden="true"
                                className="shrink-0 text-[#60a5fa]"
                              />
                              <span className="min-w-0 flex-1">{category}</span>
                              <span className="rounded-md bg-[#0c0f17] px-2 py-1 text-[10px] text-[#94a3b8]">
                                {storyCategoryCounts.get(category) ?? 0}
                              </span>
                              <ChevronRight
                                size={14}
                                aria-hidden="true"
                                className="text-[#64748b]"
                              />
                            </button>
                          ))}
                        </nav>
                      </section>
                    )}
                    {isStoryFandomDirectory && (
                      <section className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="text-xs font-bold text-[#cbd5e1]">
                            Fandoms in {storyCategoryFilter}
                          </h2>
                          <button
                            type="button"
                            onClick={() => {
                              setShowAllCategoryStories(true);
                              setStorySearch("");
                              setStoryTagFilter("Alle");
                            }}
                            className="border border-[#2f3e63] bg-[#161d2e] px-2.5 py-1.5 text-[10px] font-semibold text-[#bfdbfe] transition-colors hover:border-[#60a5fa] hover:bg-[#1e3a5f]"
                          >
                            Alle Geschichten dieser Kategorie zeigen
                          </button>
                        </div>
                        <label className={`${inset} flex h-9 max-w-sm items-center gap-2 px-3`}>
                          <Search
                            size={13}
                            aria-hidden="true"
                            className="shrink-0 text-[#94a3b8]"
                          />
                          <input
                            type="search"
                            aria-label="Fandoms filtern"
                            placeholder="Fandom suchen ..."
                            value={storyFandomSearch}
                            onChange={(event) =>
                              setStoryFandomSearch(event.target.value)
                            }
                            className="min-w-0 flex-1 bg-transparent text-[11px] outline-none placeholder:text-[#64748b]"
                          />
                        </label>
                        <div className="space-y-1">
                          {visibleStoryFandomFolders.map((folder) => (
                            <button
                              key={folder.name}
                              type="button"
                              onClick={() => {
                                setSelectedStoryFandom(folder.name);
                                setStorySearch("");
                                setStoryTagFilter("Alle");
                              }}
                              className={`${raised} flex w-full items-center gap-3 px-3 py-2.5 text-left text-xs text-[#cbd5e1] transition-colors hover:border-t-[#60a5fa] hover:border-l-[#60a5fa] hover:bg-[#1b2942]`}
                            >
                              <Folder
                                size={16}
                                aria-hidden="true"
                                className="shrink-0 text-[#60a5fa]"
                              />
                              <span className="min-w-0 flex-1 font-semibold">
                                {folder.name}
                              </span>
                              <span className="rounded-md bg-[#0c0f17] px-2 py-1 text-[10px] text-[#94a3b8]">
                                {folder.count}
                              </span>
                              <ChevronRight
                                size={14}
                                aria-hidden="true"
                                className="text-[#64748b]"
                              />
                            </button>
                          ))}
                          {visibleStoryFandomFolders.length === 0 && (
                            <p className={`${inset} p-4 text-center text-[11px] text-[#94a3b8]`}>
                              {storyFandomFolders.length === 0
                                ? "In dieser Kategorie gibt es noch keine Geschichten."
                                : "Keine passenden Fandoms gefunden."}
                            </p>
                          )}
                        </div>
                      </section>
                    )}
                    {!isStoryFandomDirectory && (
                      <section className="space-y-2">
                        <h2 className="text-xs font-bold text-[#cbd5e1]">
                          {storyCategoryFilter === "Alle"
                            ? "Alle Geschichten"
                            : selectedStoryFandom ??
                              (showAllCategoryStories
                                ? `Alle Geschichten · ${storyCategoryFilter}`
                                : storyCategoryFilter)}
                        </h2>
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {visibleStories.map((story) => {
                        const author = profilesById.get(story.author_id);
                        const chapterCount = storyChapters.filter(
                          (chapter) => chapter.story_id === story.id,
                        ).length;
                        const kudosCount = storyKudos.filter(
                          (kudos) => kudos.story_id === story.id,
                        ).length;
                        return (
                          <button
                            key={story.id}
                            type="button"
                            onClick={() => openStory(story)}
                            className={`${raised} group overflow-hidden text-left transition-colors hover:border-t-[#60a5fa] hover:border-l-[#60a5fa] hover:bg-[#1b2942] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60a5fa]`}
                          >
                            <div className="relative aspect-[16/8] overflow-hidden bg-[#1f2b44]">
                              {story.cover_url && (
                                <CroppedImageLayer value={story.cover_url} />
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-[#0c0f17] via-transparent to-transparent" />
                              {!story.is_published && (
                                <span className="absolute left-2 top-2 border border-[#f59e0b] bg-[#422006] px-2 py-1 text-[9px] font-bold text-[#fde68a]">
                                  ENTWURF
                                </span>
                              )}
                              <h2 className="absolute inset-x-3 bottom-2 line-clamp-2 text-base font-bold text-white drop-shadow">
                                {story.title}
                              </h2>
                            </div>
                            <div className="space-y-2 p-3">
                              <p className="text-[10px] text-[#94a3b8]">
                                {story.fandom || "Eigenes Universum"}
                                {story.genre ? ` · ${story.genre}` : ""}
                              </p>
                              {story.description && (
                                <p className="line-clamp-2 text-[11px] leading-4 text-[#cbd5e1]">
                                  {story.description}
                                </p>
                              )}
                              <p className="text-[10px] text-[#94a3b8]">
                                von{" "}
                                <span className="font-semibold text-[#bfdbfe]">
                                  {author?.display_name ||
                                    author?.username ||
                                    "Lorelia-Mitglied"}
                                </span>
                              </p>
                              <div className="flex min-h-6 flex-wrap gap-1">
                                {story.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className={`border px-1.5 py-0.5 text-[9px] font-bold ${
                                      tag.toUpperCase() === "NSFW"
                                        ? "border-[#991b1b] bg-[#7f1d1d] text-[#fecaca]"
                                        : tag.toUpperCase() === "SFW"
                                          ? "border-[#166534] bg-[#14532d] text-[#bbf7d0]"
                                          : "border-[#2f3e63] bg-[#0c0f17] text-[#bfdbfe]"
                                    }`}
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                              <div className="flex items-center gap-3 border-t border-[#2f3e63] pt-2 text-[10px] text-[#94a3b8]">
                                <span className="flex items-center gap-1">
                                  <BookOpen size={12} />
                                  {chapterCount} Kapitel
                                </span>
                                <span className="flex items-center gap-1">
                                  <Heart size={12} />
                                  {kudosCount} Kudos
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                        </div>
                        {!storiesLoading && visibleStories.length === 0 && (
                          <div className={`${inset} p-8 text-center`}>
                            <Feather
                              size={24}
                              className="mx-auto mb-2 text-[#60a5fa]"
                            />
                            <p className="text-sm font-bold">
                              {storySearch ||
                              storyTagFilter !== "Alle" ||
                              storyCategoryFilter !== "Alle"
                                ? "Keine passenden Geschichten gefunden."
                                : "Noch keine Geschichten in der Bibliothek."}
                            </p>
                            <p className="mt-1 text-[11px] text-[#94a3b8]">
                              Erstelle eine Geschichte und teile deine erste eigene
                              Erzählung.
                            </p>
                          </div>
                        )}
                      </section>
                    )}
                  </>
                )}

                {showStoryEditor && (
                  <div className="fixed inset-0 z-[90] grid place-items-center bg-[#07090e]/90 p-2 sm:p-5">
                    <form
                      onSubmit={saveStory}
                      className={`${raised} flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden`}
                    >
                      <header className="flex items-center gap-2 border-b border-[#2f3e63] bg-[#161d2e] p-3">
                        <div className="min-w-0 flex-1">
                          <h2 className="font-bold">
                            {editingStoryId
                              ? "Geschichte bearbeiten"
                              : "Neue Geschichte"}
                          </h2>
                          <p className="text-[10px] text-[#94a3b8]">
                            Neue Geschichten starten als privater Entwurf.
                          </p>
                        </div>
                        <IconButton
                          icon={X}
                          label="Geschichten-Editor schließen"
                          type="button"
                          onClick={resetStoryEditor}
                        />
                      </header>
                      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
                        <label className="flex flex-col gap-1 text-[10px] font-bold">
                          Titel
                          <input
                            required
                            maxLength={160}
                            value={storyTitle}
                            onChange={(event) =>
                              setStoryTitle(event.target.value)
                            }
                            className={`${inset} h-9 px-2 text-xs font-normal`}
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-[10px] font-bold">
                          Kurzbeschreibung
                          <textarea
                            maxLength={3000}
                            rows={3}
                            value={storyDescription}
                            onChange={(event) =>
                              setStoryDescription(event.target.value)
                            }
                            className={`${inset} resize-y p-2 text-xs font-normal`}
                          />
                        </label>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <label className="flex flex-col gap-1 text-[10px] font-bold">
                            Fandom / Universum
                            <input
                              maxLength={120}
                              value={storyFandom}
                              onChange={(event) =>
                                setStoryFandom(event.target.value)
                              }
                              className={`${inset} h-9 px-2 text-xs font-normal`}
                            />
                          </label>
                          <label className="flex flex-col gap-1 text-[10px] font-bold">
                            Kategorie
                            <select
                              required
                              value={storyGenre}
                              onChange={(event) =>
                                setStoryGenre(event.target.value)
                              }
                              className={`${inset} h-9 px-2 text-xs font-normal`}
                            >
                              <option value="" disabled>
                                Kategorie auswählen
                              </option>
                              {storyCategories.map((category) => (
                                <option key={category} value={category}>
                                  {category}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                        <label className="flex flex-col gap-1 text-[10px] font-bold">
                          Tags, durch Kommas getrennt
                          <input
                            value={storyTagsDraft}
                            onChange={(event) =>
                              setStoryTagsDraft(event.target.value)
                            }
                            className={`${inset} h-9 px-2 text-xs font-normal`}
                            placeholder="SFW, Oneshot, Mehrteilig"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-[10px] font-bold">
                          Cover-Banner-URL
                          <input
                            type="url"
                            value={storyCoverUrl}
                            onChange={(event) =>
                              setStoryCoverUrl(event.target.value)
                            }
                            className={`${inset} h-9 px-2 text-xs font-normal`}
                            placeholder="https://..."
                          />
                        </label>
                        {storiesError && (
                          <p role="alert" className="text-[11px] text-[#fca5a5]">
                            {storiesError}
                          </p>
                        )}
                        <p className="text-[10px] leading-4 text-[#94a3b8]">
                          Ein Kapitel kannst du nach dem Speichern ergänzen.
                          Veröffentlichen ist möglich, sobald mindestens ein
                          Kapitel vorhanden ist.
                        </p>
                      </div>
                      <footer className="flex flex-wrap justify-end gap-2 border-t border-[#2f3e63] bg-[#161d2e] p-3">
                        <RetroButton
                          type="button"
                          onClick={resetStoryEditor}
                        >
                          Abbrechen
                        </RetroButton>
                        <RetroButton
                          type="submit"
                          pressed
                          disabled={storySaving || !storyTitle.trim()}
                          className="flex items-center gap-1"
                        >
                          <Check size={13} />
                          {storySaving ? "Speichert ..." : "Speichern"}
                        </RetroButton>
                      </footer>
                    </form>
                  </div>
                )}
              </div>
            )}

            {activeTab === "settings" && (
              <div className="mx-auto max-w-[900px] space-y-3 pb-20">
                <h1 className="text-lg font-bold">Einstellungen</h1>
                <section className={`${raised} space-y-3 p-3`}>
                  <h2 className="font-bold">Konto</h2>
                  <div>
                    <p className="mb-1 text-[10px] font-bold text-[#94a3b8]">
                      E-Mail-Adresse
                    </p>
                    <div className={`${inset} px-3 py-2 text-[12px]`}>
                      {userEmail || "Keine E-Mail-Adresse hinterlegt"}
                    </div>
                  </div>
                  <form onSubmit={changePassword} className="max-w-lg space-y-2">
                    <h3 className="text-[12px] font-bold">Passwort ändern</h3>
                    <label className="block text-[10px] font-bold">
                      Neues Passwort
                      <input
                        required
                        type="password"
                        minLength={8}
                        autoComplete="new-password"
                        value={settingsPassword}
                        onChange={(event) => {
                          setSettingsPassword(event.target.value);
                          setSettingsPasswordError("");
                          setSettingsPasswordMessage("");
                        }}
                        className={`${inset} mt-1 h-9 w-full px-3 text-[12px] font-normal outline-none focus:border-[#60a5fa]`}
                      />
                    </label>
                    <label className="block text-[10px] font-bold">
                      Neues Passwort wiederholen
                      <input
                        required
                        type="password"
                        minLength={8}
                        autoComplete="new-password"
                        value={settingsPasswordConfirmation}
                        onChange={(event) => {
                          setSettingsPasswordConfirmation(event.target.value);
                          setSettingsPasswordError("");
                          setSettingsPasswordMessage("");
                        }}
                        className={`${inset} mt-1 h-9 w-full px-3 text-[12px] font-normal outline-none focus:border-[#60a5fa]`}
                      />
                    </label>
                    <RetroButton
                      type="submit"
                      disabled={settingsPasswordBusy}
                    >
                      {settingsPasswordBusy ? "Wird geändert ..." : "Passwort ändern"}
                    </RetroButton>
                    {settingsPasswordError && (
                      <p role="alert" className="text-[11px] text-[#fca5a5]">
                        {settingsPasswordError}
                      </p>
                    )}
                    {settingsPasswordMessage && (
                      <p role="status" className="text-[11px] text-[#86efac]">
                        {settingsPasswordMessage}
                      </p>
                    )}
                  </form>
                  <div className="border-t border-[#2f3e63] pt-3">
                    <RetroButton
                      type="button"
                      onClick={() => void handleMenuItem("Abmelden")}
                      className="flex items-center gap-1.5"
                    >
                      <X size={13} /> Abmelden
                    </RetroButton>
                  </div>
                </section>

                {isAdmin && (
                  <section className={`${raised} space-y-3 p-3`}>
                    <div className="flex items-center gap-2">
                      <Shield size={16} className="text-[#60a5fa]" />
                      <h2 className="font-bold">Admin-Verwaltung</h2>
                    </div>
                    <p className="text-[11px] text-[#94a3b8]">
                      Suche nach einem exakten Benutzernamen, um Admin-Rechte zu vergeben oder zu entfernen.
                    </p>
                    <form onSubmit={searchAdminProfile} className="flex flex-wrap gap-2">
                      <input
                        value={adminSearch}
                        onChange={(event) => setAdminSearch(event.target.value)}
                        aria-label="Benutzernamen für Admin-Suche"
                        placeholder="@benutzername"
                        className={`${inset} min-w-0 flex-1 px-3 py-2 text-[12px] outline-none`}
                      />
                      <RetroButton
                        type="submit"
                        disabled={adminManagementBusy || !adminSearch.trim()}
                        className="flex items-center gap-1.5"
                      >
                        <Search size={13} />
                        {adminManagementBusy ? "Sucht ..." : "Suchen"}
                      </RetroButton>
                    </form>
                    {adminManagementError && (
                      <p role="alert" className="text-[11px] text-[#fca5a5]">
                        {adminManagementError}
                      </p>
                    )}
                    {adminManagementMessage && (
                      <p role="status" className="text-[11px] text-[#86efac]">
                        {adminManagementMessage}
                      </p>
                    )}
                    {adminProfile && (
                      <div className={`${inset} flex flex-wrap items-center gap-2 p-2`}>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-bold">
                            {adminProfile.display_name || adminProfile.username}
                          </p>
                          <p className="text-[10px] text-[#94a3b8]">
                            @{adminProfile.username}
                            {adminProfile.is_admin ? " · Admin" : ""}
                          </p>
                        </div>
                        <RetroButton
                          type="button"
                          disabled={adminManagementBusy || adminProfile.id === userId}
                          onClick={() => void toggleProfileAdmin()}
                        >
                          {adminManagementBusy
                            ? "Speichert ..."
                            : adminProfile.is_admin
                              ? "Admin-Rechte entfernen"
                              : "Zum Admin machen"}
                        </RetroButton>
                        {adminProfile.id === userId && (
                          <p className="w-full text-[10px] text-[#94a3b8]">
                            Eigene Admin-Rechte können hier nicht entfernt werden.
                          </p>
                        )}
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}

            {activeTab === "guide" && (
              <div className="mx-auto max-w-[900px] space-y-3 pb-20">
                {activeGuideId ? (
                  guides
                    .filter((guide) => guide.id === activeGuideId)
                    .map((guide) => (
                      <article key={guide.id} className="space-y-3">
                        <RetroButton
                          type="button"
                          onClick={() => setActiveGuideId(null)}
                          className="flex items-center gap-1"
                        >
                          <ArrowLeft size={13} /> Zurück zu FAQ &amp; Guides
                        </RetroButton>
                        <header className={`${raised} flex items-center gap-3 p-4`}>
                          <span className="flex size-10 shrink-0 items-center justify-center border-2 border-[#60a5fa] bg-[#14213a] text-[#93c5fd]">
                            <guide.icon size={20} />
                          </span>
                          <div>
                            <h1 className="text-lg font-bold">{guide.title}</h1>
                            <p className="text-[11px] text-[#94a3b8]">
                              {guide.description}
                            </p>
                          </div>
                        </header>
                        <p className={`${raised} p-3 leading-5 text-[#cbd5e1]`}>
                          {guide.intro}
                        </p>
                        {guide.examples.map((example, index) => {
                          const itemId = `guide-${guide.id}-${index}`;
                          return (
                            <section
                              key={itemId}
                              className={`${raised} space-y-2 p-3`}
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <h2 className="min-w-0 flex-1 font-bold">
                                  {example.title}
                                </h2>
                                <RetroButton
                                  type="button"
                                  onClick={() =>
                                    void copyGuideText(example.code, itemId)
                                  }
                                  className="flex items-center gap-1"
                                >
                                  {copiedItemId === itemId ? (
                                    <Check size={13} />
                                  ) : (
                                    <Copy size={13} />
                                  )}
                                  {copiedItemId === itemId
                                    ? "Kopiert"
                                    : "Beispiel kopieren"}
                                </RetroButton>
                              </div>
                              <pre className={`${inset} overflow-x-auto p-3 font-mono text-[11px] leading-5 whitespace-pre-wrap`}>
                                <code>{example.code}</code>
                              </pre>
                            </section>
                          );
                        })}
                        {guideCopyError && (
                          <p role="alert" className="text-[11px] text-[#fca5a5]">
                            {guideCopyError}
                          </p>
                        )}
                      </article>
                    ))
                ) : (
                  <>
                    <header>
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#60a5fa]">
                        Lorelia-Wissensbereich
                      </p>
                      <h1 className="text-lg font-bold">FAQ &amp; Guides</h1>
                      <p className="mt-1 text-[11px] text-[#94a3b8]">
                        Entdecke Anleitungen und finde Antworten rund um Lorelia.
                      </p>
                    </header>
                    <section className="space-y-2">
                      <h2 className="flex items-center gap-2 text-sm font-bold">
                        <BookOpen size={15} className="text-[#60a5fa]" />
                        Guides
                      </h2>
                      <div className="grid gap-2 md:grid-cols-3">
                        {guides.map((guide) => (
                          <button
                            key={guide.id}
                            type="button"
                            onClick={() => {
                              setGuideCopyError("");
                              setActiveGuideId(guide.id);
                            }}
                            className={`${raised} group flex min-h-32 flex-col items-start gap-3 p-3 text-left transition-colors hover:border-t-[#60a5fa] hover:border-l-[#60a5fa] hover:bg-[#1b2942] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60a5fa]`}
                          >
                            <span className="flex size-9 items-center justify-center border border-[#2f3e63] bg-[#0c0f17] text-[#60a5fa] transition-colors group-hover:border-[#60a5fa]">
                              <guide.icon size={18} />
                            </span>
                            <span>
                              <span className="block font-bold">{guide.title}</span>
                              <span className="mt-1 block text-[11px] leading-4 text-[#94a3b8]">
                                {guide.description}
                              </span>
                            </span>
                            <span className="mt-auto flex items-center gap-1 text-[10px] font-semibold text-[#93c5fd]">
                              Guide öffnen <ChevronRight size={12} />
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>

                    <section className="space-y-3 pt-2">
                      <div>
                        <h2 className="flex items-center gap-2 text-sm font-bold">
                          <MessageCircle
                            size={15}
                            className="text-[#60a5fa]"
                          />
                          FAQ
                        </h2>
                        <p className="mt-1 text-[11px] text-[#94a3b8]">
                          Antworten zu Konto, Chats, RPGs und Features.
                        </p>
                      </div>
                      <label className={`${inset} flex h-10 items-center gap-2 px-3`}>
                        <Search
                          size={15}
                          aria-hidden="true"
                          className="shrink-0 text-[#94a3b8]"
                        />
                        <input
                          type="search"
                          value={faqSearch}
                          onChange={(event) => setFaqSearch(event.target.value)}
                          placeholder="FAQ durchsuchen"
                          aria-label="FAQ durchsuchen"
                          className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-[#64748b]"
                        />
                        {faqSearch && (
                          <button
                            type="button"
                            onClick={() => setFaqSearch("")}
                            aria-label="FAQ-Suche leeren"
                            className="text-[#94a3b8] hover:text-white"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </label>
                      {guideCopyError && (
                        <p role="alert" className="text-[11px] text-[#fca5a5]">
                          {guideCopyError}
                        </p>
                      )}
                      <div className="space-y-4">
                        {faqCategories.map((category) => {
                          const matchingFaqs = faqItems.filter((faq) => {
                            const query = faqSearch.trim().toLowerCase();
                            return (
                              faq.category === category &&
                              `${faq.question} ${faq.answer} ${faq.category}`
                                .toLowerCase()
                                .includes(query)
                            );
                          });
                          if (matchingFaqs.length === 0) return null;
                          return (
                            <section
                              key={category}
                              aria-label={`FAQ-Kategorie ${category}`}
                              className="space-y-1.5"
                            >
                              <h3 className="px-1 text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
                                {category}
                              </h3>
                              {matchingFaqs.map((faq) => {
                                const isOpen = expandedFaqId === faq.id;
                                return (
                                  <article
                                    key={faq.id}
                                    id={`faq-${faq.id}`}
                                    className={`${raised} overflow-hidden`}
                                  >
                                    <div className="flex items-center gap-1 p-1">
                                      <button
                                        type="button"
                                        aria-expanded={isOpen}
                                        aria-controls={`faq-answer-${faq.id}`}
                                        onClick={() =>
                                          setExpandedFaqId(
                                            isOpen ? null : faq.id,
                                          )
                                        }
                                        className="flex min-h-10 min-w-0 flex-1 items-center gap-2 p-1.5 text-left hover:bg-[#1b2942] focus-visible:outline-2 focus-visible:outline-[#60a5fa]"
                                      >
                                        <span className="flex size-6 shrink-0 items-center justify-center border border-[#2f3e63] bg-[#0c0f17] text-[11px] font-bold text-[#60a5fa]">
                                          ?
                                        </span>
                                        <span className="min-w-0 flex-1 text-xs font-semibold">
                                          {faq.question}
                                        </span>
                                        {faq.isNew && (
                                          <span className="shrink-0 border border-[#991b1b] bg-[#7f1d1d] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#fecaca]">
                                            Neu
                                          </span>
                                        )}
                                        <ChevronDown
                                          size={15}
                                          aria-hidden="true"
                                          className={`shrink-0 text-[#94a3b8] transition-transform duration-300 ${
                                            isOpen ? "rotate-180" : ""
                                          }`}
                                        />
                                      </button>
                                      <button
                                        type="button"
                                        title="Direktlink kopieren und Frage öffnen"
                                        aria-label={`Link zu „${faq.question}“ kopieren und Frage öffnen`}
                                        onClick={() => openFaqLink(faq.id)}
                                        className="flex min-h-8 shrink-0 items-center gap-1 border border-[#2f3e63] px-2 text-[10px] text-[#bfdbfe] transition-colors hover:border-[#60a5fa] hover:bg-[#14213a]"
                                      >
                                        {copiedItemId === `faq-${faq.id}` ? (
                                          <Check size={12} />
                                        ) : (
                                          <LinkIcon size={12} />
                                        )}
                                        <span className="hidden sm:inline">
                                          {copiedItemId === `faq-${faq.id}`
                                            ? "Kopiert"
                                            : "Link kopieren"}
                                        </span>
                                      </button>
                                    </div>
                                    <div
                                      id={`faq-answer-${faq.id}`}
                                      aria-hidden={!isOpen}
                                      className={`grid overflow-hidden transition-[grid-template-rows] duration-300 ease-in-out ${
                                        isOpen
                                          ? "grid-rows-[1fr]"
                                          : "grid-rows-[0fr]"
                                      }`}
                                    >
                                      <div className="min-h-0 overflow-hidden">
                                        <p
                                          className={`border-t border-[#2f3e63] px-4 py-3 pl-12 text-[11px] leading-5 text-[#cbd5e1] transition-opacity duration-300 ${
                                            isOpen
                                              ? "opacity-100"
                                              : "opacity-0"
                                          }`}
                                        >
                                          {faq.answer}
                                        </p>
                                      </div>
                                    </div>
                                  </article>
                                );
                              })}
                            </section>
                          );
                        })}
                        {!faqItems.some((faq) => {
                          const query = faqSearch.trim().toLowerCase();
                          return `${faq.question} ${faq.answer} ${faq.category}`
                            .toLowerCase()
                            .includes(query);
                        }) && (
                          <p className={`${raised} p-4 text-center text-xs text-[#94a3b8]`}>
                            Keine passenden Fragen gefunden.
                          </p>
                        )}
                      </div>
                    </section>
                  </>
                )}
              </div>
            )}

            {!activeTab && (
              <div className={`${inset} mx-auto mt-10 max-w-lg p-8 text-center`}>
                <h1 className="text-base font-bold">Alle Tabs geschlossen</h1>
                <p className="mt-1 text-[#94a3b8]">Öffne einen Bereich, um fortzufahren.</p>
                <RetroButton onClick={() => openTab("messages")} className="mt-3">
                  <Plus size={13} /> Nachrichten öffnen
                </RetroButton>
              </div>
            )}
              </>
            )}
          </section>

          <div
            className={`pointer-events-none absolute inset-y-0 left-0 z-30 flex w-[min(304px,calc(100vw-16px))] transition-transform duration-200 ${
              leftOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            <aside className={`${raised} pointer-events-auto flex min-w-0 flex-1 flex-col overflow-hidden shadow-[5px_0_12px_rgba(60,63,83,0.2)]`}>
              <div className="flex h-10 shrink-0 items-center gap-1 border-b border-[#2f3e63] bg-[#161d2e] px-1">
                <button
                  onClick={() => setLeftTab("friends")}
                  aria-label="Freundesliste anzeigen"
                  aria-pressed={leftTab === "friends"}
                  className={`${leftTab === "friends" ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff]" : raised} flex size-7 items-center justify-center border-2`}
                >
                  <Users size={14} />
                </button>
                <button
                  onClick={() => setLeftTab("board")}
                  aria-label="Bulletin Board anzeigen"
                  aria-pressed={leftTab === "board"}
                  className={`${leftTab === "board" ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff]" : raised} flex size-7 items-center justify-center border-2`}
                >
                  <FileText size={14} />
                </button>
                <span className="ml-1 flex-1 font-bold">
                  {leftTab === "friends" ? "Freunde" : "Bulletin Board"}
                </span>
                <button
                  onClick={() => setLeftOpen(false)}
                  aria-label="Linke Seitenleiste schließen"
                  className={`${raised} flex size-7 items-center justify-center`}
                >
                  <X size={14} />
                </button>
              </div>

              {leftTab === "friends" && (
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-[#0c0f17] p-2">
                  <SearchField
                    placeholder="Benutzer suchen"
                    value={friendSearch}
                    onChange={setFriendSearch}
                  />
                  <SectionTitle
                    icon={Users}
                    title={`GERADE ONLINE (${visibleOnlineUsers.length})`}
                  />
                  <div className="space-y-1">
                    {visibleOnlineUsers.map((onlineUser) => {
                      const displayName =
                        onlineUser.display_name || onlineUser.username;
                      const isCurrentUser = onlineUser.id === userId;
                      const friendship = friendships.find(
                        (savedFriend) =>
                          savedFriend.friend_id === onlineUser.id,
                      );
                      const isBusy = contactBusyIds.includes(onlineUser.id);
                      const statusColor =
                        onlineUser.status === "Abwesend"
                          ? "bg-[#fbbf24]"
                          : onlineUser.status === "Beschäftigt"
                            ? "bg-[#f87171]"
                            : "bg-[#4ade80]";
                      const userContent = (
                        <>
                          <span className="relative shrink-0">
                            <Avatar
                              initials={displayName.slice(0, 2).toUpperCase()}
                              imageUrl={onlineUser.avatar_url}
                              className="rounded-full"
                            />
                            <span
                              aria-label={onlineUser.status}
                              className={`absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-[#0c0f17] ${statusColor}`}
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-bold">
                              {displayName}
                              {isCurrentUser && " (Du)"}
                            </span>
                            <span className="block truncate text-[10px] text-[#94a3b8]">
                              @{onlineUser.username} · {onlineUser.status}
                            </span>
                          </span>
                        </>
                      );
                      return (
                        <div
                          key={onlineUser.id}
                          className={`${raised} flex items-center gap-2 p-1.5`}
                        >
                          {isCurrentUser ? (
                            <div className="flex min-w-0 flex-1 items-center gap-2">
                              {userContent}
                            </div>
                          ) : (
                            <>
                              <button
                                onClick={() => openChat(onlineUser)}
                                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                                aria-label={`Privatnachricht an ${displayName} öffnen`}
                              >
                                {userContent}
                              </button>
                              <button
                                onClick={() => toggleFriendship(onlineUser)}
                                disabled={isBusy}
                                aria-label={
                                  friendship
                                    ? `${displayName} aus Freundesliste entfernen`
                                    : `${displayName} als Freund hinzufügen`
                                }
                                aria-pressed={Boolean(friendship)}
                                className="flex size-7 items-center justify-center disabled:opacity-50"
                              >
                                {friendship ? (
                                  <UserMinus size={14} />
                                ) : (
                                  <UserPlus size={14} />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      );
                    })}
                    {visibleOnlineUsers.length === 0 && (
                      <div
                        role={presenceError ? "alert" : undefined}
                        className={`${inset} p-3 text-center text-[#94a3b8]`}
                      >
                        {presenceError || "Gerade ist niemand sonst online."}
                      </div>
                    )}
                  </div>
                  <SectionTitle
                    icon={Users}
                    title={`FREUNDE ${friendships.length}`}
                    trailing={
                      <button aria-label="Freundesliste anzeigen" className="text-[#94a3b8]">
                        <Eye size={14} />
                      </button>
                    }
                  />
                  <div className="space-y-1">
                    {filteredFriends.map((friend) => {
                      const friendship = friendships.find(
                        (savedFriend) => savedFriend.friend_id === friend.id,
                      );
                      const displayName = friend.display_name || friend.username;
                      const isBusy = contactBusyIds.includes(friend.id);
                      return (
                      <div
                        key={friend.id}
                        className={`${raised} flex items-center gap-2 p-1.5`}
                      >
                        <button
                          onClick={() => openChat(friend)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          aria-label={`Chat mit ${displayName} öffnen`}
                        >
                          <Avatar
                            initials={displayName.slice(0, 2).toUpperCase()}
                            imageUrl={friend.avatar_url}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-bold">{displayName}</span>
                            <span className="block truncate text-[10px] text-[#94a3b8]">
                              @{friend.username} · {friend.status}
                            </span>
                          </span>
                        </button>
                        <button
                          onClick={() => toggleFriendship(friend)}
                          disabled={isBusy}
                          aria-label={
                            friendship
                              ? `${displayName} aus Freundesliste entfernen`
                              : `${displayName} als Freund speichern`
                          }
                          aria-pressed={Boolean(friendship)}
                          className="flex size-7 items-center justify-center disabled:opacity-50"
                        >
                          {friendship ? <UserMinus size={14} /> : <UserPlus size={14} />}
                        </button>
                        <button
                          onClick={() => toggleFavorite(friend)}
                          disabled={isBusy}
                          aria-label={
                            friendship?.is_favorite
                              ? `${displayName} aus Favoriten entfernen`
                              : `${displayName} zu Favoriten hinzufügen`
                          }
                          aria-pressed={Boolean(friendship?.is_favorite)}
                          className="flex size-7 items-center justify-center disabled:opacity-50"
                        >
                          <Heart
                            size={15}
                            className={
                              friendship?.is_favorite
                                ? "fill-[#f87171] text-[#f87171]"
                                : "text-[#64748b]"
                            }
                          />
                        </button>
                      </div>
                    );
                    })}
                    {filteredFriends.length === 0 && (
                      <div className={`${inset} p-3 text-center text-[#94a3b8]`}>
                        {friendSearchTerm
                          ? "Keine Nutzer gefunden."
                          : friendships.length
                            ? "Keine gespeicherten Freunde."
                            : "Noch keine Freunde gespeichert. Suche nach Nutzern."}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {leftTab === "board" && (
                <div className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-[#0c0f17] p-2">
                  <div className="flex items-center gap-1">
                    <IconButton
                      icon={Search}
                      label={boardSearchOpen ? "Suche schließen" : "Gesuche durchsuchen"}
                      pressed={boardSearchOpen}
                      onClick={() => {
                        setBoardSearchOpen((open) => !open);
                        if (boardSearchOpen) setBoardSearch("");
                      }}
                    />
                    <RetroButton
                      onClick={() => {
                        setSelectedBulletinPost(null);
                        setShowBulletinForm(true);
                      }}
                      className="flex min-w-0 flex-1 items-center justify-center gap-1 px-1"
                    >
                      <Plus size={13} /> Eintrag erstellen
                    </RetroButton>
                  </div>
                  {boardSearchOpen && (
                    <SearchField
                      placeholder="Gesuche durchsuchen"
                      value={boardSearch}
                      onChange={setBoardSearch}
                    />
                  )}
                  <div className="grid grid-cols-3 gap-1">
                    {(["SFW", "NSFW", "PWP"] as const).map((filter) => (
                      <button
                        key={filter}
                        onClick={() => setActiveFilter(filter)}
                        aria-pressed={activeFilter === filter}
                        className={`border-2 px-1 py-1.5 text-[10px] font-bold ${
                          activeFilter === filter
                            ? boardCategoryTone[filter]
                            : `${raised} ${boardCategoryTone[filter].split(" ").at(-1)}`
                        }`}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                  {bulletinError && (
                    <div role="alert" className="border border-[#f87171] bg-[#351a22] p-2 text-[10px] text-[#fecaca]">
                      Schwarzes Brett: {bulletinError}
                    </div>
                  )}
                  <div className="space-y-1.5">
                    {filteredPosts.map((post) => {
                      const author = profilesById.get(post.user_id);
                      return (
                        <article
                          key={post.id}
                          className={`${raised} relative flex items-stretch gap-1 p-1`}
                        >
                          <button
                            onClick={() => setSelectedBulletinPost(post)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                            aria-label={`${post.title} öffnen`}
                          >
                            <span className="relative size-[68px] shrink-0 overflow-hidden border border-[#2f3e63] bg-[#202b44]">
                              {post.preview_url && (
                                <CroppedImageLayer
                                  value={post.preview_url}
                                  crop={readImageCrop(post.image_crops, "preview")}
                                />
                              )}
                              {!post.preview_url && (
                                <span className="flex size-full items-center justify-center">
                                  <FileText size={18} className="text-[#64748b]" />
                                </span>
                              )}
                            </span>
                            <span className="min-w-0 flex-1 py-1">
                              <span className="flex items-start gap-1">
                                <span className="min-w-0 flex-1 truncate font-bold">
                                  {post.title}
                                </span>
                                <span className={`${boardCategoryTone[post.category]} shrink-0 border px-1 py-0.5 text-[8px] font-bold`}>
                                  {post.category}
                                </span>
                              </span>
                              <span className="mt-1 block line-clamp-2 text-[10px] leading-4 text-[#94a3b8]">
                                {post.content}
                              </span>
                              <span className="mt-1 block truncate text-[9px] text-[#64748b]">
                                von {author?.display_name || author?.username || "Lorelia"}
                              </span>
                            </span>
                          </button>
                          <button
                            onClick={() => togglePin(post.id)}
                            aria-label={
                              pinnedPosts.includes(post.id)
                                ? "Gesuch lösen"
                                : "Gesuch anpinnen"
                            }
                            aria-pressed={pinnedPosts.includes(post.id)}
                            className="flex size-7 shrink-0 items-center justify-center self-start border border-[#2f3e63] bg-[#0c0f17]"
                          >
                            <Pin
                              size={13}
                              className={
                                pinnedPosts.includes(post.id)
                                  ? "fill-[#60a5fa] text-[#60a5fa]"
                                  : "text-[#64748b]"
                              }
                            />
                          </button>
                        </article>
                      );
                    })}
                    {!dataLoading && filteredPosts.length === 0 && (
                      <div className={`${inset} p-3 text-center text-[#94a3b8]`}>
                        Keine passenden Gesuche.
                      </div>
                    )}
                  </div>

                  {showBulletinForm && (
                    <div className="absolute inset-0 z-20 grid place-items-center bg-[#0c0f17]/95 p-2">
                      <form
                        onSubmit={saveBulletinPost}
                        className={`${raised} max-h-full w-full space-y-2 overflow-y-auto p-3`}
                      >
                        <div className="flex items-center gap-2 border-b border-[#2f3e63] pb-2">
                          <h2 className="flex-1 font-bold">RPG-Gesuch erstellen</h2>
                          <IconButton
                            icon={X}
                            label="Formular schließen"
                            onClick={() => setShowBulletinForm(false)}
                          />
                        </div>
                        <label className="flex flex-col gap-1 font-semibold">
                          Titel
                          <input
                            required
                            maxLength={160}
                            value={newBulletinTitle}
                            onChange={(event) => setNewBulletinTitle(event.target.value)}
                            className={`${inset} h-8 px-2 font-normal`}
                            placeholder="z. B. RPG Sammlung"
                          />
                        </label>
                        <label className="flex flex-col gap-1 font-semibold">
                          Kategorie
                          <select
                            value={newBulletinCategory}
                            onChange={(event) => {
                              const value = event.target.value;
                              if (value === "SFW" || value === "NSFW" || value === "PWP") {
                                setNewBulletinCategory(value);
                              }
                            }}
                            className={`${raised} h-8 px-2 font-normal`}
                          >
                            <option value="SFW">SFW</option>
                            <option value="NSFW">NSFW</option>
                            <option value="PWP">PWP</option>
                          </select>
                        </label>
                        <label className="flex flex-col gap-1 font-semibold">
                          Verknüpftes RPG (optional)
                          <select
                            value={newBulletinRpgId}
                            onChange={(event) => setNewBulletinRpgId(event.target.value)}
                            className={`${raised} h-8 px-2 font-normal`}
                          >
                            <option value="">Kein RPG verknüpfen</option>
                            {rpgs
                              .filter((rpg) => rpg.user_id === userId)
                              .map((rpg) => (
                                <option key={rpg.id} value={rpg.id}>
                                  {rpg.title} · {rpg.folder_name}
                                </option>
                              ))}
                          </select>
                        </label>
                        <ImagePickerField
                          label="Vorschaubild"
                          value={newBulletinPreviewUrl}
                          crop={newBulletinImageCrop}
                          format="square"
                          onValueChange={setNewBulletinPreviewUrl}
                          onCropChange={setNewBulletinImageCrop}
                        />
                        <label className="flex flex-col gap-1 font-semibold">
                          Beschreibung / Suchtext
                          <textarea
                            required
                            maxLength={20000}
                            rows={6}
                            value={newBulletinContent}
                            onChange={(event) => setNewBulletinContent(event.target.value)}
                            className={`${inset} min-h-24 p-2 font-normal leading-5`}
                            placeholder="Beschreibe dein Gesuch ..."
                          />
                        </label>
                        {bulletinError && (
                          <div role="alert" className="border border-[#f87171] bg-[#351a22] p-2 text-[10px] text-[#fecaca]">
                            {bulletinError}
                          </div>
                        )}
                        <div className="flex gap-2">
                          <RetroButton type="submit" disabled={bulletinSaving}>
                            {bulletinSaving ? "Speichert ..." : "Eintrag speichern"}
                          </RetroButton>
                          <RetroButton
                            type="button"
                            onClick={() => setShowBulletinForm(false)}
                          >
                            Abbrechen
                          </RetroButton>
                        </div>
                      </form>
                    </div>
                  )}

                  {selectedBulletinPost && (
                    <div className="absolute inset-0 z-20 grid place-items-center bg-[#0c0f17]/95 p-2">
                      <section className={`${raised} flex max-h-full w-full flex-col overflow-hidden`}>
                        <header className="flex items-center gap-2 border-b border-[#2f3e63] bg-[#161d2e] p-2">
                          <h2 className="min-w-0 flex-1 truncate font-bold">
                            {selectedBulletinPost.title}
                          </h2>
                          <span className={`${boardCategoryTone[selectedBulletinPost.category]} border px-1.5 py-0.5 text-[9px] font-bold`}>
                            {selectedBulletinPost.category}
                          </span>
                          <IconButton
                            icon={X}
                            label="Detail schließen"
                            onClick={() => setSelectedBulletinPost(null)}
                          />
                        </header>
                        {selectedBulletinPost.preview_url && (
                          <div
                            role="img"
                            aria-label={`Vorschaubild: ${selectedBulletinPost.title}`}
                            className="relative h-32 shrink-0 overflow-hidden border-b border-[#2f3e63]"
                          >
                            <CroppedImageLayer
                              value={selectedBulletinPost.preview_url}
                              crop={readImageCrop(selectedBulletinPost.image_crops, "preview")}
                            />
                          </div>
                        )}
                        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
                          <p className="whitespace-pre-wrap text-[11px] leading-5 text-[#cbd5e1]">
                            {selectedBulletinPost.content}
                          </p>
                          <div className="border-t border-[#2f3e63] pt-2 text-[10px] text-[#94a3b8]">
                            von{" "}
                            <strong className="text-[#eef2ff]">
                              {selectedBulletinAuthor?.display_name ||
                                selectedBulletinAuthor?.username ||
                                "Unbekannter Autor"}
                            </strong>
                            <span className="mt-1 block">
                              {new Date(selectedBulletinPost.created_at).toLocaleString("de-DE")}
                            </span>
                          </div>
                          {selectedBulletinPost.rpg_id && (
                            <div className="border-t border-[#2f3e63] pt-2 text-[10px] text-[#94a3b8]">
                              Verknüpftes RPG:{" "}
                              <strong className="text-[#eef2ff]">
                                {selectedBulletinRpg?.title ?? "Beitritt möglich"}
                              </strong>
                            </div>
                          )}
                        </div>
                        <footer className="border-t border-[#2f3e63] p-2">
                          <div className="space-y-2">
                            {bulletinError && (
                              <div role="alert" className="border border-[#f87171] bg-[#351a22] p-2 text-[10px] text-[#fecaca]">
                                {bulletinError}
                              </div>
                            )}
                            {selectedBulletinPost.rpg_id && (
                              <RetroButton
                                onClick={() => void openBulletinRpg(selectedBulletinPost)}
                                disabled={bulletinRpgActionBusy}
                                className="flex w-full items-center justify-center gap-1.5"
                              >
                                <BookOpen size={13} />
                                {bulletinRpgActionBusy
                                  ? "RPG wird geöffnet ..."
                                  : "RPG öffnen / beitreten"}
                              </RetroButton>
                            )}
                            {!selectedBulletinPost.rpg_id &&
                              selectedBulletinPost.user_id === userId && (
                                <RetroButton
                                  onClick={() => void takeOverBulletinPost(selectedBulletinPost)}
                                  disabled={bulletinRpgActionBusy}
                                  className="flex w-full items-center justify-center gap-1.5"
                                >
                                  <Plus size={13} />
                                  {bulletinRpgActionBusy
                                    ? "RPG wird erstellt ..."
                                    : "Als neues RPG übernehmen"}
                                </RetroButton>
                              )}
                            {selectedBulletinPost.user_id !== userId &&
                              !selectedBulletinPost.rpg_id &&
                              selectedBulletinAuthor && (
                                <RetroButton
                                  onClick={() => openChat(selectedBulletinAuthor)}
                                  className="flex w-full items-center justify-center gap-1.5"
                                >
                                  <MessageCircle size={13} />
                                  Autor anschreiben
                                </RetroButton>
                              )}
                          </div>
                        </footer>
                      </section>
                    </div>
                  )}
                </div>
              )}
            </aside>
          </div>

          <div
            className={`pointer-events-none absolute inset-y-0 right-0 z-30 flex w-[min(304px,calc(100vw-16px))] transition-transform duration-200 ${
              rightOpen ? "translate-x-0" : "translate-x-full"
            }`}
          >
            <aside className={`${raised} pointer-events-auto flex min-w-0 flex-1 flex-col overflow-hidden shadow-[-5px_0_12px_rgba(60,63,83,0.2)]`}>
              <div className="flex h-10 shrink-0 items-center gap-1 border-b border-[#2f3e63] bg-[#161d2e] px-1">
                <button
                  onClick={() => setRightTab("vault")}
                  aria-label="Vault-Rollen anzeigen"
                  aria-pressed={rightTab === "vault"}
                  className={`${rightTab === "vault" ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff]" : raised} flex size-7 items-center justify-center border-2`}
                >
                  <Users size={14} />
                </button>
                <button
                  onClick={() => setRightTab("frames")}
                  aria-label="Frames anzeigen"
                  aria-pressed={rightTab === "frames"}
                  className={`${rightTab === "frames" ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff]" : raised} flex size-7 items-center justify-center border-2`}
                >
                  <ImageIcon size={14} />
                </button>
                <button
                  onClick={() => setRightTab("palette")}
                  aria-label="Farbpalette anzeigen"
                  aria-pressed={rightTab === "palette"}
                  className={`${rightTab === "palette" ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff]" : raised} flex size-7 items-center justify-center border-2`}
                >
                  <Palette size={14} />
                </button>
                <span className="ml-1 flex-1 font-bold">
                  {rightTab === "vault"
                    ? "Vault-Rollen"
                    : rightTab === "frames"
                      ? "Frames"
                      : "Farbpalette"}
                </span>
                <button
                  onClick={() => setRightOpen(false)}
                  aria-label="Rechte Seitenleiste schließen"
                  className={`${raised} flex size-7 items-center justify-center`}
                >
                  <X size={14} />
                </button>
              </div>

              {rightTab === "vault" && (
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-[#0c0f17] p-2">
                  <SearchField
                    placeholder="Rollen und Ordner suchen"
                    value={vaultSearch}
                    onChange={setVaultSearch}
                  />
                  <SectionTitle icon={Users} title="Meine Rollen" />
                  <div className="space-y-1">
                    {filteredCharacters.map((character) => (
                      <button
                        key={character.id}
                        type="button"
                        onClick={() =>
                          openCharacterSheet(
                            { kind: "vault", id: character.id },
                            character,
                          )
                        }
                        className={`${raised} flex w-full items-center gap-2 p-1.5 text-left hover:border-t-[#60a5fa] hover:border-l-[#60a5fa]`}
                      >
                        {character.main_image_url && (
                          <span
                            aria-hidden="true"
                            className="size-9 shrink-0 border border-[#2f3e63] bg-cover bg-center"
                            style={{
                              backgroundImage: `url("${character.main_image_url}")`,
                            }}
                          />
                        )}
                        <Avatar
                          initials={character.name
                            .split(/\s+/)
                            .map((part) => part[0] ?? "")
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                          imageUrl={character.avatar_url}
                          crop={readImageCrop(character.image_crops, "avatar")}
                          size="size-9"
                        />
                        <span className="min-w-0 flex-1">
                          <span
                            className="block truncate font-bold"
                            style={{ color: character.accent_color }}
                          >
                            {character.name}
                          </span>
                          <span className="block truncate text-[10px] text-[#94a3b8]">
                            {character.title ||
                              [character.age, character.gender].filter(Boolean).join(" · ") ||
                              character.bio ||
                              "Steckbrief öffnen"}
                          </span>
                        </span>
                        <Pencil size={14} className="shrink-0 text-[#94a3b8]" />
                      </button>
                    ))}
                    {!dataLoading && filteredCharacters.length === 0 && (
                      <div className={`${inset} p-3 text-center text-[#94a3b8]`}>
                        Noch keine Rollen gespeichert.
                      </div>
                    )}
                  </div>
                  <RetroButton
                    type="button"
                    className="mt-1 flex items-center justify-center gap-1.5"
                    onClick={() => openCharacterSheet({ kind: "vault", id: null })}
                  >
                    <Plus size={13} /> Neue Rolle / Steckbrief
                  </RetroButton>
                </div>
              )}

              {rightTab === "frames" && (
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-[#0c0f17] p-2">
                  <SearchField
                    placeholder="Frames suchen"
                    value={frameSearch}
                    onChange={setFrameSearch}
                  />
                  <SectionTitle icon={ImageIcon} title="Design-Vorlagen" />
                  <div className="space-y-1">
                    {filteredFrames.map((frame) => (
                      <button
                        key={frame.id}
                        onClick={() => {
                          setSelectedFrameId(frame.id);
                          setPostFrameId(frame.id);
                        }}
                        aria-pressed={selectedFrameId === frame.id}
                        className={`${selectedFrameId === frame.id ? "border-t-[#60a5fa] border-l-[#60a5fa] border-r-[#07090e] border-b-[#07090e] bg-[#2563eb] text-[#eef2ff]" : raised} flex w-full items-center gap-2 border-2 p-1.5 text-left`}
                      >
                        <span
                          className="flex h-9 w-14 shrink-0 items-center justify-center border border-[#2f3e63] bg-[#1f2b44] bg-cover bg-center"
                          style={
                            frame.preview_url
                              ? { backgroundImage: `url("${frame.preview_url}")` }
                              : undefined
                          }
                        >
                          {!frame.preview_url && (
                            <span className="h-5 w-9 border border-[#2f3e63] bg-[#0c0f17]" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-semibold">{frame.name}</span>
                        {selectedFrameId === frame.id && <Check size={13} />}
                      </button>
                    ))}
                    {!dataLoading && filteredFrames.length === 0 && (
                      <div className={`${inset} p-3 text-center text-[#94a3b8]`}>
                        Noch keine Frames gespeichert.
                      </div>
                    )}
                  </div>
                  <RetroButton
                    type="button"
                    className="mt-1 flex items-center justify-center gap-1.5"
                    onClick={openNewFrameEditor}
                  >
                    <Plus size={13} /> Neuen Frame erstellen
                  </RetroButton>
                </div>
              )}

              {rightTab === "palette" && (
                <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-[#0c0f17] p-2">
                  <SectionTitle icon={Palette} title="Deine Farben" />
                  <p className="text-[10px] text-[#94a3b8]">Farben für Profil und Design-Frames.</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      ["Nachtschwarz", "#0c0f17"],
                      ["Mitternachtsblau", "#161d2e"],
                      ["Kühle Kante", "#2f3e63"],
                      ["Tiefe Kante", "#07090e"],
                      ["Königsblau", "#2563eb"],
                      ["Eisblau", "#60a5fa"],
                      ["Mondweiß", "#eef2ff"],
                      ["Silbergrau", "#94a3b8"],
                    ].map(([name, color]) => (
                      <button
                        key={name}
                        title={name}
                        className="flex flex-col items-center gap-1"
                      >
                        <span
                          className={`${raised} size-12`}
                          style={{ backgroundColor: color }}
                        />
                        <span className="text-[9px]">{name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      </div>
      {applicationTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] grid place-items-center bg-[#07090e]/90 p-3"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setApplicationTarget(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="rpg-application-title"
              className={`${raised} flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden`}
            >
              <header className="flex items-center gap-2 border-b border-[#2f3e63] bg-[#161d2e] p-3">
                <Users size={16} className="text-[#60a5fa]" />
                <div className="min-w-0 flex-1">
                  <h2 id="rpg-application-title" className="truncate font-bold">
                    Bewerbung ·{" "}
                    {applicationTarget.kind === "request"
                      ? applicationTarget.request.title
                      : applicationTarget.role.name}
                  </h2>
                  <p className="truncate text-[10px] text-[#94a3b8]">
                    {rpgs.find(
                      (rpg) =>
                        rpg.id ===
                        (applicationTarget.kind === "request"
                          ? applicationTarget.request.rpg_id
                          : applicationTarget.role.rpg_id),
                    )?.title || "RPG"}
                  </p>
                </div>
                <IconButton
                  icon={X}
                  type="button"
                  label="Bewerbung schließen"
                  onClick={() => setApplicationTarget(null)}
                />
              </header>
              <form
                onSubmit={submitRpgApplication}
                className="min-h-0 space-y-3 overflow-y-auto p-3"
              >
                <div className="flex gap-1">
                  <RetroButton
                    type="button"
                    pressed={!applicationUsesNewCharacter}
                    onClick={() => setApplicationUsesNewCharacter(false)}
                    disabled={characters.length === 0}
                    className="flex-1"
                  >
                    Aus dem Vault
                  </RetroButton>
                  <RetroButton
                    type="button"
                    pressed={applicationUsesNewCharacter}
                    onClick={() => setApplicationUsesNewCharacter(true)}
                    className="flex-1"
                  >
                    Neuer Charakter
                  </RetroButton>
                </div>
                {applicationUsesNewCharacter ? (
                  <label className="grid gap-1 text-[10px] font-bold">
                    Charaktername
                    <input
                      required
                      maxLength={120}
                      value={applicationNewCharacterName}
                      onChange={(event) =>
                        setApplicationNewCharacterName(event.target.value)
                      }
                      className={`${inset} h-9 px-2 text-[11px] font-normal`}
                      placeholder="Name des Charakters"
                    />
                  </label>
                ) : (
                  <label className="grid gap-1 text-[10px] font-bold">
                    Charakter auswählen
                    <select
                      required
                      value={applicationCharacterId}
                      onChange={(event) =>
                        setApplicationCharacterId(event.target.value)
                      }
                      className={`${inset} h-9 px-2 text-[11px] font-normal`}
                    >
                      <option value="">Charakter auswählen ...</option>
                      {characters.map((character) => (
                        <option key={character.id} value={character.id}>
                          {character.name}
                          {character.title ? ` · ${character.title}` : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="grid gap-1 text-[10px] font-bold">
                  Nachricht an die Spielleitung
                  <textarea
                    maxLength={2000}
                    rows={5}
                    value={applicationMessage}
                    onChange={(event) => setApplicationMessage(event.target.value)}
                    className={`${inset} resize-y p-2 text-[11px] font-normal`}
                    placeholder="Stell dich kurz vor und erzähl, warum du dabei sein möchtest."
                  />
                </label>
                {activeRpgError && (
                  <p role="alert" className="text-[10px] text-[#fecaca]">
                    {activeRpgError}
                  </p>
                )}
                <footer className="flex justify-end gap-2 border-t border-[#2f3e63] pt-3">
                  <RetroButton
                    type="button"
                    onClick={() => setApplicationTarget(null)}
                  >
                    Abbrechen
                  </RetroButton>
                  <RetroButton
                    type="submit"
                    pressed
                    disabled={
                      rpgApplicationSaving ||
                      (applicationUsesNewCharacter
                        ? !applicationNewCharacterName.trim()
                        : !applicationCharacterId)
                    }
                  >
                    {rpgApplicationSaving ? "Sendet ..." : "Bewerbung senden"}
                  </RetroButton>
                </footer>
              </form>
            </section>
          </div>,
          document.body,
        )}
      {showFrameForm && (
        <FrameCreator
          title={frameEditorId ? "Frame bearbeiten" : "Neuen Frame erstellen"}
          name={newFrameName}
          onNameChange={setNewFrameName}
          previewUrl={newFramePreviewUrl}
          onPreviewUrlChange={setNewFramePreviewUrl}
          template={newFrameTemplate}
          onTemplateChange={setNewFrameTemplate}
          onSubmit={saveFrame}
          onCancel={closeFrameEditor}
          saving={frameSaving}
          error={dataError}
        />
      )}
    </main>
  );
}
