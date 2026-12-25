# Organization

How FlowDesk decides where a file goes, and how it moves it safely.

## How a file is classified

Your own rules come first. After them, the local engine looks at the extension, the name, the metadata and, if you allow content analysis, the text inside. Each decision has a confidence value and a reason you can read in the simulation.

## Rules

A rule has conditions and actions. Conditions can look at the name, extension, type, category, size, dates, age, path, metadata or confidence, and can be grouped with **all** or **any**. Actions can move a file, group by date, ignore it, protect it or keep it away from Gemini.

Rules run in the order you set. Rules that protect or ignore always win, whatever their position.

## What is never touched

- System folders, apps and libraries such as Photos.
- Development projects, recognized by signs such as a Git repository, `package.json` or `Cargo.toml`.
- Unfinished downloads, databases and virtual machines.
- Anything you exclude by folder, file, extension, pattern or regular expression.

## How a move is made

1. The file is checked again right before it moves.
2. The intention is written down before the disk is touched.
3. On the same disk, the file is renamed, without ever replacing an existing one. If the name is taken, the file gets a number.
4. Between disks, the file is copied and both copies are compared. Only then is the original removed.

## Undo and recovery

Undo returns each file if it’s still where FlowDesk left it and wasn’t replaced. Edits you made since are kept, and if the old name is taken, the file gets a number. Empty folders created along the way are left behind.

If a run is interrupted, for example by a power cut, FlowDesk compares its records with the disk the next time it opens. Anything ambiguous waits for you in **Recovery**.

Undo doesn’t bring back files deleted outside FlowDesk, or earlier versions of their content.
