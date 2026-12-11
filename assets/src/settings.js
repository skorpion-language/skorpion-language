document.addEventListener('DOMContentLoaded', function () {
    // ===== Storage keys =====
    const KEYS = {
        theme:         'skorpion_theme',
        accessibility: 'skorpion_accessibility',
        motion:        'skorpion_motion',
        fontSize:      'skorpion_font_size',
        lineHeight:    'skorpion_line_height',
    };

    // ===== Shared binder =====
    function bindOptionList(listId, storageKey, defaultValue, applyFn) {
        const list = document.getElementById(listId);
        if (!list) return;

        const saved = localStorage.getItem(storageKey) || defaultValue;
        applyFn(saved);

        const setActive = (value) => {
            list.querySelectorAll('.option').forEach(opt => {
                opt.classList.toggle(
                    'is-active',
                    opt.textContent.trim().toLowerCase() === value
                );
            });
        };
        setActive(saved);

        list.querySelectorAll('.option').forEach(opt => {
            opt.addEventListener('click', function () {
                const value = this.textContent.trim().toLowerCase();
                applyFn(value);
                setActive(value);
                localStorage.setItem(storageKey, value);
            });
        });
    }

    // ===== Accessibility outline =====
    function applyAccessibility(value) {
        document.documentElement.style.setProperty(
            '--accessibility-outline',
            value === 'enabled' ? '#f4a460' : 'transparent'
        );
    }

    // Migration from old color-based format
    (function migrateAccessibility() {
        const old = localStorage.getItem(KEYS.accessibility);
        if (old === '#f4a460')  localStorage.setItem(KEYS.accessibility, 'enabled');
        if (old === '#f4a46000') localStorage.setItem(KEYS.accessibility, 'disabled');
    })();

    bindOptionList(
        'accessibility',
        KEYS.accessibility,
        'enabled',
        applyAccessibility
    );

    // ===== Theme =====
    function applyTheme(theme) {
        let scheme;
        if (theme === 'system') {
            scheme = window.matchMedia('(prefers-color-scheme: dark)').matches
                ? 'dark' : 'light';
        } else {
            scheme = theme;
        }
        document.documentElement.setAttribute('data-theme', scheme);
    }

    bindOptionList('themeList', KEYS.theme, 'system', applyTheme);

    window.matchMedia('(prefers-color-scheme: dark)')
        .addEventListener('change', () => {
            if ((localStorage.getItem(KEYS.theme) || 'system') === 'system') {
                applyTheme('system');
            }
        });

    // ===== Reduce motion =====
    function applyMotion(value) {
        document.documentElement.classList.toggle(
            'reduce-motion',
            value === 'enabled'
        );
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    bindOptionList(
        'motionList',
        KEYS.motion,
        prefersReduced ? 'enabled' : 'disabled',
        applyMotion
    );

    window.matchMedia('(prefers-reduced-motion: reduce)')
        .addEventListener('change', e => {
            if (!localStorage.getItem(KEYS.motion)) {
                applyMotion(e.matches ? 'enabled' : 'disabled');
            }
        });

    // ===== Font size =====
    const FONT_SIZES = { small: '0.875', normal: '1', large: '1.125' };
    bindOptionList(
        'fontSizeList',
        KEYS.fontSize,
        'normal',
        value => {
            document.documentElement.style.setProperty(
                '--font-scale',
                FONT_SIZES[value] || FONT_SIZES.normal
            );
        }
    );

    // ===== Line height =====
    const LINE_HEIGHTS = { compact: '1.15', normal: '1.35', relaxed: '1.6' };
    bindOptionList(
        'lineHeightList',
        KEYS.lineHeight,
        'normal',
        value => {
            document.documentElement.style.setProperty(
                '--line-height',
                LINE_HEIGHTS[value] || LINE_HEIGHTS.normal
            );
        }
    );
});