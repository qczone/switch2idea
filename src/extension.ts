import * as vscode from 'vscode';
import { exec } from 'child_process';
import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';

function getMacIdeaPath(): string {
	const commonPaths = [
		'/Applications/IDEA.app',
		'/Applications/IntelliJ IDEA.app',
		'/Applications/IntelliJ IDEA CE.app',
		'/Applications/IntelliJ IDEA Ultimate.app',
		'/Applications/IntelliJ IDEA Community Edition.app', 
		`${os.homedir()}/Applications/IDEA.app`,
		`${os.homedir()}/Applications/IntelliJ IDEA.app`,
		`${os.homedir()}/Applications/IntelliJ IDEA CE.app`,
		`${os.homedir()}/Applications/IntelliJ IDEA Ultimate.app`,
		`${os.homedir()}/Applications/IntelliJ IDEA Community Edition.app`,
	];

	// Iterate through all possible IDEA installation paths and return the first existing path
	for (const path of commonPaths) {
		if (fs.existsSync(path)) {
			return path;
		}
	}
	// If no paths exist, return the default APP name
	return 'IntelliJ IDEA';
}

function resolveDarwinIdeaLauncher(ideaPath: string): string | undefined {
	if (!ideaPath.endsWith('.app')) {
		return fs.existsSync(ideaPath) ? ideaPath : undefined;
	}
	const launcher = path.join(ideaPath, 'Contents/MacOS/idea');
	return fs.existsSync(launcher) ? launcher : undefined;
}

function getIdeaAppDisplayName(ideaPath: string): string {
	if (ideaPath.endsWith('.app')) {
		return path.basename(ideaPath, '.app');
	}
	return 'IntelliJ IDEA';
}

function getWorkspaceLabelForPath(targetPath: string): string | undefined {
	const folders = vscode.workspace.workspaceFolders;
	if (!folders?.length) {
		return undefined;
	}
	for (const folder of folders) {
		const root = folder.uri.fsPath;
		if (targetPath === root || targetPath.startsWith(root + path.sep)) {
			return folder.name;
		}
	}
	return folders[0].name;
}

function escapeForAppleScript(value: string): string {
	return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function focusMacIdeaProjectWindow(ideaPath: string, projectLabel: string): Promise<void> {
	const appName = escapeForAppleScript(getIdeaAppDisplayName(ideaPath));
	const project = escapeForAppleScript(projectLabel);
	const script = `
tell application "${appName}" to activate
delay 0.45
tell application "System Events"
	tell process "${appName}"
		set frontmost to true
		try
			tell menu bar item "Window" of menu bar 1
				tell menu 1
					repeat with mi in menu items
						try
							set itemName to name of mi
							if itemName is "${project}" or itemName contains "${project}" then
								click mi
								exit repeat
							end if
						end try
					end repeat
				end tell
			end tell
		end try
	end tell
end tell`;
	return executeCommand(`osascript -e '${script.replace(/'/g, `'\"'\"'`)}'`);
}

function buildDarwinOpenFileCommand(ideaPath: string, filePath: string, line: number, column: number): string {
	const launcher = resolveDarwinIdeaLauncher(ideaPath);
	if (launcher) {
		return `"${launcher}" --line ${line} --column ${column} "${filePath}"`;
	}
	const ideaUrl = `idea://open?file=${encodeURIComponent(filePath)}&line=${line}&column=${column}`;
	return `open -a "${ideaPath}" "${ideaUrl}"`;
}

function buildDarwinOpenProjectCommand(ideaPath: string, projectPath: string): string {
	const launcher = resolveDarwinIdeaLauncher(ideaPath);
	if (launcher) {
		return `"${launcher}" "${projectPath}"`;
	}
	const ideaUrl = `idea://open?file=${encodeURIComponent(projectPath)}`;
	return `open -a "${ideaPath}" "${ideaUrl}"`;
}

async function openInIdeaOnDarwin(
	ideaPath: string,
	command: string,
	projectLabel?: string
): Promise<void> {
	const config = vscode.workspace.getConfiguration('switch2idea');
	const shouldFocusProject = config.get<boolean>('macFocusProjectWindow', true);

	await executeCommand(command);

	if (!shouldFocusProject || !projectLabel) {
		return;
	}

	try {
		await focusMacIdeaProjectWindow(ideaPath, projectLabel);
	} catch (error) {
		const err = error as Error;
		console.warn('Failed to focus IDEA project window:', err.message);
	}
}

function executeCommand(command: string): Promise<void> {
	return new Promise((resolve, reject) => {
		const childProcess = exec(command, (error, stdout, stderr) => {
			if (error) {
				console.error('Error executing command:', error);
				console.error('Stderr:', stderr);
				reject(error);
				return;
			}
			if (stdout) {
				console.log('Command output:', stdout);
			}
			if (stderr) {
				console.log('Command stderr:', stderr);
			}
			resolve();
		});

		// Add error handling
		childProcess.on('error', (error: NodeJS.ErrnoException) => {
			if (error.code === 'EPIPE') {
				console.log('Pipe communication disconnected, but this may not affect IDEA startup');
				resolve(); // Continue execution as IDEA may have started normally
			} else {
				reject(error);
			}
		});
	});
}

export function activate(context: vscode.ExtensionContext) {

	console.log('Switch2IDEA is now active!');

	let openFileDisposable = vscode.commands.registerCommand('Switch2IDEA.openFileInIDEA', async (uri?: vscode.Uri) => {
		let filePath: string;
		let line = 1;
		let column = 1;

		if (uri) {
			filePath = uri.fsPath;
			const editor = vscode.window.activeTextEditor;
			if (editor && editor.document.uri.fsPath === filePath) {
				line = editor.selection.active.line + 1;
				column = editor.selection.active.character;
			}
		} else {
			const editor = vscode.window.activeTextEditor;
			if (!editor) {
				vscode.window.showErrorMessage('No active editor!');
				return;
			}
			filePath = editor.document.uri.fsPath;
			line = editor.selection.active.line + 1;
			column = editor.selection.active.character;
		}

		const config = vscode.workspace.getConfiguration('switch2idea');
		let ideaPath = config.get<string>('ideaPath');

		if (!ideaPath) {
			if (os.platform() === 'darwin') {
				ideaPath = getMacIdeaPath();
			} else if (os.platform() === 'win32') {
				ideaPath = 'C:\\Program Files\\JetBrains\\IntelliJ IDEA\\bin\\idea64.exe';
			} else {
				ideaPath = 'idea';
			}
		}

		let command: string;
		if (os.platform() === 'darwin') {
			// Use the IDE's own launcher so the correct project frame is activated.
			// `open -a` + idea:// opens the file in the right project but macOS fullscreen
			// merged tabs often keep the last project tab in front.
			command = buildDarwinOpenFileCommand(ideaPath, filePath, line, column);
		} else {
			command = `"${ideaPath}" --line ${line} --column ${column} "${filePath}"`;
		}

		console.log('Executing command:', command);

		try {
			if (os.platform() === 'darwin') {
				await openInIdeaOnDarwin(ideaPath, command, getWorkspaceLabelForPath(filePath));
			} else {
				await executeCommand(command);
			}
		} catch (error) {
			const err = error as Error;
			vscode.window.showErrorMessage(`Failed to open IDEA: ${err.message}`);
		}
	});

	let openProjectDisposable = vscode.commands.registerCommand('Switch2IDEA.openProjectInIDEA', async () => {
		const workspaceFolders = vscode.workspace.workspaceFolders;
		if (!workspaceFolders || workspaceFolders.length === 0) {
			vscode.window.showErrorMessage('No workspace folder is opened!');
			return;
		}

		const projectPath = workspaceFolders[0].uri.fsPath;

		const config = vscode.workspace.getConfiguration('switch2idea');
		let ideaPath = config.get<string>('ideaPath');

		if (!ideaPath) {
			if (os.platform() === 'darwin') {
				const macIdeaPath = getMacIdeaPath();
				ideaPath = macIdeaPath || 'IntelliJ IDEA';
			} else if (os.platform() === 'win32') {
				ideaPath = 'C:\\Program Files\\JetBrains\\IntelliJ IDEA\\bin\\idea64.exe';
			} else {
				ideaPath = 'idea';
			}
		}

		let command: string;
		const projectLabel = workspaceFolders[0].name;
		if (os.platform() === 'darwin') {
			command = buildDarwinOpenProjectCommand(ideaPath, projectPath);
		} else {
			command = `"${ideaPath}" "${projectPath}"`;
		}

		console.log('Executing command:', command);

		try {
			if (os.platform() === 'darwin') {
				await openInIdeaOnDarwin(ideaPath, command, projectLabel);
			} else {
				await executeCommand(command);
			}
		} catch (error) {
			const err = error as Error;
			vscode.window.showErrorMessage(`Failed to open project in IDEA: ${err.message}`);
		}
	});

	context.subscriptions.push(openFileDisposable);
	context.subscriptions.push(openProjectDisposable);
}

export function deactivate() {}
