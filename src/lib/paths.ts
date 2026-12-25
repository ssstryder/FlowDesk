export const dirname = (path: string) => path.slice(0, Math.max(1, path.lastIndexOf("/")));
export const basename = (path: string) => path.slice(path.lastIndexOf("/") + 1);
/** "/Users/ana/Documents" -> "~/Documents" */
export const tildify = (path: string) => path.replace(/^\/Users\/[^/]+/, "~");
/** Path of `path` relative to `root`, or the tilde form when it is outside. */
export const relativeTo = (path: string, root: string | undefined) =>
  root && path.startsWith(`${root}/`) ? path.slice(root.length + 1) : tildify(path);
export const extensionOf = (name: string) => (name.includes(".") ? name.split(".").pop()!.toLowerCase() : "");
