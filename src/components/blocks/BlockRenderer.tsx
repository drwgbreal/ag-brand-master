"use client";

import { memo } from "react";
import type { Block } from "@/types/ag";
import type { ExtractedSwatch } from "@/lib/color-extract";
import ImageBlock from "./ImageBlock";
import SwatchBlock from "./SwatchBlock";
import NoteBlock from "./NoteBlock";
import TypographyBlock from "./TypographyBlock";
import LogoTesterBlock from "./LogoTesterBlock";
import BriefBlock from "./BriefBlock";
import SubboardBlock from "./SubboardBlock";
import FrameBlock from "./FrameBlock";
import ColumnBlock from "./ColumnBlock";
import TodoBlock from "./TodoBlock";
import TableBlock from "./TableBlock";
import LinkBlock from "./LinkBlock";
import CommentBlock from "./CommentBlock";
import FileBlock from "./FileBlock";
import DrawingBlock from "./DrawingBlock";

interface BlockRendererProps {
  block: Block;
  allSwatches: { id: string; name: string; hex: string }[];
  headingFont?: string;
  bodyFont?: string;
  readOnly: boolean;
  onUpdateContent: (blockId: string, patch: Record<string, unknown>) => void;
  onTogglePublished: (blockId: string) => void;
  onUploadFile: (file: File) => Promise<{ publicUrl: string; assetId?: string } | null>;
  onSpawnSwatches: (sourceBlock: Block, swatches: ExtractedSwatch[]) => void;
  onOpenSubboard: (childBoardId: string | undefined, blockId: string, title: string) => void;
  onNotify: (msg: string, tone?: "info" | "error") => void;
}

function BlockRenderer({
  block,
  allSwatches,
  headingFont,
  bodyFont,
  readOnly,
  onUpdateContent,
  onTogglePublished,
  onUploadFile,
  onSpawnSwatches,
  onOpenSubboard,
  onNotify,
}: BlockRendererProps) {
  const update = (patch: Record<string, unknown>) => onUpdateContent(block.id, patch);

  switch (block.type) {
    case "image":
      return (
        <ImageBlock
          block={block}
          readOnly={readOnly}
          onUpdateContent={update}
          onUploadFile={onUploadFile}
          onSpawnSwatches={(sw) => onSpawnSwatches(block, sw)}
          onNotify={onNotify}
        />
      );
    case "swatch":
      return (
        <SwatchBlock
          block={block}
          allSwatches={allSwatches}
          readOnly={readOnly}
          onUpdateContent={update}
        />
      );
    case "note":
      return (
        <NoteBlock
          block={block}
          readOnly={readOnly}
          headingFont={headingFont}
          bodyFont={bodyFont}
          onUpdateContent={update}
        />
      );
    case "typography":
      return (
        <TypographyBlock
          block={block}
          readOnly={readOnly}
          onUpdateContent={update}
        />
      );
    case "logo_tester":
      return (
        <LogoTesterBlock
          block={block}
          allSwatches={allSwatches}
          readOnly={readOnly}
          onUpdateContent={update}
          onUploadFile={onUploadFile}
        />
      );
    case "brief":
      return (
        <BriefBlock
          block={block}
          readOnly={readOnly}
          onUpdateContent={update}
          onUploadFile={onUploadFile}
        />
      );
    case "subboard":
      return <SubboardBlock block={block} onOpenSubboard={onOpenSubboard} />;
    case "frame":
      return (
        <FrameBlock
          block={block}
          readOnly={readOnly}
          onUpdateContent={update}
          onTogglePublished={() => onTogglePublished(block.id)}
        />
      );
    case "column":
      return <ColumnBlock block={block} readOnly={readOnly} onUpdateContent={update} />;
    case "todo":
      return <TodoBlock block={block} readOnly={readOnly} onUpdateContent={update} />;
    case "table":
      return <TableBlock block={block} readOnly={readOnly} onUpdateContent={update} />;
    case "link":
      return <LinkBlock block={block} />;
    case "comment":
      return <CommentBlock block={block} readOnly={readOnly} onUpdateContent={update} />;
    case "file":
      return <FileBlock block={block} />;
    case "drawing":
      return <DrawingBlock block={block} />;
    default:
      return null;
  }
}

export default memo(BlockRenderer);
