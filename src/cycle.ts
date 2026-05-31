import * as path from 'path';

export type ParsedFile = {
    name: string;
    root: string;
    primaryRoot: string;
    variantKey: string;
    variantGroup: string;
    suffixRank: number;
};

export type CycleConfig = {
    preferredOrder: string[];
    singleExtensionSuffixes: string[];
    rootAnchors: string[];
};

export type PresetName = 'angular' | 'react' | 'vue' | 'svelte' | 'nestjs' | 'generic' | 'custom';

const MAX_CONFIG_LIST_ITEMS = 50;
const MAX_CONFIG_ITEM_LENGTH = 64;

export const PRESET_CONFIGS: Record<Exclude<PresetName, 'custom'>, CycleConfig> = {
    angular: {
        preferredOrder: [
            '.component.ts',
            '.component.html',
            '.component.scss',
            '.component.css',
            '.component.sass',
            '.component.less',
            '.spec.ts',
            '.stories.ts',
            '.ts',
            '.html',
            '.scss',
            '.css',
            '.sass',
            '.less',
            '.json',
        ],
        singleExtensionSuffixes: ['.ts', '.html', '.scss', '.css', '.sass', '.less', '.json'],
        rootAnchors: ['.component', '.directive', '.pipe', '.service', '.module'],
    },
    react: {
        preferredOrder: [
            '.component.tsx',
            '.page.tsx',
            '.tsx',
            '.component.jsx',
            '.jsx',
            '.component.ts',
            '.ts',
            '.stories.tsx',
            '.stories.jsx',
            '.stories.ts',
            '.test.tsx',
            '.test.jsx',
            '.test.ts',
            '.spec.tsx',
            '.spec.jsx',
            '.spec.ts',
            '.css',
            '.scss',
            '.sass',
            '.less',
            '.module.css',
            '.module.scss',
            '.json',
        ],
        singleExtensionSuffixes: ['.tsx', '.jsx', '.ts', '.js', '.css', '.scss', '.sass', '.less', '.json'],
        rootAnchors: ['.component', '.page', '.hook', '.context', '.provider', '.slice'],
    },
    vue: {
        preferredOrder: ['.vue', '.stories.ts', '.spec.ts', '.test.ts', '.ts', '.js', '.scss', '.css', '.json'],
        singleExtensionSuffixes: ['.vue', '.ts', '.js', '.scss', '.css', '.json'],
        rootAnchors: ['.component', '.composable', '.store', '.module'],
    },
    svelte: {
        preferredOrder: ['.svelte', '.stories.ts', '.spec.ts', '.test.ts', '.ts', '.js', '.scss', '.css', '.json'],
        singleExtensionSuffixes: ['.svelte', '.ts', '.js', '.scss', '.css', '.json'],
        rootAnchors: ['.component', '.store', '.route', '.action'],
    },
    nestjs: {
        preferredOrder: [
            '.module.ts',
            '.controller.ts',
            '.service.ts',
            '.guard.ts',
            '.pipe.ts',
            '.interceptor.ts',
            '.resolver.ts',
            '.gateway.ts',
            '.spec.ts',
            '.ts',
            '.json',
        ],
        singleExtensionSuffixes: ['.ts', '.json'],
        rootAnchors: ['.module', '.controller', '.service', '.guard', '.pipe', '.interceptor', '.resolver', '.gateway'],
    },
    generic: {
        preferredOrder: [
            '.spec.ts',
            '.stories.ts',
            '.test.ts',
            '.spec.tsx',
            '.stories.tsx',
            '.test.tsx',
            '.ts',
            '.tsx',
            '.js',
            '.jsx',
            '.html',
            '.scss',
            '.css',
            '.sass',
            '.less',
            '.json',
        ],
        singleExtensionSuffixes: ['.ts', '.tsx', '.js', '.jsx', '.html', '.scss', '.css', '.sass', '.less', '.json'],
        rootAnchors: [],
    },
};

export const DEFAULT_CYCLE_CONFIG: CycleConfig = PRESET_CONFIGS.angular;

export type CycleOptions = Partial<CycleConfig> & {
    preset?: PresetName;
};

export function getRelatedFilesForCurrent(currentFileName: string, files: string[], options?: CycleOptions): string[] {
    const resolvedConfig = resolveConfig(options);
    const current = parseFileName(currentFileName, resolvedConfig);

    return files
        .map(fileName => parseFileName(fileName, resolvedConfig))
        .filter(file => isRelated(file, current))
        .sort(sortDeterministically)
        .map(file => file.name);
}

function resolveConfig(options?: CycleOptions): CycleConfig {
    const preset = getPresetName(options?.preset);
    const presetConfig = PRESET_CONFIGS[preset];

    const preferredOrder = normalizeList(options?.preferredOrder, presetConfig.preferredOrder);
    const singleExtensionSuffixes = sortByDescendingLength(
        normalizeList(options?.singleExtensionSuffixes, presetConfig.singleExtensionSuffixes)
    );
    const rootAnchors = normalizeList(options?.rootAnchors, presetConfig.rootAnchors);

    return {
        preferredOrder,
        singleExtensionSuffixes,
        rootAnchors,
    };
}

function getPresetName(value: PresetName | undefined): Exclude<PresetName, 'custom'> {
        if (!value) {
        return 'angular';
    }

        if (value === 'custom') {
                return 'generic';
        }

    return value;
}

function normalizeList(value: string[] | undefined, fallback: string[]): string[] {
    if (!value || value.length === 0) {
        return [...fallback];
    }

    const normalized: string[] = [];
    const seen = new Set<string>();

    for (const rawItem of value) {
        const item = rawItem.trim();
        if (!isValidConfigItem(item)) {
            continue;
        }

        if (!seen.has(item)) {
            seen.add(item);
            normalized.push(item);
        }

        if (normalized.length >= MAX_CONFIG_LIST_ITEMS) {
            break;
        }
    }

    return normalized.length > 0 ? normalized : [...fallback];
}

function isValidConfigItem(value: string): boolean {
    if (value.length === 0 || value.length > MAX_CONFIG_ITEM_LENGTH) {
        return false;
    }

    if (!value.startsWith('.')) {
        return false;
    }

    if (value.includes('/') || value.includes('\\')) {
        return false;
    }

    return true;
}

function sortByDescendingLength(values: string[]): string[] {
    return [...values].sort((a, b) => b.length - a.length);
}

export function extractRootName(fileName: string, config: CycleConfig): string {
    if (fileName.endsWith('.spec.ts') || fileName.endsWith('.spec.tsx')) {
        return fileName.slice(0, fileName.endsWith('.spec.tsx') ? -'.spec.tsx'.length : -'.spec.ts'.length);
    }

    if (fileName.endsWith('.stories.ts') || fileName.endsWith('.stories.tsx')) {
        return fileName.slice(0, fileName.endsWith('.stories.tsx') ? -'.stories.tsx'.length : -'.stories.ts'.length);
    }

    if (fileName.endsWith('.test.ts') || fileName.endsWith('.test.tsx')) {
        return fileName.slice(0, fileName.endsWith('.test.tsx') ? -'.test.tsx'.length : -'.test.ts'.length);
    }

    const matchedSuffix = config.singleExtensionSuffixes.find(suffix => fileName.endsWith(suffix));
    if (matchedSuffix) {
        return fileName.slice(0, -matchedSuffix.length);
    }

    const extension = path.extname(fileName);
    return extension ? fileName.slice(0, -extension.length) : fileName;
}

export function parseFileName(fileName: string, config: CycleConfig): ParsedFile {
    const root = extractRootName(fileName, config);
    const primaryRoot = extractPrimaryRoot(root, config);
    const variantKey = root.startsWith(primaryRoot) ? root.slice(primaryRoot.length).replace(/^\.+/, '') : '';
    const variantGroup = variantKey ? variantKey.split('.')[0] : '';

    return {
        name: fileName,
        root,
        primaryRoot,
        variantKey,
        variantGroup,
        suffixRank: getSuffixRank(fileName, config),
    };
}

export function extractPrimaryRoot(root: string, config: CycleConfig): string {
    for (const anchor of config.rootAnchors) {
        const index = root.indexOf(anchor);
        if (index >= 0) {
            return root.slice(0, index + anchor.length);
        }
    }

    const firstDot = root.indexOf('.');
    return firstDot > 0 ? root.slice(0, firstDot) : root;
}

export function isRelated(candidate: ParsedFile, current: ParsedFile): boolean {
    return candidate.primaryRoot === current.primaryRoot;
}

export function sortDeterministically(a: ParsedFile, b: ParsedFile): number {
    const aIsBase = a.variantKey ? 1 : 0;
    const bIsBase = b.variantKey ? 1 : 0;
    if (aIsBase !== bIsBase) {
        return aIsBase - bIsBase;
    }

    if (a.variantGroup !== b.variantGroup) {
        return a.variantGroup.localeCompare(b.variantGroup);
    }

    const aDepth = getVariantDepth(a.variantKey);
    const bDepth = getVariantDepth(b.variantKey);
    if (aDepth !== bDepth) {
        return aDepth - bDepth;
    }

    if (a.variantKey !== b.variantKey) {
        return a.variantKey.localeCompare(b.variantKey);
    }

    if (a.suffixRank !== b.suffixRank) {
        return a.suffixRank - b.suffixRank;
    }

    return a.name.localeCompare(b.name);
}

export function getVariantDepth(variantKey: string): number {
    return variantKey ? variantKey.split('.').length : 0;
}

export function getSuffixRank(fileName: string, config: CycleConfig): number {
    const suffix = config.preferredOrder.find(value => fileName.endsWith(value));
    return suffix ? config.preferredOrder.indexOf(suffix) : Number.MAX_SAFE_INTEGER;
}

