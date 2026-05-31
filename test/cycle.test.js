const test = require('node:test');
const assert = require('node:assert/strict');

const { getRelatedFilesForCurrent } = require('../out/cycle.js');

test('cycles framework-style related files with many same-prefix story variants', () => {
    const files = [
        'file-name-of-the-component.component.feature-one.features.stories.ts',
        'file-name-of-the-component.component.html',
        'file-name-of-the-component.component.stories.ts',
        'file-name-of-the-component.component.feature-two.stories.ts',
        'file-name-of-the-component.component.spec.ts',
        'file-name-of-the-component.component.feature-one.scenarios.stories.ts',
        'file-name-of-the-component.component.feature-three.scenarios.stories.ts',
        'file-name-of-the-component.component.feature-two.features.stories.ts',
        'file-name-of-the-component.component.scss',
        'file-name-of-the-component.component.feature-two.scenarios.stories.ts',
        'file-name-of-the-component.component.feature-three.features.stories.ts',
        'file-name-of-the-component.component.ts',
    ];

    const related = getRelatedFilesForCurrent('file-name-of-the-component.component.feature-two.features.stories.ts', files);

    assert.deepEqual(related, [
        'file-name-of-the-component.component.ts',
        'file-name-of-the-component.component.html',
        'file-name-of-the-component.component.scss',
        'file-name-of-the-component.component.spec.ts',
        'file-name-of-the-component.component.stories.ts',
        'file-name-of-the-component.component.feature-one.features.stories.ts',
        'file-name-of-the-component.component.feature-one.scenarios.stories.ts',
        'file-name-of-the-component.component.feature-three.features.stories.ts',
        'file-name-of-the-component.component.feature-three.scenarios.stories.ts',
        'file-name-of-the-component.component.feature-two.stories.ts',
        'file-name-of-the-component.component.feature-two.features.stories.ts',
        'file-name-of-the-component.component.feature-two.scenarios.stories.ts',
    ]);
});

test('cycles non-framework files with same root and excludes unrelated names', () => {
    const files = [
        'invoice.ts',
        'invoice.html',
        'invoice.scss',
        'invoice.spec.ts',
        'invoice.stories.ts',
        'invoice.mobile.ts',
        'invoice.mobile.stories.ts',
        'invoice.desktop.ts',
        'invoice.desktop.stories.ts',
        'invoice-helpers.ts',
        'readme.md',
    ];

    const related = getRelatedFilesForCurrent('invoice.ts', files);

    assert.deepEqual(related, [
        'invoice.spec.ts',
        'invoice.stories.ts',
        'invoice.ts',
        'invoice.html',
        'invoice.scss',
        'invoice.desktop.stories.ts',
        'invoice.desktop.ts',
        'invoice.mobile.stories.ts',
        'invoice.mobile.ts',
    ]);
});

test('cycles full non-framework family even when starting from variant file', () => {
    const files = [
        'invoice.ts',
        'invoice.html',
        'invoice.scss',
        'invoice.spec.ts',
        'invoice.stories.ts',
        'invoice.mobile.ts',
        'invoice.mobile.stories.ts',
        'invoice.desktop.ts',
        'invoice.desktop.stories.ts',
    ];

    const related = getRelatedFilesForCurrent('invoice.mobile.stories.ts', files);

    assert.deepEqual(related, [
        'invoice.spec.ts',
        'invoice.stories.ts',
        'invoice.ts',
        'invoice.html',
        'invoice.scss',
        'invoice.desktop.stories.ts',
        'invoice.desktop.ts',
        'invoice.mobile.stories.ts',
        'invoice.mobile.ts',
    ]);
});

test('supports config-driven anchors, suffix extraction, and preferred order', () => {
    const files = [
        'dashboard.widget.ts',
        'dashboard.widget.view.tpl',
        'dashboard.widget.spec.ts',
        'dashboard.widget.notes.txt',
        'dashboard.widget.mobile.view.tpl',
        'dashboard-other.widget.ts',
    ];

    const related = getRelatedFilesForCurrent('dashboard.widget.ts', files, {
        rootAnchors: ['.widget'],
        singleExtensionSuffixes: ['.ts', '.view.tpl', '.txt'],
        preferredOrder: ['.view.tpl', '.spec.ts', '.ts', '.txt'],
    });

    assert.deepEqual(related, [
        'dashboard.widget.view.tpl',
        'dashboard.widget.spec.ts',
        'dashboard.widget.ts',
        'dashboard.widget.mobile.view.tpl',
        'dashboard.widget.notes.txt',
    ]);
});

test('filters invalid settings entries and still resolves related files', () => {
    const files = [
        'feature.widget.ts',
        'feature.widget.view.tpl',
        'feature.widget.spec.ts',
        'feature.widget.notes.txt',
        'feature-other.widget.ts',
    ];

    const related = getRelatedFilesForCurrent('feature.widget.ts', files, {
        rootAnchors: ['widget', '/bad', '\\bad', '.widget', '.widget', '.'],
        singleExtensionSuffixes: ['ts', '.ts', '.view.tpl', '..', '/tmp', '\\tmp', '.txt'],
        preferredOrder: ['ts', '.view.tpl', '.spec.ts', '.ts', '.txt', '.ts'],
    });

    assert.deepEqual(related, [
        'feature.widget.view.tpl',
        'feature.widget.spec.ts',
        'feature.widget.ts',
        'feature.widget.notes.txt',
    ]);
});

test('uses generic preset fallback for custom when overrides are empty', () => {
    const files = [
        'billing.component.feature.ts',
        'billing.component.other.ts',
        'billing.service.ts',
    ];

    const related = getRelatedFilesForCurrent('billing.component.feature.ts', files, {
        preset: 'custom',
        preferredOrder: [],
        singleExtensionSuffixes: [],
        rootAnchors: [],
    });

    assert.deepEqual(related, [
        'billing.component.feature.ts',
        'billing.component.other.ts',
        'billing.service.ts',
    ]);
});
