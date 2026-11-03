// Conflitos: seção própria, faixa com contagem, aviso no diff de commit, editor (passos, navegação, avanço automático),
// confirmação ao marcar resolvido com marcadores e conclusão do merge.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { checker, git, identity, openApp, refRow, sandbox, selectCommit, until, waitIdle } from "./helpers.mjs";

const { check, finish } = checker("E2E conflitos");
const sb = sandbox("conf");
execFileSync("git", ["init", "-b", "main", sb.work], { stdio: "ignore" });
identity(sb.work);
const lines = (edits = {}) => Array.from({ length: 10 }, (_, i) => edits[i + 1] ?? `linha ${i + 1}`).join("\n") + "\n";
const write = (name, content) => writeFileSync(`${sb.work}/${name}`, content);
const commitAll = (msg) => {
  git(sb.work, "add", "-A");
  git(sb.work, "commit", "-m", msg);
};

write("a.txt", lines());
write("b.txt", "b original\n");
write("c.txt", "c original\n");
write("d.txt", "sem conflito\n");
commitAll("base");
git(sb.work, "switch", "-c", "feature");
write("a.txt", lines({ 2: "deles2", 9: "deles9" }));
write("b.txt", "b da feature\n");
write("c.txt", "c da feature\n");
write("d.txt", "sem conflito, mudado na feature\n");
commitAll("feature");
const featureHash = git(sb.work, "rev-parse", "HEAD").trim();
git(sb.work, "switch", "main");
write("a.txt", lines({ 2: "nosso2", 9: "nosso9" }));
git(sb.work, "rm", "-q", "b.txt");
write("c.txt", "c da main\n");
commitAll("main");

const { app, win, errors } = await openApp(sb.work);
await refRow(win, "feature").getByTitle("Fazer merge desta branch na atual").click();
await win.getByText(/Merge em andamento/).waitFor();
await waitIdle(win);

// ----- seção Conflitos e faixa -----
const section = win.getByRole("region", { name: "Conflitos" });
await section.waitFor();
check("a seção Conflitos mostra os 3 arquivos", (await section.locator(".fsec-title").innerText()).includes("Conflitos (3)"));
check("a seção vem antes de não staged e staged", (await win.locator(".changes .fsec").first().getAttribute("aria-label")) === "Conflitos");
check("o tipo do conflito aparece por extenso", (await section.locator("li", { hasText: "b.txt" }).innerText()).includes("removido por nós e modificado por eles"));
const unstagedText = await win.getByRole("region", { name: "Arquivos não staged" }).innerText();
check("conflitados não aparecem em não staged", !unstagedText.includes("a.txt") && !unstagedText.includes("c.txt"), unstagedText);

const banner = win.locator(".op-banner");
check("a faixa diz quantos arquivos estão em conflito", (await banner.innerText()).includes("3 arquivos em conflito"));
check("a faixa lista os nomes", (await banner.locator(".op-file").allInnerTexts()).join(",") === "a.txt,b.txt,c.txt");
check("Continuar fica desabilitado com conflitos", await banner.getByRole("button", { name: /antes de continuar/ }).isDisabled());

// ----- aviso no diff de commit -----
await selectCommit(win, sb.work, featureHash);
await win.locator('.commit-panel button.file-open[title="a.txt"]').click();
const hint = win.locator(".diff-conflict-hint");
await hint.waitFor();
check("o diff do commit avisa que o arquivo está em conflito", (await hint.innerText()).includes("em conflito no merge em andamento"));
await win.locator('.commit-panel button.file-open[title="d.txt"]').click();
check("arquivo sem conflito abre sem o aviso", await until(async () => (await win.locator(".diff-conflict-hint").count()) === 0));
await win.locator('.commit-panel button.file-open[title="a.txt"]').click();
await hint.getByRole("button", { name: "Abrir editor de conflitos" }).click();

// ----- a.txt: dois blocos, passos e navegação -----
const blocks = win.locator(".conflict-block");
await blocks.nth(1).waitFor();
check("o aviso leva ao editor de conflitos", (await blocks.count()) === 2);
check("o editor mostra a posição entre os arquivos", (await win.locator(".conflict-files-nav").innerText()).includes("Arquivo 1 de 3"));
check("os passos usam os nomes das branches", (await win.locator(".conflict-steps").innerText()).includes("Usar main"));
check("o contador começa em 0 de 2", (await win.locator(".conflict-nav").innerText()).includes("0 de 2 blocos resolvidos"));
const firstTitles = blocks.nth(0).locator(".conflict-side-name");
check("o painel nosso mostra a branch atual", (await firstTitles.nth(0).innerText()) === "main");
check("o painel deles mostra a branch mesclada", (await firstTitles.nth(1).innerText()) === "feature");
const save = win.getByRole("button", { name: "Salvar e ir para o próximo" });
check("com outros arquivos pendentes, salvar avisa que segue para o próximo", (await save.count()) === 1);
check("salvar começa desabilitado", await save.isDisabled());

await win.getByRole("button", { name: "Próximo arquivo em conflito" }).click();
await win.getByText(/removido por nós/).waitFor();
check("o botão próximo abre o arquivo seguinte", (await win.locator(".conflict-files-nav").innerText()).includes("Arquivo 2 de 3"));
await win.getByRole("button", { name: "Arquivo em conflito anterior" }).click();
await blocks.nth(1).waitFor();

await blocks.nth(0).getByRole("button", { name: "Usar nosso" }).click();
check("o contador acompanha as escolhas", (await win.locator(".conflict-nav").innerText()).includes("1 de 2 blocos resolvidos"));
await blocks.nth(1).getByRole("button", { name: "Editar à mão" }).click();
await win.getByLabel("Texto final do conflito 2").fill("final9\n");
check("sem pendentes, Próximo pendente desabilita", await win.getByRole("button", { name: "Próximo pendente" }).isDisabled());
await save.click();
const expected = lines({ 2: "nosso2", 9: "final9" });
check("o arquivo é gravado com a resolução", await until(() => readFileSync(`${sb.work}/a.txt`, "utf8") === expected));
check("depois de salvar, o editor abre o próximo arquivo em conflito", await until(async () => (await win.getByText(/removido por nós/).count()) === 1));

// ----- b.txt: removido por nós, modificado por eles -----
const removing = win.getByRole("button", { name: /Arquivo inteiro: nosso \(main\) \(remove o arquivo\)/ });
check("o editor avisa que o lado escolhido remove o arquivo", await until(async () => (await removing.count()) === 1));
await removing.click();
check("b.txt é removido e deixa de ser conflito", await until(() => !existsSync(`${sb.work}/b.txt`) && !git(sb.work, "status", "--porcelain").includes("UD")));
check("o editor avança para c.txt", await until(async () => (await win.locator(".diff-bar strong").innerText()) === "c.txt"));
await waitIdle(win);

// ----- Marcar resolvido com marcadores pede confirmação -----
await win.getByRole("button", { name: "← Grafo" }).click();
check("a faixa atualiza a contagem", await until(async () => (await banner.innerText()).includes("1 arquivo em conflito")));
await section.getByRole("button", { name: "Marcar c.txt como resolvido" }).click();
const dialog = win.locator("dialog.confirm");
await dialog.waitFor();
check("a confirmação diz quantos blocos restam", (await dialog.innerText()).includes("c.txt ainda tem 1 bloco de conflito"));
await dialog.getByRole("button", { name: "Cancelar" }).click();
await waitIdle(win);
check("cancelar mantém c.txt em conflito", git(sb.work, "status", "--porcelain").includes("UU c.txt") && (await section.count()) === 1);

// ----- último arquivo: fecha o editor e a faixa pede Continuar -----
await section.getByRole("button", { name: "Resolver c.txt" }).click();
await blocks.first().waitFor();
check("único arquivo: navegação desabilitada", await win.getByRole("button", { name: "Próximo arquivo em conflito" }).isDisabled());
await blocks.first().getByRole("button", { name: "Usar deles" }).click();
await win.getByRole("button", { name: "Salvar resolução" }).click();
check("o editor fecha ao resolver o último", await until(async () => (await win.locator(".conflict-block").count()) === 0));
check("aviso de todos resolvidos", await until(async () => (await win.getByText("Todos os conflitos resolvidos. Clique em Continuar para concluir.").count()) === 1));
check("a seção Conflitos some", await until(async () => (await section.count()) === 0));
check("a faixa diz que não há conflito pendente", await until(async () => (await banner.innerText()).includes("Nenhum conflito pendente")));

// ----- concluir o merge -----
await banner.getByRole("button", { name: "Continuar" }).click();
check("o merge conclui com 2 pais", await until(() => git(sb.work, "log", "-1", "--format=%P").trim().split(" ").length === 2));
check("o conteúdo final do merge é o resolvido", git(sb.work, "show", "HEAD:a.txt").replace(/\r/g, "") === expected);
check("não sobrou operação em andamento", await until(async () => (await win.getByText(/Merge em andamento/).count()) === 0));

check("sem erros de console/página", errors.length === 0, JSON.stringify(errors));
await app.close();
finish(sb.remove);
