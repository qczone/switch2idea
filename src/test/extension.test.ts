import * as assert from 'assert';
import * as vscode from 'vscode';
import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';
import { execSync } from 'child_process';

suite('Switch2IDEA Extension Test Suite', () => {
	// 在所有测试开始前激活扩展
	suiteSetup(async () => {
		// 等待扩展激活
		const extension = vscode.extensions.getExtension('qczone.switch2idea');
		if (extension) {
			if (!extension.isActive) {
				await extension.activate();
			}
		}
	});

	test('Extension should be present', async () => {
		// 获取扩展并等待激活
		const extension = vscode.extensions.getExtension('qczone.switch2idea');
		assert.ok(extension, 'Extension should be installed');
		
		if (!extension.isActive) {
			await extension.activate();
		}
		assert.ok(extension.isActive, 'Extension should be activated');
	});

	test('Should register open in IDEA command', () => {
		const commands = vscode.commands.getCommands(true);
		return commands.then((cmds) => {
			assert.ok(cmds.includes('Switch2IDEA.openInIDEA'));
		});
	});

	test('Should have correct configuration', () => {
		const config = vscode.workspace.getConfiguration('switch2idea');
		assert.ok(config.has('ideaPath'));
		assert.ok(config.has('keyboardShortcut'));
		assert.strictEqual(config.get('keyboardShortcut'), 'alt+shift+o');
	});

	test('Should handle file path with spaces and special characters', async () => {
		// Create a temporary file for testing
		const tmpDir = os.tmpdir();
		const testFileName = 'test file with spaces!.txt';
		const testFilePath = path.join(tmpDir, testFileName);
		
		try {
			// Create test file
			fs.writeFileSync(testFilePath, 'test content');

			// Open file
			const doc = await vscode.workspace.openTextDocument(testFilePath);
			const editor = await vscode.window.showTextDocument(doc);

			// Execute command
			await vscode.commands.executeCommand('Switch2IDEA.openInIDEA');

			// Verify command execution completed without errors
			// Note: We cannot verify if IDEA actually opened the file as it's an external process
			assert.ok(true);
		} finally {
			// Cleanup test file
			try {
				fs.unlinkSync(testFilePath);
			} catch (e) {
				console.error('Failed to cleanup test file:', e);
			}
		}
	});

	test('Should handle editor selection', async () => {
		// Create a temporary file
		const tmpDir = os.tmpdir();
		const testFilePath = path.join(tmpDir, 'test.txt');
		
		try {
			// Create multi-line test file
			const content = 'line1\nline2\nline3\nline4\n';
			fs.writeFileSync(testFilePath, content);

			// Open file and set cursor position
			const doc = await vscode.workspace.openTextDocument(testFilePath);
			const editor = await vscode.window.showTextDocument(doc);
			
			// Move cursor to line 3, column 2
			const position = new vscode.Position(2, 1);
			editor.selection = new vscode.Selection(position, position);

			// Execute command
			await vscode.commands.executeCommand('Switch2IDEA.openInIDEA');

			// Verify command execution completed without errors
			assert.ok(true);
		} finally {
			// Cleanup test file
			try {
				fs.unlinkSync(testFilePath);
			} catch (e) {
				console.error('Failed to cleanup test file:', e);
			}
		}
	});

	test('Should handle non-existent ideaPath gracefully', async () => {
		// Temporarily set a non-existent ideaPath
		const config = vscode.workspace.getConfiguration('switch2idea');
		const originalPath = config.get('ideaPath');
		
		try {
			await config.update('ideaPath', 'non-existent-path', vscode.ConfigurationTarget.Global);
			
			// Execute command
			await vscode.commands.executeCommand('Switch2IDEA.openInIDEA');
			
			// Command should complete without crashing
			assert.ok(true);
		} finally {
			// Restore original settings
			await config.update('ideaPath', originalPath, vscode.ConfigurationTarget.Global);
		}
	});

	test('Should handle WSL path conversion', async () => {
		if (process.platform === 'linux' && fs.existsSync('/proc/version') && 
			fs.readFileSync('/proc/version', 'utf8').toLowerCase().includes('microsoft')) {
			// Create test file
			const tmpDir = os.tmpdir();
			const testFileName = 'wsl_test.txt';
			const testFilePath = path.join(tmpDir, testFileName);
			
			try {
				// Create test file
				fs.writeFileSync(testFilePath, 'test content');

				// Test path conversion
				const windowsPath = execSync(`wslpath -w "${testFilePath}"`, { encoding: 'utf8' }).trim();
				assert.ok(windowsPath.startsWith('\\\\wsl.localhost\\'), 'Path should be converted to WSL format');

				// Open file
				const doc = await vscode.workspace.openTextDocument(testFilePath);
				const editor = await vscode.window.showTextDocument(doc);

				// Execute command
				await vscode.commands.executeCommand('Switch2IDEA.openFileInIDEA');

				// Verify command execution completed
				assert.ok(true);
			} finally {
				// Cleanup test file
				try {
					fs.unlinkSync(testFilePath);
				} catch (e) {
					console.error('Failed to cleanup test file:', e);
				}
			}
		}
	});

	test('Should handle WSL project opening', async () => {
		if (process.platform === 'linux' && fs.existsSync('/proc/version') && 
			fs.readFileSync('/proc/version', 'utf8').toLowerCase().includes('microsoft')) {
			// Create temporary project directory
			const tmpDir = os.tmpdir();
			const projectDir = path.join(tmpDir, 'wsl_project_test');
			
			try {
				// Create project directory and test file
				fs.mkdirSync(projectDir);
				fs.writeFileSync(path.join(projectDir, 'test.txt'), 'test content');

				// Test project path conversion
				const windowsProjectPath = execSync(`wslpath -w "${projectDir}"`, { encoding: 'utf8' }).trim();
				assert.ok(windowsProjectPath.startsWith('\\\\wsl.localhost\\'), 'Project path should be converted to WSL format');

				// Execute project open command
				await vscode.commands.executeCommand('Switch2IDEA.openProjectInIDEA');

				// Verify command execution completed
				assert.ok(true);
			} finally {
				// Cleanup test directory
				try {
					fs.rmSync(projectDir, { recursive: true, force: true });
				} catch (e) {
					console.error('Failed to cleanup test directory:', e);
				}
			}
		}
	});

	test('Should handle Windows path in WSL environment', async () => {
		if (process.platform === 'linux' && fs.existsSync('/proc/version') && 
			fs.readFileSync('/proc/version', 'utf8').toLowerCase().includes('microsoft')) {
			// Get Windows path
			const windowsPath = execSync('cmd.exe /c echo %LOCALAPPDATA%', { encoding: 'utf8' }).trim();
			assert.ok(windowsPath, 'Should be able to get Windows path');

			// Test IDEA path construction
			const ideaPath = `${windowsPath}\\Programs\\IntelliJ IDEA\\bin\\idea64.exe`;
			assert.ok(ideaPath.includes('\\'), 'IDEA path should contain backslashes');

			// Create test file
			const tmpDir = os.tmpdir();
			const testFileName = 'windows_path_test.txt';
			const testFilePath = path.join(tmpDir, testFileName);
			
			try {
				fs.writeFileSync(testFilePath, 'test content');

				// Open file
				const doc = await vscode.workspace.openTextDocument(testFilePath);
				const editor = await vscode.window.showTextDocument(doc);

				// Execute command
				await vscode.commands.executeCommand('Switch2IDEA.openFileInIDEA');

				// Verify command execution completed
				assert.ok(true);
			} finally {
				// Cleanup test file
				try {
					fs.unlinkSync(testFilePath);
				} catch (e) {
					console.error('Failed to cleanup test file:', e);
				}
			}
		}
	});

	test('Should handle special characters in WSL paths', async () => {
		if (process.platform === 'linux' && fs.existsSync('/proc/version') && 
			fs.readFileSync('/proc/version', 'utf8').toLowerCase().includes('microsoft')) {
			// Create test file with special characters
			const tmpDir = os.tmpdir();
			const testFileName = 'test file with spaces and @#$%^&.txt';
			const testFilePath = path.join(tmpDir, testFileName);
			
			try {
				fs.writeFileSync(testFilePath, 'test content');

				// Test path conversion
				const windowsPath = execSync(`wslpath -w "${testFilePath}"`, { encoding: 'utf8' }).trim();
				assert.ok(windowsPath, 'Path should be converted successfully');

				// Open file
				const doc = await vscode.workspace.openTextDocument(testFilePath);
				const editor = await vscode.window.showTextDocument(doc);

				// Execute command
				await vscode.commands.executeCommand('Switch2IDEA.openFileInIDEA');

				// Verify command execution completed
				assert.ok(true);
			} finally {
				// Cleanup test file
				try {
					fs.unlinkSync(testFilePath);
				} catch (e) {
					console.error('Failed to cleanup test file:', e);
				}
			}
		}
	});

	test('Should handle command execution errors gracefully', async () => {
		// Temporarily set an invalid IDEA path
		const config = vscode.workspace.getConfiguration('switch2idea');
		const originalPath = config.get('ideaPath');
		
		try {
			await config.update('ideaPath', 'invalid_path', vscode.ConfigurationTarget.Global);
			
			// Create test file
			const tmpDir = os.tmpdir();
			const testFilePath = path.join(tmpDir, 'error_test.txt');
			
			try {
				fs.writeFileSync(testFilePath, 'test content');

				// Open file
				const doc = await vscode.workspace.openTextDocument(testFilePath);
				const editor = await vscode.window.showTextDocument(doc);

				// Execute command
				await vscode.commands.executeCommand('Switch2IDEA.openFileInIDEA');
				
				// Verify command execution completed (should not throw exception even if failed)
				assert.ok(true);
			} finally {
				// Cleanup test file
				try {
					fs.unlinkSync(testFilePath);
				} catch (e) {
					console.error('Failed to cleanup test file:', e);
				}
			}
		} finally {
			// Restore original settings
			await config.update('ideaPath', originalPath, vscode.ConfigurationTarget.Global);
		}
	});
});
