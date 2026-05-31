import * as path from 'path';
import * as vscode from 'vscode';
import { CycleOptions, PresetName, getRelatedFilesForCurrent } from './cycle';

const MAX_SETTINGS_ITEMS = 100;
const MAX_SETTINGS_ITEM_LENGTH = 256;
const OUTPUT_CHANNEL_NAME = 'Related File Cycler';

let outputChannel: vscode.OutputChannel | undefined;

export function activate(context: vscode.ExtensionContext): void {
    outputChannel = vscode.window.createOutputChannel(OUTPUT_CHANNEL_NAME);

    const forwardDisposable = vscode.commands.registerCommand('relatedFileCycler.cycleForward', async () => {
        await cycleRelatedFile(1);
    });

    const backwardDisposable = vscode.commands.registerCommand('relatedFileCycler.cycleBackward', async () => {
        await cycleRelatedFile(-1);
    });

    context.subscriptions.push(forwardDisposable, backwardDisposable, outputChannel);
}

async function cycleRelatedFile(step: 1 | -1): Promise<void> {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        vscode.window.showInformationMessage('No active editor found.');
        return;
    }

    const currentFilePath = editor.document.uri.fsPath;
    const directory = path.dirname(currentFilePath);
    const currentFileName = path.basename(currentFilePath);
    const entries = await vscode.workspace.fs.readDirectory(vscode.Uri.file(directory));
    const files = entries.filter(([, type]) => type === vscode.FileType.File).map(([name]) => name);

    const relatedFiles = getRelatedFilesForCurrent(currentFileName, files, readCycleConfig());
    logCycleAttempt(step, currentFileName, relatedFiles);

    if (relatedFiles.length <= 1) {
        vscode.window.showInformationMessage('No related files found to cycle.');
        return;
    }

    const currentIndex = relatedFiles.indexOf(currentFileName);
    const nextIndex = currentIndex >= 0 ? (currentIndex + step + relatedFiles.length) % relatedFiles.length : 0;
    const nextFileName = relatedFiles[nextIndex];
    const nextFileUri = vscode.Uri.file(path.join(directory, nextFileName));

    const nextDocument = await vscode.workspace.openTextDocument(nextFileUri);
    await vscode.window.showTextDocument(nextDocument, {
        preview: false,
        viewColumn: editor.viewColumn,
    });
}

export function deactivate(): void {
    outputChannel?.dispose();
    outputChannel = undefined;
}

function logCycleAttempt(step: 1 | -1, currentFileName: string, relatedFiles: string[]): void {
    if (!outputChannel) {
        return;
    }

    const direction = step === 1 ? 'forward' : 'backward';
    const timestamp = new Date().toISOString();

    outputChannel.appendLine('='.repeat(60));
    outputChannel.appendLine(`[${timestamp}] Cycle ${direction}`);
    outputChannel.appendLine(`Current file: ${currentFileName}`);
    outputChannel.appendLine('Related files:');

    if (relatedFiles.length === 0) {
        outputChannel.appendLine('  - (none)');
    } else {
        for (const fileName of relatedFiles) {
            outputChannel.appendLine(`  - ${fileName}`);
        }
    }

    outputChannel.appendLine('');
}

function readCycleConfig(): CycleOptions {
    const config = vscode.workspace.getConfiguration('relatedFileCycler');

    return {
        preset: readPreset(config.get<unknown>('preset')),
        preferredOrder: readStringArray(config.get<unknown>('preferredOrder')),
        singleExtensionSuffixes: readStringArray(config.get<unknown>('singleExtensionSuffixes')),
        rootAnchors: readStringArray(config.get<unknown>('rootAnchors')),
    };
}

function readStringArray(value: unknown): string[] | undefined {
    if (!Array.isArray(value)) {
        return undefined;
    }

    const strings = value
        .filter((item): item is string => typeof item === 'string')
        .map(item => item.trim())
        .filter(item => item.length > 0 && item.length <= MAX_SETTINGS_ITEM_LENGTH)
        .slice(0, MAX_SETTINGS_ITEMS);

    return strings.length > 0 ? strings : undefined;
}

function readPreset(value: unknown): PresetName | undefined {
    const allowed: PresetName[] = ['angular', 'react', 'vue', 'svelte', 'nestjs', 'generic', 'custom'];
    return typeof value === 'string' && allowed.includes(value as PresetName) ? (value as PresetName) : undefined;
}
