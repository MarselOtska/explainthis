/* eslint-disable @typescript-eslint/no-require-imports */
const vscode = require("vscode");
exports.activate = (context) =>
  context.subscriptions.push(
    vscode.commands.registerCommand("explainthis.open", async () => {
      const folder = await vscode.window.showWorkspaceFolderPick();
      if (!folder || !vscode.workspace.isTrusted) return;
      const terminal = vscode.window.createTerminal({
        name: "ExplainThis",
        cwd: folder.uri,
      });
      terminal.show();
      terminal.sendText("explainthis .");
    }),
  );
