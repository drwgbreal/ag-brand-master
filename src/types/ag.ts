export type BlockType =
  | "image"
  | "swatch"
  | "note"
  | "typography"
  | "logo_tester"
  | "brief"
  | "subboard"
  | "frame"
  | "column"
  | "todo"
  | "table"
  | "link"
  | "comment"
  | "file"
  | "drawing";

export type BoardRole = "owner" | "editor" | "commenter" | "viewer";
export type ShareMode = "full" | "frames_only";
export type SharePermission = "view" | "comment" | "edit";
export type AssetSourceType =
  | "upload"
  | "paste"
  | "url"
  | "arena"
  | "unsplash"
  | "pinterest";

export interface BoardSettings {
  dotGrid: boolean;
  snapToGrid: boolean;
  lockLayout: boolean;
  hidePrivateFrames: boolean;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  default_workspace_id: string | null;
}

export interface Workspace {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
}

export interface Board {
  id: string;
  workspace_id: string;
  parent_board_id: string | null;
  title: string;
  slug: string;
  template_type: string;
  is_public: boolean;
  share_mode: ShareMode;
  share_permission: SharePermission;
  share_passcode_hash?: string | null;
  has_passcode?: boolean;
  share_expires_at: string | null;
  settings_json: BoardSettings;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface BoardMember {
  board_id: string;
  user_id: string;
  role: BoardRole;
  created_at: string;
  profiles?: Pick<Profile, "id" | "email" | "full_name" | "avatar_url">;
}

export interface Attribution {
  author?: string;
  authorUrl?: string;
  sourceName?: string;
  sourceUrl?: string;
  license?: string;
}

export interface ImageBlockCrop {
  x: number; // 0 to 100 (%) horizontal focal point
  y: number; // 0 to 100 (%) vertical focal point
  zoom: number; // 1 to 3 scale factor
}

export interface ImageBlockContent {
  url?: string;
  assetId?: string;
  caption?: string;
  fit?: "cover" | "contain";
  lockAspect?: boolean;
  aspectRatio?: number;
  crop?: ImageBlockCrop;
  placeholderLabel?: string;
  attribution?: Attribution;
}

export interface SwatchBlockContent {
  name: string;
  hex: string;
  notes?: string;
  compareHex?: string;
}

export interface NoteBlockContent {
  text: string;
  preset: "display" | "subheading" | "body";
  align?: "left" | "center" | "right";
  bold?: boolean;
  italic?: boolean;
  placeholder?: string;
  transparent?: boolean;
}

export interface TypographyBlockContent {
  headingFont: string;
  bodyFont: string;
  sampleHeading: string;
  sampleSubheading: string;
  sampleBody: string;
  sampleCaption: string;
  tracking: number; // em
  lineHeight: number;
}

export interface LogoTesterBlockContent {
  logoUrl?: string;
  label?: string;
  background: "light" | "dark" | "checkerboard" | string;
  padding?: number;
  scale?: number;
}

export interface BriefBlockContent {
  title: string;
  objective: string;
  audience: string;
  moodKeywords: string;
  lightingStyling: string;
  locationTalent: string;
  approved: boolean;
  referenceUrls: string[];
  badge?: string;
}

export interface SubboardBlockContent {
  childBoardId?: string;
  title: string;
  description?: string;
  cardCount?: number;
}

export interface FrameBlockContent {
  title: string;
  order: number;
  description?: string;
  locked?: boolean;
  background?: string;
}

export interface ColumnBlockContent {
  title: string;
  items: { id: string; text: string; kind?: "note" | "tag" }[];
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TodoBlockContent {
  title: string;
  items: TodoItem[];
}

export interface TableBlockContent {
  title?: string;
  headers: string[];
  rows: string[][];
}

export interface LinkBlockContent {
  url: string;
  title: string;
  description?: string;
  image?: string;
  favicon?: string;
  siteName?: string;
}

export interface CommentBlockContent {
  text: string;
  authorName?: string;
  resolved?: boolean;
}

export interface FileBlockContent {
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

export interface DrawingBlockContent {
  pathData: string;
  stroke: string;
  strokeWidth: number;
  viewBox: string;
}

export type BlockContent =
  | ImageBlockContent
  | SwatchBlockContent
  | NoteBlockContent
  | TypographyBlockContent
  | LogoTesterBlockContent
  | BriefBlockContent
  | SubboardBlockContent
  | FrameBlockContent
  | ColumnBlockContent
  | TodoBlockContent
  | TableBlockContent
  | LinkBlockContent
  | CommentBlockContent
  | FileBlockContent
  | DrawingBlockContent
  | Record<string, unknown>;

export interface Block {
  id: string;
  board_id: string;
  type: BlockType;
  x: number;
  y: number;
  width: number;
  height: number;
  z_index: number;
  is_unsorted: boolean;
  is_published: boolean;
  is_deleted: boolean;
  parent_frame_id: string | null;
  content_json: Record<string, unknown>;
  style_json: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface BlockConnection {
  id: string;
  board_id: string;
  from_block_id: string;
  to_block_id: string;
  label: string | null;
  style_json: {
    stroke?: string;
    dashed?: boolean;
    arrow?: boolean;
  };
  created_at: string;
}

export interface CommentItem {
  id: string;
  board_id: string;
  block_id: string | null;
  author_id: string | null;
  author_name: string | null;
  body: string;
  resolved: boolean;
  created_at: string;
}

export interface AssetRecord {
  id: string;
  workspace_id: string;
  board_id: string | null;
  storage_path: string;
  public_url: string;
  mime_type: string;
  size_bytes: number;
  source_type: AssetSourceType;
  source_url: string | null;
  attribution_json: Attribution;
  created_by: string | null;
  created_at: string;
}

export interface TemplateBlockSpec {
  key: string;
  type: BlockType;
  x: number;
  y: number;
  width: number;
  height: number;
  z_index?: number;
  is_published?: boolean;
  content_json: Record<string, unknown>;
  style_json?: Record<string, unknown>;
}

export interface TemplateDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  featured?: boolean;
  blocks: TemplateBlockSpec[];
}

export interface CollaboratorPresence {
  userId: string;
  name: string;
  color: string;
  avatarUrl?: string | null;
  x?: number;
  y?: number;
  lastActive?: number;
}

export interface BreadcrumbItem {
  id: string;
  title: string;
  href: string;
}
