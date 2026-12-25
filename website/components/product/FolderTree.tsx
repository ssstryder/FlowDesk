import { Folder as FolderIcon } from "lucide-react";
import { KindIcon } from "./FileIcon";
import { kindOf } from "@/content/files";

export interface TreeNode {
  name: string;
  children?: TreeNode[];
}
export function FolderTree({ nodes }: { nodes: TreeNode[] }) {
  return (
    <ul className="space-y-1 font-mono text-sm">
      {nodes.map((n) => (
        <li key={n.name}>
          <span className="flex items-center gap-2 py-0.5">
            {n.children ? <FolderIcon size={15} className="shrink-0 text-link" aria-hidden /> : <KindIcon kind={kindOf(n.name)} size={15} />}
            <span className={n.children ? "text-ink" : "truncate text-ink2"}>{n.name}</span>
          </span>
          {n.children && n.children.length > 0 && (
            <div className="ml-[7px] border-l border-line2 pl-4">
              <FolderTree nodes={n.children} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
