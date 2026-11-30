import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { conflictKindOf, hasConflictMarkers } from "../../shared/conflict";
import type { ConflictFile, ConflictKind, ConflictSide, FileChange, RepoStatus } from "../../shared/types";
import { conflictSides } from "./ConflictSides";
import { getStatus, GitError, runGit } from "./GitService";
import { assertSafePath } from "./WorkTree";

const MAX_BYTES = 5 * 1024 * 1024;

/** Só caminhos que o Git marca como conflitados passam: o renderer não consegue gravar em arquivo qualquer. */
async function findConflicted(root: string, path: string): Promise<{ file: FileChange; status: RepoStatus }> {
  const safe = assertSafePath(path);
  const status = await getStatus(root);
  const file = status.files.find((f) => f.conflicted && f.path === safe);
  if (!file) throw new Error("Este arquivo não está em conflito.");
  return { file, status };
}

async function requireConflicted(root: string, path: string): Promise<FileChange> {
  return (await findConflicted(root, path)).file;
}

/** Lê o arquivo em conflito como o Git o deixou (com marcadores). Binário, grande ou não-UTF-8 não são editáveis. */
export async function getConflict(root: string, path: string): Promise<ConflictFile> {
  const { file, status } = await findConflicted(root, path);
  const kind = conflictKindOf(file);
  const base = { path: file.path, kind, operation: status.operation, sides: await conflictSides(root, status) };
  let buffer: Buffer;
  try {
    buffer = await readFile(join(root, file.path));
  } catch {
    return { ...base, content: "", editable: false, reason: "O arquivo não existe no disco (foi removido por um dos lados)." };
  }
  if (buffer.length > MAX_BYTES) {
    return { ...base, content: "", editable: false, reason: "Arquivo grande demais para o editor de conflitos." };
  }
  const content = buffer.toString("utf8");
  if (buffer.includes(0) || !Buffer.from(content, "utf8").equals(buffer)) {
    return { ...base, content: "", editable: false, reason: "Arquivo binário ou fora de UTF-8: escolha uma das versões inteiras." };
  }
  if (!hasConflictMarkers(content)) {
    return { ...base, content, editable: false, reason: "Não há marcadores de conflito no arquivo: escolha uma das versões inteiras." };
  }
  return { ...base, content, editable: true, reason: null };
}

/** Grava o resultado montado no editor e coloca o arquivo no stage (marca como resolvido). */
export async function resolveConflict(root: string, path: string, content: string): Promise<void> {
  const file = await requireConflicted(root, path);
  if (hasConflictMarkers(content)) throw new Error("O resultado ainda tem marcadores de conflito (<<<<<<<, =======, >>>>>>>).");
  await writeFile(join(root, file.path), content, "utf8");
  await runGit(root, ["add", "--", file.path]);
}

/** Resolve o arquivo inteiro com a versão de um dos lados (ou removendo-o, se aquele lado o removeu). */
export async function resolveConflictSide(root: string, path: string, side: ConflictSide): Promise<void> {
  const file = await requireConflicted(root, path);
  if (side !== "ours" && side !== "theirs") throw new Error("Lado inválido.");
  try {
    await runGit(root, ["checkout", `--${side}`, "--", file.path]);
    await runGit(root, ["add", "--", file.path]);
  } catch (e) {
    if (e instanceof GitError && /does not have (our|their) version/i.test(e.stderr)) {
      await runGit(root, ["rm", "-f", "--", file.path]);
      return;
    }
    throw e;
  }
}

/** O arquivo em conflito como estava antes de ser resolvido: texto com marcadores e entradas 1/2/3 do índice. */
export interface ConflictSnapshot {
  path: string;
  content: string;
  /** Saída de `git ls-files -u -z` (formato aceito por `update-index -z --index-info`). */
  stages: string;
}

/** Guarda o que é preciso para devolver o arquivo ao estado de conflito depois de resolvido. */
export async function snapshotConflict(root: string, path: string): Promise<ConflictSnapshot> {
  const file = await requireConflicted(root, path);
  const content = await readFile(join(root, file.path), "utf8");
  const stages = await runGit(root, ["--literal-pathspecs", "ls-files", "-u", "-z", "--", file.path]);
  if (stages === "") throw new Error("Este arquivo não está em conflito.");
  return { path: file.path, content, stages };
}

export interface ReopenItem {
  snapshot: ConflictSnapshot;
  /** O que foi gravado ao resolver; se o arquivo mudou desde então, não é revertido. */
  applied: string;
}

/**
 * Devolve cada arquivo ao estado de conflito: recoloca as entradas 1/2/3 no índice e regrava o texto com marcadores.
 * Arquivo alterado depois de resolvido, ou que já voltou a ficar em conflito, é pulado com o motivo.
 */
export async function reopenConflicts(root: string, items: readonly ReopenItem[]): Promise<{ reopened: string[]; skipped: { path: string; reason: string }[] }> {
  const reopened: string[] = [];
  const skipped: { path: string; reason: string }[] = [];
  const status = await getStatus(root);
  for (const { snapshot, applied } of items) {
    const path = assertSafePath(snapshot.path);
    if (status.files.some((f) => f.conflicted && f.path === path)) {
      skipped.push({ path, reason: `${path} já está em conflito.` });
      continue;
    }
    let current: string | null;
    try {
      current = await readFile(join(root, path), "utf8");
    } catch {
      current = null;
    }
    if (current !== applied) {
      skipped.push({ path, reason: `${path} foi alterado depois da IA e não foi revertido.` });
      continue;
    }
    // Uma entrada com modo 0 tira o caminho do índice; depois entram os estágios do conflito.
    const oid = /^\d+ ([0-9a-f]+) /.exec(snapshot.stages)?.[1];
    if (!oid) {
      skipped.push({ path, reason: `${path}: não foi possível restaurar o conflito.` });
      continue;
    }
    await runGit(root, ["update-index", "-z", "--index-info"], { input: `0 ${"0".repeat(oid.length)}\t${path}\0${snapshot.stages}` });
    await writeFile(join(root, path), snapshot.content, "utf8");
    reopened.push(path);
  }
  return { reopened, skipped };
}
