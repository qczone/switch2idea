import * as vscode from 'vscode';
import { exec } from 'child_process';
import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';

// 项目类型枚举
enum ProjectType {
	JAVA = 'java',
	FRONTEND = 'frontend',
	PYTHON = 'python',
	GO = 'go',
	UNKNOWN = 'unknown'
}

// IDE类型枚举
enum IdeType {
	IDEA = 'idea',
	WEBSTORM = 'webstorm',
	PYCHARM = 'pycharm',
	GOLAND = 'goland'
}

// 检测项目类型
function detectProjectType(workspacePath: string): ProjectType {
	// 检查Java项目特征
	if (fs.existsSync(path.join(workspacePath, 'pom.xml')) ||
		fs.existsSync(path.join(workspacePath, 'build.gradle')) ||
		fs.existsSync(path.join(workspacePath, 'build.gradle.kts')) ||
		fs.existsSync(path.join(workspacePath, 'src', 'main', 'java')) ||
		fs.existsSync(path.join(workspacePath, 'src', 'main', 'kotlin'))) {
		return ProjectType.JAVA;
	}

	// 检查前端项目特征
	const packageJsonPath = path.join(workspacePath, 'package.json');
	if (fs.existsSync(packageJsonPath)) {
		try {
			const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
			const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
			
			// 检查前端框架
			if (dependencies['react'] || dependencies['vue'] || dependencies['angular'] ||
				dependencies['@angular/core'] || dependencies['next'] || dependencies['nuxt'] ||
				dependencies['svelte'] || dependencies['@sveltejs/kit']) {
				return ProjectType.FRONTEND;
			}
			
			// 检查构建工具
			if (dependencies['webpack'] || dependencies['vite'] || dependencies['rollup'] ||
				dependencies['parcel'] || dependencies['esbuild']) {
				return ProjectType.FRONTEND;
			}
		} catch (e) {
			// 如果package.json解析失败，继续其他检查
		}
		return ProjectType.FRONTEND; 
	}

	// 检查Python项目特征
	if (fs.existsSync(path.join(workspacePath, 'requirements.txt')) ||
		fs.existsSync(path.join(workspacePath, 'setup.py')) ||
		fs.existsSync(path.join(workspacePath, 'pyproject.toml')) ||
		fs.existsSync(path.join(workspacePath, 'Pipfile')) ||
		fs.existsSync(path.join(workspacePath, 'poetry.lock')) ||
		fs.existsSync(path.join(workspacePath, 'environment.yml'))) {
		return ProjectType.PYTHON;
	}

	// 检查Go项目特征
	if (fs.existsSync(path.join(workspacePath, 'go.mod')) ||
		fs.existsSync(path.join(workspacePath, 'Gopkg.toml')) ||
		fs.existsSync(path.join(workspacePath, 'vendor'))) {
		return ProjectType.GO;
	}

	return ProjectType.UNKNOWN;
}

// 获取Mac上不同IDE的路径
function getMacIdePath(ideType: IdeType): string {
	const idePaths: { [key in IdeType]: string[] } = {
		[IdeType.IDEA]: [
			'/Applications/IntelliJ IDEA.app',
			'/Applications/IntelliJ IDEA CE.app',
			'/Applications/IntelliJ IDEA Ultimate.app',
			'/Applications/IntelliJ IDEA Community Edition.app',
			`${os.homedir()}/Applications/IntelliJ IDEA.app`,
			`${os.homedir()}/Applications/IntelliJ IDEA CE.app`,
			`${os.homedir()}/Applications/IntelliJ IDEA Ultimate.app`,
			`${os.homedir()}/Applications/IntelliJ IDEA Community Edition.app`
		],
		[IdeType.WEBSTORM]: [
			'/Applications/WebStorm.app',
			`${os.homedir()}/Applications/WebStorm.app`
		],
		[IdeType.PYCHARM]: [
			'/Applications/PyCharm.app',
			'/Applications/PyCharm CE.app',
			'/Applications/PyCharm Professional.app',
			'/Applications/PyCharm Community Edition.app',
			`${os.homedir()}/Applications/PyCharm.app`,
			`${os.homedir()}/Applications/PyCharm CE.app`,
			`${os.homedir()}/Applications/PyCharm Professional.app`,
			`${os.homedir()}/Applications/PyCharm Community Edition.app`
		],
		[IdeType.GOLAND]: [
			'/Applications/GoLand.app',
			`${os.homedir()}/Applications/GoLand.app`
		]
	};

	for (const idePath of idePaths[ideType]) {
		if (fs.existsSync(idePath)) {
			return idePath;
		}
	}

	// 如果找不到指定的IDE，返回默认的IDEA
	return idePaths[IdeType.IDEA][0];
}

// 根据项目类型选择IDE
function selectIdeForProject(projectType: ProjectType): IdeType {
	switch (projectType) {
		case ProjectType.JAVA:
			return IdeType.IDEA;
		case ProjectType.FRONTEND:
			return IdeType.WEBSTORM;
		case ProjectType.PYTHON:
			return IdeType.PYCHARM;
		case ProjectType.GO:
			return IdeType.GOLAND;
		default:
			return IdeType.IDEA;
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
				console.log('Pipe communication disconnected, but this may not affect IDE startup');
				resolve(); // Continue execution as IDE may have started normally
			} else {
				reject(error);
			}
		});
	});
}

// 获取IDE路径的通用函数
function getIdePath(ideType: IdeType, config: vscode.WorkspaceConfiguration): string {
	const autoDetect = config.get<boolean>('autoDetectProjectType', true);
	
	if (!autoDetect) {
		// 如果禁用自动检测，使用默认的IDEA路径
		return config.get<string>('ideaPath') || getMacIdePath(IdeType.IDEA);
	}
	
	// 根据IDE类型获取对应的配置路径
	const idePaths: { [key in IdeType]: string } = {
		[IdeType.IDEA]: config.get<string>('ideaPath') || '',
		[IdeType.WEBSTORM]: config.get<string>('webstormPath') || '',
		[IdeType.PYCHARM]: config.get<string>('pycharmPath') || '',
		[IdeType.GOLAND]: config.get<string>('golandPath') || ''
	};
	
	let idePath = idePaths[ideType];
	
	if (!idePath) {
		if (os.platform() === 'darwin') {
			idePath = getMacIdePath(ideType);
		} else if (os.platform() === 'win32') {
			// Windows路径映射
			const windowsPaths: { [key in IdeType]: string } = {
				[IdeType.IDEA]: 'C:\\Program Files\\JetBrains\\IntelliJ IDEA\\bin\\idea64.exe',
				[IdeType.WEBSTORM]: 'C:\\Program Files\\JetBrains\\WebStorm\\bin\\webstorm64.exe',
				[IdeType.PYCHARM]: 'C:\\Program Files\\JetBrains\\PyCharm\\bin\\pycharm64.exe',
				[IdeType.GOLAND]: 'C:\\Program Files\\JetBrains\\GoLand\\bin\\goland64.exe'
			};
			idePath = windowsPaths[ideType];
		} else {
			// Linux路径映射
			const linuxPaths: { [key in IdeType]: string } = {
				[IdeType.IDEA]: 'idea',
				[IdeType.WEBSTORM]: 'webstorm',
				[IdeType.PYCHARM]: 'pycharm',
				[IdeType.GOLAND]: 'goland'
			};
			idePath = linuxPaths[ideType];
		}
	}
	
	return idePath;
}

// 全局缓存项目类型和IDE类型
let cachedProjectType: ProjectType = ProjectType.UNKNOWN;
let cachedIdeType: IdeType = IdeType.IDEA;
let isProjectTypeDetected = false;

// 检测并缓存项目类型
function detectAndCacheProjectType(): void {
	if (isProjectTypeDetected) {
		return;
	}

	const workspaceFolders = vscode.workspace.workspaceFolders;
	if (workspaceFolders && workspaceFolders.length > 0) {
		cachedProjectType = detectProjectType(workspaceFolders[0].uri.fsPath);
		cachedIdeType = selectIdeForProject(cachedProjectType);
		console.log(`Project type detected: ${cachedProjectType}, using IDE: ${cachedIdeType}`);
	}
	isProjectTypeDetected = true;
}

export function activate(context: vscode.ExtensionContext) {
	console.log('Switch2JETBRAIN is now active!');
	
	// 在激活时检测项目类型
	detectAndCacheProjectType();

	let openFileDisposable = vscode.commands.registerCommand('Switch2JETBRAIN.openFileInJETBRAIN', async (uri?: vscode.Uri) => {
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

		// 使用缓存的项目类型和IDE类型
		const projectType = cachedProjectType;
		const ideType = cachedIdeType;

		const config = vscode.workspace.getConfiguration('switch2jetbrain');
		const idePath = getIdePath(ideType, config);

		let command: string;
		if (os.platform() === 'darwin') {
			const ideUrl = `idea://open?file=${encodeURIComponent(filePath)}&line=${line}&column=${column}`;
			command = `open -a "${idePath}" "${ideUrl}"`;
		} else {
			command = `"${idePath}" --line ${line} --column ${column} "${filePath}"`;
		}

		console.log(`Detected project type: ${projectType}, using IDE: ${ideType}`);
		console.log('Executing command:', command);

		try {
			await executeCommand(command);
		} catch (error) {
			const err = error as Error;
			vscode.window.showErrorMessage(`Failed to open ${ideType}: ${err.message}`);
		}
	});

	let openProjectDisposable = vscode.commands.registerCommand('Switch2JETBRAIN.openProjectInJETBRAIN', async () => {
		const workspaceFolders = vscode.workspace.workspaceFolders;
		if (!workspaceFolders || workspaceFolders.length === 0) {
			vscode.window.showErrorMessage('No workspace folder is opened!');
			return;
		}

		const projectPath = workspaceFolders[0].uri.fsPath;

		// 使用缓存的项目类型和IDE类型
		const projectType = cachedProjectType;
		const ideType = cachedIdeType;

		const config = vscode.workspace.getConfiguration('switch2jetbrain');
		const idePath = getIdePath(ideType, config);

		let command: string;
		if (os.platform() === 'darwin') {
			const ideUrl = `idea://open?file=${encodeURIComponent(projectPath)}`;
			command = `open -a "${idePath}" "${ideUrl}"`;
		} else {
			command = `"${idePath}" "${projectPath}"`;
		}

		console.log(`Detected project type: ${projectType}, using IDE: ${ideType}`);
		console.log('Executing command:', command);

		try {
			await executeCommand(command);
		} catch (error) {
			const err = error as Error;
			vscode.window.showErrorMessage(`Failed to open project in ${ideType}: ${err.message}`);
		}
	});

	// 监听工作区变化，重新检测项目类型
	const workspaceChangeDisposable = vscode.workspace.onDidChangeWorkspaceFolders(() => {
		console.log('Workspace changed, re-detecting project type...');
		isProjectTypeDetected = false;
		detectAndCacheProjectType();
	});

	context.subscriptions.push(openFileDisposable);
	context.subscriptions.push(openProjectDisposable);
	context.subscriptions.push(workspaceChangeDisposable);
}

export function deactivate() {}